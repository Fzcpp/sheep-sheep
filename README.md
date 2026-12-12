# 羊了个羊 3D

低多边形三消小游戏，挂在 [lowpoly-game](https://github.com/Fzcpp/lowpoly-game) 游戏厅里。

**非官方、非商业的练习作品**：与原《羊了个羊》及其开发者无关。图案按原作 16 种类型（草垛、叉子、剪刀、刷子、木墩、白菜、火堆、毛线球、玉米、水桶、手套、小草、胡萝卜、铃铛、羊毛、奶瓶）原创重绘，未使用原作美术、音频、关卡数据或代码。

## 玩法

默认**正俯视**牌阵：点击没被上层压住的图案，送进下方七格卡槽。集齐三张相同图案自动消除，全部清空即通关；七格塞满且没有三连则失败。

- 中央是密集叠层牌堆，两侧各有一座「抽卡塔」，每次只能拿最上面一张。
- 四个关卡：新手羊圈 / 羊群地狱 / 层层深渊 / 终极羊群，牌数与图案种类逐关增加。
- 棋盘按合法取砖顺序反向生成，每三张一组分配同一图案，保证照顺序一定能通关。
- 道具：提示、撤回、洗牌、**移出**（把卡槽前三张挪到暂存区，点暂存牌可取回），每关各有限次数。
- 顶栏「俯视 / 3D」切换视角：3D 浏览模式可以拖动旋转、滚轮缩放，从侧面看清叠层结构，再切回俯视继续玩。
- 键盘：`1` 提示、`2` 撤回、`3` 洗牌、`4` 移出、`Esc` 暂停。
- 解锁进度与每关最佳步数保存在 `localStorage`（`sheep-sheep-save-v1`）。

## 构建

Node 20+：

```powershell
npm install
npm run build        # esbuild src/main.ts -> dist/game.js
npm run stage        # game.html + styles.css + game.js + GLB -> site/
```

`site/` 是可部署产物，不提交。游戏挂在总站 `/lowpoly-game/games/sheep-sheep/`，运行时资源全部使用相对路径。

## 素材来源

- 16 种图案：Canvas 2D 代码绘制（`src/icons.ts`），无外部贴图或字体。
- 小羊模型：`assets/models/src/sheep.forma` 用全局 `sculta` 导出 GLB 后提交；加载失败时回退到代码生成的方块小羊。
- 牌堆、小岛、树木、粒子：Three.js 基础几何程序生成（`src/scene.ts`）。
- 音效：WebAudio 振荡器实时合成（`src/audio.ts`），首次用户手势后才初始化。

## 调试

`window.__sheep` 暴露 `mode`、`view`、`board`、`solution`、`tray`、`parking`、`save`、`level`，以及 `start(level)`、`pick(id)`、`tool(kind)`、`viewMode(mode)`、`finish(win)`。

## 部署

本目录是子模块。推送顺序：本仓库 commit + push → 总站 `git add games/sheep-sheep` bump gitlink → push `main` → 等 `Deploy game hub` 成功。
