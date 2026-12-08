/** Атлас спрайтов: упаковка «полками», зеркальные и белые (для вспышки) копии, анимации. */
import { makeCanvas } from './canvas';
import type { Pix } from './pixels';
import { snap } from './hd';

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Точка привязки внутри кадра (обычно центр ног). */
  ax: number;
  ay: number;
  /** Смещение зеркальной копии и белой копии в атласе. */
  fx: number;
  fy: number;
  wx: number;
  wy: number;
  /** Свой лист (враги); без него — общий атлас. */
  src?: CanvasImageSource;
}

export interface Anim {
  frames: Frame[];
  durs: number[];
  loop: boolean;
  total: number;
}

const SIZE = 2048;

class Atlas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  frames = new Map<string, Frame>();
  anims = new Map<string, Anim>();
  private sx = 0;
  private sy = 0;
  private shelfH = 0;
  constructor() {
    this.canvas = makeCanvas(SIZE, SIZE);
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
  }

  private alloc(w: number, h: number): [number, number] {
    if (this.sx + w + 1 > SIZE) {
      this.sx = 0;
      this.sy += this.shelfH + 1;
      this.shelfH = 0;
    }
    if (this.sy + h > SIZE) throw new Error('Атлас переполнен');
    const r: [number, number] = [this.sx, this.sy];
    this.sx += w + 1;
    this.shelfH = Math.max(this.shelfH, h);
    return r;
  }

  add(name: string, pix: Pix, ax = Math.floor(pix.w / 2), ay = pix.h, opts: { flip?: boolean; white?: boolean } = {}): Frame {
    const src = pix.toCanvas();
    const [x, y] = this.alloc(pix.w, pix.h);
    this.ctx.drawImage(src, x, y);
    let fx = x;
    let fy = y;
    let wx = x;
    let wy = y;
    if (opts.flip !== false) {
      [fx, fy] = this.alloc(pix.w, pix.h);
      this.ctx.save();
      this.ctx.translate(fx + pix.w, fy);
      this.ctx.scale(-1, 1);
      this.ctx.drawImage(src, 0, 0);
      this.ctx.restore();
    }
    if (opts.white) {
      // белая копия (и зеркальная белая рядом)
      [wx, wy] = this.alloc(pix.w * 2 + 1, pix.h);
      const tmp = makeCanvas(pix.w * 2 + 1, pix.h);
      const t = tmp.getContext('2d')!;
      t.drawImage(src, 0, 0);
      t.save();
      t.translate(pix.w * 2 + 1, 0);
      t.scale(-1, 1);
      t.drawImage(src, 0, 0);
      t.restore();
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = '#fff';
      t.fillRect(0, 0, tmp.width, tmp.height);
      this.ctx.drawImage(tmp, wx, wy);
    }
    const f: Frame = { x, y, w: pix.w, h: pix.h, ax, ay, fx, fy, wx, wy };
    this.frames.set(name, f);
    return f;
  }

  anim(name: string, frameNames: string[], durs: number | number[], loop = true): void {
    const frames = frameNames.map((n) => {
      const f = this.frames.get(n);
      if (!f) throw new Error('Нет кадра ' + n);
      return f;
    });
    const d = typeof durs === 'number' ? frames.map(() => durs) : durs;
    this.anims.set(name, { frames, durs: d, loop, total: d.reduce((a, b) => a + b, 0) });
  }

  get(name: string): Frame {
    const f = this.frames.get(name);
    if (!f) throw new Error('Нет спрайта ' + name);
    return f;
  }
}

let atlas: Atlas | null = null;
export function getAtlas(): Atlas {
  return (atlas ??= new Atlas());
}

/** Кадр анимации по времени (в тиках). */
export function animFrame(a: Anim, t: number): Frame {
  let tt = a.loop ? t % a.total : Math.min(t, a.total - 1);
  for (let i = 0; i < a.frames.length; i++) {
    tt -= a.durs[i]!;
    if (tt < 0) return a.frames[i]!;
  }
  return a.frames[a.frames.length - 1]!;
}

/**
 * Нарисовать кадр так, чтобы точка привязки оказалась в (x, y).
 * flip — зеркально, white — белая вспышка, sx/sy — сквош/стретч.
 */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  f: Frame,
  x: number,
  y: number,
  flip = false,
  white = false,
  sx = 1,
  sy = 1,
): void {
  const at = f.src ?? getAtlas().canvas;
  let srcX: number;
  let srcY: number;
  if (white) {
    srcX = flip ? f.wx + f.w + 1 : f.wx;
    srcY = f.wy;
  } else {
    srcX = flip ? f.fx : f.x;
    srcY = flip ? f.fy : f.y;
  }
  const ax = flip ? f.w - f.ax : f.ax;
  if (sx === 1 && sy === 1) {
    ctx.drawImage(at, srcX, srcY, f.w, f.h, snap(x - ax), snap(y - f.ay), f.w, f.h);
  } else {
    // сквош и стретч плавные: на HD-холсте кадр тянется с шагом в настоящий пиксель
    const w = snap(f.w * sx);
    const h = snap(f.h * sy);
    ctx.drawImage(at, srcX, srcY, f.w, f.h, snap(x - ax * sx), snap(y - f.ay * sy), w, h);
  }
}

export function drawSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, flip = false, white = false): void {
  drawFrame(ctx, getAtlas().get(name), x, y, flip, white);
}
