/** 原创建案：用 Canvas 2D 绘制 16 种图案，无外部贴图/字体依赖。 */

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

function drawSymbol(ctx: CanvasRenderingContext2D, icon: string, accent: string): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (icon) {
    case 'hay': {
      ctx.fillStyle = '#d9a94e';
      roundRect(ctx, 24, 46, 80, 54, 10); ctx.fill();
      ctx.fillStyle = '#edc76f';
      roundRect(ctx, 28, 40, 72, 50, 10); ctx.fill();
      ctx.strokeStyle = '#a9762e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(34, 58); ctx.lineTo(94, 58); ctx.moveTo(34, 76); ctx.lineTo(94, 76); ctx.stroke();
      ctx.fillStyle = '#8e6228';
      roundRect(ctx, 52, 34, 24, 8, 3); ctx.fill();
      break;
    }
    case 'fork': {
      ctx.strokeStyle = '#8d9ea7'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(64, 104); ctx.lineTo(64, 58); ctx.stroke();
      ctx.fillStyle = '#bcc9cf';
      roundRect(ctx, 58, 56, 12, 52, 5); ctx.fill();
      ctx.strokeStyle = '#dce6ea'; ctx.lineWidth = 8;
      for (const x of [42, 64, 86]) {
        ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, 26); ctx.stroke();
      }
      ctx.strokeStyle = '#bcc9cf'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(42, 54); ctx.quadraticCurveTo(64, 42, 86, 54); ctx.stroke();
      break;
    }
    case 'scissors': {
      ctx.strokeStyle = '#e35d5d'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(44, 88, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(84, 88, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#b8c6cd'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(52, 78); ctx.lineTo(98, 28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(76, 78); ctx.lineTo(30, 28); ctx.stroke();
      ctx.fillStyle = '#f2f7f8';
      ctx.beginPath(); ctx.moveTo(30, 28); ctx.lineTo(22, 20); ctx.lineTo(40, 38); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(98, 28); ctx.lineTo(106, 20); ctx.lineTo(88, 38); ctx.closePath(); ctx.fill();
      break;
    }
    case 'brush': {
      ctx.fillStyle = '#4f8fd0';
      roundRect(ctx, 50, 26, 28, 58, 8); ctx.fill();
      ctx.fillStyle = '#7db6e8';
      roundRect(ctx, 54, 30, 20, 48, 6); ctx.fill();
      ctx.fillStyle = '#3d6fa8';
      roundRect(ctx, 40, 78, 48, 16, 5); ctx.fill();
      ctx.fillStyle = '#f0d8a8';
      for (let i = 0; i < 6; i++) {
        roundRect(ctx, 42 + i * 8, 92, 6, 18, 2);
        ctx.fill();
      }
      break;
    }
    case 'stump': {
      ctx.fillStyle = '#8c6239';
      ellipse(ctx, 64, 72, 40, 30);
      ctx.fillStyle = '#b58855';
      ellipse(ctx, 64, 66, 40, 28);
      ctx.strokeStyle = '#8c6239'; ctx.lineWidth = 4;
      for (const r of [26, 16]) { ctx.beginPath(); ctx.ellipse(64, 66, r, r * 0.7, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#6f4b2b';
      roundRect(ctx, 44, 88, 40, 18, 6); ctx.fill();
      break;
    }
    case 'cabbage': {
      ctx.fillStyle = '#4fa84e';
      ellipse(ctx, 64, 78, 40, 30);
      ctx.fillStyle = '#74c96b';
      ellipse(ctx, 52, 66, 26, 28, -0.4);
      ellipse(ctx, 76, 66, 26, 28, 0.4);
      ctx.fillStyle = '#a5e395';
      ellipse(ctx, 64, 60, 22, 24);
      ctx.strokeStyle = '#4fa84e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(64, 84); ctx.lineTo(64, 50); ctx.stroke();
      break;
    }
    case 'fire': {
      ctx.fillStyle = '#ef8b4a';
      ctx.beginPath();
      ctx.moveTo(64, 22); ctx.bezierCurveTo(100, 56, 96, 104, 64, 106);
      ctx.bezierCurveTo(32, 104, 28, 56, 64, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(64, 52); ctx.bezierCurveTo(84, 72, 82, 98, 64, 100);
      ctx.bezierCurveTo(46, 98, 44, 72, 64, 52); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ellipse(ctx, 64, 86, 9, 12);
      break;
    }
    case 'yarn': {
      ctx.fillStyle = '#a983e8';
      ellipse(ctx, 64, 66, 38, 38);
      ctx.strokeStyle = '#7d59bd'; ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.ellipse(64, 66, 38, 14, i * 0.7, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(64, 66, 14, 38, -0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#7d59bd'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(88, 86); ctx.quadraticCurveTo(108, 100, 96, 114); ctx.stroke();
      break;
    }
    case 'corn': {
      ctx.fillStyle = '#f3c94f';
      ellipse(ctx, 64, 60, 20, 38);
      ctx.fillStyle = '#ffe08a';
      for (let row = 0; row < 5; row++) for (let col = -1; col <= 1; col++) {
        ellipse(ctx, 64 + col * 11 + (row % 2) * 4, 32 + row * 14, 4, 5);
      }
      ctx.fillStyle = '#62b35e';
      ctx.beginPath(); ctx.moveTo(44, 68); ctx.quadraticCurveTo(28, 96, 40, 112);
      ctx.quadraticCurveTo(52, 96, 52, 70); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(84, 68); ctx.quadraticCurveTo(100, 96, 88, 112);
      ctx.quadraticCurveTo(76, 96, 76, 70); ctx.closePath(); ctx.fill();
      break;
    }
    case 'bucket': {
      ctx.fillStyle = '#5aa9d6';
      ctx.beginPath(); ctx.moveTo(36, 50); ctx.lineTo(92, 50); ctx.lineTo(84, 104); ctx.lineTo(44, 104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8fcbe8';
      ctx.beginPath(); ctx.moveTo(42, 56); ctx.lineTo(86, 56); ctx.lineTo(80, 98); ctx.lineTo(48, 98); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3b7fa5'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(64, 50, 28, Math.PI, 0); ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(36, 72); ctx.lineTo(92, 72); ctx.stroke();
      break;
    }
    case 'glove': {
      ctx.fillStyle = '#6f8fd6';
      ctx.beginPath();
      ctx.moveTo(44, 106); ctx.lineTo(40, 62); ctx.quadraticCurveTo(38, 48, 48, 48);
      ctx.quadraticCurveTo(56, 48, 56, 62); ctx.lineTo(56, 40);
      ctx.quadraticCurveTo(56, 30, 64, 30); ctx.quadraticCurveTo(72, 30, 72, 40);
      ctx.lineTo(72, 58); ctx.lineTo(80, 52);
      ctx.quadraticCurveTo(92, 46, 92, 60); ctx.quadraticCurveTo(92, 72, 84, 80);
      ctx.lineTo(84, 106); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9bb6ea';
      roundRect(ctx, 44, 92, 40, 12, 5); ctx.fill();
      break;
    }
    case 'grass': {
      ctx.fillStyle = '#6fbf58';
      ctx.beginPath(); ctx.moveTo(30, 106); ctx.quadraticCurveTo(28, 68, 46, 34);
      ctx.quadraticCurveTo(52, 70, 48, 106); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8fd36a';
      ctx.beginPath(); ctx.moveTo(46, 106); ctx.quadraticCurveTo(56, 56, 70, 22);
      ctx.quadraticCurveTo(82, 62, 72, 106); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6fbf58';
      ctx.beginPath(); ctx.moveTo(70, 106); ctx.quadraticCurveTo(88, 72, 102, 46);
      ctx.quadraticCurveTo(104, 84, 96, 106); ctx.closePath(); ctx.fill();
      break;
    }
    case 'carrot': {
      ctx.fillStyle = '#f39b4d';
      ctx.beginPath(); ctx.moveTo(40, 44); ctx.lineTo(88, 44); ctx.lineTo(64, 108); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d97f32'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(52, 60); ctx.lineTo(56, 66); ctx.moveTo(74, 72); ctx.lineTo(70, 80); ctx.stroke();
      ctx.strokeStyle = '#62b35e'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(64, 46); ctx.lineTo(48, 22); ctx.moveTo(64, 46); ctx.lineTo(66, 18);
      ctx.moveTo(64, 46); ctx.lineTo(84, 24); ctx.stroke();
      break;
    }
    case 'bell': {
      ctx.fillStyle = '#e8b545';
      ctx.beginPath();
      ctx.moveTo(64, 26);
      ctx.bezierCurveTo(40, 34, 38, 68, 28, 86);
      ctx.quadraticCurveTo(64, 100, 100, 86);
      ctx.bezierCurveTo(90, 68, 88, 34, 64, 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff0c4';
      ellipse(ctx, 64, 90, 9, 7);
      ctx.fillStyle = '#c99428';
      ellipse(ctx, 64, 26, 8, 5);
      break;
    }
    case 'wool': {
      ctx.fillStyle = '#ece4d5';
      ellipse(ctx, 52, 58, 22, 20);
      ellipse(ctx, 78, 56, 22, 21);
      ellipse(ctx, 40, 78, 20, 18);
      ellipse(ctx, 90, 78, 20, 18);
      ellipse(ctx, 64, 84, 28, 20);
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, 58, 60, 10, 8);
      ellipse(ctx, 76, 76, 12, 8);
      break;
    }
    case 'bottle': {
      ctx.fillStyle = '#f4e7dc';
      roundRect(ctx, 47, 46, 34, 62, 12); ctx.fill();
      ctx.fillStyle = '#ffe2e9';
      roundRect(ctx, 50, 70, 28, 34, 8); ctx.fill();
      ctx.fillStyle = '#e8a8b8';
      roundRect(ctx, 54, 28, 20, 20, 5); ctx.fill();
      ctx.fillStyle = '#f7c9d4';
      roundRect(ctx, 56, 20, 16, 10, 4); ctx.fill();
      ctx.strokeStyle = '#d8a0ad'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(52, 82); ctx.lineTo(76, 82); ctx.stroke();
      break;
    }
    default: {
      ctx.fillStyle = accent;
      ellipse(ctx, 64, 64, 30, 30);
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
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, hexColor(type.accent));
  grad.addColorStop(0.62, hexColor(type.color));
  grad.addColorStop(1, hexColor(type.color));
  roundRect(ctx, 2, 2, size - 4, size - 4, size * 0.16);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.lineWidth = Math.max(3, size * 0.035);
  ctx.stroke();
  ctx.save();
  ctx.scale(size / 128, size / 128);
  drawSymbol(ctx, type.icon, hexColor(type.accent));
  ctx.restore();
  cache.set(key, canvas);
  return canvas;
}

export function iconDataUrl(typeIndex: number, size = 96): string {
  return createIconCanvas(typeIndex, size).toDataURL('image/png');
}
