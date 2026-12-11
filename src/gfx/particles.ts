/** Пул частиц без аллокаций в горячем цикле. */
import type { Rng } from '../engine/rng';
import { makeCanvas, mix, rgba } from './canvas';
import { VIEW_H, VIEW_W } from '../config';
import { snap } from './hd';
import { graphics, type EffectLevel, type RenderGraphics } from './graphics';

const N = 900;

/** FLY — светлячок: бродит зигзагами и мигает. */
export const PK = { SQUARE: 0, GLOW: 1, STREAK: 2, LEAF: 3, RAIN: 4, SNOW: 5, FLY: 6 } as const;

export class Particles {
  /** 0 — искры/обломки; 1 — погода; 2 — обязательная подсказка (например, порыв ветра). */
  channel: 0 | 1 | 2 = 0;
  private channels = new Uint8Array(N);
  private samples = new Uint8Array(N);
  private emissions = new Uint32Array(3);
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
    channel: 0 | 1 | 2 = this.channel,
  ): void {
    const fx = graphics();
    const level = channel === 2 ? 2 : channel === 1 ? fx.weather : fx.particles;
    const sample = this.emissions[channel]! & 1;
    this.emissions[channel] = this.emissions[channel]! + 1;
    // Все аргументы и RNG в burst уже вычислены; качество не меняет игровую случайность.
    if (level === 0 || (level === 1 && sample !== 0)) return;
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
    this.channels[i] = channel;
    this.samples[i] = sample;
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
      const k = this.kind[i]!;
      if (k === PK.RAIN && this.life[i]! <= 0) {
        // капля разбилась: брызга отскакивает вверх
        this.kind[i] = PK.SQUARE;
        this.life[i] = this.max[i] = 6 + (i & 3);
        this.vx[i] = (i & 1 ? 0.5 : -0.5) * (1 + (i & 2) * 0.3);
        this.vy[i] = -0.8 - (i & 3) * 0.15;
        this.grav[i] = 0.13;
        this.size[i] = 1;
        continue;
      }
      if (k === PK.SNOW || k === PK.LEAF) {
        // снежинки и листья покачиваются
        this.vx[i] = this.vx[i]! + Math.sin((this.life[i]! + i * 37) * (k === PK.LEAF ? 0.09 : 0.045)) * (k === PK.LEAF ? 0.03 : 0.012);
        if (k === PK.LEAF) this.vy[i] = this.vy[i]! + Math.cos((this.life[i]! + i * 37) * 0.09) * 0.012;
      }
      if (k === PK.FLY) {
        // светлячок: плавные петли, скорость не разгоняется
        this.vx[i] = (this.vx[i]! + Math.sin((this.life[i]! + i * 37) * 0.05) * 0.02) * 0.985;
        this.vy[i] = (this.vy[i]! + Math.cos((this.life[i]! + i * 53) * 0.043) * 0.018) * 0.985;
      }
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

  /**
   * Отрисовка. additive=false — обломки, капли, снег; additive=true — светящиеся частицы
   * (мягкие ореолы, сложение). Координаты привязаны к сетке настоящих пикселей.
   */
  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, additive: boolean): void {
    const fx = graphics();
    let lastCol = -1;
    ctx.imageSmoothingEnabled = true;
    if (additive) ctx.globalCompositeOperation = 'lighter';
    else this.renderRain(ctx, camX, camY, fx);
    for (let i = 0; i < N; i++) {
      if (this.life[i]! <= 0) continue;
      if (!this.visible(i, fx)) continue;
      const k = this.kind[i]!;
      const isGlow = k === PK.GLOW || k === PK.FLY;
      if (isGlow !== additive || k === PK.RAIN) continue;
      const px = snap(this.x[i]! - camX);
      const py = snap(this.y[i]! - camY);
      // кадр бывает шире и выше 480×270 (телефон 21:9, планшет 4:3) — отсекаем по настоящему размеру
      if (px < -12 || py < -12 || px > VIEW_W + 12 || py > VIEW_H + 12) continue;
      const ci = this.col[i]!;
      const t = this.life[i]! / this.max[i]!;
      let s = this.size[i]!;
      if (isGlow) {
        // яркое ядро + ореол; гаснет и сжимается
        let fade = Math.min(1, t * 1.6);
        let r = (s * 2.4 + 1.5) * (0.55 + 0.45 * t);
        if (k === PK.FLY) {
          // мигает: долгое свечение, короткая темнота; к концу жизни гаснет
          const b = Math.sin((this.life[i]! + i * 29) * 0.07);
          fade = Math.min(1, t * 4, (1 - t) * 8) * (b > -0.3 ? 0.35 + 0.65 * Math.min(1, (b + 0.3) * 2) : 0.08);
          r = s * 2.6 + 2;
        }
        ctx.globalAlpha = fade;
        ctx.drawImage(dot(this.colors[ci]!), px - r, py - r, r * 2, r * 2);
        continue;
      }
      if (k === PK.SNOW) {
        // ближние хлопья крупные и размытые, дальние — точки
        const r = s === 3 ? 2.6 : s === 2 ? 1.5 : 1;
        ctx.globalAlpha = Math.min(1, t * 4) * (s === 3 ? 0.5 : 0.9);
        ctx.drawImage(flake(), px - r, py - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
        continue;
      }
      if (ci !== lastCol) {
        ctx.fillStyle = this.colors[ci]!;
        ctx.strokeStyle = this.colors[ci]!;
        lastCol = ci;
      }
      if (k === PK.STREAK) {
        const vx = this.vx[i]!;
        const vy = this.vy[i]!;
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - vx * 1.6, py - vy * 1.6 - (vx === 0 && vy === 0 ? 3 : 0));
        ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      if (k === PK.LEAF) {
        // лист кувыркается: то плашмя, то ребром
        const ph = ((this.life[i]! + i * 13) >> 3) & 3;
        ctx.globalAlpha = Math.min(1, t * 5);
        if (ph === 0) ctx.fillRect(px, py, 2.5, 1);
        else if (ph === 1) ctx.fillRect(px, py, 2, 1.5);
        else if (ph === 2) ctx.fillRect(px + 0.5, py - 0.5, 1, 2.5);
        else ctx.fillRect(px, py, 1.5, 2);
        ctx.globalAlpha = 1;
        continue;
      }
      if (t < 0.4 && s > 1) s -= 1;
      if (t < 0.25) ctx.globalAlpha = t * 4;
      ctx.fillRect(px, py, s, s);
      if (t < 0.25) ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
  }

  /** Настройка действует сразу и на частицы, созданные до открытия меню. */
  private visible(i: number, fx: Readonly<RenderGraphics>): boolean {
    const channel = this.channels[i];
    const level: EffectLevel = channel === 2 ? 2 : channel === 1 ? fx.weather : fx.particles;
    return level === 2 || (level === 1 && this.samples[i] === 0);
  }

  /** Дождь — двумя общими контурами (дальний и ближний план): один stroke на план, а не на каплю. */
  private renderRain(ctx: CanvasRenderingContext2D, camX: number, camY: number, fx: Readonly<RenderGraphics>): void {
    for (let plane = 1; plane <= 2; plane++) {
      let any = false;
      for (let i = 0; i < N; i++) {
        if (this.life[i]! <= 0 || this.kind[i] !== PK.RAIN || this.size[i] !== plane) continue;
        if (!this.visible(i, fx)) continue;
        const px = this.x[i]! - camX;
        const py = this.y[i]! - camY;
        if (px < -12 || py < -12 || px > VIEW_W + 12 || py > VIEW_H + 20) continue;
        if (!any) {
          any = true;
          ctx.beginPath();
          ctx.strokeStyle = this.colors[this.col[i]!]!;
        }
        const len = plane === 2 ? 1.5 : 1;
        ctx.moveTo(px, py);
        ctx.lineTo(px - this.vx[i]! * len, py - this.vy[i]! * len);
      }
      if (any) {
        ctx.globalAlpha = plane === 2 ? 0.5 : 0.42;
        ctx.lineWidth = plane === 2 ? 0.8 : 0.5;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}

let flakeSprite: HTMLCanvasElement | null = null;
/** Мягкая снежинка. */
function flake(): HTMLCanvasElement {
  if (flakeSprite) return flakeSprite;
  const c = (flakeSprite = makeCanvas(24, 24));
  const g2 = c.getContext('2d')!;
  const g = g2.createRadialGradient(12, 12, 0, 12, 12, 12);
  g.addColorStop(0, 'rgba(244,248,255,1)');
  g.addColorStop(0.45, 'rgba(240,246,255,0.85)');
  g.addColorStop(1, 'rgba(240,246,255,0)');
  g2.fillStyle = g;
  g2.fillRect(0, 0, 24, 24);
  return c;
}

const dots = new Map<string, HTMLCanvasElement>();
/** Мягкая светящаяся точка: белое ядро, цветной ореол. */
function dot(color: string): HTMLCanvasElement {
  let c = dots.get(color);
  if (c) return c;
  c = makeCanvas(32, 32);
  const g2 = c.getContext('2d')!;
  const g = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, rgba(mix(color, '#ffffff', 0.7), 1));
  g.addColorStop(0.16, rgba(mix(color, '#ffffff', 0.3), 0.85));
  g.addColorStop(0.4, rgba(color, 0.32));
  g.addColorStop(1, rgba(color, 0));
  g2.fillStyle = g;
  g2.fillRect(0, 0, 32, 32);
  dots.set(color, c);
  return c;
}
