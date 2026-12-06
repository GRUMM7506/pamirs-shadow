/** Пост-эффекты: виньетка, CRT-сканлайны (заранее отрисованные слои — дёшево). */
import { VIEW_H, VIEW_W } from '../config';
import { makeCanvas } from './canvas';

class Post {
  private vig: HTMLCanvasElement;
  private scan: HTMLCanvasElement;
  constructor() {
    this.vig = makeCanvas(VIEW_W, VIEW_H);
    const v = this.vig.getContext('2d')!;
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
    ctx.drawImage(this.vig, 0, 0);
  }
  crt(ctx: CanvasRenderingContext2D): void {
    ctx.drawImage(this.scan, 0, 0);
  }
}

let post: Post | null = null;
export function getPost(): Post {
  return (post ??= new Post());
}
