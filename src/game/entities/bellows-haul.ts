import { TILE } from '../../config';
import { BELLOWS_HAUL } from '../../world/fann-bellows';
import { Entity } from '../entity';
import type { Play } from '../play';
import { MovingPlatform } from './mech';

/** Cable-driven ore skips: a one-way load bed, not a wall in the service road. */
export class BellowsHaul extends MovingPlatform {
  override update(p:Play):void{
    const clock=this.t,half=this.period/2,hold=24;
    // A short loading stop at each end: enough time to see and board on touch.
    // Use the ordinary platform sweep/carry code; never change world or input time.
    const stroke=Math.floor(clock/half);
    const u=Math.max(0,Math.min(1,(clock%half-hold)/(half-2*hold)));
    this.t=(stroke+u)*half;
    try { super.update(p); } finally { this.t=clock; }
  }
  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void {
    const w=this.w;
    // Only these four warm planks are footholds. Rope and low wheels have no collision.
    c.fillStyle='#291f26';c.fillRect(x,y,w,8);
    c.fillStyle='#ac825b';c.fillRect(x,y,w,2);
    c.fillStyle='#74553c';c.fillRect(x+1,y+2,w-2,3);
    for(let i=1;i<4;i++){c.fillStyle='#413039';c.fillRect(x+i*16-1,y+1,1,4);}
    c.fillStyle='#49404a';c.fillRect(x+3,y+6,w-6,4);
    c.fillStyle='#a08470';c.fillRect(x+4,y+6,w-8,1);
    for(const centre of [8,w-8]){
      c.fillStyle='#322c37';c.fillRect(x+centre-3,y+7,6,4);c.fillRect(x+centre-2,y+6,4,6);
      c.fillStyle='#a99b89';c.fillRect(x+centre-1,y+8,3,2);
      // Visible spoke motion follows actual translation and freezes at the docks.
      const k=Math.floor(this.x/4)%4;
      c.fillStyle='#5b5057';c.fillRect(x+centre+[-2,0,1,-1][k]!,y+[8,8,9,10][k]!,1,1);
    }
    // Slack line leads towards the *other* skip, not into the walls or the pump.
    const right=this.dxT>0,mouth=x+(right?w:0);
    c.fillStyle='#82705c';c.fillRect(right?mouth:mouth-6,y+6,6,1);
    c.fillRect(right?mouth+6:mouth-12,y+7,6,1);
  }
}

/** Recessed rack and wall bolts, separate from moving beds so the rail never swims with interpolation. */
export class BellowsHaulRail extends Entity {
  constructor(tx:number,ty:number){super();this.x=tx*TILE;this.y=ty*TILE;this.touchDamage=0;}
  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void{
    for(const track of BELLOWS_HAUL){
      const from=x+(Math.min(track.x,track.x+track.dx)-BELLOWS_HAUL[0].x)*TILE;
      const wide=(Math.abs(track.dx)+track.w)*TILE;
      c.fillStyle='#403a44';c.fillRect(from,y+11,wide,2);
      // Wall-mounts stop at the rail: keep the walkable lower road visually open.
      for(let d=6;d<wide;d+=80){
        c.fillStyle='#514950';c.fillRect(from+d,y+5,2,8);
        c.fillStyle='#817365';c.fillRect(from+d,y+5,2,1);
      }
      c.fillStyle='#766762';c.fillRect(from,y+11,4,2);c.fillRect(from+wide-4,y+11,4,2);
    }
  }
}
