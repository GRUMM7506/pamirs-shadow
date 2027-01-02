/**
 * Набор интерфейса «сюзане и неон»: панели (запекаются один раз на размер), таблички-заголовки,
 * разделители, выделение пункта с плавным ходом и звёздочкой, вкладки, полосы, подсказки клавиш.
 * frame.ts остаётся как был (им пользуются диалоги и сущности), здесь — всё новое.
 * Цвета не берутся из frame.ts: frame сам зовёт menuItem отсюда (иначе цикл импортов).
 */
import { phoneUI } from './phone-menu';
import { makeCanvas } from '../gfx/canvas';
import { drawText, textWidth } from '../gfx/font';
import { actionLabel, type Action, type Input } from '../engine/input';
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { fillFrame } from './viewframe';
import { addTap } from './taps';
import { DIM, drawIcon, type IconName } from './icons';

/** Палитра набора (в дополнение к UI). */
export const K = {
  ink: '#0b0614',
  panelTop: '#1d1236',
  panelBot: '#0c0717',
  gold: '#d8a84a',
  goldD: '#7a5222',
  goldL: '#ffe7a8',
  red: '#b8283a',
  teal: '#3fe0d0',
  pink: '#ff3d8b',
  text: '#f4ecd8',
  dim: '#8a7aa8',
  faint: '#4a3e5a',
  sel: '#ffd46b',
  coin: '#ffe9a8',
};

export type PanelStyle = 'royal' | 'glass';

export interface PanelOpts {
  /** Заголовок на табличке поверх верхней кромки. */
  title?: string;
  style?: PanelStyle;
  /** Цвет кромки у стеклянной панели. */
  accent?: string;
  /** Без тени под панелью. */
  flat?: boolean;
}

// ───────────── панели ─────────────

const panels = new Map<string, HTMLCanvasElement>();

function rosette(): HTMLCanvasElement {
  const c = makeCanvas(9, 9);
  const g = c.getContext('2d')!;
  const pat = ['..ggggg..', '.gRRRRRg.', 'gRRgggRRg', 'gRgTTTgRg', 'gRgTWTgRg', 'gRgTTTgRg', 'gRRgggRRg', '.gRRRRRg.', '..ggggg..'];
  const pal: Record<string, string> = { g: K.gold, R: K.red, T: '#2a5ac8', W: '#fff0c0' };
  pat.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = pal[ch]!;
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}
let rose: HTMLCanvasElement | null = null;

function bakeRoyal(w: number, h: number): HTMLCanvasElement {
  // запас по 3 px с каждой стороны — розетки выступают за кромку
  const c = makeCanvas(w + 6, h + 6);
  const g = c.getContext('2d')!;
  g.translate(3, 3);
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, K.panelTop);
  bg.addColorStop(1, K.panelBot);
  g.globalAlpha = 0.96;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 1;
  // узор-решётка: крошечные ромбы, едва заметные
  g.fillStyle = 'rgba(120,80,190,0.09)';
  for (let y = 10; y < h - 8; y += 10)
    for (let x = 10 + ((y / 10) % 2) * 5; x < w - 8; x += 10) {
      g.fillRect(x, y - 1, 1, 3);
      g.fillRect(x - 1, y, 3, 1);
    }
  // кромка: тёмная, золото в тени, золото, тень внутри
  const box = (i: number, col: string): void => {
    g.fillStyle = col;
    g.fillRect(i, i, w - i * 2, 1);
    g.fillRect(i, h - 1 - i, w - i * 2, 1);
    g.fillRect(i, i, 1, h - i * 2);
    g.fillRect(w - 1 - i, i, 1, h - i * 2);
  };
  box(0, K.goldD);
  box(1, '#1a0e08');
  box(2, K.gold);
  box(3, '#4a3018');
  // блик на верхней кромке
  g.fillStyle = K.goldL;
  g.fillRect(8, 2, Math.max(0, w - 16), 1);
  // ромбики сюзане вдоль верха и низа
  for (let i = 12; i < w - 12; i += 6) {
    g.fillStyle = K.red;
    g.fillRect(i, 5, 2, 1);
    g.fillRect(i - 1, 6, 1, 1);
    g.fillRect(i + 2, 6, 1, 1);
    g.fillRect(i, h - 6, 2, 1);
    g.fillRect(i - 1, h - 7, 1, 1);
    g.fillRect(i + 2, h - 7, 1, 1);
    g.fillStyle = K.goldD;
    g.fillRect(i + 3, 5, 1, 1);
    g.fillRect(i + 3, h - 6, 1, 1);
  }
  // самоцветы посреди боковых кромок
  if (h > 40)
    for (const x of [1, w - 4]) {
      const y = Math.floor(h / 2) - 2;
      g.fillStyle = K.gold;
      g.fillRect(x, y, 3, 5);
      g.fillStyle = K.teal;
      g.fillRect(x + 1, y + 1, 1, 3);
    }
  rose ??= rosette();
  g.drawImage(rose, -3, -3);
  g.drawImage(rose, w - 6, -3);
  g.drawImage(rose, -3, h - 6);
  g.drawImage(rose, w - 6, h - 6);
  return c;
}

function bakeGlass(w: number, h: number, accent: string): HTMLCanvasElement {
  const c = makeCanvas(w + 6, h + 6);
  const g = c.getContext('2d')!;
  g.translate(3, 3);
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, 'rgba(30,18,54,0.9)');
  bg.addColorStop(1, 'rgba(10,6,20,0.9)');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.45;
  g.fillStyle = accent;
  g.fillRect(0, 0, w, 1);
  g.fillRect(0, h - 1, w, 1);
  g.fillRect(0, 0, 1, h);
  g.fillRect(w - 1, 0, 1, h);
  g.globalAlpha = 0.12;
  g.fillRect(1, 1, w - 2, 1);
  g.globalAlpha = 1;
  // уголки-скобы
  const L = Math.min(6, Math.floor(Math.min(w, h) / 3));
  for (const [x, y, dx, dy] of [
    [-1, -1, 1, 1],
    [w, -1, -1, 1],
    [-1, h, 1, -1],
    [w, h, -1, -1],
  ] as const) {
    g.fillRect(dx > 0 ? x : x - L + 1, y, L, 1);
    g.fillRect(x, dy > 0 ? y : y - L + 1, 1, L);
  }
  return c;
}

/** Панель. Запекается один раз на размер и стиль, дальше — одна картинка за кадр. */
export function drawPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, o: PanelOpts = {}): void {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  const style = o.style ?? 'royal';
  const key = `${style}:${w}:${h}:${o.accent ?? ''}`;
  let c = panels.get(key);
  if (!c) {
    if (panels.size > 64) panels.clear();
    c = style === 'royal' ? bakeRoyal(w, h) : bakeGlass(w, h, o.accent ?? K.teal);
    panels.set(key, c);
  }
  if (!o.flat) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 3, y + h, w - 2, 3);
    ctx.fillRect(x + w, y + 3, 3, h);
  }
  ctx.drawImage(c, x - 3, y - 3);
  if (o.title) drawPlate(ctx, o.title, x + w / 2, y);
}

/** Табличка-картуш с заголовком: центр по x, кромка по y (табличка ложится на кромку панели). */
export function drawPlate(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, color: string = K.sel): void {
  const tw = textWidth(text);
  const w = tw + 22;
  const x = Math.round(cx - w / 2);
  const top = Math.round(y) - 6;
  const h = 13;
  // тело с острыми концами
  ctx.fillStyle = K.ink;
  ctx.fillRect(x + 3, top - 1, w - 6, h + 2);
  ctx.fillRect(x, top + 2, w, h - 4);
  ctx.fillRect(x + 1, top + 1, w - 2, h - 2);
  ctx.fillStyle = '#2a1640';
  ctx.fillRect(x + 4, top + 1, w - 8, h - 2);
  ctx.fillRect(x + 2, top + 3, w - 4, h - 6);
  ctx.fillStyle = K.gold;
  ctx.fillRect(x + 4, top, w - 8, 1);
  ctx.fillRect(x + 4, top + h - 1, w - 8, 1);
  ctx.fillStyle = K.goldD;
  for (let k = 0; k < 3; k++) {
    ctx.fillRect(x + 3 - k, top + 1 + k, 1, 1);
    ctx.fillRect(x + w - 4 + k, top + 1 + k, 1, 1);
    ctx.fillRect(x + 3 - k, top + h - 2 - k, 1, 1);
    ctx.fillRect(x + w - 4 + k, top + h - 2 - k, 1, 1);
  }
  ctx.fillRect(x, top + 4, 1, h - 8);
  ctx.fillRect(x + w - 1, top + 4, 1, h - 8);
  // ромбики у концов
  ctx.fillStyle = K.red;
  ctx.fillRect(x + 5, top + 5, 3, 3);
  ctx.fillRect(x + w - 8, top + 5, 3, 3);
  ctx.fillStyle = K.goldL;
  ctx.fillRect(x + 6, top + 6, 1, 1);
  ctx.fillRect(x + w - 7, top + 6, 1, 1);
  drawText(ctx, text, cx, top + 1, { align: 'center', color });
}

/** Разделитель: золотая нить, гаснущая к краям, с ромбом посередине. */
export function drawDivider(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, gem = true): void {
  x = Math.round(x);
  y = Math.round(y);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(216,168,74,0)');
  g.addColorStop(0.2, 'rgba(216,168,74,0.75)');
  g.addColorStop(0.8, 'rgba(216,168,74,0.75)');
  g.addColorStop(1, 'rgba(216,168,74,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, 1);
  if (!gem) return;
  const cx = Math.round(x + w / 2);
  ctx.fillStyle = K.ink;
  ctx.fillRect(cx - 6, y - 1, 13, 3);
  ctx.fillStyle = K.gold;
  ctx.fillRect(cx - 1, y - 2, 3, 5);
  ctx.fillRect(cx - 2, y - 1, 5, 3);
  ctx.fillStyle = K.red;
  ctx.fillRect(cx, y - 1, 1, 3);
  ctx.fillRect(cx - 1, y, 3, 1);
  ctx.fillStyle = K.gold;
  ctx.fillRect(cx - 5, y, 1, 1);
  ctx.fillRect(cx + 5, y, 1, 1);
}

/** Тёмная вуаль под окном: плотнее к краям. */
export function drawScrim(ctx: CanvasRenderingContext2D, a = 0.75): void {
  ctx.globalAlpha = a * 0.75;
  ctx.fillStyle = '#07040d';
  fillFrame(ctx);
  ctx.globalAlpha = a;
  ctx.fillStyle = vignette(ctx);
  fillFrame(ctx);
  ctx.globalAlpha = 1;
}
let vig: CanvasGradient | null = null;
let vigCtx: CanvasRenderingContext2D | null = null;
export function vignette(ctx: CanvasRenderingContext2D): CanvasGradient {
  if (vig && vigCtx === ctx) return vig;
  vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 60, VIEW_W / 2, VIEW_H / 2, 300);
  vig.addColorStop(0, 'rgba(7,4,13,0)');
  vig.addColorStop(1, 'rgba(7,4,13,0.9)');
  vigCtx = ctx;
  return vig;
}

// ───────────── выделение ─────────────

/** Плавный ход полосы выделения: своя «память» у каждого списка (ключ — колонка). */
const glides = new Map<string, { v: number; at: number }>();
export function glide(key: string, target: number): number {
  const now = performance.now();
  const g = glides.get(key);
  if (!g || now - g.at > 120) {
    glides.set(key, { v: target, at: now });
    return target;
  }
  const dt = Math.min(50, now - g.at);
  g.v += (target - g.v) * (1 - Math.exp(-dt / 45));
  if (Math.abs(target - g.v) < 0.25) g.v = target;
  g.at = now;
  return g.v;
}

/** Звёздочка-маркер (8 лучей), мерцает. */
const STAR_A = ['...g...', '...g...', '..ggg..', 'gggwggg', '..ggg..', '...g...', '...g...'];
const STAR_B = ['...g...', '.g.g.g.', '..ggg..', 'gggwggg', '..ggg..', '.g.g.g.', '...g...'];
const stars: HTMLCanvasElement[] = [];
function starFrame(i: number): HTMLCanvasElement {
  if (!stars.length)
    for (const pat of [STAR_A, STAR_B]) {
      const c = makeCanvas(7, 7);
      const g = c.getContext('2d')!;
      pat.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        g.fillStyle = ch === 'w' ? '#ffffff' : K.sel;
        g.fillRect(x, y, 1, 1);
      }));
      stars.push(c);
    }
  return stars[i]!;
}

/** Звёздочка центром в (cx, cy). */
export function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  const f = Math.floor(performance.now() / 260) % 2;
  ctx.drawImage(starFrame(f), Math.round(cx) - 3, Math.round(cy) - 3);
}

/** Светящаяся полоса за строкой [x0, x1] на высоте строки y. center — гаснет к обоим краям одинаково. */
export function drawSelBar(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, center = false, color = K.teal): void {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  const [r, gg, b] = rgb(color);
  const c = (a: number): string => `rgba(${r},${gg},${b},${a})`;
  g.addColorStop(0, c(0));
  g.addColorStop(center ? 0.25 : 0.06, c(0.26));
  g.addColorStop(center ? 0.75 : 0.6, c(0.16));
  g.addColorStop(1, c(0));
  ctx.fillStyle = g;
  ctx.fillRect(x0, y - 2, x1 - x0, 12);
  const l = ctx.createLinearGradient(x0, 0, x1, 0);
  l.addColorStop(0, 'rgba(255,212,107,0)');
  l.addColorStop(center ? 0.3 : 0.08, 'rgba(255,212,107,0.55)');
  l.addColorStop(center ? 0.7 : 0.5, 'rgba(255,212,107,0.3)');
  l.addColorStop(1, 'rgba(255,212,107,0)');
  ctx.fillStyle = l;
  ctx.fillRect(x0, y - 3, x1 - x0, 1);
  ctx.fillRect(x0, y + 10, x1 - x0, 1);
}

const rgbCache = new Map<string, [number, number, number]>();
function rgb(hex: string): [number, number, number] {
  let v = rgbCache.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(hex, v);
  }
  return v;
}

export interface ItemOpts {
  disabled?: boolean;
  align?: 'left' | 'center';
  icon?: IconName;
  /** Цвет текста невыбранного пункта. */
  color?: string;
  /** Прозрачность (появление меню); касание при этом работает по настоящему месту. */
  alpha?: number;
  /** Сдвиг рисунка по x и y (появление); касание — по настоящему месту. */
  dx?: number;
  dy?: number;
  /** Ширина полосы выделения (по умолчанию — по тексту). */
  barW?: number;
  /** Ключ «памяти» плавного хода; по умолчанию — колонка x. */
  key?: string;
  /** Первое касание только выделяет. */
  twoStep?: boolean;
  /** Без звёздочки (у пункта свой значок). */
  noStar?: boolean;
  /** Exact 11px row for the fully owned optional Expedition catalog. */
  compactRow?: boolean;
  /** Explicit bitmap glyph size for reflowed phone rows. */
  textScale?: number;
}

/**
 * Пункт меню в стиле набора: полоса-неон за выбранным, звёздочка, иконка.
 * Прямоугольник касания — как у drawItem, поэтому тач-навигация (taps.ts) работает так же.
 */
export function menuItem(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, selected: boolean, o: ItemOpts = {}): void {
  const align = o.align ?? 'left';
  const iw = o.icon ? 14 : 0;
  const w = textWidth(text, o.textScale) + iw;
  const x0 = align === 'center' ? x - w / 2 : x;
  const dx = Math.round(o.dx ?? 0);
  const dy = Math.round(o.dy ?? 0);
  const a = o.alpha ?? 1;
  if (a < 1) ctx.globalAlpha = a;
  if (selected) {
    const gy = (o.compactRow?y:glide(o.key ?? `${Math.round(x)}:${align}`, y)) + dy;
    const bw = o.barW ?? w + 28;
    const bx0 = align === 'center' ? x - bw / 2 : x0 - 14;
    if(o.compactRow){ctx.save();ctx.beginPath();ctx.rect(bx0+dx,gy,bw,11);ctx.clip();drawSelBar(ctx,bx0+dx,bx0+bw+dx,gy,align==='center');ctx.restore();}else drawSelBar(ctx, bx0 + dx, bx0 + bw + dx, gy, align === 'center');
    if (!o.noStar) drawStar(ctx, (align === 'center' ? x0 - 9 : x0 - 8) + dx, gy + 5);
    if (align === 'center' && !o.noStar) drawStar(ctx, x0 + w + 9 + dx, gy + 5);
  }
  if (o.icon) drawIcon(ctx, o.icon, x0 + 5 + dx, y + 5 + dy, o.disabled ? DIM : undefined);
  const color = o.disabled ? K.faint : selected ? K.sel : (o.color ?? K.text);
  drawText(ctx, text, x0 + iw + dx, y + dy, { color, scale: o.textScale, ...(o.compactRow?{shadow:null}:{}) });
  if (a < 1) ctx.globalAlpha = 1;
  addTap({ x0: o.compactRow?(align==='center'?x-(o.barW??w+28)/2:x0-14):x0-10, x1: o.compactRow?(align==='center'?x+(o.barW??w+28)/2:x0-14+(o.barW??w+28)):align==='left'?Math.max(x0+w,x0-14+(o.barW??0)):x0+w, y0: o.compactRow?y:y-2, y1: o.compactRow?y+11:y+10, ax: x, ay: y, sel: selected, twoStep: o.twoStep,...(o.compactRow?{preciseY:true}:{}) });
}

// ───────────── вкладки, полосы, подсказки ─────────────

/**
 * Вкладки: n подписей равномерно по ширине [x, x+w]. Касание — только выделить (noConfirm).
 * Возвращает x-центры вкладок.
 */
export function drawTabs(ctx: CanvasRenderingContext2D, labels: readonly string[], icons: readonly IconName[] | null, sel: number, x: number, y: number, w: number): number[] {
  const n = labels.length;
  const step = w / n;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const cx = Math.round(x + step * (i + 0.5));
    out.push(cx);
    const on = i === sel;
    const label = labels[i]!;
    const phone=phoneUI(), sc=phone?Math.min(1.1,(step-(icons?13:0)-4)/Math.max(1,textWidth(label))):1;
    const tw = textWidth(label,sc) + (icons ? 13 : 0);
    if (on) {
      const gx = glide('tabs', cx);
      const bw = tw + 18;
      drawSelBar(ctx, gx - bw / 2 - 6, gx + bw / 2 + 6, y, true);
      ctx.fillStyle = K.sel;
      ctx.fillRect(Math.round(gx - bw / 2), y + 12, bw, 1);
      ctx.fillStyle = K.ink;
      ctx.fillRect(Math.round(gx) - 1, y + 12, 3, 1);
      ctx.fillStyle = K.sel;
      ctx.fillRect(Math.round(gx), y + 13, 1, 1);
    }
    const lx = cx - tw / 2;
    if (icons) {
      if (!on) ctx.globalAlpha = 0.5;
      drawIcon(ctx, icons[i]!, lx + 5, y + 5);
      ctx.globalAlpha = 1;
    }
    drawText(ctx, label, lx + (icons ? 13 : 0), y-(phone?1:0), { scale:sc, color: on ? K.sel : K.dim });
    addTap({ x0: cx - step / 2 + 2, x1: cx + step / 2 - 2, y0: y - (phone?7:5), y1: y + (phone?16:12), ax: cx, ay: y, sel: on, noConfirm: true });
  }
  return out;
}

/** Картинка в золотой рамке (портрет, фреска): целый масштаб, чтобы пиксели были ровными. */
export function drawFramed(ctx: CanvasRenderingContext2D, img: CanvasImageSource, x: number, y: number, w: number, h: number, accent: string = K.gold): void {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 1, y + h + 2, w + 2, 2);
  ctx.fillStyle = K.ink;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = K.goldD;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = accent;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.drawImage(img, x, y, w, h);
  // уголки
  ctx.fillStyle = K.goldL;
  for (const [cx, cy] of [
    [x - 2, y - 2],
    [x + w + 1, y - 2],
    [x - 2, y + h + 1],
    [x + w + 1, y + h + 1],
  ] as const)
    ctx.fillRect(cx, cy, 1, 1);
}

/** Строка «значок — подпись … значение». */
export function statRow(ctx: CanvasRenderingContext2D, ic: IconName, label: string, value: string, x: number, y: number, w: number, valueColor: string = K.text, dim = false): void {
  drawIcon(ctx, ic, x + 5, y + 5, dim ? DIM : undefined);
  drawText(ctx, label, x + 14, y, { color: dim ? K.faint : K.dim });
  drawText(ctx, value, x + w, y, { align: 'right', color: dim ? K.faint : valueColor });
}

/** Полоса прогресса. */
export function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, k: number, color: string = K.gold, h = 3): void {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = '#1a1028';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#2a2038';
  ctx.fillRect(x, y, w, h);
  const f = Math.round(w * Math.max(0, Math.min(1, k)));
  ctx.fillStyle = color;
  ctx.fillRect(x, y, f, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, f, 1);
}

/** Полоса прокрутки списка. */
export function drawScroll(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, first: number, vis: number, total: number): void {
  if (total <= vis) return;
  ctx.fillStyle = '#2a2038';
  ctx.fillRect(x, y, 1, h);
  const th = Math.max(8, Math.round((h * vis) / total));
  const ty = Math.round(y + ((h - th) * first) / Math.max(1, total - vis));
  ctx.fillStyle = K.goldD;
  ctx.fillRect(x - 1, ty, 3, th);
  ctx.fillStyle = K.gold;
  ctx.fillRect(x, ty + 1, 1, th - 2);
}

/** Строка подсказок «кнопка — что делает» по центру внизу; на таче не нужна (пункты нажимаются пальцем). */
export function drawHints(ctx: CanvasRenderingContext2D, input: Input, hints: readonly [Action, string][], y = VIEW_H - 14, cx = VIEW_W / 2): void {
  if (input.device === 'touch') return;
  let w = 0;
  const parts: [string, string][] = hints.map(([a, l]) => [actionLabel(input, a), l]);
  for (const [k, l] of parts) w += textWidth(k) + 6 + textWidth(l) + 12;
  let x = Math.round(cx - (w - 12) / 2);
  for (const [k, l] of parts) {
    const kw = textWidth(k) + 6;
    ctx.fillStyle = '#2a1f3a';
    ctx.fillRect(x, y - 1, kw, 11);
    ctx.fillStyle = '#4a3e5a';
    ctx.fillRect(x, y + 9, kw, 1);
    drawText(ctx, k, x + 3, y, { color: K.text, shadow: null });
    x += kw + 3;
    drawText(ctx, l, x, y, { color: K.dim, shadow: null });
    x += textWidth(l) + 9;
  }
}

/** Неоновая надпись: мягкое свечение пикселями вокруг букв. Прозрачность, заданная снаружи (появление, мерцание), сохраняется. */
export function neonText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, glowColor: string, glow = 0.35, align: 'left' | 'center' | 'right' = 'left', scale = 1): void {
  const prev = ctx.globalCompositeOperation;
  const a0 = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a0 * glow;
  for (const [dx, dy] of GLOW_OFF) drawText(ctx, s, x + dx * scale, y + dy * scale, { color: glowColor, shadow: null, align, scale });
  ctx.globalAlpha = a0;
  ctx.globalCompositeOperation = prev;
  drawText(ctx, s, x, y, { color, align, scale });
}
const GLOW_OFF: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
