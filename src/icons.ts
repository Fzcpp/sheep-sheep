/** 原创卡牌图案：Canvas 2D 绘制奶油牌面 + 16 种道具图标，无外部贴图/字体。 */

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

function line(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
}

function drawSymbol(ctx: CanvasRenderingContext2D, icon: string): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // 统一落地阴影，让图标像贴纸一样浮在牌面上。
  ctx.fillStyle = 'rgba(90,70,40,.10)';
  ellipse(ctx, 64, 102, 30, 8);

  switch (icon) {
    case 'hay': {
      ctx.fillStyle = '#caa14e';
      roundRect(ctx, 26, 48, 76, 52, 10); ctx.fill();
      const g = ctx.createLinearGradient(0, 40, 0, 96);
      g.addColorStop(0, '#f3d387'); g.addColorStop(1, '#ddb15c');
      ctx.fillStyle = g;
      roundRect(ctx, 30, 40, 68, 50, 9); ctx.fill();
      line(ctx, [[38, 56], [90, 56]], '#b9883a', 3.5);
      line(ctx, [[38, 74], [90, 74]], '#b9883a', 3.5);
      line(ctx, [[48, 42], [44, 88]], '#e9c877', 3);
      line(ctx, [[76, 42], [72, 88]], '#e9c877', 3);
      ctx.fillStyle = '#8f6a2f';
      roundRect(ctx, 52, 32, 24, 10, 4); ctx.fill();
      break;
    }
    case 'fork': {
      ctx.fillStyle = '#93a6af';
      roundRect(ctx, 58, 56, 12, 50, 5); ctx.fill();
      ctx.fillStyle = '#cdd9dd';
      roundRect(ctx, 59, 58, 5, 44, 2); ctx.fill();
      for (const x of [44, 64, 84]) line(ctx, [[x, 56], [x, 28]], '#b6c6cc', 8);
      ctx.strokeStyle = '#b6c6cc'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(44, 56); ctx.quadraticCurveTo(64, 44, 84, 56); ctx.stroke();
      line(ctx, [[44, 30], [44, 40]], '#e6eef1', 3);
      break;
    }
    case 'scissors': {
      ctx.strokeStyle = '#e35d5d'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(44, 86, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(84, 86, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd9d9';
      ellipse(ctx, 44, 86, 5, 5); ellipse(ctx, 84, 86, 5, 5);
      line(ctx, [[52, 76], [96, 30]], '#aebfc6', 9);
      line(ctx, [[76, 76], [32, 30]], '#c7d5da', 9);
      line(ctx, [[56, 72], [88, 40]], '#eef4f6', 3);
      break;
    }
    case 'brush': {
      ctx.fillStyle = '#4f8fd0';
      roundRect(ctx, 50, 24, 28, 56, 9); ctx.fill();
      ctx.fillStyle = '#7db6e8';
      roundRect(ctx, 54, 28, 9, 46, 4); ctx.fill();
      ctx.fillStyle = '#3b6da3';
      roundRect(ctx, 40, 76, 48, 16, 5); ctx.fill();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#f0d8a8' : '#e6c893';
        roundRect(ctx, 42 + i * 8, 90, 6, 18, 2); ctx.fill();
      }
      break;
    }
    case 'stump': {
      ctx.fillStyle = '#7d5530';
      roundRect(ctx, 40, 76, 48, 24, 6); ctx.fill();
      ctx.fillStyle = '#a9784e';
      ellipse(ctx, 64, 70, 38, 26);
      ctx.fillStyle = '#c39a68';
      ellipse(ctx, 64, 66, 38, 25);
      ctx.strokeStyle = '#9a7044'; ctx.lineWidth = 3.5;
      for (const r of [25, 15]) { ctx.beginPath(); ctx.ellipse(64, 66, r, r * 0.66, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#8a5f36';
      ellipse(ctx, 64, 66, 6, 4);
      break;
    }
    case 'cabbage': {
      ctx.fillStyle = '#4fa84e';
      ellipse(ctx, 64, 76, 38, 28);
      ctx.fillStyle = '#74c96b';
      ellipse(ctx, 50, 66, 24, 27, -0.45);
      ellipse(ctx, 78, 66, 24, 27, 0.45);
      ctx.fillStyle = '#a9e79a';
      ellipse(ctx, 64, 60, 21, 23);
      line(ctx, [[64, 82], [64, 48]], '#4fa84e', 3);
      line(ctx, [[64, 64], [54, 56]], '#74c96b', 2.5);
      line(ctx, [[64, 64], [74, 56]], '#74c96b', 2.5);
      break;
    }
    case 'fire': {
      ctx.fillStyle = '#ef8b4a';
      ctx.beginPath();
      ctx.moveTo(64, 20);
      ctx.bezierCurveTo(102, 56, 96, 104, 64, 106);
      ctx.bezierCurveTo(32, 104, 26, 56, 64, 20);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffc65c';
      ctx.beginPath();
      ctx.moveTo(64, 50);
      ctx.bezierCurveTo(86, 72, 82, 100, 64, 102);
      ctx.bezierCurveTo(46, 100, 42, 72, 64, 50);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ellipse(ctx, 64, 86, 9, 13);
      break;
    }
    case 'yarn': {
      ctx.fillStyle = '#a983e8';
      ellipse(ctx, 64, 64, 37, 37);
      ctx.fillStyle = '#c3a4f2';
      ellipse(ctx, 54, 52, 14, 10, -0.5);
      ctx.strokeStyle = '#7d59bd'; ctx.lineWidth = 3.5;
      for (const rot of [-0.6, 0.2, 0.9]) {
        ctx.beginPath(); ctx.ellipse(64, 64, 37, 13, rot, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(64, 64, 13, 37, -0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#7d59bd'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(86, 84); ctx.quadraticCurveTo(108, 100, 94, 114); ctx.stroke();
      break;
    }
    case 'corn': {
      ctx.fillStyle = '#f3c94f';
      ellipse(ctx, 64, 58, 20, 38);
      for (let row = 0; row < 6; row++) for (let col = -1; col <= 1; col++) {
        ctx.fillStyle = (row + col) % 2 ? '#ffe08a' : '#f8d86a';
        ellipse(ctx, 64 + col * 11 + (row % 2) * 4, 28 + row * 12, 4.5, 5);
      }
      ctx.fillStyle = '#62b35e';
      ctx.beginPath(); ctx.moveTo(46, 66); ctx.quadraticCurveTo(28, 96, 40, 112);
      ctx.quadraticCurveTo(54, 94, 54, 68); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(82, 66); ctx.quadraticCurveTo(100, 96, 88, 112);
      ctx.quadraticCurveTo(74, 94, 74, 68); ctx.closePath(); ctx.fill();
      break;
    }
    case 'bucket': {
      ctx.fillStyle = '#4f9ccb';
      ctx.beginPath(); ctx.moveTo(36, 50); ctx.lineTo(92, 50); ctx.lineTo(84, 104); ctx.lineTo(44, 104); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8fcbe8';
      ctx.beginPath(); ctx.moveTo(42, 56); ctx.lineTo(86, 56); ctx.lineTo(80, 98); ctx.lineTo(48, 98); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3b7fa5'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(64, 50, 28, Math.PI, 0); ctx.stroke();
      line(ctx, [[38, 74], [90, 74]], '#3b7fa5', 4);
      ctx.fillStyle = '#d6f0ff';
      ellipse(ctx, 56, 66, 5, 12, 0.1);
      break;
    }
    case 'glove': {
      ctx.fillStyle = '#6f8fd6';
      ctx.beginPath();
      ctx.moveTo(44, 104); ctx.lineTo(40, 62);
      ctx.quadraticCurveTo(38, 48, 48, 48); ctx.quadraticCurveTo(56, 48, 56, 62);
      ctx.lineTo(56, 40); ctx.quadraticCurveTo(56, 28, 64, 28);
      ctx.quadraticCurveTo(72, 28, 72, 40); ctx.lineTo(72, 58);
      ctx.lineTo(80, 52); ctx.quadraticCurveTo(92, 46, 92, 60);
      ctx.quadraticCurveTo(92, 72, 84, 80); ctx.lineTo(84, 104);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9bb6ea';
      roundRect(ctx, 44, 90, 40, 12, 5); ctx.fill();
      line(ctx, [[50, 66], [50, 82]], '#9bb6ea', 3);
      break;
    }
    case 'grass': {
      ctx.fillStyle = '#6fbf58';
      ctx.beginPath(); ctx.moveTo(30, 106); ctx.quadraticCurveTo(28, 66, 46, 32);
      ctx.quadraticCurveTo(54, 70, 48, 106); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8fd36a';
      ctx.beginPath(); ctx.moveTo(46, 106); ctx.quadraticCurveTo(56, 54, 70, 20);
      ctx.quadraticCurveTo(84, 62, 72, 106); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6fbf58';
      ctx.beginPath(); ctx.moveTo(70, 106); ctx.quadraticCurveTo(88, 72, 102, 44);
      ctx.quadraticCurveTo(104, 84, 96, 106); ctx.closePath(); ctx.fill();
      break;
    }
    case 'carrot': {
      const g = ctx.createLinearGradient(40, 44, 80, 108);
      g.addColorStop(0, '#f8ab5e'); g.addColorStop(1, '#e8823a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(40, 44); ctx.lineTo(88, 44); ctx.lineTo(64, 108); ctx.closePath(); ctx.fill();
      line(ctx, [[52, 58], [58, 66]], '#d97f32', 4);
      line(ctx, [[74, 72], [68, 82]], '#d97f32', 4);
      ctx.strokeStyle = '#62b35e'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(64, 46); ctx.lineTo(48, 22); ctx.moveTo(64, 46); ctx.lineTo(66, 18);
      ctx.moveTo(64, 46); ctx.lineTo(84, 24); ctx.stroke();
      break;
    }
    case 'bell': {
      const g = ctx.createLinearGradient(0, 26, 0, 92);
      g.addColorStop(0, '#f6d271'); g.addColorStop(1, '#dda234');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(64, 26);
      ctx.bezierCurveTo(40, 34, 38, 68, 28, 86);
      ctx.quadraticCurveTo(64, 100, 100, 86);
      ctx.bezierCurveTo(90, 68, 88, 34, 64, 26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff0c4';
      ellipse(ctx, 64, 90, 9, 7);
      ctx.fillStyle = '#c99428';
      ellipse(ctx, 64, 26, 8, 5);
      line(ctx, [[46, 46], [42, 66]], '#fff0c4', 4);
      break;
    }
    case 'wool': {
      ctx.fillStyle = '#ece4d5';
      ellipse(ctx, 52, 56, 22, 20);
      ellipse(ctx, 78, 54, 22, 21);
      ellipse(ctx, 40, 78, 20, 18);
      ellipse(ctx, 90, 78, 20, 18);
      ellipse(ctx, 64, 84, 28, 20);
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, 56, 56, 11, 9);
      ellipse(ctx, 78, 74, 13, 9);
      ellipse(ctx, 48, 82, 8, 6);
      break;
    }
    case 'bottle': {
      ctx.fillStyle = '#f6ece2';
      roundRect(ctx, 46, 44, 36, 62, 12); ctx.fill();
      ctx.fillStyle = '#ffe2e9';
      roundRect(ctx, 50, 68, 28, 34, 8); ctx.fill();
      ctx.fillStyle = '#e8a8b8';
      roundRect(ctx, 54, 28, 20, 18, 5); ctx.fill();
      ctx.fillStyle = '#f7c9d4';
      roundRect(ctx, 56, 18, 16, 12, 5); ctx.fill();
      line(ctx, [[52, 82], [76, 82]], '#d8a0ad', 3);
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 52, 50, 6, 14, 3); ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = '#e8b545';
      ellipse(ctx, 64, 64, 28, 28);
    }
  }
}

const cache = new Map<number, HTMLCanvasElement>();

/** 128×128 奶油色圆角牌面，按图案类型缓存；四周透明，叠在 3D 牌座上。 */
export function createIconCanvas(typeIndex: number, size = 128): HTMLCanvasElement {
  const key = typeIndex * 1024 + size;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const type = TILE_TYPES[typeIndex % TILE_TYPES.length];
  const pad = size * 0.03;
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#fffef9');
  grad.addColorStop(1, '#f2e6cf');
  roundRect(ctx, pad, pad, size - pad * 2, size - pad * 2, size * 0.17);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = hexColor(type.color);
  ctx.lineWidth = Math.max(4, size * 0.055);
  ctx.stroke();
  roundRect(ctx, pad * 2.4, pad * 2.4, size - pad * 4.8, size - pad * 4.8, size * 0.13);
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = Math.max(1.5, size * 0.015);
  ctx.stroke();

  ctx.save();
  ctx.scale(size / 128, size / 128);
  drawSymbol(ctx, type.icon);
  ctx.restore();
  cache.set(key, canvas);
  return canvas;
}

export function iconDataUrl(typeIndex: number, size = 96): string {
  return createIconCanvas(typeIndex, size).toDataURL('image/png');
}
