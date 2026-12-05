# 羊了个羊 3D

低多边形立体三消小游戏，挂在 [lowpoly-game](https://github.com/Fzcpp/lowpoly-game) 游戏厅里。

**非官方、非商业的练习作品**：与原《羊了个羊》及其开发者无关，未使用原作美术、音频、关卡数据或代码。所有图案、模型、音效均在本仓库内原创生成。

## 玩法

在一座立体小岛上，点击**没有被上层砖块压住**的图案，把它送进下方七格卡槽。卡槽里集齐三张相同图案就会自动消除；把砖块全部清空即通关，七格塞满且没有三连则失败。

- 四个地形关卡：新手草原 → 迷雾森林 → 熔岩山谷 → 冰封雪原，层数与图案种类逐关增加。
- 每关棋盘按“合法取砖顺序”反向生成，三张一组分配图案，保证照顺序玩一定能通关。
- 道具：提示（高亮安全砖块）、撤回（把卡槽最后一张放回）、洗牌（重排剩余图案）。次数每关有限。
- 键盘：`1` 提示、`2` 撤回、`3` 洗牌、`Esc` 暂停。
- 解锁进度与每关最佳步数保存在浏览器 `localStorage`（`sheep-sheep-save-v1`）。

## 构建

Node 20+：

```powershell
npm install
npm run build        # esbuild src/main.ts -> dist/game.js
npm run stage        # 只把 game.html / styles.css / game.js / GLB 复制进 site/
```

`site/` 是可部署产物，不提交。游戏挂在总站 `/lowpoly-game/games/sheep-sheep/`，所有运行时资源使用相对路径。

## 素材来源

- 砖块图案：Canvas 2D 代码绘制（`src/icons.ts`），没有外部贴图或字体。
- 小羊模型：`assets/models/src/sheep.forma`，用全局 `forma` 导出 GLB 后提交；运行时加载失败会回退到代码生成的方块小羊。
- 小岛、树木、岩石与粒子：Three.js 基础几何程序生成（`src/scene.ts`）。
- 音效：WebAudio 振荡器实时合成（`src/audio.ts`），首次用户手势后才初始化，不自动播放。

## 调试

浏览器控制台可用 `window.__sheep`：`mode`、`board`、`tray`、`save`、`level`，以及 `start(level)`、`pick(tileId)`、`tool(kind)`、`finish(win)`。

## 部署

本目录是子模块。推送顺序：本仓库 commit + push → 总站 `git add games/sheep-sheep` bump gitlink → push `main` → 等 `Deploy game hub` 成功。
