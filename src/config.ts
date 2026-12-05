/** 全局配置：图案、地形主题与关卡。全部为原创重绘数据。 */

export interface TileType {
  id: string;
  name: string;
  color: number;
  accent: number;
  icon: string;
}

/** 对应原作 16 种经典图案的原创重绘版本。 */
export const TILE_TYPES: TileType[] = [
  { id: 'hay', name: '草垛', color: 0xe0b45b, accent: 0xffedbd, icon: 'hay' },
  { id: 'fork', name: '叉子', color: 0xb8c6cd, accent: 0xeef5f7, icon: 'fork' },
  { id: 'scissors', name: '剪刀', color: 0xef6b6b, accent: 0xffd8d8, icon: 'scissors' },
  { id: 'brush', name: '刷子', color: 0x5f9de0, accent: 0xd9edff, icon: 'brush' },
  { id: 'stump', name: '木墩', color: 0xa9784e, accent: 0xe7c9a6, icon: 'stump' },
  { id: 'cabbage', name: '白菜', color: 0x74c96b, accent: 0xd9f5d0, icon: 'cabbage' },
  { id: 'fire', name: '火堆', color: 0xef8b4a, accent: 0xffe0b8, icon: 'fire' },
  { id: 'yarn', name: '毛线球', color: 0xa983e8, accent: 0xe7d9ff, icon: 'yarn' },
  { id: 'corn', name: '玉米', color: 0xf3c94f, accent: 0xfff1bd, icon: 'corn' },
  { id: 'bucket', name: '水桶', color: 0x5aa9d6, accent: 0xd6f0ff, icon: 'bucket' },
  { id: 'glove', name: '手套', color: 0x6f8fd6, accent: 0xdfe8ff, icon: 'glove' },
  { id: 'grass', name: '小草', color: 0x8fd36a, accent: 0xe4f8d7, icon: 'grass' },
  { id: 'carrot', name: '胡萝卜', color: 0xf39b4d, accent: 0xffe3c6, icon: 'carrot' },
  { id: 'bell', name: '铃铛', color: 0xe8b545, accent: 0xfff0c4, icon: 'bell' },
  { id: 'wool', name: '羊毛', color: 0xece4d5, accent: 0xffffff, icon: 'wool' },
  { id: 'bottle', name: '奶瓶', color: 0xe8a8b8, accent: 0xffe2e9, icon: 'bottle' },
];

export interface Theme {
  key: string;
  name: string;
  sky: number;
  fog: number;
  grass: number;
  grassDark: number;
  soil: number;
  path: number;
  tree: number;
  treeTrunk: number;
  rock: number;
  accent: string;
  accentSoft: string;
}

export const THEMES: Record<string, Theme> = {
  meadow: {
    key: 'meadow', name: '新手羊圈',
    sky: 0x9fdcf0, fog: 0xbfe9f2,
    grass: 0x8ed35c, grassDark: 0x5ea543, soil: 0x9a6f4c, path: 0xe4cf9a,
    tree: 0x4fae5e, treeTrunk: 0x8b623f, rock: 0xb7b3a4,
    accent: '#a6e15c', accentSoft: 'rgba(166,225,92,.18)',
  },
  forest: {
    key: 'forest', name: '迷雾森林',
    sky: 0x86c4b4, fog: 0xa9d4c2,
    grass: 0x5ba977, grassDark: 0x32765a, soil: 0x6f5b46, path: 0xcabf92,
    tree: 0x2f8f6b, treeTrunk: 0x6d5038, rock: 0x94a49a,
    accent: '#66dcae', accentSoft: 'rgba(102,220,174,.18)',
  },
  volcano: {
    key: 'volcano', name: '熔岩山谷',
    sky: 0xf0b28c, fog: 0xf2c5a4,
    grass: 0xb7754d, grassDark: 0x8a4c37, soil: 0x6b4636, path: 0xd7a06c,
    tree: 0x9c5a3c, treeTrunk: 0x5e3d2d, rock: 0x8c7a70,
    accent: '#ff9d5c', accentSoft: 'rgba(255,157,92,.18)',
  },
  snow: {
    key: 'snow', name: '冰封雪原',
    sky: 0xbcd9f2, fog: 0xd9ebf8,
    grass: 0xe6f2f8, grassDark: 0xb8d5e4, soil: 0x8fa9b8, path: 0xd7e8f2,
    tree: 0x6fae9a, treeTrunk: 0x7a8c96, rock: 0xc4d6e0,
    accent: '#8dd6ff', accentSoft: 'rgba(141,214,255,.18)',
  },
};

export interface LevelConfig {
  id: string;
  name: string;
  tagline: string;
  theme: Theme;
  cols: number;
  rows: number;
  layers: number;
  tileCount: number;
  sideCount: number;
  typeCount: number;
  seed: number;
  tools: { hint: number; undo: number; shuffle: number; eject: number };
  badge: string;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 'meadow', name: '第一关 · 新手羊圈', tagline: '先熟悉规则，三张一样就消掉。',
    theme: THEMES.meadow, cols: 5, rows: 5, layers: 3, tileCount: 36, sideCount: 3, typeCount: 6,
    seed: 20240611, tools: { hint: 2, undo: 1, shuffle: 1, eject: 1 }, badge: '热身',
  },
  {
    id: 'forest', name: '第二关 · 羊群地狱', tagline: '层层叠叠，卡槽只有七格。',
    theme: THEMES.forest, cols: 6, rows: 6, layers: 4, tileCount: 63, sideCount: 6, typeCount: 12,
    seed: 20240917, tools: { hint: 1, undo: 1, shuffle: 1, eject: 1 }, badge: '地狱',
  },
  {
    id: 'volcano', name: '第三关 · 层层深渊', tagline: '先拆中间的高塔，别被两侧盲盒拖住。',
    theme: THEMES.volcano, cols: 7, rows: 7, layers: 5, tileCount: 90, sideCount: 6, typeCount: 14,
    seed: 20241123, tools: { hint: 1, undo: 1, shuffle: 1, eject: 1 }, badge: '噩梦',
  },
  {
    id: 'snow', name: '第四关 · 终极羊群', tagline: '十六种图案，六层冰砖，祝你好运。',
    theme: THEMES.snow, cols: 7, rows: 7, layers: 6, tileCount: 117, sideCount: 6, typeCount: 16,
    seed: 20250214, tools: { hint: 1, undo: 1, shuffle: 1, eject: 1 }, badge: '传说',
  },
];

export const TRAY_SIZE = 7;
export const CELL = 1.05;
export const LAYER_HEIGHT = 0.3;
