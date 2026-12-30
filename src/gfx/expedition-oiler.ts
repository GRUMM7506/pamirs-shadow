import { TILE } from '../config';
import { isAuthoredOiler,OILER_LAYOUT } from '../world/oiler-route';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const t=TILE, ink='#252733', iron='#544c53', copper='#9c6750', green='#76918c';
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];

// A return pipe is visibly fixed to the roof and floor behind the workbench.
// It goes out of sight into the stone, without suggesting a second route.
function drawReturnPipe(c:CanvasRenderingContext2D,r:RoomDef):void{
  const x=32,ceiling=7,f=OILER_LAYOUT.workFloor[2];
  if(tile(r,x,ceiling)!=='#'||tile(r,x,f)!=='#')return;
  for(let y=ceiling+1;y<f;y++)if(tile(r,x,y)!=='.')return;
  const px=x*t+5,top=(ceiling+1)*t,bottom=f*t;
  c.fillStyle=ink;c.fillRect(px-1,top,10,bottom-top);
  c.fillStyle=iron;c.fillRect(px+1,top,6,bottom-top);
  c.fillStyle=copper;c.fillRect(px+2,top,2,bottom-top);
  for(const y of [top,top+37,bottom-35,bottom-5]){
    c.fillStyle=ink;c.fillRect(px-4,y,16,5);
    c.fillStyle=green;c.fillRect(px-3,y,14,2);
    c.fillStyle=iron;c.fillRect(px-3,y+2,14,2);
    c.fillStyle=copper;c.fillRect(px-2,y+1,1,1);c.fillRect(px+9,y+1,1,1);
  }
}

// Mark the actual change in floor height, not an adjacent narrow crack.
function drawSill(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [left,,f]=OILER_LAYOUT.workFloor;
  if(tile(r,left,f)!=='#'||tile(r,left+1,f)!=='#'||
    tile(r,left,f-1)!=='.'||tile(r,left+1,f-1)!=='.')return;
  const x=left*t,y=f*t;
  c.fillStyle=ink;c.fillRect(x,y-4,19,4);
  c.fillStyle=iron;c.fillRect(x+1,y-3,17,2);
  c.fillStyle=copper;
  line(c,x+2,y-4,x+4,y-2);line(c,x+8,y-4,x+10,y-2);line(c,x+14,y-4,x+16,y-2);
}

export function fannOilerArchitecture(r:RoomDef):Paint|undefined{
  if(r.zone!=='caves'||!isAuthoredOiler(r))return undefined;
  return c=>{c.save();drawReturnPipe(c,r);drawSill(c,r);c.restore();};
}
