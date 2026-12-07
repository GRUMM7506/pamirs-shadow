/** Пост-эффекты: виньетка, CRT-сканлайны (заранее отрисованные слои — дёшево). */
import { VIEW_H, VIEW_W } from '../config';
import { makeCanvas } from './canvas';
import { bakeScale } from './hd';

class Post {
  private vig: HTMLCanvasElement;
  private scan: HTMLCanvasElement;
  private hurtVig: HTMLCanvasElement;
  /** Масштаб, в котором запечены виньетки. */
  readonly scale: number;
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
  vignette(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.vig, 0, 0, VIEW_W, VIEW_H);
    ctx.imageSmoothingEnabled = false;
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
  if (!post || post.scale !== bakeScale()) post = new Post();
  return post;
}
