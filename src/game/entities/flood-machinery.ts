import { TILE } from '../../config';
import { drawStoryProp } from '../../gfx/story-props';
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
    const phase = released ? 8 : Math.floor(p.roomTime / 8) % 8;
    drawStoryProp(ctx, 'spillWheel', x + 32, y + 49, phase);
  }
}
