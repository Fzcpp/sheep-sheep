/** 羊了个羊 3D · 状态机与界面接线（正俯视玩法 + 3D 浏览模式）。 */

import { AudioKit } from './audio';
import { Board, Tile, createBoard, hintTile, isBlocked, remainingCount, shuffleBoard } from './board';
import { LEVELS, TILE_TYPES, TRAY_SIZE, Theme } from './config';
import { hexColor, iconDataUrl } from './icons';
import { SceneView, ViewMode } from './scene';
import { loadSave, SaveData, writeSave } from './storage';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const screens = {
  menu: $('menu'), tutorial: $('tutorial'), help: $('help'), pause: $('pause'), result: $('result'),
};

type Mode = 'menu' | 'playing' | 'paused' | 'result';
type ToolKind = 'hint' | 'undo' | 'shuffle' | 'eject';

const save: SaveData = loadSave();
const audio = new AudioKit();
audio.setEnabled(save.sound);

let mode: Mode = 'menu';
let viewMode: ViewMode = 'top';
let selectedLevel = Math.min(save.unlocked, LEVELS.length - 1);
let board: Board | null = null;
let tray: Tile[] = [];
let parking: Tile[] = [];
/** 正在飞向卡槽的牌；落地前卡槽保持空位，避免“先出现再飞过去”。 */
const pendingArrivals = new Map<number, { ghost: HTMLImageElement; anim: Animation; cancel: () => void }>();
let moves = 0;
let inputLocked = false;
/** 正在播放消除动画的牌，重建卡槽时保持消除样式。 */
let matchIds = new Set<number>();
/** 每次开局/回菜单递增，防止上一局的飞牌回调影响新局。 */
let playToken = 0;
let tools: Record<ToolKind, number> = { hint: 0, undo: 0, shuffle: 0, eject: 0 };
let toastTimer = 0;

const scene = new SceneView($<HTMLCanvasElement>('stage'), LEVELS[selectedLevel].theme, { onPick: handlePick });

// ------------------------------------------------------------------ 通用界面

function currentTheme(): Theme { return LEVELS[selectedLevel].theme; }

function applyTheme(): void {
  const theme = currentTheme();
  document.documentElement.style.setProperty('--accent', theme.accent);
  document.documentElement.style.setProperty('--accent-soft', theme.accentSoft);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', hexColor(theme.sky));
  scene.applyTheme(theme);
}

function showScreen(name: keyof typeof screens | null): void {
  Object.entries(screens).forEach(([key, el]) => { el.hidden = key !== name; });
}

function toast(text: string): void {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, 1900);
}

function setViewMode(next: ViewMode): void {
  viewMode = next;
  scene.setViewMode(next);
  const btn = $('view-btn');
  btn.textContent = next === 'top' ? '俯视' : '3D';
  btn.classList.toggle('orbit', next === 'orbit');
  $('orbit-banner').hidden = next !== 'orbit';
  updateHud();
}

function exitToHub(): void {
  audio.click();
  if (window.parent !== window) {
    window.parent.postMessage({ type: 'lowpoly:exit', game: 'sheep-sheep' }, '*');
  } else {
    backToMenu();
  }
}

function backToMenu(): void {
  mode = 'menu';
  playToken++;
  clearPending();
  board = null;
  tray = [];
  parking = [];
  inputLocked = false;
  matchIds = new Set();
  setViewMode('top');
  $('hud').hidden = true;
  $('progress-wrap').hidden = true;
  $('play-ui').hidden = true;
  scene.showDemo(true);
  renderMenu();
  showScreen('menu');
}

// ------------------------------------------------------------------ 菜单

const LEVEL_GLYPHS = ['❀', '♣', '▲', '✦'];

function renderMenu(): void {
  const grid = $('level-grid');
  grid.innerHTML = '';
  LEVELS.forEach((level, index) => {
    const locked = index > save.unlocked;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `level-card${index === selectedLevel ? ' active' : ''}`;
    card.disabled = locked;
    const best = save.best[level.id];
    const detail = locked ? '🔒 未解锁' : best ? `最佳 ${best} 步` : '点击选择';
    card.innerHTML = `<span class="badge">${level.badge}</span>`
      + `<span class="glyph">${LEVEL_GLYPHS[index] || '◆'}</span>`
      + `<strong>${level.name}</strong><small>${detail}</small>`;
    card.addEventListener('click', () => {
      audio.unlock(); audio.click();
      selectedLevel = index;
      applyTheme();
      scene.showDemo(true);
      renderMenu();
    });
    grid.appendChild(card);
  });
  $<HTMLButtonElement>('start-btn').disabled = selectedLevel > save.unlocked;
}

// ------------------------------------------------------------------ 开局

function startLevel(index: number): void {
  if (index > save.unlocked) return;
  selectedLevel = Math.max(0, Math.min(index, LEVELS.length - 1));
  applyTheme();
  const level = LEVELS[selectedLevel];
  playToken++;
  clearPending();
  board = createBoard(level);
  tray = [];
  parking = [];
  moves = 0;
  inputLocked = false;
  matchIds = new Set();
  tools = { ...level.tools };
  scene.showDemo(false);
  scene.buildBoard(board);
  setViewMode('top');

  mode = 'playing';
  $('hud').hidden = false;
  $('progress-wrap').hidden = false;
  $('play-ui').hidden = false;
  $('hud-level').textContent = level.name;
  updateHud();
  renderTray();
  renderParking();

  if (!save.tutorialSeen) showScreen('tutorial');
  else showScreen(null);
}

// ------------------------------------------------------------------ 核心玩法

function handlePick(id: number): void {
  // 飞行和消除动画期间都不锁点击；新的牌照常起飞，落定后再统一结算。
  if (mode !== 'playing' || viewMode !== 'top' || !board) return;
  if (tray.length >= TRAY_SIZE) { toast('卡槽满了，等牌落定'); return; }
  const tile = board.tiles[id];
  if (!tile || tile.removed) return;
  if (isBlocked(tile, board)) {
    audio.blocked();
    scene.shakeTile(id);
    toast('这张被压住了，先拿走上面的');
    return;
  }

  audio.unlock();
  audio.pick();
  tile.removed = true;
  moves++;
  tray.push(tile);
  scene.pickTile(id);
  scene.updateBlocked(board);
  scene.react('pick');
  updateHud();
  // 允许多张牌同时飞行；每张落地后才显示到卡槽，全部落定后再结算。
  flyTileToTray(tile);
}

function clearPending(): void {
  pendingArrivals.forEach((entry) => entry.cancel());
  pendingArrivals.clear();
}

function cancelPending(ids: Iterable<number>): void {
  for (const id of ids) pendingArrivals.get(id)?.cancel();
}

/** 点牌后图标沿弧线飞进卡槽，落地后才在格子里显示这张牌。 */
function flyTileToTray(tile: Tile): void {
  const token = playToken;
  let finished = false;
  const finishArrival = (): void => {
    if (finished) return;
    if (token !== playToken) return;
    const entry = pendingArrivals.get(tile.id);
    if (!entry) return;
    finished = true;
    entry.anim.cancel();
    entry.ghost.remove();
    pendingArrivals.delete(tile.id);
    renderTray();
    const landed = $('tray').children[tray.indexOf(tile)] as HTMLElement | undefined;
    if (landed) {
      landed.classList.add('landed');
      window.setTimeout(() => landed.classList.remove('landed'), 240);
    }
    checkTray();
  };

  const start = scene.screenPos(tile.id);
  const slotIndex = tray.indexOf(tile);
  const slot = $('tray').children[slotIndex] as HTMLElement | undefined;
  if (!start || slotIndex < 0 || !slot) {
    // 兜底：没有可视飞行时直接落槽。
    renderTray();
    checkTray();
    return;
  }
  const rect = slot.getBoundingClientRect();
  const ghost = document.createElement('img');
  ghost.src = iconDataUrl(tile.type, 96);
  ghost.className = 'fly-tile';
  ghost.style.left = `${start.x - 30}px`;
  ghost.style.top = `${start.y - 30}px`;
  document.body.appendChild(ghost);
  const dx = rect.left + rect.width / 2 - start.x;
  const dy = rect.top + rect.height / 2 - start.y;
  const anim = ghost.animate([
    { transform: 'translate(0px, 0px) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.42 - 78}px) scale(1.08) rotate(10deg)`, opacity: 1, offset: 0.52 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.64) rotate(0deg)`, opacity: 0.95 },
  ], { duration: 340, easing: 'cubic-bezier(.3,.72,.26,1)', fill: 'forwards' });
  anim.onfinish = finishArrival;
  pendingArrivals.set(tile.id, {
    ghost,
    anim,
    cancel: () => {
      if (finished) return;
      finished = true;
      anim.cancel();
      ghost.remove();
      pendingArrivals.delete(tile.id);
    },
  });
  renderTray();
  // 保底：动画事件被后台节流或禁用时也必须结算。
  window.setTimeout(finishArrival, 600);
}

function floatText(text: string): void {
  const panel = document.querySelector('.tray-panel') as HTMLElement | null;
  if (!panel) return;
  const rect = panel.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-text';
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${rect.top - 12}px`;
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), 900);
}

function confetti(): void {
  const host = $('result');
  const colors = ['#a6e15c', '#ffd166', '#ff8fa3', '#7cc7ff', '#e6b3ff'];
  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.left = `${8 + Math.random() * 84}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    host.appendChild(piece);
    window.setTimeout(() => piece.remove(), 3200);
  }
}

function checkTray(): void {
  if (!board || mode !== 'playing' || inputLocked || pendingArrivals.size > 0) return;
  const byType = new Map<number, Tile[]>();
  tray.forEach((tile) => {
    const list = byType.get(tile.type) || [];
    list.push(tile);
    byType.set(tile.type, list);
  });
  const triple = [...byType.values()].find((list) => list.length >= 3);
  if (triple) {
    const matched = triple.slice(0, 3);
    inputLocked = true;
    matchIds = new Set(matched.map((t) => t.id));
    audio.match();
    floatText('三连消除！');
    renderTray();
    const tile = matched[0];
    scene.burst(tile.type, tile.x, tile.layer * 0.3 + 0.3, tile.z);
    window.setTimeout(() => {
      const ids = matchIds;
      matchIds = new Set();
      tray = tray.filter((t) => !ids.has(t.id));
      inputLocked = false;
      renderTray();
      updateHud();
      if (board && remainingCount(board) === 0 && tray.length === 0 && parking.length === 0) finish(true);
      else checkTray();
    }, 320);
    return;
  }
  if (tray.length >= TRAY_SIZE) finish(false);
}

function finish(win: boolean): void {
  if (!board || mode !== 'playing') return;
  mode = 'result';
  inputLocked = true;
  matchIds = new Set();
  clearPending();
  const level = LEVELS[selectedLevel];
  if (win) {
    save.wins++;
    const best = save.best[level.id];
    if (!best || moves < best) save.best[level.id] = moves;
    if (selectedLevel + 1 < LEVELS.length) save.unlocked = Math.max(save.unlocked, selectedLevel + 1);
    writeSave(save);
    audio.win();
    scene.celebrate(0, true);
    confetti();
  } else {
    audio.lose();
    scene.celebrate(0, false);
    const panel = document.querySelector('.tray-panel') as HTMLElement | null;
    if (panel) {
      panel.classList.add('shake');
      window.setTimeout(() => panel.classList.remove('shake'), 500);
    }
  }

  const card = $('result').querySelector('.result-card') as HTMLElement;
  card.classList.toggle('win', win);
  card.classList.toggle('lose', !win);
  $('result-eyebrow').innerHTML = `<span class="dot"></span> ${win ? '加入羊群' : '挑战失败'}`;
  $('result-title').textContent = win ? '恭喜，羊群有你！' : '卡槽满了…';
  $('result-line').textContent = win
    ? '你把最后一张牌也消掉了，下一关已经解锁。'
    : '七格卡槽被填满了，换个顺序再试一次吧。';
  $('result-level').textContent = level.name;
  $('result-moves').textContent = String(moves);
  $('result-left').textContent = String(board ? remainingCount(board) : 0);
  $<HTMLButtonElement>('result-next').hidden = !win || selectedLevel >= LEVELS.length - 1;
  showScreen('result');
}

function useTool(kind: ToolKind): void {
  if (mode !== 'playing' || inputLocked || viewMode !== 'top' || !board) return;
  if (tools[kind] <= 0) { toast('这个道具已经用完啦'); return; }
  audio.unlock();

  if (kind === 'hint') {
    const types = [...tray, ...parking].map((t) => t.type);
    const id = hintTile(board, types);
    if (id < 0) { toast('已经没有能拿的牌了'); return; }
    scene.showHint(id);
    audio.tool();
    toast('闪烁的那张可以拿');
  } else if (kind === 'undo') {
    const tile = tray[tray.length - 1];
    if (!tile) { toast('卡槽是空的'); return; }
    cancelPending([tile.id]);
    tray.pop();
    tile.removed = false;
    audio.undo();
    scene.restoreTile(tile.id);
    scene.updateBlocked(board);
    renderTray();
    updateHud();
  } else if (kind === 'eject') {
    if (parking.length > 0) { toast('暂存区已经用过啦'); return; }
    if (tray.length === 0) { toast('卡槽是空的'); return; }
    const moved = tray.slice(0, 3);
    cancelPending(moved.map((t) => t.id));
    parking = moved;
    tray = tray.slice(3);
    audio.tool();
    renderTray();
    renderParking();
    updateHud();
    toast('已移出，点暂存区的牌可以取回');
  } else {
    shuffleBoard(board);
    board.tiles.forEach((tile) => { if (!tile.removed) scene.retypeTile(tile.id, tile.type); });
    scene.updateBlocked(board);
    audio.tool();
    toast('牌面重新洗好了');
  }

  tools[kind]--;
  updateHud();
}

// ------------------------------------------------------------------ 渲染小部件

/** 卡槽槽位只创建一次，后续增量更新，避免整排重建导致闪烁。 */
function ensureTraySlots(): void {
  const trayEl = $('tray');
  while (trayEl.children.length < TRAY_SIZE) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.dataset.state = 'empty';
    trayEl.appendChild(slot);
  }
}

function renderTray(): void {
  ensureTraySlots();
  const trayEl = $('tray');
  for (let i = 0; i < TRAY_SIZE; i++) {
    const slot = trayEl.children[i] as HTMLElement;
    const tile = tray[i];
    const pending = Boolean(tile && pendingArrivals.has(tile.id));
    const state = !tile ? 'empty' : pending ? 'incoming' : 'filled';
    const key = tile ? `${tile.id}:${tile.type}` : '';
    if (slot.dataset.state !== state || slot.dataset.tile !== key) {
      slot.dataset.state = state;
      slot.dataset.tile = key;
      slot.classList.remove('landed');
      slot.classList.toggle('filled', state === 'filled');
      slot.classList.toggle('incoming', state === 'incoming');
      if (state === 'filled' && tile) {
        const type = TILE_TYPES[tile.type % TILE_TYPES.length];
        slot.style.backgroundColor = hexColor(type.color);
        slot.style.backgroundImage = `url(${iconDataUrl(tile.type, 96)})`;
        slot.title = type.name;
      } else {
        slot.style.backgroundColor = '';
        slot.style.backgroundImage = '';
        slot.title = '';
      }
    }
    slot.classList.toggle('matched', Boolean(tile && matchIds.has(tile.id)));
  }
  const count = $('tray-count');
  const shown = tray.length - pendingArrivals.size;
  count.textContent = `${Math.max(0, shown)} / ${TRAY_SIZE}`;
  count.classList.toggle('danger', shown >= 5);
}

function renderParking(): void {
  const row = $('parking-row');
  const slots = $('parking-slots');
  row.hidden = parking.length === 0;
  slots.innerHTML = '';
  parking.forEach((tile) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'park-slot';
    btn.title = `取回 ${TILE_TYPES[tile.type % TILE_TYPES.length].name}`;
    btn.style.backgroundColor = hexColor(TILE_TYPES[tile.type % TILE_TYPES.length].color);
    btn.style.backgroundImage = `url(${iconDataUrl(tile.type, 80)})`;
    btn.addEventListener('click', () => {
      if (mode !== 'playing' || inputLocked || viewMode !== 'top') return;
      if (tray.length >= TRAY_SIZE) { toast('卡槽满了，先消掉几张'); return; }
      tray.push(tile);
      parking = parking.filter((p) => p !== tile);
      audio.pick();
      renderTray();
      renderParking();
      updateHud();
      checkTray();
    });
    slots.appendChild(btn);
  });
}

function updateHud(): void {
  if (!board) return;
  const left = remainingCount(board);
  $('hud-remain').textContent = String(left);
  $('hud-moves').textContent = String(moves);
  const total = board.tiles.length;
  const done = total ? ((total - left) / total) * 100 : 0;
  $('progress-fill').style.width = `${done.toFixed(1)}%`;
  $('progress-label').textContent = `${total - left} / ${total}`;
  (['hint', 'undo', 'shuffle', 'eject'] as ToolKind[]).forEach((kind) => {
    $(`tool-${kind}`).textContent = String(tools[kind]);
    const button = document.querySelector<HTMLButtonElement>(`.tool[data-tool="${kind}"]`);
    if (button) button.disabled = tools[kind] <= 0 || mode !== 'playing' || viewMode !== 'top';
  });
  $<HTMLButtonElement>('pause-btn').disabled = mode !== 'playing';
  $<HTMLButtonElement>('view-btn').disabled = mode !== 'playing' && mode !== 'paused';
}

// ------------------------------------------------------------------ 事件

$('view-btn').addEventListener('click', () => { audio.click(); setViewMode(viewMode === 'top' ? 'orbit' : 'top'); });
$('start-btn').addEventListener('click', () => { audio.unlock(); audio.click(); startLevel(selectedLevel); });
$('help-btn').addEventListener('click', () => { audio.click(); showScreen('help'); });
$('help-close').addEventListener('click', () => { audio.click(); showScreen('menu'); });
$('tutorial-start').addEventListener('click', () => {
  audio.unlock(); audio.click();
  save.tutorialSeen = true;
  writeSave(save);
  showScreen(null);
});
$('tutorial-close').addEventListener('click', () => { audio.click(); backToMenu(); });

$('menu-exit-btn').addEventListener('click', exitToHub);
$('exit-btn').addEventListener('click', exitToHub);
$('pause-exit-btn').addEventListener('click', exitToHub);

$('pause-btn').addEventListener('click', () => {
  if (mode !== 'playing') return;
  audio.click();
  mode = 'paused';
  showScreen('pause');
  updateHud();
});
$('resume-btn').addEventListener('click', () => {
  audio.click();
  mode = 'playing';
  showScreen(null);
  updateHud();
});
$('restart-btn').addEventListener('click', () => { audio.click(); startLevel(selectedLevel); });
$('pause-menu-btn').addEventListener('click', () => { audio.click(); backToMenu(); });

$('result-next').addEventListener('click', () => { audio.click(); startLevel(Math.min(save.unlocked, LEVELS.length - 1)); });
$('result-again').addEventListener('click', () => { audio.click(); startLevel(selectedLevel); });
$('result-menu').addEventListener('click', () => { audio.click(); backToMenu(); });

document.querySelectorAll<HTMLButtonElement>('.tool').forEach((btn) => {
  btn.addEventListener('click', () => useTool(btn.dataset.tool as ToolKind));
});

$('sound-btn').addEventListener('click', () => {
  audio.unlock();
  save.sound = !save.sound;
  audio.setEnabled(save.sound);
  writeSave(save);
  $('sound-btn').classList.toggle('off', !save.sound);
  $('sound-btn').textContent = save.sound ? '♪' : '♪̸';
  if (save.sound) audio.click();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!$('help').hidden) { showScreen('menu'); return; }
    if (!$('tutorial').hidden) { backToMenu(); return; }
    if (mode === 'playing') {
      mode = 'paused'; showScreen('pause'); updateHud();
    } else if (mode === 'paused') {
      mode = 'playing'; showScreen(null); updateHud();
    }
    return;
  }
  if (mode !== 'playing' || viewMode !== 'top') return;
  if (event.key === '1') useTool('hint');
  if (event.key === '2') useTool('undo');
  if (event.key === '3') useTool('shuffle');
  if (event.key === '4') useTool('eject');
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'playing') {
    mode = 'paused';
    showScreen('pause');
    updateHud();
  }
});

// ------------------------------------------------------------------ 启动

$('sound-btn').classList.toggle('off', !save.sound);
$('sound-btn').textContent = save.sound ? '♪' : '♪̸';
scene.showDemo(true);
renderMenu();
showScreen('menu');
if (window.parent !== window) window.parent.postMessage({ type: 'lowpoly:ready', game: 'sheep-sheep' }, '*');

// 便于浏览器 smoke test 定位。
(window as any).__sheep = {
  get mode() { return mode; },
  get view() { return viewMode; },
  get board() { return board; },
  get solution() { return board ? board.solution : []; },
  get tray() { return tray; },
  get parking() { return parking; },
  get save() { return save; },
  get level() { return selectedLevel; },
  start: startLevel,
  pick: handlePick,
  tool: useTool,
  viewMode: setViewMode,
  project: (id: number) => scene.screenPos(id),
  finish,
};
