/** Пул частиц без аллокаций в горячем цикле. */
import type { Rng } from '../engine/rng';

const N = 900;

export const PK = { SQUARE: 0, GLOW: 1, STREAK: 2, LEAF: 3, RAIN: 4, SNOW: 5 } as const;

export class Particles {
  x = new Float32Array(N);
  y = new Float32Array(N);
  vx = new Float32Array(N);
  vy = new Float32Array(N);
  life = new Float32Array(N);
  max = new Float32Array(N);
  grav = new Float32Array(N);
  drag = new Float32Array(N);
  size = new Uint8Array(N);
  kind = new Uint8Array(N);
  col = new Uint16Array(N);
  /** Учитывать столкновения с тайлами (для дождя/пыли — нет). */
  colors: string[] = [];
  private colorIdx = new Map<string, number>();
  count = 0;
  private next = 0;

  color(c: string): number {
    let i = this.colorIdx.get(c);
    if (i === undefined) {
      i = this.colors.length;
      this.colors.push(c);
      this.colorIdx.set(c, i);
    }
    return i;
  }

  spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    color: string,
    size = 1,
    grav = 0,
    kind: number = PK.SQUARE,
    drag = 0.98,
  ): void {
    // ищем свободный слот циклически
    let i = this.next;
    for (let k = 0; k < N; k++) {
      if (this.life[i]! <= 0) break;
      i = (i + 1) % N;
    }
    this.next = (i + 1) % N;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.life[i] = life;
    this.max[i] = life;
    this.grav[i] = grav;
    this.drag[i] = drag;
    this.size[i] = size;
    this.kind[i] = kind;
    this.col[i] = this.color(color);
  }

  burst(x: number, y: number, n: number, color: string, speed: number, rng: Rng, life = 24, grav = 0.1, size = 1, kind: number = PK.SQUARE): void {
    for (let k = 0; k < n; k++) {
      const a = rng.next() * Math.PI * 2;
      const s = speed * (0.3 + rng.next() * 0.7);
      this.spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.6 + rng.next() * 0.6), color, size, grav, kind);
    }
  }

  update(): void {
    let c = 0;
    for (let i = 0; i < N; i++) {
      if (this.life[i]! <= 0) continue;
      c++;
      this.life[i]!--;
      this.vy[i] = this.vy[i]! + this.grav[i]!;
      this.vx[i] = this.vx[i]! * this.drag[i]!;
      this.vy[i] = this.vy[i]! * this.drag[i]!;
      this.x[i] = this.x[i]! + this.vx[i]!;
      this.y[i] = this.y[i]! + this.vy[i]!;
    }
    this.count = c;
  }

  clear(): void {
    this.life.fill(0);
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, additive: boolean): void {
    let lastCol = -1;
    for (let i = 0; i < N; i++) {
      if (this.life[i]! <= 0) continue;
      const k = this.kind[i]!;
      const isGlow = k === PK.GLOW;
      if (isGlow !== additive) continue;
      const ci = this.col[i]!;
      if (ci !== lastCol) {
        ctx.fillStyle = this.colors[ci]!;
        lastCol = ci;
      }
      const t = this.life[i]! / this.max[i]!;
      const px = Math.round(this.x[i]! - camX);
      const py = Math.round(this.y[i]! - camY);
      if (px < -8 || py < -8 || px > 490 || py > 280) continue;
      let s = this.size[i]!;
      if (k === PK.STREAK || k === PK.RAIN) {
        ctx.fillRect(px, py, 1, k === PK.RAIN ? 5 : 3);
        continue;
      }
      if (t < 0.4 && s > 1) s -= 1;
      if (isGlow) ctx.globalAlpha = Math.min(1, t * 1.5);
      ctx.fillRect(px, py, s, s);
    }
    if (additive) ctx.globalAlpha = 1;
  }
}
