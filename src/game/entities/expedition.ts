import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { carriageMotor } from '../../gfx/city-hardware';
import { lowApproach,ROAD_DOCK,varzobRoadDock,varzobLiftTrack } from '../../gfx/varzob-route-readability';
import { Entity } from '../entity';
import type { Play } from '../play';
import { MovingPlatform } from './mech';
import { windLedgeWind } from '../../world/expedition-wind-ledge';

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
    const ink = '#1f142a', iron = '#45567a', brass = '#63b2ca';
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
      carriageMotor(c, u, top, Math.floor((this.y-this.oy)/2)%4);
      c.fillStyle = iron;
      c.fillRect(u-2,y-4,5,4);
    }
    carriageMotor(c, anchor, top, Math.floor((this.y-this.oy)/2)%4);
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
  private readonly routeTrack: ReturnType<typeof varzobLiftTrack>;
  private readonly roadDock: boolean;
  constructor(p:Play,tx:number,ty:number,tw:number,dx:number,dy:number,period:number){
    super(p,tx,ty,tw,dx,dy,period);
    // Resolve once per actor creation, never allocate/scan RoomDef per frame.
    this.routeTrack=p.def?varzobLiftTrack(p.def,this.ox,this.oy,this.w,dy,period):undefined;
    this.roadDock=!!this.routeTrack&&varzobRoadDock(p.def);
  }
  override render(c: CanvasRenderingContext2D, p: Play, x: number, y: number) {
    const track=this.routeTrack;
    if(track){
      // Fixed suspension runs from the upper guide to the actual interpolated
      // cradle; the old motor must not appear to float up and down the shaft.
      const top=y-this.y+(track.y+track.dy-1)*TILE;
      for(const u of [x+7,x+this.w-8]){
        c.fillStyle='#34454c';c.fillRect(u-1,top,3,Math.max(0,y-top));
        c.fillStyle='#93a7a0';c.fillRect(u,top,1,Math.max(0,y-top));
        c.fillStyle='#354247';c.fillRect(u-4,y-10,8,12);
        c.fillStyle='#c09d72';c.fillRect(u-3,y-8,6,2);
      }
      super.render(c,p,x,y);
      // The real collision bed retains the continuous landing top.
      c.fillStyle='#8daba7';c.fillRect(x+1,y,this.w-2,1);
      for(const u of [x+4,x+this.w-7]){
        c.fillStyle='#202c34';c.fillRect(u-2,y+1,5,6);
        c.fillStyle='#dbb37c';c.fillRect(u-1,y+2,3,2);
      }
      // Travel direction and lower approach read from the real solid,
      // not an invented schedule or a guarantee of a successful jump.
      if(this.roadDock){
        const dockX=x-this.x+ROAD_DOCK.markX*TILE+9,dockY=y-this.y+ROAD_DOCK.y*TILE;
        const near=lowApproach(this.oy,this.y,this.solid.dy);
        c.fillStyle=near?'#ffca7f':'#876d50';c.fillRect(dockX-2,dockY-17,4,3);
      }
      const direction=Math.sign(this.solid.dy);
      if(direction){
        const mid=x+this.w/2,tip=y+3*direction-6;
        c.fillStyle='#d1b88d';
        for(let i=0;i<3;i++)c.fillRect(mid-i,tip-i*direction,1+i*2,1);
      }
      return;
    }
    const top = y - 6 * TILE;
    for (const u of [x + 4, x + this.w - 5]) {
      carriageMotor(c,u,top,Math.abs(Math.round(this.x/2))%4);
      c.fillStyle = '#23152c';
      c.fillRect(u - 1, top, 3, y - top);
      c.fillRect(u - 4, top + 3, 9, 3);
      c.fillStyle = '#5a89a1';
      c.fillRect(u, top + 2, 1, y - top - 2);
      c.fillRect(u - 2, top + 3, 5, 3);
      c.fillStyle = '#67f4ef';
      c.fillRect(u - 1, top + 4, 3, 1);
      for (let j = 10; j < y - top; j += 20) c.fillRect(u - 1, top + j, 3, 2);
    }
    super.render(c, p, x, y);
    for (let i = 0; i < this.w; i += 8) {
      c.fillStyle = i % 16 ? '#4aa8c6' : '#29314e';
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
  post: 'СВЯЗЬ',
  night: 'ШАБ',
  wire: 'ХАТ',
  line: 'АЛО',
  window: '04',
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
  override render(c: CanvasRenderingContext2D, p: Play, x: number, y: number) {
    if (this.kind === 'wind-ledge') {
      const gust = windLedgeWind(54 * TILE, 33.4 * TILE, p.time) / .36;
      for (const offset of [0, this.w - 1]) {
        c.fillStyle = '#553e44';
        c.fillRect(x + offset - 2, y - 2, 5, TILE * 4 + 2);
        c.fillStyle = '#aa876c';
        c.fillRect(x + offset - 1, y - 2, 1, TILE * 4 + 2);
        c.fillStyle = '#868a99';
        c.fillRect(x + offset - 4, y + TILE * 4 - 5, 8, 5);
      }
      for (let i = 0; i < this.w; i++) {
        const sag = Math.round(4 * Math.sin(i * Math.PI / this.w));
        c.fillStyle = '#a78a74';
        c.fillRect(x + i, y + sag, 1, 1);
        if (i < 8 || i > this.w - 8 || (i - 8) % 16) continue;
        for (let k = 0; k < 12; k++) {
          const shift = Math.round(k * (.82 * gust + .065 * Math.sin(p.time * .13 + k * .35 + i)));
          const tailY = Math.round(k * (1 - .32 * gust));
          c.fillStyle = k === 2 || k === 9 ? '#e7b582' : (i % 32 === 8 ? '#be6667' : '#ba995a');
          c.fillRect(x+i-2+shift,y+sag+1+tailY,k<8?5:3,1);
        }
      }
      return;
    }
    if (this.kind === 'kishlak') {
      // Tie both ends to actual posts on the western stone approach. Only
      // the tails lift in the gust; the rope and its dowels stay fixed.
      const span = this.w - 1;
      for (const i of [0, span]) {
        c.fillStyle = '#644c46';
        c.fillRect(x + i - 1, y - 2, 3, TILE * 4 + 2);
        c.fillStyle = '#ad886f';
        c.fillRect(x + i - 1, y - 2, 1, TILE * 4 + 2);
      }
      for (let i = 0; i <= span; i++) {
        const sag = Math.round(5 * Math.sin(i * Math.PI / span));
        c.fillStyle = '#ae9180';
        c.fillRect(x + i, y + sag, 1, 1);
        if (i < 8 || i > span - 8 || (i - 8) % 16 !== 0) continue;
        const col = ['#9b4f47', '#bbb0a0', '#686f96'][(i - 8) / 16 % 3]!;
        const wave = (k: number) => Math.round(k * (0.16 + 0.2 * Math.sin(p.time * 0.11 + i + k * 0.28)));
        for (let k = 0; k < 11; k++) {
          c.fillStyle = k % 4 === 0 ? '#dbb78b' : col;
          c.fillRect(x + i + wave(k), y + sag + 1 + k, k < 8 ? 9 : 7, 1);
        }
      }
      return;
    }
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
