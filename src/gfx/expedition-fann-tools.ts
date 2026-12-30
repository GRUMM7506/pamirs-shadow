import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {toolNotches} from './fann-tools-sort';
import {toolsLinked} from '../story/expedition-fann-tools-route';
import {SHELF_NOTCHES} from '../story/expedition-fann-tools';
import {isAuthoredFannTools,FANN_TOOLS_LAYOUT as S} from '../world/fann-tools';
import {isAuthoredFannSump} from '../world/fann-sump';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#31283a', IRON='#55465c', EDGE='#8b788e', WOOD='#6a5056',
  COPPER='#b38c6c', PALE='#d2b69c', SLATE='#54495e', PANEL='#433a4d';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=2):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,IRON,u-6,v-4,13,3);ink(c,EDGE,u-4,v-3,9);
}
function rivet(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,COPPER,x-1,y-1,3,2);ink(c,PALE,x,y-1,1);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-5,y,11,v-y);ink(c,IRON,u-3,y+2,7,v-y-5);ink(c,EDGE,u-2,y+3,1,v-y-7);
  for(let h=y+13;h<v-8;h+=17){ink(c,DARK,u-4,h,9,3);rivet(c,u-2,h+1);}
  foot(c,u,v);
}
function rail(c:CanvasRenderingContext2D,x:number,y:number,w:number):void{
  ink(c,DARK,x,y,w,7);ink(c,IRON,x+1,y+1,w-2,5);ink(c,EDGE,x+2,y+1,w-4);
  for(let i=6;i<w-5;i+=10)if(hash2(x,i,182)>.45)rivet(c,x+i,y+3);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f,1)||(!all&&hash2(x,f,182)<.72))continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,IRON,u+3,v-2,10);
    if(hash2(x,f,82)>.63)ink(c,EDGE,u+6,v-3,4);
  }
}
function mineral(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const [dx,w,h] of [[-9,9,18],[0,10,23],[8,7,12]] as const){
    for(let y=0;y<h;y++){
      const a=Math.floor((h-y)*w/(2*h));
      ink(c,y<h/2?'#55475e':'#40374f',u+dx-a,v-1-y,2*a+1);
      if(y>3&&a>1)ink(c,'#85738c',u+dx-1,v-1-y,1);
    }
    ink(c,IRON,u+dx-w/2,v-3,w,2);
  }
}
/** Two genuinely grounded cutting benches. Nothing shaped like the
 * pick-up hammer is baked: the actual actor draws the tool's current
 * position. Each bench is an ordinary worn furniture variation. */
function sourceBench(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,i:number,linkedShift=false):void{
  // The actual new descent leaves former hard tile x16 as one-way;
  // both original bench posts remain on untouched hard x17..19.
  // Only the exact linked authored pair may relax the old broad guard.
  const oldGround=ground(r,x-2,x+2,f,3);
  const linkedBench=linkedShift&&i===0&&x===18&&f===11&&r.rows[11]?.slice(13,17)==='===='&&r.rows[14]?.slice(13,17)==='===='&&
    [8,9,10].every(y=>at(r,16,y)==='.')&&ground(r,17,20,f,3);
  if(!oldGround&&!linkedBench)return;
  const u=px(x+.5),v=px(f),a=u-27,b=u+27;
  post(c,a+7,v-18,v);post(c,b-7,v-18,v);
  stroke(c,DARK,a+8,v-5,b-8,v-16,4);stroke(c,WOOD,a+8,v-5,b-8,v-16,2);
  rail(c,a,v-16,b-a+1);
  ink(c,WOOD,a+8,v-9,b-a-15,4);ink(c,EDGE,a+10,v-9,b-a-19);
  // Distinct clipped clamp/low vise, not another tool. Keep the central
  // hammer's head and haft above the worktop entirely unobstructed.
  const q=u+(i===0?-20:19);
  ink(c,DARK,q-5,v-24,11,8);ink(c,IRON,q-4,v-23,9,6);ink(c,COPPER,q-4,v-23,9);
  rivet(c,q,v-20);
  ink(c,EDGE,q-3,v-13,7,2);
}
/** Two similar storage racks with matching engraved count plates.
 * The central hook is empty in the static painter: placed hammers
 * are drawn only from the actor's genuine state. */
function shelf(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,n:1|2):void{
  if(!ground(r,x-2,x+2,f,4))return;
  const u=px(x+.5),v=px(f),a=u-27,b=u+27,y=v-54;
  post(c,a+4,y+2,v);post(c,b-4,y+2,v);
  rail(c,a-2,y,b-a+5);
  // Shallow rear slate bolted between the legs. No static tool,
  // winning highlight, or paper in the empty middle of the rack.
  ink(c,DARK,u-16,v-47,33,34);ink(c,PANEL,u-14,v-45,29,30);
  ink(c,SLATE,u-14,v-45,2,29);
  rail(c,a,v-13,b-a+1);
  for(const q of [a+3,b-3]){
    stroke(c,DARK,q,v-5,q+(q<u?10:-10),v-25,3);
    stroke(c,IRON,q,v-5,q+(q<u?10:-10),v-25);
  }
  // Real hanger attached to the upper rail, dark behind a tool.
  ink(c,DARK,u-5,v-49,11,7);ink(c,IRON,u-4,v-48,9,5);rivet(c,u,v-45);
  ink(c,DARK,u-3,v-44,7,3);
  // Matching material and shallow incised cuts, not color-coded
  // answer icons; badge sits outside the live hammer head.
  const bx=u+21,by=v-31;
  ink(c,DARK,bx-9,by-5,19,13);
  ink(c,COPPER,bx-8,by-4,17,11);
  ink(c,PALE,bx-7,by-3,15,2);
  toolNotches(c,bx,by,n);
  // Continuous corner clamp strokes (no round screw holes inside the
  // counting plate: a second bright dot would be a misleading notch).
  ink(c,IRON,bx-10,by-4,2,10);ink(c,IRON,bx+8,by-4,2,10);
}
/** Old blank owner-note stand. No paper in the background until both
 * actual tools have been sorted. Small enough not to look like a door. */
function noteStand(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f),a=u-15,b=u+15,y=v-42;
  post(c,a+3,y+2,v);post(c,b-3,y+2,v);
  ink(c,DARK,a,y,31,30);ink(c,IRON,a+2,y+2,27,26);
  ink(c,PANEL,a+4,y+4,23,22);ink(c,EDGE,a+2,y+2,27,1);
  ink(c,DARK,a+3,v-13,25,4);
  for(const q of [a+2,b-3])rivet(c,q,y+7);
}
function chest(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,3))return;
  const u=px(x+.5),v=px(f),a=u-24,b=u+24;
  foot(c,a+8,v);foot(c,b-8,v);
  ink(c,DARK,a,v-21,49,17);ink(c,WOOD,a+2,v-19,45,13);
  ink(c,IRON,a+2,v-20,45,3);
  for(const q of [a+9,b-9]){
    ink(c,DARK,q-3,v-20,7,15);ink(c,IRON,q-2,v-19,5,13);rivet(c,q,v-10);
  }
  ink(c,COPPER,u-4,v-16,9,5);ink(c,DARK,u-1,v-14,3,2);
}
function dryTread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const side=at(r,l-1,f)==='#'?-1:at(r,h+1,f)==='#'?1:0;
  // Narrow alternating ledges have a single actual bank. The initial
  // broad mouth is supported at both true wall cheeks instead.
  for(const d of (h-l<=7&&side?[side]:[-1,1]) as readonly (-1|1)[]){
    const x=d<0?l:h;
    if(at(r,x+d,f)!=='#')continue;
    const u=px(x+(d>0?1:0)),v=px(f),
      long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.',
      bottom=v+(long?27:13),length=h-l<=7?Math.min(44,(h-l+1)*TILE-5):16;
    ink(c,DARK,u+(d<0?-3:0),v+4,3,bottom-v-2);
    stroke(c,DARK,u+d,bottom,u-d*length,v+5,4);stroke(c,WOOD,u+d,bottom,u-d*length,v+5,2);
    stroke(c,EDGE,u,bottom-1,u-d*length,v+5);rivet(c,u-d*3,v+7);
  }
}
/** Small recess has a real dry lower catch; trim is vertical on the
 * banks and never pretends the missing four cells are a platform. */
function catchTrim(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(!ground(r,l,h,f,2)||!ground(r,l-1,l-1,f-2,1)||!ground(r,h+1,h+1,f-2,1))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=px(x+(d>0?1:0)),v=px(f-2);
    stroke(c,DARK,u+d*1,v+3,u+d*1,v+27,2);stroke(c,EDGE,u+d*2,v+4,u+d*2,v+26);
    rivet(c,u+d*2,v+5);rivet(c,u+d*2,v+24);
  }
  wear(c,r,l,h,f,true);
}
/** An actual stone threshold gets a few worn iron edge bolts; nothing
 * is placed on the future sealed pipe or rim. */
function approachTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [l,h,f] of S.sumpApproach)wear(c,r,l,h,f,true);
  wear(c,r,S.sump[0],S.sump[0],S.sump[2]+1,true);
}
function native(c:CanvasRenderingContext2D,r:RoomDef,linkedShift=false):void{
  S.tools.forEach(([x,y],i)=>sourceBench(c,r,x,y+1,i,linkedShift));
  S.shelves.forEach(([x,y],i)=>shelf(c,r,x,y+1,SHELF_NOTCHES[i]!));
  noteStand(c,r,S.note[0],S.note[1]+1);
  catchTrim(c,r,...S.recess);
  for(const [l,h,f] of S.shaft.treads)dryTread(c,r,l,h,f);
  // A few ordinary cave/workshop remnants give the long route visual
  // rhythm without adding a false tool or another inspectable object.
  mineral(c,r,8,11);mineral(c,r,27,11);mineral(c,r,59,11);
  chest(c,r,81,11);chest(c,r,66,S.lowerFloor);
  wear(c,r,1,88,11);wear(c,r,63,87,S.lowerFloor);
}
/** Only an actually built dry Swim seam can have this native scenery.
 * The preceding Sump painter is preserved first, with narrow trim only
 * on the newly authored dry steps. The future openings remain blank. */
export function fannToolsArchitecture(room:RoomDef,tools:RoomDef|undefined,sump:RoomDef|undefined,base?:Painter,linkedShift=false):Painter|undefined{
  const local=isAuthoredFannTools(room),source=isAuthoredFannSump(room);
  if((!local&&!source)||!toolsLinked(local?room:tools,source?room:sump))return base;
  return(c,lights)=>{
    if(source)base?.(c,lights);
    c.save();
    if(local)native(c,room,linkedShift);
    else approachTrim(c,room);
    c.restore();
  };
}
