import { TILE } from '../config';
import { FLUME_LAYOUT as F,isAuthoredFlume } from '../world/flume-route';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';
import { line } from './bossfx';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const shadow='#293638',iron='#50656a',wood='#5d4d44',warm='#9c8065';
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];

// Recessed guide irons are bolted to stone beside the cage. An authored
// missing stone interrupts the strip instead of leaving a fake climbable rail.
function guide(c:CanvasRenderingContext2D,r:RoomDef,col:number,top:number,end:number):void{
  for(let f=top;f<end;f++){
    if(tile(r,col-1,f)!=='#'||tile(r,col,f)!=='.')continue;
    const x=col*TILE+1,y=f*TILE;
    c.fillStyle=shadow;c.fillRect(x,y,5,TILE);
    c.fillStyle=iron;c.fillRect(x+1,y,2,TILE);
    if((f-top)%6===0){
      c.fillStyle=wood;c.fillRect(x-1,y+10,8,4);
      c.fillStyle=warm;c.fillRect(x+1,y+11,2,1);
    }
  }
}

export function flumeArchitecture(r:RoomDef):Paint|undefined{
  if(!isAuthoredFlume(r))return undefined;
  return c=>{
    c.save();
    guide(c,r,F.upper.x,F.upper.y+F.upper.dy,F.upper.y);
    guide(c,r,F.lower.x,F.lower.y+F.lower.dy,F.lower.y);
    const [l,rr,f]=F.bridge;
    if(tile(r,l-1,f)==='#'&&tile(r,rr+1,f)==='#'&&tile(r,l,f)==='='&&tile(r,rr,f)==='='){
      c.fillStyle=wood;
      c.fillRect(l*TILE,f*TILE+2,11,5);c.fillRect((rr+1)*TILE-11,f*TILE+2,11,5);
      c.fillStyle=iron;
      c.fillRect(l*TILE+1,f*TILE+4,3,3);c.fillRect((rr+1)*TILE-4,f*TILE+4,3,3);
    }
    c.restore();
  };
}

export function shoreFlumeArchitecture(r:RoomDef,existing:Paint):Paint{
  const [l,rr,roof]=F.shore.shore;
  if(r.id!=='l_shore'||r.x!==-4||r.y!==-10||r.footprint?.join('/')!=='110/011/001'||
    tile(r,l,roof)!=='.'||tile(r,rr,14)!=='#'||![2,5,11].every(y=>tile(r,rr,y)==='='))return existing;
  return (c,lights)=>{
    existing(c,lights);c.save();
    // Fix the tight new stair run to the stone landing on its right.
    const x=rr*TILE+9,y=2*TILE+4,f=14*TILE;
    c.fillStyle=shadow;c.fillRect(x,y,6,f-y);
    c.fillStyle=wood;c.fillRect(x+1,y+1,3,f-y-1);
    for(const t of [2,5,11]){
      c.fillStyle=iron;c.fillRect(x-2,t*TILE+3,9,5);
      c.fillStyle=warm;c.fillRect(x+2,t*TILE+5,2,1);
    }
    c.fillStyle=iron;c.fillRect(x-3,f-6,11,6);
    if(tile(r,42,8)==='='&&tile(r,42,11)==='#'){
      c.fillStyle=wood;line(c,41*TILE+5,8*TILE+5,42*TILE+7,11*TILE-4,3);
      c.fillStyle=iron;c.fillRect(42*TILE+4,11*TILE-5,9,5);
    }
    c.restore();
  };
}
