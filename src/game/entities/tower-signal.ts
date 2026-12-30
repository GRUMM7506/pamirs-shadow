import { TILE } from '../../config';
import { TOWER_SIGNAL } from '../../world/expedition-hisor-tower';
import type { Play } from '../play';
import { MovingPlatform } from './mech';

/** A suspended signalman's basket with visible rope and counterweight. Only the
 *  plank is a collider, as on other moving platforms. Dock at either end long
 *  enough to board/leave with touch; the lower gallery always remains open. */
export class TowerSignalBasket extends MovingPlatform {
  constructor(p:Play){const s=TOWER_SIGNAL.platform;super(p,s.x,s.y,s.w,s.dx,s.dy,s.period);}
  override update(p:Play):void{
    const clock=this.t,half=this.period/2,hold=32;
    const stroke=Math.floor(clock/half);
    const u=Math.max(0,Math.min(1,(clock%half-hold)/(half-2*hold)));
    this.t=(stroke+u)*half;
    try{super.update(p);}finally{this.t=clock;}
  }
  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void{
    const top=y-this.y+8*TILE,weightY=top+24+(this.oy-this.y),weightX=x-2*TILE;
    // The workshop pulley and weights follow the actual collision surface;
    // no bright secret icon, nor a fake landing surface on the counterweight.
    c.fillStyle='#382e39';c.fillRect(weightX-4,top,x+this.w-weightX+4,5);
    c.fillStyle='#8c7764';c.fillRect(weightX-3,top+1,x+this.w-weightX+2,2);
    for(const u of [x+5,x+this.w-5]){
      c.fillStyle='#241d28';c.fillRect(u-1,top+5,3,y-top-5);
      c.fillStyle='#ad9575';c.fillRect(u,top+5,1,y-top-5);
      c.fillStyle='#584944';c.fillRect(u-4,top+4,9,5);
    }
    c.fillStyle='#9b9179';c.fillRect(weightX,top+4,1,weightY-top-4);
    c.fillStyle='#493c40';c.fillRect(weightX-4,weightY,9,13);
    c.fillStyle='#8a7669';c.fillRect(weightX-3,weightY+1,6,2);
    c.fillStyle='#372a37';c.fillRect(x,y,this.w,8);
    c.fillStyle='#b48b63';c.fillRect(x,y,this.w,2);
    c.fillStyle='#66503e';c.fillRect(x+1,y+2,this.w-2,5);
    for(let i=1;i<4;i++){c.fillStyle='#3e3540';c.fillRect(x+i*TILE-1,y+1,1,5);}
    // Worn white cloth is a small visual clue to the work above.
    c.fillStyle='#766c64';c.fillRect(x+this.w-12,y+2,10,9);
    c.fillStyle='#cdc1a5';c.fillRect(x+this.w-11,y+3,8,6);
    c.fillRect(x+this.w-9,y+9,4,2);
  }
}

/** The cache/caption are physically inside the upper gallery; neither light,
 *  a long sword, nor proximity from the dry gallery can reveal them. */
export function towerSignalEntered(p:Play):boolean {
  const q=p.player,[l,t,r]=TOWER_SIGNAL.pocket;
  return q.onGround&&!q.inWater&&q.bottom===TOWER_SIGNAL.floor*TILE&&q.y>=t*TILE&&
    q.x>=l*TILE&&q.x+q.body.w<=(r+1)*TILE;
}
