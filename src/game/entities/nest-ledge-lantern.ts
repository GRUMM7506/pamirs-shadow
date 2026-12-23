import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import { NEST_LEDGE_WORDS } from '../../story/expedition-nest-ledge';
import { LOW_LAYOUT } from '../../world/low-route';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';
import { promptLabel } from '../../ui/labels';

export const NEST_LEDGE_LANTERN = 'v_low_red_lantern';
const BRAKE_THRESHOLD = 2.4;
const BRAKED_SPEED = 1.05;
const SOCKET_X = (LOW_LAYOUT.lantern[0] + .5) * TILE;
const SOCKET_FLOOR = (LOW_LAYOUT.lantern[1] + 1) * TILE;
const CORD = LOW_LAYOUT.tether;
const ROPE_X = (CORD.x + .5) * TILE;
const TOP = CORD.top * TILE + 6;
const BOTTOM = (CORD.bottom + 1) * TILE - 4;
const RED = '#ef956d';
const paint = (c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void => {
  c.fillStyle = color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
};

const dry = (p:Play):boolean => p.player.state==='normal' && !p.player.inWater && !p.player.wading;
const lit = (p:Play):boolean => (p.save.flags[NEST_LEDGE_LANTERN]??0)>0;

export class NestLedgeLantern extends Entity {
  private usedThisDescent = false;
  private taut = 0;
  /** Number of real catches by this room instance; neither damage nor progression. */
  catches = 0;

  constructor() {
    super();
    this.x = SOCKET_X - 12;
    this.y = TOP - 5;
    this.w = (CORD.right + 1) * TILE - this.x;
    this.h = SOCKET_FLOOR - this.y;
  }

  nearRope(p:Play):boolean {
    const pl=p.player;
    const armY = pl.y + 7;
    if (!dry(p) || pl.cx < CORD.left*TILE || pl.cx >= CORD.right*TILE ||
        Math.abs(pl.cx-ROPE_X)>21 || armY<TOP+6 || armY>BOTTOM-7) return false;
    // The cord must be visible from the hand, not caught through the masonry.
    const left=Math.floor(Math.min(pl.cx,ROPE_X));
    const width=Math.ceil(Math.abs(pl.cx-ROPE_X))+1;
    return !p.map.solidRect(left,Math.floor(armY),width,1);
  }

  nearLantern(p:Play):boolean {
    const pl=p.player, tx=LOW_LAYOUT.lantern[0], ty=LOW_LAYOUT.lantern[1];
    if (!dry(p) || !pl.onGround || !pl.body.onGround(p.map) || pl.bottom!==SOCKET_FLOOR ||
        Math.abs(pl.cx-SOCKET_X)>21 || p.map.get(tx,ty+1)!==T.SOLID) return false;
    return !p.map.solidRect(Math.floor(Math.min(pl.cx,SOCKET_X)),SOCKET_FLOOR-10,
      Math.ceil(Math.abs(pl.cx-SOCKET_X))+1,1);
  }

  override update(p:Play):void {
    if (this.taut>0) this.taut--;
    if (p.modal) return;
    const pl=p.player;
    if (pl.onGround) this.usedThisDescent=false;
    if (!pl.onGround && !this.usedThisDescent && p.input.down('up') &&
        pl.body.vy>=BRAKE_THRESHOLD && this.nearRope(p)) {
      this.usedThisDescent=true;
      this.taut=38;
      this.catches++;
      pl.body.vy=BRAKED_SPEED;
      pl.fallPeak=Math.min(pl.fallPeak,BRAKED_SPEED);
      sound.sfx('clink',0.87,0.5);
    }
    if (lit(p) || !p.input.pressed('up') || p.input.pressed('attack') || !this.nearLantern(p)) return;
    p.input.consume();
    p.save.flags[NEST_LEDGE_LANTERN]=1;
    p.autosave();
    p.toastMsg(NEST_LEDGE_WORDS[p.game.settings.lang].lit,RED);
    sound.sfx('lamp',0.88,0.55);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const dx=x-this.x,dy=y-this.y,bx=dx+ROPE_X,by=dy+TOP,fx=dx+SOCKET_X,fy=dy+SOCKET_FLOOR;
    const done=lit(p);
    // The iron bracket crosses into the real wall at CORD.right, with visible pins
    // right at the rock face. The cord hangs vertically from the pulley.
    const wallX=dx+CORD.right*TILE;
    paint(c,'#39383c',bx-3,by-5,wallX-bx+4,7);
    paint(c,'#867665',bx-3,by-5,wallX-bx+3,2);
    paint(c,'#686063',wallX-4,by-5,4,10);
    paint(c,'#b8a187',wallX-3,by-3,2,2);
    paint(c,'#b8a187',wallX-3,by+2,2,2);
    paint(c,'#776666',bx-4,by-3,8,8);
    paint(c,'#b8a187',bx-2,by-1,4,4);
    paint(c,'#534240',bx-1,by+3,3,BOTTOM-TOP);
    for(let yy=TOP+5;yy<BOTTOM;yy+=7) {
      const wiggle=this.taut?0:Math.round(Math.sin((p.roomTime+yy)/19));
      paint(c,this.taut?'#ecb77e':done?'#b18d68':'#856953',bx+wiggle,dy+yy,1,4);
    }
    paint(c,'#65524c',bx-3,dy+BOTTOM-4,7,5);
    paint(c,'#a68865',bx-2,dy+BOTTOM-3,3,2);
    // Lantern on a fixed enamel pedestal. No glowing doorway or movement talent icon.
    paint(c,'#4b4141',fx-8,fy-5,16,5);
    paint(c,'#766357',fx-4,fy-15,8,10);
    paint(c,'#523c43',fx-6,fy-29,12,14);
    paint(c,'#bd7465',fx-6,fy-28,12,2);
    paint(c,done?'#ff976d':'#9a4f4d',fx-4,fy-25,8,7);
    if (done) paint(c,'#ffd5a0',fx-2,fy-24-(Math.floor(p.roomTime/10)%2),4,5);
    const words=NEST_LEDGE_WORDS[p.game.settings.lang];
    if (!done && this.nearLantern(p)) prompt(p,fx,fy-36,words.light);
    else {
      const pl=p.player;
      const poised=pl.onGround&&pl.bottom===CORD.top*TILE&&Math.abs(pl.cx-ROPE_X)<=21;
      if (poised) promptLabel(p,bx-13,by-20,words.brake,null);
      else if (!this.usedThisDescent&&!pl.onGround&&this.nearRope(p))
        promptLabel(p,bx-11,dy+pl.y-22,words.brake,null);
    }
  }

  override lights(p:Play):void {
    if (lit(p)) {
      p.lightLayer.add(SOCKET_X,SOCKET_FLOOR-22,54,'#f59b76',.56);
      p.lightLayer.add(ROPE_X,BOTTOM-29,36,'#e59871',.25);
    }
  }
}
