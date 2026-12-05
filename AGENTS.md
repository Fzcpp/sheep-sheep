# AGENTS.md — sheep-sheep

## 项目定位

`sheep-sheep` 是 `lowpoly-game` 总站里的独立小游戏仓库，用 Three.js + 低多边形风格复刻《羊了个羊》式的叠层三消玩法，并把棋盘做成一座可略微视差转动的 3D 小岛。非官方、非商业练习作品，不使用原作美术、音频、关卡或代码。

## 硬约束

- 运行时 UI 和文案保持全中文；英文只用于 `LOWPOLY` 等少量装饰。
- 只使用原创或程序生成资产；不引入外部 CDN、字体、贴图、音频或原作素材。
- 小羊正式模型放在 `assets/models/src/sheep.forma`，用全局 `forma` 导出 GLB；已提交的 GLB 是运行时资产，CI 不需要全局 forma，只有改 `.forma` 后才跑 `npm run models`。
- 砖块图案用 Canvas 2D 程序绘制（`src/icons.ts`）；地形、树木、粒子用 Three.js 基础几何生成（`src/scene.ts`）。
- 部署在总站 `/lowpoly-game/games/sheep-sheep/`，所有运行时资源必须用相对路径。
- 退出按钮通过 `postMessage({ type: 'lowpoly:exit', game: 'sheep-sheep' })` 通知总站，不直接操作 `window.top`。
- 音频必须由用户手势后初始化；不自动播放背景音乐。

## 运行与构建

```powershell
npm install
npm run build       # esbuild src/main.ts -> dist/game.js
npm run stage       # site/ = game.html + styles.css + game.js + GLB + manifest
```

- `game.html` 是入口；`styles.css` 是全部 UI；`src/main.ts` 是状态机；`src/board.ts` 是纯棋盘逻辑；`src/scene.ts` 是 3D 场景。
- 修改 `src/` 后重新 `npm run build && npm run stage`。`stage` 会按文件内容自动重写 `?v=`，不需要手工 bump。
- `site/`、`dist/`、`node_modules/` 不提交；`assets/models/generated/sheep.glb` 提交。
- Node 20+；没有 lint、typecheck 或自动化测试（esbuild 不做类型检查），改完必须浏览器验证。

## 玩法接线

- `src/board.ts`：每关按“任意时刻只能拿最上层”的约束抽出合法取砖顺序，每三张一组分配同一种图案，因此存在通关解；玩家不知道顺序，选错会把七格卡槽填满。
- 遮挡判定：不同层且水平投影（|dx|、|dz| < `CELL * 0.92`）相交即视为压住；同层互不遮挡。
- `src/main.ts`：点砖 → 入卡槽 → 三张同图案消除 → 清空棋盘通关 / 卡槽满失败。消除期间 `inputLocked` 防止竞态。
- 道具：提示优先找卡槽已有两张的图案；撤回把卡槽最后一张放回棋盘；洗牌只置换剩余砖块图案（不保证仍可解，与原作一致）。
- 存档键 `sheep-sheep-save-v1`：`unlocked`、`best`、`sound`、`tutorialSeen`、`wins`。
- 关卡数据在 `src/config.ts` 的 `LEVELS` 与 `THEMES`；`tileCount` 必须是 3 的倍数。
- `window.__sheep` 暴露内部状态与 `start` / `pick` / `tool` / `finish` 供 smoke test 使用。

## 验证

没有自动化测试，使用浏览器 smoke test：

1. `npm run build && npm run stage` 成功；`site/game.html`、`game.js`、`styles.css`、`assets/models/generated/sheep.glb` 存在，控制台无报错。
2. 菜单：四个关卡卡片、锁定状态、选择高亮、开始、玩法说明、返回游戏厅。
3. 游戏：点可拿的砖块入卡槽；被压住的砖块点击提示；三连消除；七格填满失败；清空通关。
4. 道具：提示高亮、撤回还原、洗牌改图案；次数扣减与按钮禁用。
5. 结算：通关解锁下一关并记录最佳步数；刷新后存档保持。
6. iframe 内嵌时「返回游戏厅」能发消息回总站；`Esc` 暂停/继续正常。
7. 窄屏（≤700px）菜单、HUD、卡槽与道具不溢出。

## 部署 / CI

- 总站 CI 在根目录执行 `node scripts/build-site.mjs`，会进入本目录执行 `npm ci` → `npm run build` → `npm run stage`。
- 子仓库自己的 `.github/workflows/build.yml` 只验证独立构建。
- 推送顺序：本仓库 commit + push → 总站 bump gitlink → push `main`。
