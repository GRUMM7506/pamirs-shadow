import { VIEW_H, VIEW_W } from '../config';
import { drawText } from '../gfx/font';
import type { Play } from '../game/play';
import type { Modal } from './modal';

export class MapView implements Modal {
  done = false;
  constructor(readonly play: Play) {}
  update(p: Play): void {
    if (p.input.pressed('map') || p.input.pressed('back') || p.input.pressed('pause')) this.done = true;
  }
  render(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(7,4,13,0.85)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawText(ctx, 'Карта', VIEW_W / 2, 20, { align: 'center', scale: 2 });
  }
}
