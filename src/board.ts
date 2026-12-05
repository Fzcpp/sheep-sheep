/** 关卡棋盘：生成保证有解的叠层布局、判断遮挡、提供道具用的重排。 */

import { CELL, LevelConfig, TILE_TYPES } from './config';
import { makeRng, pickRandom, Rng, shuffleArray } from './rng';

export interface Tile {
  id: number;
  type: number;
  col: number;
  row: number;
  layer: number;
  x: number;
  z: number;
  removed: boolean;
}

export interface Board {
  config: LevelConfig;
  tiles: Tile[];
  /** 生成时的合法取砖顺序，仅用于调试/自动验证，不暴露给玩家界面。 */
  solution: number[];
}

/** 相邻层的砖块只要水平投影相交就构成遮挡。 */
export function overlaps(a: Tile, b: Tile): boolean {
  if (a.layer === b.layer) return false;
  return Math.abs(a.x - b.x) < CELL * 0.92 && Math.abs(a.z - b.z) < CELL * 0.92;
}

export function isBlocked(tile: Tile, board: Board): boolean {
  for (const other of board.tiles) {
    if (other.removed || other === tile || other.layer <= tile.layer) continue;
    if (overlaps(other, tile)) return true;
  }
  return false;
}

export function remainingCount(board: Board): number {
  let n = 0;
  for (const tile of board.tiles) if (!tile.removed) n++;
  return n;
}

/** 在“任何时刻只能拿最上层”的约束下，抽出一条合法的取砖顺序。 */
function removalOrder(tiles: Tile[], rng: Rng): Tile[] {
  const alive = new Set(tiles);
  const order: Tile[] = [];
  while (alive.size) {
    const list = [...alive];
    const candidates = list.filter((t) => !list.some((o) => o.layer > t.layer && overlaps(o, t)));
    if (!candidates.length) candidates.push(list.reduce((a, b) => (b.layer > a.layer ? b : a)));
    const chosen = pickRandom(candidates, rng);
    alive.delete(chosen);
    order.push(chosen);
  }
  return order;
}

function buildSlots(config: LevelConfig, rng: Rng): Tile[] {
  const slots: Tile[] = [];
  const centerCol = (config.cols - 1) / 2;
  const centerRow = (config.rows - 1) / 2;
  for (let layer = 0; layer < config.layers; layer++) {
    const inset = Math.floor(layer * 0.72);
    const w = Math.max(2, config.cols - inset);
    const h = Math.max(2, config.rows - inset);
    const shift = (layer % 2) * 0.46;
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const x = (col + (config.cols - w) / 2 + shift - centerCol) * CELL;
        const z = (row + (config.rows - h) / 2 + shift - centerRow) * CELL;
        slots.push({ id: slots.length, type: 0, col, row, layer, x, z, removed: false });
      }
    }
  }

  if (slots.length > config.tileCount) {
    // 从最上层开始随机裁剪，保留底层铺满的“塔基”观感。
    const shuffled = shuffleArray(slots.map((_, i) => i), rng);
    shuffled.sort((a, b) => slots[b].layer - slots[a].layer);
    const cut = new Set(shuffled.slice(0, slots.length - config.tileCount));
    return slots.filter((_, i) => !cut.has(i)).map((tile, i) => ({ ...tile, id: i }));
  }

  while (slots.length < config.tileCount) {
    const layer = config.layers - 1;
    slots.push({
      id: slots.length, type: 0, col: slots.length % config.cols, row: Math.floor(slots.length / config.cols) % config.rows,
      layer, x: (rng() - 0.5) * config.cols * CELL, z: (rng() - 0.5) * config.rows * CELL, removed: false,
    });
  }
  return slots;
}

export function createBoard(config: LevelConfig): Board {
  const rng = makeRng(config.seed);
  const tiles = buildSlots(config, rng);
  // 沿合法取砖顺序每三张一组 assigning 同一图案：照这个顺序一定能通关，
  // 但玩家不知道顺序，选错就会把七格卡槽填满。
  const order = removalOrder(tiles, rng);
  const types = shuffleArray(Array.from({ length: Math.min(config.typeCount, TILE_TYPES.length) }, (_, i) => i), rng);
  for (let i = 0; i < order.length; i += 3) {
    const type = types[Math.floor(i / 3) % types.length];
    for (let k = 0; k < 3 && i + k < order.length; k++) order[i + k].type = type;
  }
  return { config, tiles, solution: order.map((tile) => tile.id) };
}

/** 洗牌道具：把剩余砖块的图案随机互换，数量保持不变。 */
export function shuffleBoard(board: Board): void {
  const live = board.tiles.filter((t) => !t.removed);
  const types = shuffleArray(live.map((t) => t.type), makeRng((Date.now() ^ (live.length * 2654435761)) >>> 0));
  live.forEach((tile, i) => { tile.type = types[i]; });
}

/** 提示道具：优先找能凑成三张的，其次找任意可拿的。 */
export function hintTile(board: Board, trayTypes: number[]): number {
  const free = board.tiles.filter((t) => !t.removed && !isBlocked(t, board));
  if (!free.length) return -1;
  const counts = new Map<number, number>();
  trayTypes.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
  const best = free.find((t) => (counts.get(t.type) || 0) === 2);
  return (best || pickRandom(free, makeRng(Date.now()))).id;
}
