import { VIEW_H, VIEW_W } from '../config';
import { clamp } from './math';
import type { Rng } from './rng';

/** Камера с мёртвой зоной, упреждением, ограничением по краям комнаты и тряской. */
export class Camera {
  x = 0;
  y = 0;
  px = 0;
  py = 0;
  boundsW = VIEW_W;
  boundsH = VIEW_H;
  look = 0;
  shakeT = 0;
  shakeMag = 0;
  shakeEnabled = true;
  ox = 0;
  oy = 0;
  /** Смещение «посмотреть вниз/вверх». */
  peek = 0;
  /** Постоянный сдвиг кадра вниз (герой выше центра): на таче низ экрана занят кнопками. Подходит плавно. */
  bias = 0;
  private biasNow = 0;
  /** Принудительная точка (для боссов/сцен). */
  lock: { x: number; y: number } | null = null;

  setBounds(w: number, h: number): void {
    this.boundsW = w;
    this.boundsH = h;
  }

  snap(tx: number, ty: number): void {
    this.x = this.clampX(tx - VIEW_W / 2);
    this.biasNow = this.bias;
    this.y = this.clampY(ty - VIEW_H / 2 + this.bias);
    this.px = this.x;
    this.py = this.y;
    this.look = 0;
  }

  private clampX(x: number): number {
    if (this.boundsW <= VIEW_W) return (this.boundsW - VIEW_W) / 2;
    return clamp(x, 0, this.boundsW - VIEW_W);
  }
  private clampY(y: number): number {
    if (this.boundsH <= VIEW_H) return (this.boundsH - VIEW_H) / 2;
    return clamp(y, 0, this.boundsH - VIEW_H);
  }

  update(tx: number, ty: number, facing: number, vx: number, rng: Rng): void {
    this.px = this.x;
    this.py = this.y;
    if (this.lock) {
      this.x += (this.clampX(this.lock.x - VIEW_W / 2) - this.x) * 0.08;
      this.y += (this.clampY(this.lock.y - VIEW_H / 2) - this.y) * 0.08;
    } else {
      const lookTarget = Math.abs(vx) > 0.5 ? facing * 40 : this.look;
      this.look += (lookTarget - this.look) * 0.04;
      const fx = tx + this.look;
      this.biasNow += (this.bias - this.biasNow) * 0.05;
      const fy = ty - 10 + this.peek + this.biasNow;
      const cx = this.x + VIEW_W / 2;
      const cy = this.y + VIEW_H / 2;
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
    return this.px + (this.x - this.px) * alpha + this.ox;
  }
  ry(alpha: number): number {
    return this.py + (this.y - this.py) * alpha + this.oy;
  }
}
