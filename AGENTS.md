# AGENTS.md — sheep-sheep

## 项目定位

`sheep-sheep` 是 `lowpoly-game` 总站里的独立小游戏仓库，复刻《羊了个羊》式叠层三消。非官方、非商业练习作品，图案按原作 16 种类型原创重绘，不使用原作美术、音频、关卡或代码。

## 硬约束

- 运行时 UI 和文案保持全中文；英文只用于 `LOWPOLY` 等少量装饰。
- 只使用原创或程序生成资产；不引入外部 CDN、字体、贴图、音频或原作素材。
- **默认视角是正俯视**（正交相机，屏幕上方对应 -Z），玩法操作只在俯视模式下生效；「3D 浏览」是可切换的辅助模式，拖动旋转、滚轮缩放，不用于点击牌块。
- 16 种图案用 Canvas 2D 绘制（`src/icons.ts`）：奶油色圆角牌面 + 彩色描边 + 图标；3D 牌座是圆角挤出几何 + 独立牌面贴片（`makeTileBaseGeometry` / `applyTileLook`）。
- 小羊模型放在 `assets/models/src/sheep.forma`，用全局 `sculta` 导出 GLB 并提交；只有改 `.forma` 后才跑 `npm run models`，CI 不依赖 sculta。
- 地形、牌堆、树木、粒子用 Three.js 基础几何生成（`src/scene.ts`）。
- 部署在总站 `/lowpoly-game/games/sheep-sheep/`，所有运行时资源必须用相对路径。
- 退出按钮通过 `postMessage({ type: 'lowpoly:exit', game: 'sheep-sheep' })` 通知总站，不直接操作 `window.top`。
- 音频必须由用户手势后初始化；不自动播放背景音乐。

## 运行与构建

```powershell
npm install
npm run build       # esbuild src/main.ts -> dist/game.js
npm run stage       # site/ = game.html + styles.css + game.js + GLB + manifest
```

- `game.html` 是入口；`styles.css` 是全部 UI；`src/main.ts` 是状态机；`src/board.ts` 是纯棋盘逻辑；`src/scene.ts` 是双相机 3D 场景。
- 修改 `src/` 后重新 `npm run build && npm run stage`。stage 按文件内容自动重写 `?v=`。
- `site/`、`dist/`、`node_modules/` 不提交；`assets/models/generated/sheep.glb` 提交。
- Node 20+；esbuild 不做类型检查，改完必须浏览器验证。

## 玩法接线

- `src/board.ts`：中央牌堆逐层内收并错开半格，两侧各一座抽卡塔；按“任意时刻只能拿最上层”抽出合法顺序，每三张一组分配同一图案，因此存在通关解。
- 遮挡判定：不同层且水平投影（|dx|、|dz| < `CELL * 0.92`）相交即视为压住；同层互不遮挡；抽卡塔靠同坐标逐层叠高实现“只露最上面一张”。
- `src/main.ts`：俯视点击 → 入卡槽 → 三张同图案消除 → 清空通关 / 卡槽满失败。消除期间 `inputLocked` 防止竞态。
- 道具：提示优先找卡槽/暂存区已有两张的图案；撤回把卡槽最后一张放回；洗牌置换剩余图案；移出把卡槽前三张挪到 `parking`，点暂存牌可取回。通关需 `board` 剩余为 0 且 `tray`、`parking` 均为空。
- 关卡数据在 `src/config.ts` 的 `LEVELS`（`tileCount` 必须是 3 的倍数，且 `tileCount - 2 * sideCount` 也必须是 3 的倍数）。
- 动效：`SceneView.buildBoard` 负责开局错峰发牌（`dealing` 期间不要改写牌块位置/缩放）；悬停用 `hoverId` 缩放；被压牌点击用 `shakeTile`；三连时 `floatText`，胜利 `confetti`，失败卡槽抖动；切到 3D 时 `pitchAnim` 平滑压镜，闲置 4 秒后缓慢自转。
- 飞牌流程：允许多张牌同时飞行（不要为飞行锁输入）。`tray` 逻辑立即入槽但视觉进入 `pendingArrivals`，卡槽只显示 `.slot.incoming` 空位；每张牌自己的 Web Animation 结束（或 600ms 保底超时）后才填充格子并 `checkTray`。消除动画期间点击仍可入队，`matchIds` 保存正在消除的牌以保持样式；`checkTray` 用 `inputLocked` 防止重复调度，并在消除结束后重新检查连锁。`playToken` 防止上一局回调影响新局；撤回/移出/重开需 `cancelPending` 取消对应飞行。
- 卡槽渲染：7 个 `.slot` 只创建一次，`renderTray` 按 `dataset.state` / `dataset.tile` 增量更新，**不要** `innerHTML` 重建整排，否则 `.slot` 的 pop/incoming 动画会不断重播造成闪烁。
- 存档键 `sheep-sheep-save-v1`：`unlocked`、`best`、`sound`、`tutorialSeen`、`wins`。
- `window.__sheep` 暴露内部状态与 `start` / `pick` / `tool` / `viewMode` / `project(id)` / `finish` 供 smoke test 使用；`project` 返回牌块屏幕坐标，配合合成 pointer 事件可验证真实点击拾取。

## 验证

没有自动化测试，使用浏览器 smoke test：

1. `npm run build && npm run stage` 成功，`site/` 资源齐全，控制台无报错。
2. 菜单：四关卡片、锁定状态、开始、玩法说明、返回游戏厅。
3. 俯视玩法：点亮的牌可拿、变暗的牌点击提示、三连消除、七格失败、清空通关。
4. 道具：提示高亮、撤回还原、洗牌改图案、移出与取回；次数扣减与按钮禁用。
5. 视角：点「3D」进入浏览模式后拖动旋转/滚轮缩放正常，点击牌块不再入卡槽；切回「俯视」恢复操作。
6. 结算：通关解锁下一关并记录最佳步数；刷新后存档保持。
7. iframe 内「返回游戏厅」发消息回总站；`Esc` 暂停/继续；窄屏（≤700px）不溢出。

## 部署 / CI

- 总站 CI 在根目录执行 `node scripts/build-site.mjs`，会进入本目录执行 `npm ci` → `npm run build` → `npm run stage`。
- 子仓库自己的 `.github/workflows/build.yml` 验证独立构建。
- 推送顺序：本仓库 commit + push → 总站 bump gitlink → push `main`。
