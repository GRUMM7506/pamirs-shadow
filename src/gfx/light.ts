/** Слой света: тёмная пелена с «вырезанными» источниками + цветное свечение (дешёвый bloom). */
import { VIEW_H, VIEW_W } from '../config';
import { makeCanvas, rgba } from './canvas';

const SCALE = 2; // буфер в половинном разрешении — мягче и быстрее

export interface LightSrc {
  x: number;
  y: number;
  r: number;
  color: string;
  /** Яркость цветного свечения 0..1 (0 — только просвет в темноте). */
  glow: number;
  flicker?: number;
}

const cookies = new Map<number, HTMLCanvasElement>();
function cookie(r: number): HTMLCanvasElement {
  const q = Math.max(4, Math.round(r / 4) * 4);
  let c = cookies.get(q);
  if (c) return c;
  const s = Math.ceil(q / SCALE);
  c = makeCanvas(s * 2, s * 2);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s, s, 0, s, s, s);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s * 2, s * 2);
  cookies.set(q, c);
  return c;
}

const glows = new Map<string, HTMLCanvasElement>();
/** Цветной ореол (в полном разрешении, ступенчатый — в духе пиксель-арта). */
export function glowSprite(color: string, r: number): HTMLCanvasElement {
  const q = Math.max(4, Math.round(r / 4) * 4);
  const key = color + q;
  let c = glows.get(key);
  if (c) return c;
  c = makeCanvas(q * 2, q * 2);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(q, q, 0, q, q, q);
  g.addColorStop(0, rgba(color, 0.55));
  g.addColorStop(0.35, rgba(color, 0.22));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, q * 2, q * 2);
  glows.set(key, c);
  return c;
}

export class LightLayer {
  canvas = makeCanvas(VIEW_W / SCALE, VIEW_H / SCALE);
  ctx = this.canvas.getContext('2d')!;
  lights: LightSrc[] = [];
  private n = 0;
  /** Темнота 0..1 и её цвет. */
  darkness = 0;
  tint = '#05030a';

  begin(): void {
    this.n = 0;
  }

  add(x: number, y: number, r: number, color = '#ffffff', glow = 0, flicker = 0): void {
    let l = this.lights[this.n];
    if (!l) {
      l = { x: 0, y: 0, r: 0, color: '', glow: 0 };
      this.lights.push(l);
    }
    l.x = x;
    l.y = y;
    l.r = r;
    l.color = color;
    l.glow = glow;
    l.flicker = flicker;
    this.n++;
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, time: number): void {
    // цветное свечение
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.n; i++) {
      const l = this.lights[i]!;
      if (l.glow <= 0) continue;
      const sx = l.x - camX;
      const sy = l.y - camY;
      if (sx < -l.r || sy < -l.r || sx > VIEW_W + l.r || sy > VIEW_H + l.r) continue;
      const f = l.flicker ? 1 - l.flicker * (0.5 + 0.5 * Math.sin(time * 0.31 + l.x * 0.7) * Math.sin(time * 0.17 + l.y)) : 1;
      ctx.globalAlpha = Math.min(1, l.glow * f);
      const g = glowSprite(l.color, l.r);
      ctx.drawImage(g, Math.round(sx - g.width / 2), Math.round(sy - g.height / 2));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (this.darkness <= 0.01) return;

    const lc = this.ctx;
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, this.canvas.width, this.canvas.height);
    lc.fillStyle = rgba(this.tint, this.darkness);
    lc.fillRect(0, 0, this.canvas.width, this.canvas.height);
    lc.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < this.n; i++) {
      const l = this.lights[i]!;
      const sx = (l.x - camX) / SCALE;
      const sy = (l.y - camY) / SCALE;
      const rr = l.r / SCALE;
      if (sx < -rr || sy < -rr || sx > VIEW_W / SCALE + rr || sy > VIEW_H / SCALE + rr) continue;
      const f = l.flicker ? 1 - l.flicker * 0.5 * (1 + Math.sin(time * 0.23 + l.x)) * 0.5 : 1;
      const c = cookie(l.r * f);
      lc.drawImage(c, sx - c.width / 2, sy - c.height / 2);
    }
    lc.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas, 0, 0, VIEW_W, VIEW_H);
    ctx.imageSmoothingEnabled = false;
  }
}
