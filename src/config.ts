/** 全局配置：图案、地形主题与关卡。全部为原创数据。 */

export interface TileType {
  id: string;
  name: string;
  color: number;
  accent: number;
  icon: string;
}

export const TILE_TYPES: TileType[] = [
  { id: 'apple', name: '苹果', color: 0xf2605a, accent: 0xffe0d2, icon: 'apple' },
  { id: 'banana', name: '香蕉', color: 0xf7c948, accent: 0xfff4c9, icon: 'banana' },
  { id: 'grape', name: '葡萄', color: 0xa983e8, accent: 0xe9dcff, icon: 'grape' },
  { id: 'leaf', name: '叶子', color: 0x62d28c, accent: 0xdaf7e3, icon: 'leaf' },
  { id: 'cherry', name: '樱桃', color: 0xef6a8d, accent: 0xffd9e4, icon: 'cherry' },
  { id: 'star', name: '星星', color: 0x5db9f2, accent: 0xdaf0ff, icon: 'star' },
  { id: 'carrot', name: '胡萝卜', color: 0xf59a4d, accent: 0xffe6cb, icon: 'carrot' },
  { id: 'egg', name: '鸡蛋', color: 0xf2e7cf, accent: 0xffffff, icon: 'egg' },
  { id: 'fish', name: '小鱼', color: 0x4fc9c2, accent: 0xd6faf5, icon: 'fish' },
  { id: 'flower', name: '花朵', color: 0xe878b5, accent: 0xffdcee, icon: 'flower' },
  { id: 'mushroom', name: '蘑菇', color: 0xdd6b63, accent: 0xffdcd0, icon: 'mushroom' },
  { id: 'bell', name: '铃铛', color: 0xe8b545, accent: 0xfff0c4, icon: 'bell' },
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
    key: 'meadow', name: '新手草原',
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
  typeCount: number;
  seed: number;
  tools: { hint: number; undo: number; shuffle: number };
  badge: string;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 'meadow', name: '新手草原', tagline: '三张一样就消掉，先从这里热身。',
    theme: THEMES.meadow, cols: 5, rows: 5, layers: 3, tileCount: 36, typeCount: 4,
    seed: 20240611, tools: { hint: 3, undo: 2, shuffle: 1 }, badge: '简单',
  },
  {
    id: 'forest', name: '迷雾森林', tagline: '树影层层叠叠，看清楚再下手。',
    theme: THEMES.forest, cols: 6, rows: 6, layers: 4, tileCount: 63, typeCount: 6,
    seed: 20240917, tools: { hint: 3, undo: 2, shuffle: 2 }, badge: '普通',
  },
  {
    id: 'volcano', name: '熔岩山谷', tagline: '越往下越烫，卡槽只有七格。',
    theme: THEMES.volcano, cols: 7, rows: 7, layers: 5, tileCount: 90, typeCount: 8,
    seed: 20241123, tools: { hint: 2, undo: 2, shuffle: 2 }, badge: '困难',
  },
  {
    id: 'snow', name: '冰封雪原', tagline: '六层冰砖，传说中的羊群地狱。',
    theme: THEMES.snow, cols: 7, rows: 7, layers: 6, tileCount: 117, typeCount: 10,
    seed: 20250214, tools: { hint: 2, undo: 1, shuffle: 2 }, badge: '地狱',
  },
];

export const TRAY_SIZE = 7;
export const CELL = 1.05;
export const LAYER_HEIGHT = 0.24;
