/**
 * «Сбой картинки»: кадр рвётся на полосы, полосы съезжают, проскакивают цветные строки и чужие куски экрана.
 * Это нарочно: так выглядит Изнанка и её хозяин. Игре ничего не грозит — это только рисунок поверх кадра.
 *
 * Работает в настоящих пикселях экрана и в два шага. `grabGlitch` снимает полосы в запасной холст — его зовут
 * прямо перед свечением (`post.bloom`), которое и так читает кадр: два чтения подряд стоят как одно.
 * `drawGlitch` кладёт полосы обратно со сдвигом. На 1× (слабая машина) кадр не читаем совсем, как и свечение:
 * там сбой — это выпавшие строки и цветные полосы. Картинка сбоя меняется раз в два кадра.
 * Полосы сняты до вспышек, виньетки и сердец — поэтому в сильном сбое из-под них проглядывает «сырой» кадр.
 */
import { makeCanvas } from './canvas';
import { HD } from './hd';

let buf: HTMLCanvasElement | null = null;
let bctx: CanvasRenderingContext2D | null = null;
/** Что куда поедет: [sx, sy, w, h, dx, dy] × n. */
const cuts: number[] = [];
let grabbed = false;

const hash = (a: number, b: number): number => {
  let n = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n ^= n >>> 13;
  return (n >>> 0) / 4294967296;
};

/** Решить, какие полосы съедут, и (если машина тянет) снять их с кадра. k — сила 0..1, t — номер кадра. */
export function grabGlitch(ctx: CanvasRenderingContext2D, k: number, t: number): void {
  cuts.length = 0;
  grabbed = false;
  if (k <= 0.03) return;
  const cv = ctx.canvas;
  const W = cv.width;
  const H = cv.height;
  const u = Math.max(1, Math.round(H / 270));
  const f = t >> 1;
  const n = 2 + Math.floor(k * 9);
  for (let i = 0; i < n; i++) {
    const y = Math.floor(hash(f, i) * H);
    const h = Math.min(H - y, u * (2 + Math.floor(hash(f, i + 40) * 14 * k + 2)));
    const dx = Math.round((hash(f, i + 80) - 0.5) * u * 70 * k);
    if (dx && h > 0) cuts.push(0, y, W, h, dx, y);
  }
  // сильный сбой: куски кадра оказываются не на своём месте
  if (k > 0.7) {
    for (let i = 0; i < 3; i++) {
      const w = u * (30 + Math.floor(hash(f, i + 120) * 90));
      const h = u * (8 + Math.floor(hash(f, i + 130) * 28));
      cuts.push(Math.floor(hash(f, i + 140) * (W - w)), Math.floor(hash(f, i + 150) * (H - h)), w, h, Math.floor(hash(f, i + 160) * (W - w)), Math.floor(hash(f, i + 170) * (H - h)));
    }
  }
  if (HD.s < 2) return;
  if (!buf || buf.width !== W || buf.height !== H) {
    buf = makeCanvas(W, H, true);
    bctx = buf.getContext('2d')!;
  }
  const b = bctx!;
  for (let i = 0; i < cuts.length; i += 6) b.drawImage(cv, cuts[i]!, cuts[i + 1]!, cuts[i + 2]!, cuts[i + 3]!, cuts[i]!, cuts[i + 1]!, cuts[i + 2]!, cuts[i + 3]!);
  grabbed = true;
}

/** Нарисовать сбой поверх кадра (после `grabGlitch` в этом же кадре). */
export function drawGlitch(ctx: CanvasRenderingContext2D, k: number, t: number): void {
  if (k <= 0.03) return;
  const cv = ctx.canvas;
  const W = cv.width;
  const H = cv.height;
  const u = Math.max(1, Math.round(H / 270));
  const f = t >> 1;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  if (grabbed && buf) {
    for (let i = 0; i < cuts.length; i += 6) ctx.drawImage(buf, cuts[i]!, cuts[i + 1]!, cuts[i + 2]!, cuts[i + 3]!, cuts[i + 4]!, cuts[i + 5]!, cuts[i + 2]!, cuts[i + 3]!);
  } else {
    // без чтения кадра: строка «выпала» — тёмная полоса с цветной кромкой там, куда она съехала бы
    for (let i = 0; i < cuts.length; i += 6) {
      const w = cuts[i + 2]!;
      const h = cuts[i + 3]!;
      const x = cuts[i + 4]!;
      const y = cuts[i + 5]!;
      const full = w === W;
      const d = full ? Math.abs(x) : w;
      const x0 = full ? (x > 0 ? 0 : W - d) : x;
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#050507';
      ctx.fillRect(x0, y, d, h);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = i % 12 ? '#3fe0d0' : '#e23a4b';
      ctx.fillRect(full ? (x > 0 ? d : W - d - u * 2) : x0, y, u * 2, h);
    }
  }
  // цветные строки
  const bars = 1 + Math.floor(k * 5);
  for (let i = 0; i < bars; i++) {
    ctx.globalAlpha = 0.25 + 0.4 * k;
    ctx.fillStyle = hash(f, i + 200) < 0.5 ? '#e23a4b' : '#3fe0d0';
    const w = Math.floor(W * (0.15 + hash(f, i + 210) * 0.6));
    ctx.fillRect(Math.floor(hash(f, i + 220) * (W - w)), Math.floor(hash(f, i + 230) * H), w, u);
  }
  ctx.restore();
}
