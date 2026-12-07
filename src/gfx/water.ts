/**
 * Вода и лава. Толща запекается один раз на комнату (цвет густеет с глубиной), а в кадре
 * рисуются только живые части: волна на поверхности, блики, столбы света в глубине,
 * корка и жар у лавы.
 */
import { TILE, VIEW_H, VIEW_W } from '../config';
import { hash2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';
import { hexRgb, makeCanvas, mix, rgba } from './canvas';

interface Span {
  x0: number;
  x1: number;
  y: number;
  lava: boolean;
  /** Глубина под серединой пролёта (px). */
  depth: number;
}

export class Liquids {
  private body: HTMLCanvasElement | null = null;
  private spans: Span[] = [];
  private light: string;
  private foam: string;

  constructor(map: Tilemap, water: string) {
    this.light = mix(water, '#ffffff', 0.65);
    this.foam = mix(water, '#ffffff', 0.88);
    const { w, h, data } = map;
    if (!data.includes(T.WATER) && !data.includes(T.LAVA)) return;
    const W = map.pw;
    const H = map.ph;
    const cv = makeCanvas(W, H);
    const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(W, H);
    const d = img.data;
    const [wr, wg, wb] = hexRgb(water);
    const [dr, dg, db] = hexRgb(mix(water, '#020814', 0.72));
    for (let tx = 0; tx < w; tx++) {
      let surf = -1;
      let kind = 0;
      for (let ty = 0; ty < h; ty++) {
        const t = data[ty * w + tx]!;
        if (t !== T.WATER && t !== T.LAVA) {
          surf = -1;
          continue;
        }
        if (surf < 0 || t !== kind) {
          // столб начинается здесь; если сверху стена — поверхности нет (затопленный грот)
          surf = ty;
          kind = t;
        }
        for (let yy = 0; yy < TILE; yy++) {
          const y = ty * TILE + yy;
          const dep = y - surf * TILE;
          for (let xx = 0; xx < TILE; xx++) {
            const x = tx * TILE + xx;
            const o = (y * W + x) * 4;
            if (t === T.WATER) {
              const k = Math.min(1, dep / 150);
              d[o] = wr + (dr - wr) * k;
              d[o + 1] = wg + (dg - wg) * k;
              d[o + 2] = wb + (db - wb) * k;
              d[o + 3] = (0.4 + Math.min(0.42, dep / 190)) * 255;
            } else {
              // лава: раскалённая у поверхности, темнеет вглубь
              const k = Math.min(1, dep / 60);
              const n = hash2(x >> 1, y >> 1, 7) * 18;
              d[o] = 255 - k * 60;
              d[o + 1] = 150 - k * 90 + n;
              d[o + 2] = 40 - k * 30;
              d[o + 3] = 255;
            }
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    this.body = cv;
    // пролёты поверхности: подряд идущие тайлы, над которыми воздух
    for (let ty = 0; ty < h; ty++) {
      let start = -1;
      let lava = false;
      for (let tx = 0; tx <= w; tx++) {
        const t = tx < w ? data[ty * w + tx]! : T.SOLID;
        const above = ty > 0 && tx < w ? data[(ty - 1) * w + tx]! : T.SOLID;
        const isSurf = (t === T.WATER || t === T.LAVA) && above !== T.WATER && above !== T.LAVA && above !== T.SOLID && above !== T.BREAK && above !== T.ICE && above !== T.FAKE;
        if (isSurf && start >= 0 && (t === T.LAVA) !== lava) {
          this.pushSpan(map, start, tx, ty, lava);
          start = -1;
        }
        if (isSurf && start < 0) {
          start = tx;
          lava = t === T.LAVA;
        } else if (!isSurf && start >= 0) {
          this.pushSpan(map, start, tx, ty, lava);
          start = -1;
        }
      }
    }
  }

  private pushSpan(map: Tilemap, a: number, b: number, ty: number, lava: boolean): void {
    const mid = (a + b) >> 1;
    let depth = 0;
    for (let y = ty; y < map.h; y++) {
      const t = map.data[y * map.w + mid]!;
      if (t !== T.WATER && t !== T.LAVA) break;
      depth += TILE;
    }
    this.spans.push({ x0: a * TILE, x1: b * TILE, y: ty * TILE, lava, depth });
  }

  get empty(): boolean {
    return this.body === null;
  }

  /** Высота волны в точке (px, отрицательная — вверх). */
  private wave(x: number, t: number): number {
    return Math.sin(x * 0.075 + t * 0.045) * 1.1 + Math.sin(x * 0.19 - t * 0.07) * 0.55 + Math.sin(x * 0.031 + t * 0.021) * 0.8;
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, t: number): void {
    if (!this.body) return;
    const b = this.body;
    // толща
    const sx = Math.max(0, camX);
    const sy = Math.max(0, camY);
    const w = Math.min(b.width - sx, VIEW_W + 1 - (sx - camX));
    const h = Math.min(b.height - sy, VIEW_H + 1 - (sy - camY));
    if (w > 0 && h > 0) ctx.drawImage(b, sx, sy, w, h, sx - camX, sy - camY, w, h);
    for (const s of this.spans) {
      if (s.x1 < camX - 4 || s.x0 > camX + VIEW_W + 4 || s.y < camY - 60 || s.y > camY + VIEW_H + 8) continue;
      const x0 = Math.max(s.x0, camX - 2);
      const x1 = Math.min(s.x1, camX + VIEW_W + 2);
      const y0 = s.y - camY + 2.5;
      if (s.lava) {
        this.lavaSurface(ctx, s, x0, x1, y0, camX, t);
        continue;
      }
      // столбы света в глубине
      if (s.depth > 28) {
        ctx.globalCompositeOperation = 'lighter';
        const len = Math.min(s.depth - 6, 110);
        const n = Math.ceil((s.x1 - s.x0) / 46);
        for (let i = 0; i < n; i++) {
          const bx = s.x0 + (i + 0.5) * ((s.x1 - s.x0) / n) + Math.sin(t * 0.011 + i * 2.3) * 9;
          if (bx < camX - 40 || bx > camX + VIEW_W + 40) continue;
          const a = 0.05 + 0.04 * Math.sin(t * 0.023 + i * 1.7);
          const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
          g.addColorStop(0, rgba(this.light, a * 1.6));
          g.addColorStop(1, rgba(this.light, 0));
          ctx.fillStyle = g;
          const px = bx - camX;
          const ww = 5 + (i % 3) * 3;
          ctx.beginPath();
          ctx.moveTo(px - ww, y0);
          ctx.lineTo(px + ww, y0);
          ctx.lineTo(px + ww * 2.2 + len * 0.22, y0 + len);
          ctx.lineTo(px - ww * 1.4 + len * 0.22, y0 + len);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // светлая полоса под поверхностью и сама волна
      ctx.beginPath();
      ctx.moveTo(x0 - camX, y0 + 7);
      for (let x = x0; x <= x1; x += 2) ctx.lineTo(x - camX, y0 + this.wave(x, t));
      ctx.lineTo(x1 - camX, y0 + 7);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, y0 - 2, 0, y0 + 7);
      g.addColorStop(0, rgba(this.light, 0.55));
      g.addColorStop(1, rgba(this.light, 0));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 2) {
        const y = y0 + this.wave(x, t);
        if (x === x0) ctx.moveTo(x - camX, y);
        else ctx.lineTo(x - camX, y);
      }
      ctx.strokeStyle = rgba(this.foam, 0.9);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // блики: короткие штрихи, вспыхивают и гаснут
      ctx.fillStyle = '#ffffff';
      const c0 = Math.floor(x0 / 11);
      const c1 = Math.floor(x1 / 11);
      for (let c = c0; c <= c1; c++) {
        const ph = hash2(c, s.y, 3) * 6.28;
        const tw = Math.sin(t * 0.06 + ph);
        if (tw < 0.55) continue;
        const gx = c * 11 + hash2(c, s.y, 5) * 9;
        if (gx < s.x0 + 1 || gx > s.x1 - 4) continue;
        ctx.globalAlpha = (tw - 0.55) * 2;
        ctx.fillRect(gx - camX, y0 + this.wave(gx, t) + 1.5 + hash2(c, 1, 9) * 3, 2 + hash2(c, 2, 9) * 3, 0.6);
      }
      ctx.globalAlpha = 1;
    }
  }

  private lavaSurface(ctx: CanvasRenderingContext2D, s: Span, x0: number, x1: number, y0: number, camX: number, t: number): void {
    // тёмная корка плывёт пятнами
    ctx.fillStyle = 'rgba(90,20,8,0.75)';
    const c0 = Math.floor((x0 - 20) / 14);
    const c1 = Math.floor((x1 + 20) / 14);
    for (let c = c0; c <= c1; c++) {
      const drift = t * (0.04 + hash2(c, 2, 1) * 0.05);
      const cx = c * 14 + ((drift + hash2(c, 3, 1) * 14) % 14);
      if (cx < s.x0 + 3 || cx > s.x1 - 3) continue;
      const cy = y0 + 5 + hash2(c, 4, 1) * Math.max(0, Math.min(34, s.depth - 12));
      ctx.beginPath();
      ctx.ellipse(cx - camX, cy, 3 + hash2(c, 5, 1) * 4, 1 + hash2(c, 6, 1) * 1.4, 0, 0, 6.2832);
      ctx.fill();
    }
    // раскалённая кромка
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 2) {
      const y = y0 - 1 + Math.sin(x * 0.11 + t * 0.03) * 1.2 + Math.sin(x * 0.27 - t * 0.05) * 0.5;
      if (x === x0) ctx.moveTo(x - camX, y);
      else ctx.lineTo(x - camX, y);
    }
    ctx.strokeStyle = '#fff0a0';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,40,0.6)';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    // пузыри
    for (let c = c0; c <= c1; c++) {
      const per = 90 + Math.floor(hash2(c, 7, 1) * 120);
      const ph = (t + hash2(c, 8, 1) * per) % per;
      if (ph > 22) continue;
      const bx = c * 14 + hash2(c, 9, 1) * 12;
      if (bx < s.x0 + 2 || bx > s.x1 - 2) continue;
      const r = (ph / 22) * 3.2;
      ctx.strokeStyle = rgba('#ffe080', 1 - ph / 22);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(bx - camX, y0, r, Math.PI, 0);
      ctx.stroke();
    }
  }
}
