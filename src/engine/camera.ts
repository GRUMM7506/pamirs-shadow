import { VIEW_H, VIEW_W } from '../config';
import { crispZoom, HD } from '../gfx/hd';
import { clamp } from './math';
import type { Rng } from './rng';

/** Мёртвая зона по горизонтали и отставание на бегу: на столько камера не доезжает до упреждения. */
const LOOK_SLACK = 25;

/** Камера с мёртвой зоной, упреждением, ограничением по краям комнаты и тряской. */
export class Camera {
  x = 0;
  y = 0;
  px = 0;
  py = 0;
  boundsW = VIEW_W;
  boundsH = VIEW_H;
  // Only the world zooms. UI coordinates stay in the full logical frame.
  zoom = 1;
  viewW = VIEW_W;
  viewH = VIEW_H;
  private frameW = 0;
  private frameH = 0;
  private frameS = 0;
  look = 0;
  shakeT = 0;
  shakeMag = 0;
  shakeEnabled = true;
  ox = 0;
  oy = 0;
  /** Смещение «посмотреть вниз/вверх». */
  peek = 0;
  // Visual room-edge allowance. By default the camera stays strictly inside
  // room bounds; Expedition can opt in at a visible, open seam.
  private seamX = 0;
  private seamY = 0;

  setSeamMargin(x: number, y: number): void {
    this.seamX = x;
    this.seamY = y;
  }

  private get wide(): boolean { return this.boundsW >= this.viewW; }
  private get tall(): boolean { return this.boundsH >= this.viewH; }
  get extendsView(): boolean { return (this.wide && this.seamX !== 0) || (this.tall && this.seamY !== 0); }
  get minX(): number { return this.wide ? Math.min(0, this.seamX) : (this.boundsW - this.viewW) / 2; }
  get minY(): number { return this.tall ? Math.min(0, this.seamY) : (this.boundsH - this.viewH) / 2; }
  get maxX(): number { return this.wide ? this.boundsW - this.viewW + Math.max(0, this.seamX) : this.minX; }
  get maxY(): number { return this.tall ? this.boundsH - this.viewH + Math.max(0, this.seamY) : this.minY; }
  /** Постоянный сдвиг кадра вниз (герой выше центра): на таче низ экрана занят кнопками. Подходит плавно. */
  bias = 0;
  private biasNow = 0;
  /** Принудительная точка (для боссов/сцен). */
  lock: { x: number; y: number } | null = null;

  setBounds(w: number, h: number): void {
    this.setSeamMargin(0, 0);
    this.boundsW = w;
    this.boundsH = h;
    this.frameW = 0;
    this.fit();
  }

  /** Keep the current centre on resize, including while paused or taking a photo. */
  fit(): void {
    if (this.frameW === VIEW_W && this.frameH === VIEW_H && this.frameS === HD.s) return;
    const cx = this.x + this.viewW / 2, cy = this.y + this.viewH / 2;
    this.frameW = VIEW_W;
    this.frameH = VIEW_H;
    this.frameS = HD.s;
    this.zoom = crispZoom(Math.max(1, VIEW_W / this.boundsW, VIEW_H / this.boundsH));
    this.viewW = Math.min(this.boundsW, VIEW_W / this.zoom);
    this.viewH = Math.min(this.boundsH, VIEW_H / this.zoom);
    this.px = this.x = this.clampX(cx - this.viewW / 2);
    this.py = this.y = this.clampY(cy - this.viewH / 2);
  }

  /** look — упреждение, с которым герой уже бежит (проход между комнатами): камера сразу там, куда бы доехала. */
  snap(tx: number, ty: number, look = 0): void {
    this.fit();
    this.x = this.clampX(tx + Math.sign(look) * Math.max(0, Math.abs(look) - LOOK_SLACK) - this.viewW / 2);
    this.biasNow = this.bias;
    this.y = this.clampY(ty - this.viewH / 2 + this.bias);
    this.px = this.x;
    this.py = this.y;
    this.look = look;
  }

  private clampX(x: number): number {
    return clamp(x, this.minX, this.maxX);
  }
  private clampY(y: number): number {
    return clamp(y, this.minY, this.maxY);
  }

  update(tx: number, ty: number, facing: number, vx: number, rng: Rng): void {
    this.fit();
    this.px = this.x;
    this.py = this.y;
    if (this.lock) {
      this.x += (this.clampX(this.lock.x - this.viewW / 2) - this.x) * 0.08;
      this.y += (this.clampY(this.lock.y - this.viewH / 2) - this.y) * 0.08;
    } else {
      const lookTarget = Math.abs(vx) > 0.5 ? facing * 40 : this.look;
      this.look += (lookTarget - this.look) * 0.04;
      const fx = tx + this.look;
      this.biasNow += (this.bias - this.biasNow) * 0.05;
      const fy = ty - 10 + this.peek + this.biasNow;
      const cx = this.x + this.viewW / 2;
      const cy = this.y + this.viewH / 2;
      const dzx = 16;
      const dzy = 24;
      let nx = this.x;
      let ny = this.y;
      if (fx > cx + dzx) nx += (fx - (cx + dzx)) * 0.18;
      else if (fx < cx - dzx) nx += (fx - (cx - dzx)) * 0.18;
      if (fy > cy + dzy) ny += (fy - (cy + dzy)) * 0.2;
      else if (fy < cy - dzy) ny += (fy - (cy - dzy)) * 0.14;
      this.x = this.clampX(nx);
      this.y = this.clampY(ny);
    }
    if (this.shakeT > 0 && this.shakeEnabled) {
      this.shakeT--;
      const m = this.shakeMag * Math.min(1, this.shakeT / 10);
      this.ox = (rng.next() * 2 - 1) * m;
      this.oy = (rng.next() * 2 - 1) * m;
    } else {
      this.ox = 0;
      this.oy = 0;
    }
  }

  shake(mag: number, frames: number): void {
    if (mag >= this.shakeMag || this.shakeT <= 0) {
      this.shakeMag = mag;
      this.shakeT = Math.max(this.shakeT, frames);
    }
  }

  /** Интерполированная позиция для рендера (дробная: рендер сам привязывает её к сетке экрана). */
  rx(alpha: number): number {
    return this.clampX(this.px + (this.x - this.px) * alpha + this.ox);
  }
  ry(alpha: number): number {
    return this.clampY(this.py + (this.y - this.py) * alpha + this.oy);
  }
}
