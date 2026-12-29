/**
 * Проезд камеры между комнатами. Раньше смену комнаты прятала чёрная шторка: 3–4 кадра полной тьмы,
 * затем новая комната с уже стоящей камерой — игрок терял героя и направление.
 *
 * Теперь в миг перехода последний вид старой комнаты (без героя и интерфейса) снимается на холст и
 * остаётся на своём месте в мире, а камера плавно доезжает от старого вида к новому. Герой всё это
 * время один, живой и управляемый: проезд — только рисунок, `Camera.x/y` и физика о нём не знают.
 */
import { TILE, VIEW_H, VIEW_W } from '../config';
import { CELL_H, CELL_W, ownsCell, type RoomDef } from '../world/room';
import { makeCanvas } from './canvas';

/** Видимый прямоугольник в пикселях мира (не комнаты). */
export interface WorldView {
  x: number;
  y: number;
  /** Ширина; высота следует из пропорций кадра. */
  w: number;
}

const CW = CELL_W * TILE;
const CH = CELL_H * TILE;
/** Мягкая кромка между старым и новым видом, пиксели мира. */
const FEATHER = 20;
const INK = '#05020a';
/** После долгой загрузки цикл догоняет время несколькими шагами подряд: столько ждём первого показа. */
const HOLD = 6;

/** Длина проезда: короткий сдвиг — быстро, целый экран — чуть дольше, но никогда не дольше ~0,45 с. */
export function glideFrames(dist: number): number {
  return Math.round(Math.max(12, Math.min(26, 10 + dist / 22)));
}

/** Сколько пути осталось (1 → 0): сразу быстро, чтобы новая комната открылась раньше, чем в неё вбежал герой. */
export function glideLeft(t: number, n: number): number {
  if (n <= 0) return 0;
  const p = Math.min(1, Math.max(0, t / n));
  return Math.pow(1 - p, 3);
}

/** Вид между старым и текущим: k = 1 — старый, 0 — новый. */
export function mixView(from: WorldView, to: WorldView, k: number): WorldView {
  return { x: to.x + (from.x - to.x) * k, y: to.y + (from.y - to.y) * k, w: to.w + (from.w - to.w) * k };
}

export class RoomGlide {
  private plate: HTMLCanvasElement | null = null;
  private from: WorldView = { x: 0, y: 0, w: VIEW_W };
  /** Комната, для которой снят вид; любая другая загрузка (чайхана, гибель) его отменяет. */
  private to = '';
  private t = 0;
  private n = 0;
  /** Сколько ещё шагов можно ждать первого кадра, не тратя на них проезд. */
  private hold = 0;

  get active(): boolean {
    return this.n > 0;
  }

  cancel(): void {
    this.n = 0;
    this.to = '';
  }

  /** Снять вид уходящей комнаты с холста кадра. На место новой комнаты ложится прозрачность. */
  capture(source: HTMLCanvasElement, view: WorldView, next: RoomDef): void {
    const w = source.width, h = source.height;
    if (!this.plate || this.plate.width !== w || this.plate.height !== h) this.plate = makeCanvas(w, h, true);
    const c = this.plate.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'copy';
    c.drawImage(source, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    const k = w / view.w;
    const vh = h / k;
    c.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
    // Прозрачны клетки новой комнаты. У границы со старой — мягкий край шириной FEATHER.
    for (let j = 0; j < next.h; j++) for (let i = 0; i < next.w; i++) {
      if (!ownsCell(next, i, j)) continue;
      const x = (next.x + i) * CW, y = (next.y + j) * CH;
      if (x >= view.x + view.w || x + CW <= view.x || y >= view.y + vh || y + CH <= view.y) continue;
      // насколько вид заходит за каждую грань, выходящую наружу новой комнаты
      const l = !ownsCell(next, i - 1, j) && view.x < x ? FEATHER : 0;
      const r = !ownsCell(next, i + 1, j) && view.x + view.w > x + CW ? FEATHER : 0;
      const u = !ownsCell(next, i, j - 1) && view.y < y ? FEATHER : 0;
      const d = !ownsCell(next, i, j + 1) && view.y + vh > y + CH ? FEATHER : 0;
      c.fillStyle = '#000';
      c.fillRect(x + l, y + u, CW - l - r, CH - u - d);
      const strip = (gx0: number, gy0: number, gx1: number, gy1: number, rx: number, ry: number, rw: number, rh: number): void => {
        const g = c.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        c.fillStyle = g;
        c.fillRect(rx, ry, rw, rh);
      };
      if (l) strip(x, 0, x + l, 0, x, y, l, CH);
      if (r) strip(x + CW, 0, x + CW - r, 0, x + CW - r, y, r, CH);
      if (u) strip(0, y, 0, y + u, x, y, CW, u);
      if (d) strip(0, y + CH, 0, y + CH - d, x, y + CH - d, CW, d);
    }
    c.globalCompositeOperation = 'source-over';
    this.from = { ...view };
    this.to = next.id;
    this.n = 0;
  }

  /** Новая комната загружена, камера встала на место: поехали. */
  start(room: string, to: WorldView): void {
    if (!this.plate || this.to !== room) {
      this.cancel();
      return;
    }
    this.to = '';
    this.t = 0;
    this.hold = HOLD;
    this.n = glideFrames(Math.hypot(this.from.x - to.x, this.from.y - to.y));
  }

  update(): void {
    if (this.n === 0 || this.hold-- > 0) return;
    if (++this.t >= this.n) this.n = 0;
  }

  /** Доля оставшегося пути на этот кадр. */
  left(alpha: number): number {
    // первый же кадр уже в пути: иначе прыжок вверх на миг уносит героя за край старого вида
    if (this.n === 0) return 0;
    this.hold = 0;
    return glideLeft(this.t + alpha, this.n);
  }

  view(to: WorldView, k: number): WorldView {
    return mixView(this.from, to, k);
  }

  /**
   * Положить старый вид поверх готового кадра. room — границы новой комнаты вместе с видимым запасом
   * у проёма: что не покрыли ни она, ни старый вид, остаётся толщей стены.
   */
  draw(ctx: CanvasRenderingContext2D, view: WorldView, room: { x: number; y: number; w: number; h: number }, k: number): void {
    const plate = this.plate;
    if (!plate) return;
    const z = VIEW_W / view.w;
    const sx = (x: number): number => (x - view.x) * z;
    const sy = (y: number): number => (y - view.y) * z;
    const x0 = Math.max(0, Math.min(VIEW_W, sx(room.x))), x1 = Math.max(0, Math.min(VIEW_W, sx(room.x + room.w)));
    const y0 = Math.max(0, Math.min(VIEW_H, sy(room.y))), y1 = Math.max(0, Math.min(VIEW_H, sy(room.y + room.h)));
    ctx.save();
    ctx.fillStyle = INK;
    if (x0 > 0) ctx.fillRect(0, 0, x0, VIEW_H);
    if (x1 < VIEW_W) ctx.fillRect(x1, 0, VIEW_W - x1, VIEW_H);
    if (y0 > 0) ctx.fillRect(0, 0, VIEW_W, y0);
    if (y1 < VIEW_H) ctx.fillRect(0, y1, VIEW_W, VIEW_H - y1);
    // в конце пути старый вид тает: под ним уже живой край соседней комнаты
    ctx.globalAlpha = Math.min(1, k / 0.12);
    ctx.imageSmoothingEnabled = view.w !== this.from.w;
    const w = this.from.w * z;
    ctx.drawImage(plate, sx(this.from.x), sy(this.from.y), w, (w * VIEW_H) / VIEW_W);
    ctx.restore();
  }
}
