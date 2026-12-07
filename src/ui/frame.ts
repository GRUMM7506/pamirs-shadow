/** Единый пиксельный стиль интерфейса: рамки с орнаментом в духе сюзане. */
import { makeCanvas } from '../gfx/canvas';
import { drawText } from '../gfx/font';

export const UI = {
  bg: 'rgba(14,8,26,0.94)',
  gold: '#d8a84a',
  goldD: '#7a5222',
  red: '#b8283a',
  teal: '#3fe0d0',
  text: '#f4ecd8',
  dim: '#8a7aa8',
  sel: '#ffd46b',
};

const corner = makeCorner();
function makeCorner(): HTMLCanvasElement {
  const c = makeCanvas(9, 9);
  const g = c.getContext('2d')!;
  const px = (x: number, y: number, col: string): void => {
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  };
  // розетка
  const pat = ['..ggggg..', '.gRRRRRg.', 'gRRgggRRg', 'gRgTTTgRg', 'gRgTWTgRg', 'gRgTTTgRg', 'gRRgggRRg', '.gRRRRRg.', '..ggggg..'];
  const pal: Record<string, string> = { g: UI.gold, R: UI.red, T: '#2a5ac8', W: '#fff0c0' };
  pat.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && px(x, y, pal[ch]!)));
  return c;
}

export function drawFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, title?: string): void {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = UI.bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = UI.goldD;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = UI.gold;
  ctx.fillRect(x + 2, y + 2, w - 4, 1);
  ctx.fillRect(x + 2, y + h - 3, w - 4, 1);
  ctx.fillRect(x + 2, y + 2, 1, h - 4);
  ctx.fillRect(x + w - 3, y + 2, 1, h - 4);
  // орнамент «ромбики» по верхней и нижней кромке
  ctx.fillStyle = UI.red;
  for (let i = x + 12; i < x + w - 12; i += 6) {
    ctx.fillRect(i, y + 4, 2, 1);
    ctx.fillRect(i - 1, y + 5, 1, 1);
    ctx.fillRect(i + 2, y + 5, 1, 1);
    ctx.fillRect(i, y + h - 5, 2, 1);
  }
  ctx.drawImage(corner, x - 3, y - 3);
  ctx.drawImage(corner, x + w - 6, y - 3);
  ctx.drawImage(corner, x - 3, y + h - 6);
  ctx.drawImage(corner, x + w - 6, y + h - 6);
  if (title) {
    drawText(ctx, title, x + w / 2, y + 9, { align: 'center', color: UI.sel });
  }
}

/** Пункт меню с маркером выбора. */
export function drawItem(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, selected: boolean, disabled = false, align: 'left' | 'center' = 'left'): void {
  const color = disabled ? '#4a3e5a' : selected ? UI.sel : UI.text;
  if (selected) {
    const t = Date.now() / 150;
    const off = Math.round(Math.sin(t) * 1);
    const mx = align === 'center' ? x - 4 - textHalf(text) : x - 9;
    ctx.fillStyle = UI.teal;
    ctx.fillRect(mx + off, y + 3, 2, 5);
    ctx.fillRect(mx + 2 + off, y + 4, 1, 3);
    ctx.fillRect(mx + 3 + off, y + 5, 1, 1);
  }
  drawText(ctx, text, x, y, { color, align });
  const w = textWidth(text);
  const x0 = align === 'center' ? x - w / 2 : x;
  addTap({ x0: x0 - 10, x1: x0 + w, y0: y - 2, y1: y + 10, ax: x, ay: y, sel: selected });
}

import { textWidth } from '../gfx/font';
import { addTap } from './taps';
function textHalf(s: string): number {
  return textWidth(s) / 2 + 4;
}

/** Простая навигация по списку. Возвращает новый индекс. */
export function navigate(sel: number, n: number, up: boolean, down: boolean): number {
  if (up) return (sel - 1 + n) % n;
  if (down) return (sel + 1) % n;
  return sel;
}
