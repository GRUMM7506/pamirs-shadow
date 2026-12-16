import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { drawStoryProp } from '../../gfx/story-props';
import { Entity } from '../entity';
import type { Play } from '../play';
import { MovingPlatform } from './mech';

// The folded canopy is visible at the spikes but becomes a perch only at the stop.
export class MarketLift extends MovingPlatform {
  constructor(
    p: Play,
    x: number,
    y: number,
    w: number,
    readonly flag: string,
  ) {
    super(p, x, y, w, 0, 0, 1);
    if (!p.save.flags[flag]) {
      this.y = this.solid.y = this.oy + 3 * TILE;
      this.solid.active = false;
    }
  }
  override update(p: Play) {
    if (!p.save.flags[this.flag]) return;
    this.y = this.solid.y = Math.max(this.oy, this.y - 2);
    this.solid.active = this.y === this.oy;
  }
  override render(c: CanvasRenderingContext2D, p: Play, x: number, y: number) {
    const top = y + this.oy - this.y - 57;
    const anchor = x - 6*TILE + 8;
    const ink = '#1f142a', iron = '#725366', brass = '#c78d57';
    // One continuous head beam, suspended at both ends. The lever drives
    // the left ratchet, the belt turns both sheaves at the same speed.
    const ceiling = y-this.y+TILE;
    c.fillStyle = ink;
    c.fillRect(anchor-5,top-6,x+this.w-anchor+9,7);
    c.fillStyle = iron;
    c.fillRect(anchor-4,top-5,x+this.w-anchor+7,2);
    c.fillRect(anchor-2,top,4,57);
    c.fillStyle = brass;
    c.fillRect(anchor,top,1,57);
    for (const u of [x + 3, x + this.w - 5]) {
      c.fillStyle = ink;
      c.fillRect(u-1,top,3,y-top);
      c.fillRect(u-2,ceiling,4,top-ceiling-3);
      c.fillStyle = iron;
      c.fillRect(u,ceiling,1,top-ceiling);
      c.fillStyle = brass;
      c.fillRect(u,top,1,y-top);
      for(let v=y-7;v>top+6;v-=12) c.fillRect(u-1,v,3,1);
      drawStoryProp(c, 'pulley', u, top, Math.floor((this.y-this.oy)/2)%4);
      c.fillStyle = iron;
      c.fillRect(u-2,y-4,5,4);
    }
    drawStoryProp(c, 'pulley', anchor, top, Math.floor((this.y-this.oy)/2)%4);
    super.render(c, p, x, y);
    c.fillStyle = this.solid.active ? '#59ffdb' : '#ffd270';
    c.fillRect(x, y, this.w, 1);
    for (let i = 0; i < this.w; i += 8) {
      c.fillStyle = i % 16 ? '#d14357' : '#ffae52';
      c.fillRect(x + i, y + 7, 8, 5);
      c.fillRect(x + i + 2, y + 12, 4, 2);
    }
  }
}

// Rollers ride the fixed track at y=5. Use the interpolated carriage
// position so the suspension never moves ahead of the collision surface.
export class PostCradle extends MovingPlatform {
  override render(c: CanvasRenderingContext2D, p: Play, x: number, y: number) {
    const top = y - 6 * TILE;
    for (const u of [x + 4, x + this.w - 5]) {
      drawStoryProp(c,'pulley',u,top,Math.abs(Math.round(this.x/2))%4);
      c.fillStyle = '#23152c';
      c.fillRect(u - 1, top, 3, y - top);
      c.fillRect(u - 4, top + 3, 9, 3);
      c.fillStyle = '#986960';
      c.fillRect(u, top + 2, 1, y - top - 2);
      c.fillRect(u - 2, top + 3, 5, 3);
      c.fillStyle = '#ffbc65';
      c.fillRect(u - 1, top + 4, 3, 1);
      for (let j = 10; j < y - top; j += 20) c.fillRect(u - 1, top + j, 3, 2);
    }
    super.render(c, p, x, y);
    for (let i = 0; i < this.w; i += 8) {
      c.fillStyle = i % 16 ? '#e59340' : '#733956';
      c.fillRect(x + i, y + 7, 8, 3);
    }
  }
}
const words: Record<string, string> = {
  market: 'БОЗОР',
  osh: 'ОШ',
  bread: 'НОН',
  tea: 'СОМОН',
  relay: 'ПОЧТА',
  post: 'СЕДА',
  night: 'ШАБ',
  wire: 'ХАТ',
  line: 'АЛО',
  window: 'СЕДА',
  maker: 'УСТО',
  call: 'АЛО',
  letter: 'ЧОЙ',
};
// Backlit embroidery. The repeated chevrons connect the two dash runs.
// No collision, even where the fabric hangs low.
export class Cloth extends Entity {
  constructor(
    tx: number,
    ty: number,
    tw: number,
    readonly kind: string,
  ) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = tw * TILE;
    this.h = 20;
  }
  override render(c: CanvasRenderingContext2D, _p: Play, x: number, y: number) {
    const teal = this.kind === 'practice' || this.kind === 'dash' || this.kind === 'down',
      tilt = this.kind === 'letter';
    const col = teal ? '#62ffeb' : tilt ? '#ff699d' : '#ffd184';
    c.save();
    c.translate(x + this.w / 2, y);
    if (tilt) c.rotate(-0.09);
    const half = this.w / 2;
    for (let i = -half; i < half; i++) {
      const v = Math.round(6 * (1 - (i / half) ** 2));
      c.fillStyle = '#29142c';
      c.fillRect(i, v - 1, 1, 3);
      c.fillStyle = col;
      c.fillRect(i, v, 1, 1);
      if ((i + half) % 16 === 8) {
        c.fillStyle = teal ? '#14525b' : '#872647';
        c.fillRect(i - 5, v + 1, 11, 7);
        c.fillRect(i - 3, v + 8, 7, 2);
        c.fillStyle = col;
        c.fillRect(i - 1, v + 3, 3, 4);
        c.fillRect(i, v + 10, 1, 3);
      }
    }
    if (teal) {
      if (this.kind === 'down') {
        c.translate(12, 0);
        c.rotate(Math.PI / 2);
      }
      c.scale(this.kind === 'practice' ? -1 : 1, 1);
      for (const i of [-12, 0, 12]) {
        c.fillStyle = col;
        for (let j = -4; j <= 4; j++) c.fillRect(i - Math.abs(j), 11 + j, 3, 1);
      }
    } else {
      c.fillStyle = '#1e1029';
      c.fillRect(-23, 1, 46, 16);
      c.strokeStyle = col;
      c.strokeRect(-22.5, 1.5, 45, 15);
      drawText(c, words[this.kind] ?? 'БОЗОР', 0, 4, { align: 'center', color: col });
    }
    c.restore();
  }
  override lights(p: Play) {
    p.lightLayer.add(
      this.cx,
      this.cy,
      52,
      this.kind === 'dash' || this.kind === 'practice' ? '#3ceac8' : '#ffaf54',
      0.54,
      0.14,
    );
  }
}
