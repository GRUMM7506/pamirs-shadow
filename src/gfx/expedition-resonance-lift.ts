import { TILE as t } from '../config';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Paint = (ctx: CanvasRenderingContext2D, lights: SceneGlow[]) => void;
const coal = '#25282f', steel = '#42434a', spare = '#685958', brass = '#ad8261', cloth = '#765263';
const rock = (r: RoomDef, x: number, y: number): boolean => r.rows[y]?.[x] === '#';
const air = (r: RoomDef, x: number, y: number): boolean => r.rows[y]?.[x] === '.';

function guide(c:CanvasRenderingContext2D,r:RoomDef,wall:number,dir:1|-1,y0:number,y1:number):void {
  const edge=(wall+(dir===1?1:0))*t, rail=edge+dir*5;
  for(let y=y0;y<=y1;y++){
    if(!rock(r,wall,y)||!air(r,wall+dir,y))continue;
    c.fillStyle=coal;c.fillRect(rail-2,y*t,4,t);
    c.fillStyle=steel;c.fillRect(rail-1,y*t,2,t);
    if(y%4!==0||!rock(r,wall,y+1))continue;
    // Rectangular bearing plates touch rock; bright rivets are off the playable path.
    const lo=Math.min(edge,rail)-1,hi=Math.max(edge,rail)+2;
    c.fillStyle=spare;c.fillRect(lo,y*t+7,hi-lo,6);
    c.fillStyle=steel;c.fillRect(lo,y*t+11,hi-lo,2);
    c.fillStyle=brass;c.fillRect(rail,y*t+8,1,2);
  }
}

function dock(c:CanvasRenderingContext2D,r:RoomDef,lights:SceneGlow[],x:number,f:number,bottom:boolean):void {
  if(![x,x+1,x+2].every(i=>rock(r,i,f)&&air(r,i,f-1)&&air(r,i,f-2)))return;
  const sx=x*t+4,z=f*t;
  c.fillStyle=steel;
  c.fillRect(sx,z-18,4,18);c.fillRect(sx+32,z-18,4,18);
  c.fillStyle=coal;c.fillRect(sx+3,z-17,30,13);
  c.fillStyle=cloth;c.fillRect(sx+5,z-15,25,9);
  c.fillStyle=brass;
  for(let u=8;u<27;u+=6){
    // Paint one motif on both docks: the banks correspond, not secret doors.
    line(c,sx+u,z-13,sx+u+2,z-9,1);
    line(c,sx+u+2,z-9,sx+u+4,z-13,1);
  }
  const lx=sx+4,ly=z-19;
  c.fillStyle=steel;c.fillRect(lx-2,ly-2,5,5);
  c.fillStyle=bottom?'#d79f6e':'#dcb487';c.fillRect(lx,ly-1,2,3);
  lights.push({x:lx,y:ly,r:30,a:.32,color:'#e2a873',flicker:.009});
}

function head(c:CanvasRenderingContext2D,r:RoomDef):void{
  const y=22;
  for(const [wall,dir] of [[41,1],[51,-1]] as const){
    if(!rock(r,wall,y)||!rock(r,wall,y+1)||!air(r,wall+dir,y)||!air(r,wall+dir*2,y))continue;
    const ox=(wall+(dir===1?1:0))*t,oy=y*t+7,ex=ox+dir*27;
    c.fillStyle=coal;line(c,ox,oy+21,ex,oy,5);
    c.fillStyle=steel;line(c,ox,oy+21,ex,oy,2);
    c.fillStyle=spare;c.fillRect(ex-3,oy-3,7,8);
    c.fillStyle=brass;c.fillRect(ex-1,oy,3,2);
  }
}

/** Anchored guides tell the player where the moving floor will come back.
 * They never draw a second cabin or a horizontal line over the open shaft. */
export function expeditionResonanceLiftArchitecture(r:RoomDef):Paint|undefined{
  if(r.id!=='k_resonance_01'||r.zone!=='caves'||r.x!==-31||r.y!==14||
    r.footprint?.join('/')!=='110/011/010/011')return undefined;
  return(c,lights)=>{
    c.save();
    head(c,r);
    guide(c,r,41,1,23,61);
    guide(c,r,51,-1,29,61);
    dock(c,r,lights,52,28,false);
    dock(c,r,lights,52,62,true);
    c.restore();
  };
}

/** One moving floor, exactly the native platform’s support contact. The short
 * side cheeks read as folded sheet metal rather than blocking handrails. */
export function paintExpeditionResonanceCabin(
  c:CanvasRenderingContext2D,x:number,y:number,w:number,atDock:boolean,
):void{
  c.fillStyle=coal;c.fillRect(x,y,w,8);
  c.fillStyle=spare;c.fillRect(x,y+1,w,5);
  c.fillStyle='#ae8d76';c.fillRect(x,y,w,1);
  for(let u=7;u<w-6;u+=9){
    c.fillStyle=u%3===1?'#926c59':'#775a50';
    c.fillRect(x+u,y+2,6,3);
    c.fillStyle=coal;c.fillRect(x+u-1,y+1,1,5);
  }
  for(const u of [0,w-7]){
    c.fillStyle=steel;c.fillRect(x+u,y-4,7,11);
    c.fillStyle=brass;c.fillRect(x+u+1,y,5,1);
    c.fillRect(x+u+2,y+4,2,1);
  }
  const center=x+Math.floor(w/2);
  c.fillStyle=cloth;c.fillRect(center-7,y+2,14,5);
  c.fillStyle=atDock?'#edbd81':brass;
  line(c,center-3,y+3,center,y+5,1);line(c,center,y+5,center+3,y+3,1);
}
