import { TILE } from '../../config';
import { Entity } from '../entity';
import type { Play } from '../play';

/** Лопасти и привод засовов показывают, какая часть водосброса ещё работает. */
export class FloodMachinery extends Entity {
  constructor(tx: number, ty: number, readonly latch: string) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 64;
    this.h = 64;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const released = !!p.save.flags[this.latch];
    ctx.fillStyle = '#293b4b';
    ctx.fillRect(x + 29, y - 48, 6, 112);
    ctx.fillStyle = released ? '#76c7bd' : '#b89263';
    ctx.fillRect(x + 30, y - 45, 2, 105);
    ctx.strokeStyle = '#71818b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 32, y + 32, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 32, y + 32);
    ctx.rotate(released ? 0.3 : p.roomTime * 0.025);
    for (let blade = 0; blade < 8; blade++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#687887';
      ctx.fillRect(-2, 0, 4, 26);
      ctx.fillStyle = '#b09a7b';
      ctx.fillRect(-6, 20, 12, 5);
    }
    ctx.restore();
    ctx.fillStyle = '#c7b893';
    ctx.fillRect(x + 28, y + 28, 8, 8);
    ctx.fillStyle = released ? '#7ed6bb' : '#d4a35b';
    ctx.fillRect(x + 27, y - 21, 10, 7);
  }
}
