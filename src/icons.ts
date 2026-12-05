/** 原创建案：用 Canvas 2D 画图案，避免外部贴图/字体依赖。 */

import { TILE_TYPES } from './config';

export function hexColor(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number, points = 5): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSymbol(ctx: CanvasRenderingContext2D, icon: string, accent: string): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (icon) {
    case 'apple': {
      ctx.fillStyle = '#f2605a';
      ellipse(ctx, 53, 72, 25, 24);
      ellipse(ctx, 76, 72, 25, 24);
      ctx.fillStyle = '#ff8f80';
      ellipse(ctx, 54, 65, 9, 8);
      ctx.strokeStyle = '#8b5a3c';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(65, 50); ctx.lineTo(68, 36); ctx.stroke();
      ctx.fillStyle = '#62d28c';
      ellipse(ctx, 81, 39, 12, 7, -0.5);
      break;
    }
    case 'banana': {
      ctx.strokeStyle = '#f7c948';
      ctx.lineWidth = 23;
      ctx.beginPath(); ctx.arc(68, 56, 38, 0.25 * Math.PI, 1.05 * Math.PI); ctx.stroke();
      ctx.strokeStyle = '#fff2b0';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(68, 56, 38, 0.35 * Math.PI, 0.95 * Math.PI); ctx.stroke();
      ctx.fillStyle = '#8b623f';
      ellipse(ctx, 35, 68, 5, 4);
      break;
    }
    case 'grape': {
      ctx.fillStyle = '#a983e8';
      for (const [x, y] of [[64, 45], [48, 58], [80, 58], [40, 76], [64, 76], [88, 76], [52, 94], [76, 94]]) {
        ellipse(ctx, x, y, 14, 14);
      }
      ctx.fillStyle = '#62d28c';
      ellipse(ctx, 64, 28, 12, 7, -0.4);
      break;
    }
    case 'leaf': {
      ctx.fillStyle = '#62d28c';
      ellipse(ctx, 64, 64, 38, 22, -0.75);
      ctx.strokeStyle = '#2f8f5a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(38, 90); ctx.lineTo(92, 38); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(56, 72); ctx.lineTo(52, 52); ctx.moveTo(72, 56); ctx.lineTo(78, 42); ctx.stroke();
      break;
    }
    case 'cherry': {
      ctx.strokeStyle = '#7aa645';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(46, 88); ctx.quadraticCurveTo(54, 34, 66, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(84, 88); ctx.quadraticCurveTo(78, 38, 66, 30); ctx.stroke();
      ctx.fillStyle = '#ef6a8d';
      ellipse(ctx, 44, 88, 18, 18);
      ellipse(ctx, 86, 88, 18, 18);
      ctx.fillStyle = '#ffd9e4';
      ellipse(ctx, 39, 83, 5, 4);
      break;
    }
    case 'star': {
      ctx.fillStyle = '#5db9f2';
      star(ctx, 64, 66, 40, 18);
      ctx.fillStyle = '#daf0ff';
      star(ctx, 58, 59, 11, 5);
      break;
    }
    case 'carrot': {
      ctx.fillStyle = '#f59a4d';
      ctx.beginPath(); ctx.moveTo(40, 42); ctx.lineTo(88, 42); ctx.lineTo(64, 104); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e07d32';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(52, 58); ctx.lineTo(56, 62); ctx.moveTo(70, 72); ctx.lineTo(68, 78); ctx.stroke();
      ctx.strokeStyle = '#62d28c';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(64, 46); ctx.lineTo(50, 24); ctx.moveTo(64, 46); ctx.lineTo(66, 20); ctx.moveTo(64, 46); ctx.lineTo(82, 25); ctx.stroke();
      break;
    }
    case 'egg': {
      ctx.fillStyle = '#f2e7cf';
      ctx.beginPath();
      ctx.moveTo(64, 26);
      ctx.bezierCurveTo(94, 38, 98, 92, 64, 104);
      ctx.bezierCurveTo(30, 92, 34, 38, 64, 26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ellipse(ctx, 51, 56, 8, 12, -0.3);
      break;
    }
    case 'fish': {
      ctx.fillStyle = '#4fc9c2';
      ellipse(ctx, 60, 66, 32, 22);
      ctx.beginPath(); ctx.moveTo(86, 66); ctx.lineTo(110, 46); ctx.lineTo(108, 86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1d4f57';
      ellipse(ctx, 45, 60, 5, 5);
      ctx.strokeStyle = '#2f9d99';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(68, 68, 14, 0.2, 1.5); ctx.stroke();
      break;
    }
    case 'flower': {
      ctx.fillStyle = '#e878b5';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ellipse(ctx, 64 + Math.cos(a) * 24, 66 + Math.sin(a) * 24, 17, 17);
      }
      ctx.fillStyle = '#f7c948';
      ellipse(ctx, 64, 66, 15, 15);
      ctx.fillStyle = '#62d28c';
      ellipse(ctx, 64, 104, 10, 6);
      break;
    }
    case 'mushroom': {
      ctx.fillStyle = '#f2e7cf';
      roundRect(ctx, 54, 64, 20, 38, 8); ctx.fill();
      ctx.fillStyle = '#dd6b63';
      ctx.beginPath(); ctx.arc(64, 66, 38, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff5ec';
      ellipse(ctx, 50, 52, 7, 6); ellipse(ctx, 72, 44, 8, 7); ellipse(ctx, 85, 60, 5, 5);
      break;
    }
    case 'bell': {
      ctx.fillStyle = '#e8b545';
      ctx.beginPath();
      ctx.moveTo(64, 28);
      ctx.bezierCurveTo(42, 34, 38, 66, 30, 84);
      ctx.quadraticCurveTo(64, 96, 98, 84);
      ctx.bezierCurveTo(90, 66, 86, 34, 64, 28);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff0c4';
      ellipse(ctx, 64, 90, 9, 7);
      ctx.fillStyle = '#c99428';
      ellipse(ctx, 64, 28, 7, 5);
      break;
    }
    default: {
      ctx.fillStyle = accent;
      star(ctx, 64, 64, 34, 15);
    }
  }
}

const cache = new Map<number, HTMLCanvasElement>();

/** 128×128 的方块图案，按图案类型缓存。 */
export function createIconCanvas(typeIndex: number, size = 128): HTMLCanvasElement {
  const key = typeIndex * 1024 + size;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const type = TILE_TYPES[typeIndex % TILE_TYPES.length];
  const base = hexColor(type.color);
  const light = hexColor(type.accent);
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, light);
  grad.addColorStop(0.5, base);
  grad.addColorStop(1, base);
  roundRect(ctx, 2, 2, size - 4, size - 4, size * 0.18);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = Math.max(3, size * 0.035);
  ctx.stroke();
  ctx.save();
  ctx.scale(size / 128, size / 128);
  drawSymbol(ctx, type.icon, light);
  ctx.restore();
  cache.set(key, canvas);
  return canvas;
}

export function iconDataUrl(typeIndex: number, size = 96): string {
  return createIconCanvas(typeIndex, size).toDataURL('image/png');
}
