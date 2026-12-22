import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import { RIGGER_LAYOUT as R } from '../world/rigger-route';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const t=TILE, ink='#172a34', timber='#69534a', lit='#af845e', iron='#497277', rope='#b09064';
const row=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];

function rack(c:CanvasRenderingContext2D,r:RoomDef):void {
  const f=19, left=24, right=25;
  if(![left,right].every(x=>row(r,x,f)==='#'&&[1,2,3].every(d=>row(r,x,f-d)==='.')))return;
  const x=left*t+2,y=f*t-40,w=2*t-4;
  // This narrow rack meets the floor and is never a protruding platform.
  // The interactive knot and eventual float have separate live rendering.
  c.fillStyle=ink;c.fillRect(x,y,w,5);
  c.fillRect(x,y+3,5,37);c.fillRect(x+w-5,y+3,5,37);
  c.fillStyle=timber;c.fillRect(x+1,y+5,3,35);c.fillRect(x+w-4,y+5,3,35);
  c.fillRect(x+2,y+21,w-4,4);
  c.fillStyle=lit;c.fillRect(x+1,y+1,w-2,2);
  c.fillRect(x+3,y+21,w-6,1);
  for(const px of [x+1,x+w-4]){
    c.fillStyle=iron;c.fillRect(px-2,y+35,7,5);
    c.fillStyle=lit;c.fillRect(px+1,y+36,1,1);
  }
  c.fillStyle=ink;c.fillRect(x+8,y+7,12,13);
  c.fillStyle=rope;
  line(c,x+10,y+7,x+17,y+7);
  line(c,x+9,y+8,x+9,y+16);
  line(c,x+18,y+8,x+18,y+16);
  line(c,x+10,y+17,x+17,y+17);
  line(c,x+12,y+12,x+15,y+12);
  line(c,x+13,y+17,x+12,y+23);
}

function footBand(c:CanvasRenderingContext2D,r:RoomDef):void {
  const x=17,f=19;
  if(row(r,x,f)!=='#'||row(r,x+1,f)!=='#'||row(r,x,f-1)!=='.'||row(r,x+1,f-1)!=='.')return;
  const lx=x*t,y=f*t;
  c.fillStyle=ink;c.fillRect(lx+1,y-3,22,3);
  c.fillStyle=iron;c.fillRect(lx+2,y-2,20,2);
  c.fillStyle=lit;c.fillRect(lx+4,y-2,2,1);c.fillRect(lx+18,y-2,2,1);
}

// The bottom shaft board is in the widened turning pocket. Its back knee
// reaches real landing stone; the visible plank ends are not floating.
function lowerShaftKnee(c:CanvasRenderingContext2D,r:RoomDef):void {
  const [,x]=R.crown.rigger, top=R.treads.at(-1)!,base=R.landing[2];
  if(row(r,x,top)!=='='||row(r,x,base)!=='#')return;
  for(let y=top+1;y<base;y++)if(row(r,x,y)!=='.')return;
  const right=x*t+t-5, start=top*t+3, end=base*t;
  c.fillStyle=ink;c.fillRect(right-2,start,7,end-start);
  c.fillStyle=timber;c.fillRect(right,start+1,4,end-start-1);
  c.fillStyle=iron;c.fillRect(right-5,end-5,10,5);
  c.fillRect(right-4,start+2,9,4);
  c.fillStyle=lit;c.fillRect(right+1,end-3,2,1);
  c.fillStyle=iron;line(c,right-16,start+2,right,end-7,3);
}

export function lakeRiggerArchitecture(r:RoomDef):Paint|undefined {
  if(r.id!=='l_rigger'||r.zone!=='lake'||r.x!==-17||r.y!==-15||r.w!==1||r.h!==2||
     r.footprint?.join('/')!=='1/1')return undefined;
  return c=>{c.save();lowerShaftKnee(c,r);rack(c,r);footBand(c,r);c.restore();};
}
