/** 本地存档：解锁进度、每关最佳步数与设置。 */

const KEY = 'sheep-sheep-save-v1';

export interface SaveData {
  unlocked: number;
  best: Record<string, number>;
  sound: boolean;
  tutorialSeen: boolean;
  wins: number;
}

function defaults(): SaveData {
  return { unlocked: 0, best: {}, sound: true, tutorialSeen: false, wins: 0 };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const data = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlocked: Number.isFinite(data.unlocked) ? Math.max(0, Math.min(3, data.unlocked!)) : 0,
      best: data.best && typeof data.best === 'object' ? data.best : {},
      sound: data.sound !== false,
      tutorialSeen: Boolean(data.tutorialSeen),
      wins: Number.isFinite(data.wins) ? Math.max(0, data.wins!) : 0,
    };
  } catch {
    return defaults();
  }
}

export function writeSave(save: SaveData): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 隐私模式下忽略 */ }
}
