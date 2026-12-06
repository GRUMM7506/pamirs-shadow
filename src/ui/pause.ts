import { VIEW_H, VIEW_W } from '../config';
import { drawText } from '../gfx/font';
import type { Play } from '../game/play';
import type { Modal } from './modal';

export class PauseMenu implements Modal {
  done = false;
  update(p: Play): void {
    if (p.input.pressed('pause') || p.input.pressed('back')) this.done = true;
  }
  render(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(7,4,13,0.7)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawText(ctx, 'Пауза', VIEW_W / 2, 100, { align: 'center', scale: 2 });
  }
}
