/**
 * Кинематографичный HUD стражей: карточка-интро, орнаментальная полоса здоровья с фазами
 * и карточка победы. Только читает состояние боя: ни логики, ни симуляционного RNG —
 * косметический шум берётся из хэша.
 */
import { FRAME, SAFE_H as VIEW_H, SAFE_W as VIEW_W, VIEW_W as FULL_W } from '../config';
import { drawText, textWidth, type TextOpts } from '../gfx/font';
import { drawGlow } from '../gfx/light';
import { noise } from '../gfx/bossfx';
import type { Play } from '../game/play';
import { drawBand, drawRule } from './hud';
import { makeCanvas } from '../gfx/canvas';
import { bakeScale } from '../gfx/hd';

interface BossLike {
  hp: number;
  maxHp: number;
  title: string;
  color: string;
  awake: boolean;
  introT: number;
  dyingT: number;
  phase?: number;
  phases?: readonly number[];
}

/** Места от сетки экрана HUD: полоса (верх на таче, низ на ПК), карточка победы, подъём интро над стиком. */
export interface BossLayout {
  barY: number;
  victoryY: number;
  lift: number;
}
const LAY: BossLayout = { barY: VIEW_H - 18, victoryY: 92, lift: 0 };

const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));
const ease = (k: number): number => 1 - Math.pow(1 - clamp01(k), 3);

/** Готовые настройки текста: без новых объектов на каждый кадр. */
const BIG: TextOpts = { scale: 2, color: '#f4ecd8', outline: '#05020a' };
const BIG_FLAT: TextOpts = { scale: 2, color: '#ffffff', shadow: null };
const SMALL: TextOpts = { color: '#f4ecd8', outline: '#05020a' };
const SMALL_C: TextOpts = { align: 'center', color: '#f4ecd8', outline: '#05020a' };
const BIG_C: TextOpts = { align: 'center', scale: 2, color: '#f4ecd8', outline: '#05020a' };
const BIG_C_FLAT: TextOpts = { align: 'center', scale: 2, color: '#ffffff', shadow: null };

/** Ромб радиуса r из строк. */
function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  for (let i = -r; i <= r; i++) {
    const w = r - Math.abs(i);
    ctx.fillRect(x - w, y + i, w * 2 + 1, 1);
  }
}

/** Блик, пробегающий по надписи: та же строка белым, вырезанная узкой косой полосой. */
function shine(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, left: number, w: number, k: number, o: TextOpts): void {
  if (k <= 0 || k >= 1) return;
  const sx = left - 12 + k * (w + 24);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx, y - 2);
  ctx.lineTo(sx + 7, y - 2);
  ctx.lineTo(sx + 1, y + 18);
  ctx.lineTo(sx - 6, y + 18);
  ctx.closePath();
  ctx.clip();
  const a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * 0.85;
  drawText(ctx, s, x, y, o);
  ctx.globalAlpha = a0;
  ctx.restore();
}

/** Интро стража: шторки кадра, удар-штрих через экран, имя въезжает, подпись проявляется. */
function drawIntro(ctx: CanvasRenderingContext2D, p: Play): void {
  const I = p.bossIntro;
  if (!I) return;
  hb.introAt = p.time;
  const t = I.t;
  // на таче внизу слева лежит стик — имя стража поднимается над ним
  const B = VIEW_H - LAY.lift;
  const k = t < 20 ? ease(t / 20) : t > 130 ? clamp01((150 - t) / 20) : 1;
  const bar = Math.round(32 * k);
  ctx.fillStyle = '#05020a';
  // полосы — во весь экран, вместе с вырезами
  ctx.fillRect(-FRAME.il, -FRAME.it, FULL_W, bar + FRAME.it);
  ctx.fillRect(-FRAME.il, VIEW_H - bar, FULL_W, bar + FRAME.ib);
  // кромка шторок: линия цвета стража расходится от центра
  const edge = Math.round((VIEW_W / 2) * ease((t - 4) / 30));
  ctx.fillStyle = I.color;
  ctx.globalAlpha = 0.6 * k;
  ctx.fillRect(VIEW_W / 2 - edge, bar, edge * 2, 1);
  ctx.fillRect(VIEW_W / 2 - edge, VIEW_H - bar - 1, edge * 2, 1);
  ctx.globalAlpha = 1;
  if (t <= 12) return;
  const a = clamp01((t - 12) / 14) * clamp01((150 - t) / 20);
  if (a <= 0) return;
  const L = 44;
  const ty = B - 80;
  const tw = textWidth(I.title, 2);
  const len = Math.max(160, tw + 36);
  ctx.globalAlpha = a;
  drawBand(ctx, B - 112, 78, 0.92, VIEW_W * 0.78);
  // вспышка-разрез через весь экран в момент появления
  if (t < 30) {
    ctx.globalAlpha = (1 - (t - 12) / 18) * 0.8;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-FRAME.il, B - 54, FULL_W, 1);
    ctx.fillStyle = I.color;
    ctx.fillRect(-FRAME.il, B - 55, FULL_W, 3);
  }
  // штрих под именем: бежит слева, на голове — искра
  const sw = ease((t - 12) / 24);
  const head = Math.round(L + len * sw);
  ctx.globalAlpha = a;
  ctx.fillStyle = I.color;
  ctx.fillRect(L, B - 54, head - L, 1);
  ctx.globalAlpha = a * 0.4;
  ctx.fillRect(L + 6, B - 52, Math.max(0, head - L - 12), 1);
  ctx.globalAlpha = a;
  ctx.fillStyle = '#05020a';
  diamond(ctx, L - 3, B - 54, 3);
  ctx.fillStyle = I.color;
  diamond(ctx, L - 3, B - 54, 2);
  diamond(ctx, head + 3, B - 54, 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * (sw < 1 ? 0.9 : 0.35 + 0.15 * Math.sin(t * 0.2));
  drawGlow(ctx, I.color, head + 3, B - 54, sw < 1 ? 14 : 8);
  ctx.globalCompositeOperation = 'source-over';
  // подпись: проявляется слева направо
  const reveal = ease((t - 30) / 30);
  if (reveal > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(L - 2, ty - 16, 4 + (textWidth(I.sub) + 4) * reveal, 12);
    ctx.clip();
    ctx.globalAlpha = a;
    SMALL.color = I.color;
    drawText(ctx, I.sub, L, ty - 14, SMALL);
    ctx.restore();
  }
  // имя: въезжает справа, за ним — цветные призраки, потом по нему пробегает блик
  const slide = Math.round((1 - ease((t - 14) / 26)) * 36);
  if (slide > 0) {
    ctx.globalAlpha = a * 0.45;
    BIG_FLAT.color = I.color;
    drawText(ctx, I.title, L + slide * 2, ty, BIG_FLAT);
    ctx.globalAlpha = a * 0.25;
    drawText(ctx, I.title, L + slide * 3, ty, BIG_FLAT);
  }
  ctx.globalAlpha = a;
  drawText(ctx, I.title, L + slide, ty, BIG);
  BIG_FLAT.color = '#ffffff';
  shine(ctx, I.title, L, ty, L, tw, (t - 46) / 26, BIG_FLAT);
  ctx.globalAlpha = 1;
}

/** Память полосы здоровья: заполнение при появлении, след урона, вспышка попадания. */
const hb = { boss: null as object | null, shown: 0, fill: 0, last: 1, hitT: 0, t: 0, time: 0, introAt: -1e9 };

const PLATE_HW = 150;
const PLATE_TOP = 22;
const PLATE_H = 40;
const BAR_W = 220;
const plate = { key: '', cv: null as HTMLCanvasElement | null };
/** Подложка полосы для стража: печётся раз на бой (подложка и текст с обводкой — самое дорогое в HUD боя). */
function barPlate(title: string, nPhases: number): HTMLCanvasElement {
  const k = bakeScale();
  const key = title + '|' + nPhases + '|' + k;
  if (plate.cv && plate.key === key) return plate.cv;
  plate.key = key;
  const cv = makeCanvas(PLATE_HW * 2 * k, PLATE_H * k);
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  c.setTransform(k, 0, 0, k, 0, 0);
  // в координатах холста: ось x = PLATE_HW, верх полосы y = PLATE_TOP
  const ox = PLATE_HW - VIEW_W / 2;
  c.translate(ox, 0);
  const y = PLATE_TOP;
  const x = Math.round(VIEW_W / 2 - BAR_W / 2);
  drawBand(c, y - 21, 40, 0.9, BAR_W / 2 + 40);
  drawText(c, title, VIEW_W / 2, y - 12, SMALL_C);
  c.fillStyle = '#05020a';
  c.fillRect(x - 2, y - 2, BAR_W + 4, 9);
  c.fillStyle = '#2a1220';
  c.fillRect(x, y, BAR_W, 5);
  c.fillStyle = '#05020a';
  diamond(c, x - 5, y + 2, 4);
  diamond(c, x + BAR_W + 4, y + 2, 4);
  const n = nPhases + 1;
  for (let i = 0; i < n; i++) diamond(c, Math.round(VIEW_W / 2 + (i - (n - 1) / 2) * 9), y + 11, 3);
  plate.cv = cv;
  return cv;
}

/** Полоса здоровья: пластина с ромбами, засечки фаз, след урона, бегущий блик, камни фаз. */
function drawBar(ctx: CanvasRenderingContext2D, p: Play): void {
  const b = p.bossActive as unknown as BossLike | null;
  if (!b || !b.awake || b.introT > 0 || p.bossIntro) {
    if (!b) hb.boss = null;
    return;
  }
  const f = Math.max(0, b.hp / b.maxHp);
  if (hb.boss !== b) {
    // полоса наливается сразу после интро; если интро давно прошло (загрузка, отладка) — уже полная
    const since = Math.max(0, p.time - hb.introAt);
    hb.boss = b;
    hb.fill = Math.min(1, since / 40);
    hb.shown = 0;
    hb.last = f;
    hb.hitT = 0;
    hb.t = since;
    hb.time = p.time;
  }
  // время боя, а не кадры отрисовки: на 144 Гц и в паузе полоса ведёт себя так же
  const dt = Math.max(0, Math.min(60, p.time - hb.time));
  hb.time = p.time;
  hb.t += dt;
  if (f < hb.last - 1e-6) hb.hitT = 8;
  hb.last = f;
  hb.hitT = Math.max(0, hb.hitT - dt);
  hb.fill = Math.min(1, hb.fill + dt / 40);
  const ff = f * ease(hb.fill);
  if (hb.shown < ff) hb.shown = ff;
  hb.shown += (ff - hb.shown) * (1 - Math.pow(0.94, dt));
  const w = 220;
  const x = Math.round(VIEW_W / 2 - w / 2);
  const y = LAY.barY - 1;
  const a = b.dyingT > 0 ? Math.max(0, 1 - b.dyingT / 60) : Math.min(1, hb.t / 12);
  if (a <= 0) return;
  const phases = b.phases ?? [];
  const phase = b.phase ?? 1;
  const last = phase > phases.length;
  const pulse = last ? 0.6 + 0.4 * Math.sin(hb.t * 0.15) : 1;
  // неподвижное (полоса-подложка, имя, пластина, тёмные оправы ромбов) — один готовый холст
  ctx.globalAlpha = a;
  ctx.drawImage(barPlate(b.title, phases.length), VIEW_W / 2 - PLATE_HW, y - PLATE_TOP, PLATE_HW * 2, PLATE_H);
  ctx.fillStyle = b.color;
  ctx.globalAlpha = a * 0.55 * pulse;
  ctx.fillRect(x - 1, y - 2, w + 2, 1);
  ctx.fillRect(x - 1, y + 6, w + 2, 1);
  ctx.globalAlpha = a;
  // след урона и сама полоса
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x, y, Math.round(w * hb.shown), 5);
  const fw = Math.round(w * ff);
  ctx.fillStyle = b.color;
  ctx.fillRect(x, y, fw, 5);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = a * 0.35;
  ctx.fillRect(x, y, fw, 1);
  ctx.fillStyle = '#000000';
  ctx.globalAlpha = a * 0.3;
  ctx.fillRect(x, y + 4, fw, 1);
  // бегущий блик и вспышка попадания
  ctx.fillStyle = '#ffffff';
  const gx = (hb.t * 2) % (w + 160);
  if (gx < fw - 3) {
    ctx.globalAlpha = a * 0.3;
    ctx.fillRect(x + gx, y, 3, 5);
  }
  if (hb.hitT > 0) {
    ctx.globalAlpha = a * (hb.hitT / 8) * 0.8;
    ctx.fillRect(x, y, fw, 5);
  }
  // засечки фаз: пройденная — гаснет
  for (let i = 0; i < phases.length; i++) {
    const nx = x + Math.round(w * phases[i]!);
    const passed = f < phases[i]!;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#05020a';
    ctx.fillRect(nx - 1, y - 3, 3, 11);
    ctx.fillStyle = passed ? '#5a4650' : '#ffe9a8';
    ctx.fillRect(nx, y - 2, 1, 9);
    diamond(ctx, nx, y - 4, 1);
  }
  // концевые ромбы: в последней фазе пульсируют
  for (let s = -1; s <= 1; s += 2) {
    const ex = s < 0 ? x - 5 : x + w + 4;
    ctx.fillStyle = b.color;
    ctx.globalAlpha = a * pulse;
    diamond(ctx, ex, y + 2, 2);
  }
  // камни фаз под полосой: сколько ещё обличий у стража
  const n = phases.length + 1;
  const left = n - phase + 1;
  for (let i = 0; i < n; i++) {
    const px = Math.round(VIEW_W / 2 + (i - (n - 1) / 2) * 9);
    ctx.globalAlpha = a;
    ctx.fillStyle = i < left ? b.color : '#3a2a30';
    if (i === left - 1) ctx.globalAlpha = a * pulse;
    diamond(ctx, px, y + 11, 2);
  }
  ctx.globalAlpha = 1;
}

/** Карточка победы: лучи, печать разлетается, золотые линии, имя с бликом, искры вверх. */
function drawVictory(ctx: CanvasRenderingContext2D, p: Play): void {
  const v = p.victory;
  if (!v || v.t < 20) return;
  const t = v.t - 20;
  const a = clamp01(t / 25) * clamp01((240 - t) / 30);
  if (a <= 0) return;
  const y = LAY.victoryY;
  const cx = VIEW_W / 2;
  const half = Math.round(150 * ease(t / 30));
  // лучи и тёплый ореол за карточкой
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * 0.45;
  drawGlow(ctx, '#ffd46b', cx, y + 22, 80 + 6 * Math.sin(t * 0.05));
  ctx.fillStyle = '#ffd46b';
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + t * 0.004;
    const r = 150 + 40 * noise(i, 3);
    ctx.globalAlpha = a * 0.07 * ease(t / 40);
    ctx.beginPath();
    ctx.moveTo(cx, y + 22);
    ctx.lineTo(cx + Math.cos(ang - 0.05) * r, y + 22 + Math.sin(ang - 0.05) * r * 0.6);
    ctx.lineTo(cx + Math.cos(ang + 0.05) * r, y + 22 + Math.sin(ang + 0.05) * r * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = a;
  drawBand(ctx, y - 18, 76, 0.95);
  drawRule(ctx, y - 6, half, '#ffd46b');
  drawRule(ctx, y + 45, half, '#ffd46b');
  // печать: кольцо ромбов цвета стража разлетается и гаснет
  if (t < 50) {
    const k = ease(t / 50);
    ctx.fillStyle = v.color;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      ctx.globalAlpha = a * (1 - k);
      diamond(ctx, Math.round(cx + Math.cos(ang) * (8 + k * 90)), Math.round(y + 20 + Math.sin(ang) * (8 + k * 46)), 2);
    }
  }
  ctx.globalAlpha = a;
  SMALL_C.color = '#ffd46b';
  drawText(ctx, v.head ?? 'Страж повержен', cx, y, SMALL_C);
  SMALL_C.color = '#f4ecd8';
  const rise = Math.round((1 - ease(t / 30)) * 6);
  drawText(ctx, v.title, cx, y + 14 + rise, BIG_C);
  const tw = textWidth(v.title, 2);
  BIG_C_FLAT.color = '#fff6d0';
  shine(ctx, v.title, cx, y + 14 + rise, cx - tw / 2, tw, (t - 30) / 30, BIG_C_FLAT);
  // искры: тёплые и цвета стража, поднимаются над карточкой
  for (let i = 0; i < 18; i++) {
    const sx = cx + (noise(i, 1) - 0.5) * 300;
    const k = ((t * (0.4 + noise(i, 4) * 0.4) + noise(i, 2) * 90) % 90) / 90;
    ctx.globalAlpha = a * Math.sin(k * Math.PI) * 0.8;
    ctx.fillStyle = i % 3 ? '#ffd46b' : v.color;
    ctx.fillRect(Math.round(sx + Math.sin(t * 0.05 + i) * 3), Math.round(y + 56 - k * 80), 1, i % 4 ? 1 : 2);
  }
  ctx.globalAlpha = 1;
}

/** Всё, что HUD рисует про стража. */
export function drawBossUi(ctx: CanvasRenderingContext2D, p: Play, lay?: BossLayout): void {
  if (lay) Object.assign(LAY, lay);
  drawIntro(ctx, p);
  // с «Нормального» здоровье стража не видно: читать надо его самого
  if (!p.bossActive || p.rules.bossBar) drawBar(ctx, p);
  drawVictory(ctx, p);
}
