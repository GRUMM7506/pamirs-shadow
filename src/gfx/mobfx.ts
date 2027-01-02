/**
 * Эффекты врагов: брызги при ударе, распад при гибели (по материалу вида), знак телеграфа.
 * Только картинка: частицы берут косметический генератор p.vrng, игровой p.rng не трогается.
 */
import type { Play } from '../game/play';
import { hash2 } from '../engine/rng';
import { makeCanvas, mix, rgba } from './canvas';
import { snap } from './hd';
import { PK } from './particles';

/** Ореолы врагов: один мягкий спрайт на цвет, растягивается под радиус (без строковых ключей в кадре). */
const GLOW = new Map<string, HTMLCanvasElement>();
const GS = 64;
function glowSprite(color: string): HTMLCanvasElement {
  let c = GLOW.get(color);
  if (c) return c;
  c = makeCanvas(GS, GS);
  const g = c.getContext('2d')!;
  const h = GS / 2;
  const gr = g.createRadialGradient(h, h, 0, h, h, h);
  gr.addColorStop(0, rgba(color, 0.6));
  gr.addColorStop(0.18, rgba(color, 0.34));
  gr.addColorStop(0.45, rgba(color, 0.13));
  gr.addColorStop(0.75, rgba(color, 0.035));
  gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr;
  g.fillRect(0, 0, GS, GS);
  GLOW.set(color, c);
  return c;
}

/**
 * Очередь ореолов прохода свечения: каждый враг кладёт свои, а Play рисует их одним
 * пакетом в режиме 'lighter' (flushHalos) — без переключения наложения на каждого врага.
 */
const HQ = 256;
const hqC: string[] = new Array<string>(HQ).fill('');
const hqF = new Float32Array(HQ * 4);
let hqN = 0;
export function halo(color: string, x: number, y: number, r: number, a: number): void {
  if (hqN >= HQ) return;
  hqC[hqN] = color;
  const i = hqN * 4;
  hqF[i] = x;
  hqF[i + 1] = y;
  hqF[i + 2] = r;
  hqF[i + 3] = a;
  hqN++;
}
export function flushHalos(ctx: CanvasRenderingContext2D): void {
  if (!hqN) return;
  ctx.globalCompositeOperation = 'lighter';
  for (let n = 0; n < hqN; n++) {
    const i = n * 4;
    ctx.globalAlpha = hqF[i + 3];
    mobGlow(ctx, hqC[n], hqF[i], hqF[i + 1], hqF[i + 2]);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  hqN = 0;
}

/** Забыть накопленные ореолы, не рисуя (фигуру рисовали только ради силуэта). */
export function dropHalos(): void {
  hqN = 0;
}

/** Ореол радиуса r (наложение и прозрачность задаёт вызывающий). */
export function mobGlow(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
}

/** Из чего сделан враг — так он и разлетается. */
export type MobStuff = 'shadow' | 'metal' | 'stone' | 'crystal' | 'ice' | 'water' | 'feather' | 'fur' | 'fire';

export interface MobFx {
  stuff: MobStuff;
  /** Тёмные брызги/осколки (обычные частицы). */
  dark: string;
  /** Светящиеся искры. */
  glow: string;
  /** Обломки: 2–3 цвета. */
  bits: string[];
  /** Струйки над тающим телом. */
  smoke: string;
}

const SHADOW: MobFx = { stuff: 'shadow', dark: '#1c122e', glow: '#ff3d8b', bits: ['#2a1a44', '#3b265c', '#523478'], smoke: '#a88cff' };

export const MOB_FX: Record<string, MobFx> = {
  crawler: SHADOW,
  bat: SHADOW,
  lurker: { ...SHADOW, glow: '#a88cff', smoke: '#8a6cff' },
  spitter: { ...SHADOW, glow: '#ffb02a', smoke: '#ffb05a' },
  shield: { ...SHADOW, glow: '#ffb02a', bits: ['#2a1a44', '#8a5426', '#e0a85a'] },
  knight: { ...SHADOW, glow: '#ff6a3a', bits: ['#2a1a44', '#4c1426', '#c8b89a'], smoke: '#ff8a6a' },
  wisp: { ...SHADOW, glow: '#5ef0e0', smoke: '#5ef0e0' },
  drone: { stuff: 'metal', dark: '#1f2233', glow: '#3fe0d0', bits: ['#30344a', '#6a7290', '#ff3d8b'], smoke: '#3fe0d0' },
  guardian: { stuff: 'metal', dark: '#3a200e', glow: '#3fe0d0', bits: ['#8a5426', '#e0a85a', '#3f8a70'], smoke: '#ffd27a' },
  turret: { stuff: 'fire', dark: '#3a200e', glow: '#ff8a2a', bits: ['#8a5426', '#e0a85a', '#ff6a2a'], smoke: '#ff8a2a' },
  hopper: { stuff: 'stone', dark: '#2e2a2c', glow: '#c8f070', bits: ['#3a3134', '#6e5e5c', '#8e7c76'], smoke: '#c8f070' },
  crab: { stuff: 'stone', dark: '#0c2226', glow: '#3fd0c0', bits: ['#14363a', '#2e6c6e', '#6ab4a8'], smoke: '#7ff0e8' },
  cbug: { stuff: 'crystal', dark: '#0a2230', glow: '#7ff0e0', bits: ['#1aa094', '#7ff0e0', '#9af8ec'], smoke: '#7ff0e0' },
  golem: { stuff: 'ice', dark: '#22405e', glow: '#5ef0e0', bits: ['#5088aa', '#a8dcf0', '#e0f6ff'], smoke: '#9ae8ff' },
  fish: { stuff: 'water', dark: '#0e1e2c', glow: '#5ef0e0', bits: ['#16303e', '#345e72', '#9ae8ff'], smoke: '#5ef0e0' },
  jelly: { stuff: 'water', dark: '#146a80', glow: '#9ae8ff', bits: ['#2aa0b8', '#7ad8ec', '#b8f4ff'], smoke: '#9ae8ff' },
  eagle: { stuff: 'feather', dark: '#1e1220', glow: '#ffd06a', bits: ['#2c1a2e', '#3e2640', '#d09a38'], smoke: '#ffd8a8' },
  wolf: { stuff: 'fur', dark: '#1c122e', glow: '#9ad8ff', bits: ['#2a1a44', '#6a7ca0', '#e0ecff'], smoke: '#9ad8ff' },
  gnat: { stuff: 'fire', dark: '#1c122e', glow: '#ffcf5a', bits: ['#ffcf5a', '#ffb02a', '#3b265c'], smoke: '#ffcf5a' },
  sweeper: { stuff: 'metal', dark: '#3a1a10', glow: '#ffb05a', bits: ['#8a4424', '#408068', '#7e88a0'], smoke: '#c8b8a0' },
  rockmaw: { stuff: 'stone', dark: '#30292b', glow: '#c8f070', bits: ['#4a4042', '#8e7e78', '#74a846'], smoke: '#c8f070' },
  heron: { stuff: 'feather', dark: '#0e1c2a', glow: '#7ff0e8', bits: ['#183046', '#3e7088', '#e0f8f6'], smoke: '#7ff0e8' },
  scorpion: { stuff: 'stone', dark: '#341c12', glow: '#ff8a4a', bits: ['#7c4a2a', '#b8ac98', '#fbf4e4'], smoke: '#fff0c8' },
  elephant: { stuff: 'stone', dark: '#4c2616', glow: '#7ff0e0', bits: ['#743e24', '#c48250', '#3c2c8c'], smoke: '#ffc070' },
  digger: { stuff: 'crystal', dark: '#1e1430', glow: '#b89cff', bits: ['#4a386c', '#7c5ce0', '#b4a0ff'], smoke: '#b89cff' },
  frame: { ...SHADOW, glow: '#5ef0e0', bits: ['#182238', '#c0d4d8', '#ff3d8b'], smoke: '#5ef0e0' },
  varan: { stuff: 'fur', dark: '#262a12', glow: '#ffcf3a', bits: ['#40461c', '#8e9644', '#d2be70'], smoke: '#e8d870' },
  wildman: { stuff: 'fur', dark: '#34425c', glow: '#5ec8ff', bits: ['#8298b6', '#e0eefa', '#46607e'], smoke: '#9ad8ff' },
  hollow: { stuff: 'metal', dark: '#1e1a26', glow: '#ff8a4a', bits: ['#58505c', '#bcb0ae', '#a42a28'], smoke: '#ff8a4a' },
};

/** Ядро вспышки при гибели: цвет искр, притушенный наполовину — после bloom он не выгорает в белое. */
const CORE = new Map<MobFx, string>();
export function coreOf(fx: MobFx): string {
  let c = CORE.get(fx);
  if (!c) {
    c = mix(fx.glow, fx.dark, 0.5);
    CORE.set(fx, c);
  }
  return c;
}

/** Брызги от удара: в сторону удара, по материалу. */
export function mobHit(p: Play, fx: MobFx, x: number, y: number, dir: number, heavy: boolean): void {
  const v = p.vrng;
  const n = heavy ? 7 : 4;
  const d = dir || (v.chance(0.5) ? 1 : -1);
  for (let i = 0; i < n; i++) {
    const c = fx.bits[i % fx.bits.length]!;
    const vx = d * v.range(0.6, 2.4) + v.range(-0.5, 0.5);
    const vy = v.range(-2.2, -0.3);
    switch (fx.stuff) {
      case 'metal':
        p.parts.spawn(x, y, vx * 1.6, vy * 1.4, 10 + v.int(0, 8), i % 2 ? '#fff3c4' : '#ffd46b', 1, 0.16, PK.STREAK, 0.94);
        break;
      case 'feather':
      case 'fur':
        p.parts.spawn(x + v.range(-3, 3), y + v.range(-3, 3), vx * 0.6, vy * 0.5, 40 + v.int(0, 20), c, 2, 0.03, PK.LEAF, 0.95);
        break;
      case 'water':
        p.parts.spawn(x, y, vx, vy, 16 + v.int(0, 8), fx.glow, 1, 0.12, PK.GLOW, 0.96);
        break;
      default:
        p.parts.spawn(x, y, vx, vy, 18 + v.int(0, 10), c, i % 3 === 0 ? 2 : 1, 0.14, PK.SQUARE, 0.95);
    }
  }
  if (fx.stuff === 'shadow' || fx.stuff === 'crystal' || fx.stuff === 'ice') for (let i = 0; i < 2; i++) p.parts.spawn(x, y, d * v.range(0.4, 1.4), v.range(-1.2, -0.2), 14, fx.glow, 1, 0.04, PK.GLOW, 0.95);
}

/** Распад при гибели — сверх общих брызг Enemy.die. */
export function mobDeath(p: Play, fx: MobFx, cx: number, cy: number, w: number, h: number, dir: number): void {
  const v = p.vrng;
  const big = Math.max(1, Math.min(2.2, (w * h) / 140));
  const N = Math.round(10 * big);
  switch (fx.stuff) {
    case 'shadow':
      // клубы тени поднимаются и тают, между ними — искры цвета глаз
      for (let i = 0; i < N; i++)
        p.parts.spawn(cx + v.range(-w / 2, w / 2), cy + v.range(-h / 2, h / 2), v.range(-0.4, 0.4) + dir * 0.3, v.range(-1, -0.2), 30 + v.int(0, 20), fx.bits[i % fx.bits.length]!, 2, -0.015, PK.SQUARE, 0.93);
      for (let i = 0; i < 6; i++) p.parts.spawn(cx + v.range(-w / 3, w / 3), cy, v.range(-0.6, 0.6), v.range(-1.6, -0.5), 34 + i * 3, fx.glow, 1, -0.01, PK.GLOW, 0.96);
      break;
    case 'metal':
    case 'fire':
      for (let i = 0; i < N; i++) p.parts.spawn(cx, cy, v.range(-2.4, 2.4), v.range(-3.4, -0.8), 26 + v.int(0, 16), fx.bits[i % fx.bits.length]!, i % 3 ? 1 : 2, 0.2, PK.SQUARE, 0.97);
      for (let i = 0; i < 8; i++) p.parts.spawn(cx, cy, v.range(-3, 3), v.range(-3.6, -0.4), 12 + v.int(0, 10), i % 2 ? '#ffc870' : '#e08a2a', 1, 0.18, PK.STREAK, 0.94);
      for (let i = 0; i < 5; i++) p.parts.spawn(cx + v.range(-4, 4), cy - 2, v.range(-0.3, 0.3), v.range(-0.9, -0.3), 40, '#d8d0c8', 2, -0.01, PK.SQUARE, 0.95);
      p.parts.spawn(cx, cy, 0, -0.2, 14, coreOf(fx), 2, 0, PK.GLOW, 0.9);
      break;
    case 'stone':
      for (let i = 0; i < N; i++) p.parts.spawn(cx + v.range(-w / 3, w / 3), cy, v.range(-2, 2), v.range(-3, -0.6), 28 + v.int(0, 14), fx.bits[i % fx.bits.length]!, i % 3 ? 1 : 2, 0.22, PK.SQUARE, 0.97);
      for (let i = 0; i < 5; i++) p.parts.spawn(cx + v.range(-w / 2, w / 2), cy + h / 2 - 1, v.range(-0.7, 0.7), v.range(-0.5, -0.1), 34, '#8a8078', 2, -0.005, PK.SQUARE, 0.94);
      for (let i = 0; i < 3; i++) p.parts.spawn(cx, cy, v.range(-1, 1), v.range(-1.5, -0.4), 22, fx.glow, 1, 0.02, PK.GLOW, 0.95);
      break;
    case 'crystal':
      for (let i = 0; i < N; i++) p.parts.spawn(cx, cy - 2, v.range(-2.2, 2.2), v.range(-3.2, -0.8), 26 + v.int(0, 16), fx.bits[i % fx.bits.length]!, 1, 0.16, i % 3 === 0 ? PK.GLOW : PK.SQUARE, 0.97);
      break;
    case 'ice':
      for (let i = 0; i < N; i++) p.parts.spawn(cx + v.range(-w / 3, w / 3), cy + v.range(-h / 3, h / 3), v.range(-2.6, 2.6), v.range(-3.6, -0.6), 30 + v.int(0, 18), fx.bits[i % fx.bits.length]!, i % 3 ? 2 : 1, 0.2, PK.SQUARE, 0.97);
      for (let i = 0; i < 10; i++) p.parts.spawn(cx + v.range(-w / 2, w / 2), cy + v.range(-h / 2, h / 2), v.range(-0.5, 0.5), v.range(-0.8, 0), 60, '#ffffff', i % 3 === 0 ? 3 : 2, 0.01, PK.SNOW, 0.98);
      break;
    case 'water':
      for (let i = 0; i < N; i++) p.parts.spawn(cx, cy, v.range(-1.8, 1.8), v.range(-2.4, 0.4), 22 + v.int(0, 14), fx.bits[i % fx.bits.length]!, 1, 0.04, i % 2 ? PK.GLOW : PK.SQUARE, 0.95);
      break;
    case 'feather':
      for (let i = 0; i < N; i++) p.parts.spawn(cx + v.range(-w / 2, w / 2), cy + v.range(-3, 3), v.range(-1.2, 1.2), v.range(-1.8, -0.2), 60 + v.int(0, 30), fx.bits[i % fx.bits.length]!, 2, 0.025, PK.LEAF, 0.96);
      break;
    case 'fur':
      for (let i = 0; i < N; i++)
        p.parts.spawn(cx + v.range(-w / 2, w / 2), cy + v.range(-h / 2, h / 2), v.range(-0.4, 0.4) + dir * 0.3, v.range(-1, -0.2), 30 + v.int(0, 20), '#2a1a44', 2, -0.015, PK.SQUARE, 0.93);
      for (let i = 0; i < 7; i++) p.parts.spawn(cx + v.range(-w / 2, w / 2), cy - 2, v.range(-1, 1), v.range(-1.4, -0.2), 50, fx.bits[2]!, 2, 0.02, PK.LEAF, 0.96);
      break;
  }
}

const tells = new Map<string, string[]>();
/** Цвет глаз, раскаляющийся к удару (4 ступени — без новых строк каждый кадр). */
export function mixTell(c: string, t: number): string {
  let a = tells.get(c);
  if (!a) {
    a = [c, mix(c, '#ff3d8b', 0.35), mix(c, '#ff7ab0', 0.6), mix(c, '#ffffff', 0.55)];
    tells.set(c, a);
  }
  return a[Math.min(3, Math.floor(t * 4))]!;
}

/**
 * Знак «сейчас ударит»: светящийся «!» над головой. Мигает, как и раньше (игроки к нему привыкли),
 * но теперь светится поверх темноты и к удару раскаляется добела.
 */
export function mobTell(ctx: CanvasRenderingContext2D, x: number, top: number, windup: number, t: number): void {
  const on = windup % 10 < 5;
  const X = snap(x) - 1;
  const Y = snap(top) - 7;
  halo('#ff3d8b', X + 1, Y + 3, 6 + t * 3, on ? 0.55 + t * 0.4 : 0.25);
  ctx.globalAlpha = on ? 1 : 0.45;
  ctx.fillStyle = '#3a0618';
  ctx.fillRect(X - 1, Y - 1, 4, 6);
  ctx.fillRect(X - 1, Y + 4, 4, 3);
  ctx.fillStyle = t > 0.66 && on ? '#ffe0ee' : '#ff3d8b';
  ctx.fillRect(X, Y, 2, 4);
  ctx.fillRect(X, Y + 5, 2, 1);
  ctx.globalAlpha = 1;
}

/**
 * Снаряд врага: сгусток с хвостом (обычный), осколок кристалла, ледышка, огонь. Тело — до света,
 * яркое ядро — в проходе свечения (shotCore), чтобы снаряд не терялся в темноте.
 */
export function drawShot(ctx: CanvasRenderingContext2D, x: number, y: number, vx: number, vy: number, color: string, life: number, friendly: boolean): void {
  const sp = Math.hypot(vx, vy) || 1;
  const ux = vx / sp;
  const uy = vy / sp;
  const kind = friendly ? 0 : color === '#7ff0e0' ? 1 : color === '#9ad8ff' ? 2 : color === '#ff6a2a' ? 3 : 0;
  // хвост
  ctx.fillStyle = color;
  for (let i = 3; i >= 1; i--) {
    ctx.globalAlpha = 0.42 - i * 0.1;
    ctx.beginPath();
    ctx.arc(x - ux * i * 2.6, y - uy * i * 2.6, 2.4 - i * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (kind === 1 || kind === 2) {
    // осколок вдоль полёта (кристалл крутится)
    const a = kind === 1 ? life * 0.35 : Math.atan2(uy, ux);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const L = kind === 1 ? 3.2 : 4;
    const W = kind === 1 ? 1.8 : 1.5;
    ctx.fillStyle = kind === 1 ? '#2a1a5a' : '#16283e';
    ctx.beginPath();
    ctx.moveTo(x + c * (L + 1), y + s * (L + 1));
    ctx.lineTo(x - s * (W + 1), y + c * (W + 1));
    ctx.lineTo(x - c * (L + 1), y - s * (L + 1));
    ctx.lineTo(x + s * (W + 1), y - c * (W + 1));
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + c * L, y + s * L);
    ctx.lineTo(x - s * W, y + c * W);
    ctx.lineTo(x - c * L, y - s * L);
    ctx.lineTo(x + s * W, y - c * W);
    ctx.fill();
    return;
  }
  const pulse = 0.25 * Math.sin(life * 0.5);
  ctx.fillStyle = kind === 3 ? '#5a1a08' : friendly ? '#5a4a1a' : '#2a0a1a';
  ctx.beginPath();
  ctx.arc(x, y, 3.3 + pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 2.5 + pulse, 0, Math.PI * 2);
  ctx.fill();
}

/** Ядро снаряда поверх темноты. */
export function shotCore(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, life: number): void {
  halo(color, x, y, 7 + Math.sin(life * 0.5), 0.6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

/** Разряд медузы: рваные дуги по кольцу радиуса r (кадр t задаёт излом). */
export function drawZap(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number, a: number): void {
  const step = Math.floor(t / 2);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * 0.5;
  mobGlow(ctx, '#5ef0e0', cx, cy, r * 1.25);
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalAlpha = a * (pass ? 0.9 : 0.55);
    ctx.strokeStyle = pass ? '#e8ffff' : '#5ef0e0';
    ctx.lineWidth = pass ? 0.6 : 1.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2 + hash2(i, step, 7) * 0.8;
      for (let k = 0; k <= 4; k++) {
        const an = a0 + k * 0.16;
        const rr = r + (hash2(i * 5 + k, step, 3) - 0.5) * 6;
        const x = cx + Math.cos(an) * rr;
        const y = cy + Math.sin(an) * rr;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }
  // искры от ядра к кольцу
  ctx.globalAlpha = a * 0.7;
  ctx.strokeStyle = '#9ae8ff';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const an = hash2(i, step, 11) * Math.PI * 2;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(an + 0.3) * r * 0.5, cy + Math.sin(an + 0.3) * r * 0.5);
    ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Пламя чаши: три языка, к выстрелу — выше и белее. */
export function drawFlame(ctx: CanvasRenderingContext2D, x: number, y: number, hot: number, t: number): void {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5 + hot * 0.3;
  mobGlow(ctx, '#ff6a2a', x, y - 3, 12 + hot * 8);
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass ? (hot > 0.5 ? '#fff4c8' : '#ffd46b') : '#ff6a2a';
    ctx.globalAlpha = pass ? 0.9 : 0.75;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const bx = x + (k - 1) * 4;
      const h = (5 + hot * 7 + (k === 1 ? 3 : 0)) * (0.8 + 0.2 * Math.sin(t * 0.31 + k * 2.1)) * (pass ? 0.55 : 1);
      const sw = Math.sin(t * 0.17 + k * 1.7) * 1.5;
      const w = pass ? 1.4 : 2.6;
      ctx.moveTo(bx - w, y);
      ctx.quadraticCurveTo(bx - w * 0.8, y - h * 0.55, bx + sw, y - h);
      ctx.quadraticCurveTo(bx + w * 0.8, y - h * 0.5, bx + w, y);
      ctx.closePath();
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** След клинка: полумесяц перед воином, k — 0..1 (гаснет). */
export function drawSlash(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, k: number, color: string): void {
  const a0 = dir > 0 ? -1.3 : Math.PI + 1.3;
  const a1 = dir > 0 ? 0.9 : Math.PI - 0.9;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = (1 - k) * 0.85;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 15, a0, a1, dir < 0);
  ctx.arc(x + dir * 3, y + 1, 11, a1, a0, dir > 0);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = (1 - k) * 0.9;
  ctx.strokeStyle = '#fff0e0';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(x, y, 14.5, a0 + (dir > 0 ? 0.4 : -0.4), a1, dir < 0);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Оглушён: звёздочки кружат над головой. */
export function drawDizzy(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, color = '#ffd27a'): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const an = t * 0.12 + (i * Math.PI * 2) / 3;
    const sx = snap(x + Math.cos(an) * 7);
    const sy = snap(y + Math.sin(an) * 2);
    const big = Math.sin(an) > 0;
    ctx.globalAlpha = big ? 1 : 0.55;
    ctx.fillRect(sx - 1, sy, 3, 1);
    ctx.fillRect(sx, sy - 1, 1, 3);
    if (big) {
      ctx.globalCompositeOperation = 'lighter';
      mobGlow(ctx, color, sx + 0.5, sy + 0.5, 3);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.globalAlpha = 1;
}

/** Полосы скорости за тараном. */
export function drawStreaks(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, dir: number, t: number, color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    const len = 6 + ((t * 3 + i * 5) % 7);
    const yy = snap(y + 2 + (i * (h - 4)) / 3);
    ctx.globalAlpha = 0.45 - i * 0.06;
    ctx.fillRect(dir > 0 ? x - len - 2 - (i % 2) * 3 : x + 2 + (i % 2) * 3, yy, len, 1);
  }
  ctx.globalAlpha = 1;
}
