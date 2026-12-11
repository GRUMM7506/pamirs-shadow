/**
 * Пост-эффекты: свечение ярких мест (bloom), цветокоррекция зоны, виньетка, CRT-сканлайны.
 * Всё дёшево: виньетка и тон зоны — один заранее отрисованный слой в режиме multiply;
 * свечение считается в крошечном буфере (кадр ужат в 8–16 раз, яркость возведена в 4-ю
 * степень — остаются только огни) и одним drawImage растягивается обратно.
 */
import { FRAME, VIEW_H, VIEW_W } from '../config';
import type { ZoneId } from '../world/zones';
import { makeCanvas, mix } from './canvas';
import { bakeScale, HD } from './hd';
import { graphics } from './graphics';
import { lightMapSize, lightStep } from './light';

interface Grade {
  /** Тон середины кадра (умножение) и цвет краёв виньетки. */
  tint: string;
  edge: string;
  /** Сила свечения и порог (сколько раз возводить яркость в квадрат). */
  bloom: number;
  pow: number;
}

/** Цветокоррекция зон: тон умножается на кадр, края уходят в цвет ночи/заката зоны. */
const GRADE: Record<ZoneId, Grade> = {
  city: { tint: '#fff4fc', edge: '#2a0a3e', bloom: 0.6, pow: 2 },
  varzob: { tint: '#f6faff', edge: '#101c30', bloom: 0.32, pow: 3 },
  lake: { tint: '#f2fffc', edge: '#04202e', bloom: 0.45, pow: 3 },
  ruins: { tint: '#fff6e8', edge: '#2e1408', bloom: 0.36, pow: 3 },
  caves: { tint: '#f6f2ff', edge: '#0a0418', bloom: 0.55, pow: 2 },
  pamir: { tint: '#f4f7ff', edge: '#080c28', bloom: 0.38, pow: 3 },
  // тон Хисора и так красный: виньетка уходит в лиловое, свечение только от самых ярких огней
  hisor: { tint: '#f8f0f2', edge: '#1c0610', bloom: 0.34, pow: 3 },
  tugai: { tint: '#fff2d8', edge: '#221a08', bloom: 0.3, pow: 3 },
  asht: { tint: '#fffaf4', edge: '#3a2418', bloom: 0.2, pow: 3 },
  // Изнанка бесцветна: чуть холодный тон, края — в черноту, светится только красное
  under: { tint: '#f1f1f8', edge: '#000002', bloom: 0.5, pow: 2 },
};

/** Буфер свечения: несколько участков на одном холсте (крупный холст рисуется видеокартой). */
const BW = 256;
const BH = 208;

class Post {
  private vig: HTMLCanvasElement;
  private zoneVig = new Map<ZoneId, HTMLCanvasElement>();
  private lightVig = [new Map<ZoneId, HTMLCanvasElement>(), new Map<ZoneId, HTMLCanvasElement>(), new Map<ZoneId, HTMLCanvasElement>()];
  /** Смена двух флагов заменяет кеш, а не копит комбинации на каждую зону. */
  private gradeMode = -1;
  private scan: HTMLCanvasElement;
  private hurtVig: HTMLCanvasElement;
  /** Перерисовывается каждый кадр — может жить на видеокарте. */
  private buf = makeCanvas(BW, BH, true);
  private bctx = this.buf.getContext('2d')!;
  /** Масштаб, в котором запечены виньетки. */
  readonly scale: number;
  /** Размер кадра, под который они запечены. */
  readonly epoch = FRAME.epoch;
  constructor() {
    const k = (this.scale = bakeScale());
    this.hurtVig = makeCanvas(VIEW_W * k, VIEW_H * k);
    const h = this.hurtVig.getContext('2d')!;
    h.scale(k, k);
    const hg = h.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.6);
    hg.addColorStop(0, 'rgba(200,10,50,0)');
    hg.addColorStop(0.55, 'rgba(190,10,45,0.28)');
    hg.addColorStop(1, 'rgba(120,0,28,0.85)');
    h.fillStyle = hg;
    h.fillRect(0, 0, VIEW_W, VIEW_H);
    this.vig = makeCanvas(VIEW_W * k, VIEW_H * k);
    const v = this.vig.getContext('2d')!;
    v.scale(k, k);
    const g = v.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    g.addColorStop(0, 'rgba(5,2,12,0)');
    g.addColorStop(1, 'rgba(5,2,12,0.55)');
    v.fillStyle = g;
    v.fillRect(0, 0, VIEW_W, VIEW_H);
    this.scan = makeCanvas(VIEW_W, VIEW_H);
    const s = this.scan.getContext('2d')!;
    s.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < VIEW_H; y += 2) s.fillRect(0, y, VIEW_W, 1);
    s.fillStyle = 'rgba(255,255,255,0.025)';
    for (let x = 0; x < VIEW_W; x += 3) s.fillRect(x, 0, 1, VIEW_H);
  }

  /** Виньетка и тон зоны одним слоем: умножение на светлую середину и тёмные цветные края. */
  private updateGradeMode(): number {
    const detail = graphics();
    const mode = (detail.colorGrade ? 1 : 0) | (detail.vignette ? 2 : 0);
    if (mode !== this.gradeMode) {
      this.gradeMode = mode;
      this.zoneVig.clear();
      for (const cache of this.lightVig) cache.clear();
    }
    return mode;
  }

  private gradeVig(zid: ZoneId): HTMLCanvasElement | null {
    if (this.updateGradeMode() === 0) return null;
    let c = this.zoneVig.get(zid);
    if (c) return c;
    const k = this.scale;
    c = makeCanvas(VIEW_W * k, VIEW_H * k);
    const v = c.getContext('2d')!;
    v.scale(k, k);
    this.paintGrade(v, zid);
    this.zoneVig.set(zid, c);
    return c;
  }

  /**
   * Та же виньетка в размере карты освещённости (пиксель карты = шаг логических пикселей,
   * рамка в 1 пиксель): свет вмешивает её в себя и кладёт на экран одним проходом.
   */
  lightGrade(zid: ZoneId, step = lightStep()): HTMLCanvasElement | null {
    if (this.updateGradeMode() === 0) return null;
    const cache = this.lightVig[step]!;
    let c = cache.get(zid);
    if (c) return c;
    const sz = lightMapSize(step);
    c = makeCanvas(sz.w, sz.h);
    const v = c.getContext('2d')!;
    v.setTransform(1 / step, 0, 0, 1 / step, 1, 1);
    this.paintGrade(v, zid);
    cache.set(zid, c);
    return c;
  }

  private paintGrade(v: CanvasRenderingContext2D, zid: ZoneId): void {
    const g = GRADE[zid];
    const detail = graphics();
    const tint = detail.colorGrade ? g.tint : '#ffffff';
    const edge = detail.colorGrade ? g.edge : '#000000';
    if (!detail.vignette) {
      v.fillStyle = tint;
      // В том числе рамка карты освещения с отрицательными логическими координатами.
      v.fillRect(-VIEW_W, -VIEW_H, VIEW_W * 3, VIEW_H * 3);
      return;
    }
    // эллипс по кадру: сверху и снизу края ближе, чем по бокам
    v.translate(VIEW_W / 2, VIEW_H / 2);
    v.scale(1, 0.78);
    const r0 = VIEW_H * 0.5;
    const r1 = VIEW_W * 0.66;
    const gr = v.createRadialGradient(0, 0, r0, 0, 0, r1);
    gr.addColorStop(0, tint);
    gr.addColorStop(0.5, mix(tint, edge, 0.22));
    gr.addColorStop(1, mix(tint, edge, 0.62));
    v.fillStyle = gr;
    v.fillRect(-VIEW_W, -VIEW_H, VIEW_W * 2, VIEW_H * 2);
  }

  vignette(ctx: CanvasRenderingContext2D, zid?: ZoneId): void {
    const grade = zid ? this.gradeVig(zid) : null;
    if (zid ? !grade : !graphics().vignette) return;
    ctx.imageSmoothingEnabled = true;
    if (grade) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(grade, 0, 0, VIEW_W, VIEW_H);
      ctx.globalCompositeOperation = 'source-over';
    } else ctx.drawImage(this.vig, 0, 0, VIEW_W, VIEW_H);
    ctx.imageSmoothingEnabled = false;
  }

  /**
   * Свечение огней: кадр ужимается до 240×135 и 120×68, яркость возводится в 4-ю (8-ю) степень —
   * остаются только окна, неон, огонь, кристаллы; размытое ещё вдвое, оно ложится обратно сложением.
   */
  bloom(ctx: CanvasRenderingContext2D, zid: ZoneId): void {
    const g = GRADE[zid];
    const detail = graphics().bloom;
    if (g.bloom <= 0 || detail === 0) return;
    const src = ctx.canvas;
    const b = this.bctx;
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'source-over';
    b.imageSmoothingEnabled = true;
    b.imageSmoothingQuality = HD.s > 2 ? 'medium' : 'low';
    b.clearRect(0, 0, BW, BH);
    const w = detail === 1 ? 120 : 240;
    const h = detail === 1 ? 68 : 135;
    const sw = detail === 1 ? 60 : 120;
    const sh = detail === 1 ? 34 : 68;
    b.drawImage(src, 0, 0, src.width, src.height, 0, 0, w, h);
    b.imageSmoothingQuality = 'low';
    b.drawImage(this.buf, 0, 0, w, h, 0, 136, sw, sh);
    b.globalCompositeOperation = 'multiply';
    for (let i = 0; i < g.pow; i++) b.drawImage(this.buf, 0, 136, sw, sh, 0, 136, sw, sh);
    b.globalCompositeOperation = 'source-over';
    if (detail === 2) b.drawImage(this.buf, 0, 136, 120, 68, 128, 136, 60, 34);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    if (detail === 2) {
      ctx.globalAlpha = g.bloom * 0.55;
      ctx.drawImage(this.buf, 0, 136, 120, 68, 0, 0, src.width, src.height);
      ctx.globalAlpha = g.bloom;
      ctx.drawImage(this.buf, 128, 136, 60, 34, 0, 0, src.width, src.height);
    } else {
      ctx.globalAlpha = g.bloom;
      ctx.drawImage(this.buf, 0, 136, sw, sh, 0, 0, src.width, src.height);
    }
    ctx.restore();
  }

  /** Красная кайма: удар по герою или последнее сердце. */
  hurt(ctx: CanvasRenderingContext2D, k: number): void {
    if (k <= 0.01) return;
    ctx.globalAlpha = Math.min(1, k);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.hurtVig, 0, 0, VIEW_W, VIEW_H);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
  }
  crt(ctx: CanvasRenderingContext2D): void {
    ctx.drawImage(this.scan, 0, 0);
  }
}

let post: Post | null = null;
export function getPost(): Post {
  if (!post || post.scale !== bakeScale() || post.epoch !== FRAME.epoch) post = new Post();
  return post;
}
