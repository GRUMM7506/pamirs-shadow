import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {FANN_PIPE_LAYOUT as P,isAuthoredFannPipe} from '../world/fann-pipe';
import {isAuthoredFannTools} from '../world/fann-tools';
import {isAuthoredFannSiphon} from '../world/fann-siphon';
import {pipeLinked} from '../story/expedition-fann-pipe-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#30283a', IRON='#51455b', EDGE='#8d7b92', WOOD='#68505b',
  COPPER='#ac876a', PALE='#cfb6a0', SLATE='#55495e';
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
  ink(c,DARK,u-6,v-4,13,4);ink(c,IRON,u-5,v-4,11,3);ink(c,EDGE,u-4,v-3,9);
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
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f,1)||(!all&&hash2(x,f,183)<.72))continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,IRON,u+3,v-2,10);
    if(hash2(x,f,83)>.63)ink(c,EDGE,u+6,v-3,4);
  }
}
/** Exposed wet iron rim only. No painted barrier, no bubble emitter or
 * artificial hint about a dry route. */
function wetFace(c:CanvasRenderingContext2D,r:RoomDef,x:number,t:number,b:number,d:-1|1):void{
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='#'||at(r,x+d,y)!=='~')return;
  const u=px(x+(d===1?1:0)),a=px(t),v=px(b+1);
  ink(c,DARK,u+(d<0?-6:0),a,6,v-a);
  ink(c,IRON,u+(d<0?-5:1),a+1,4,v-a-2);
  ink(c,EDGE,u+(d<0?-5:3),a+3,1,v-a-5);
  for(let y=a+9;y<v-6;y+=18){
    ink(c,DARK,u+(d<0?-8:0),y,8,4);
    ink(c,COPPER,u+(d<0?-6:2),y+1,4,2);
    ink(c,PALE,u+(d<0?-5:3),y+1,1);
  }
}
function wetSpans(c:CanvasRenderingContext2D,r:RoomDef,x:number,t:number,b:number,d:-1|1):void{
  for(let y=t;y<=b;){
    if(at(r,x,y)!=='#'||at(r,x+d,y)!=='~'){y++;continue;}
    const a=y;while(y<=b&&at(r,x,y)==='#'&&at(r,x+d,y)==='~')y++;
    wetFace(c,r,x,a,y-1,d);
  }
}
function pocketTrim(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,t:number,b:number):void{
  for(const [x,d] of [[l-1,1],[h+1,-1]] as const){
    for(let y=t;y<=b;y++){
      if(at(r,x,y)!=='#'||at(r,x+d,y)!=='.')continue;
      const u=px(x+(d===1?1:0)),v=px(y);
      ink(c,DARK,u+(d===1?0:-5),v+1,5,14);ink(c,IRON,u+(d===1?1:-4),v+2,3,12);
      ink(c,EDGE,u+(d===1?3:-4),v+3,1,10);
      if(y===b||y===t)rivet(c,u+(d===1?3:-3),v+9);
    }
  }
}
/** Bracketed native timber, with no invented resting platform. If a
 * genuine adjacent wall is absent, find a real footing immediately
 * below instead of floating an iron strut. */
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    const u=px(x+(d>0?1:0)),v=px(f);
    if(at(r,x+d,f)==='#'){
      const long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.',bottom=v+(long?27:13);
      ink(c,DARK,u+(d<0?-3:0),v+4,3,bottom-v-2);
      stroke(c,DARK,u+d,bottom,u-d*16,v+5,4);stroke(c,WOOD,u+d,bottom,u-d*16,v+5,2);
      stroke(c,EDGE,u,bottom-1,u-d*16,v+5);rivet(c,u-d*3,v+7);
      continue;
    }
    let bottom=f+1;while(bottom<=f+4&&at(r,x,bottom)==='.')bottom++;
    if(bottom<=f+4&&at(r,x,bottom)==='#')post(c,px(x+.5),v+4,px(bottom));
    else{
      let roof=f-1;while(roof>=0&&f-roof<=4&&at(r,x,roof)==='.')roof--;
      if(f-roof<=4&&at(r,x,roof)==='#'){
        const y=px(roof+1);if(v>y){ink(c,DARK,px(x+.5)-2,y,5,v-y);ink(c,EDGE,px(x+.5),y,1,v-y);rivet(c,px(x+.5),v-2);}
      }
    }
  }
}
function mineral(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const [dx,w,h] of [[-8,7,15],[0,10,24],[8,8,12]] as const){
    for(let y=0;y<h;y++){
      const a=Math.floor((h-y)*w/(2*h));
      ink(c,y<h/2?'#55475e':'#40374f',u+dx-a,v-1-y,2*a+1);
      if(y>3&&a>1)ink(c,'#85738c',u+dx-1,v-1-y,1);
    }
    ink(c,IRON,u+dx-w/2,v-3,w,2);
  }
}
/** The real Pogo face sits above the water rather than pretending to
 * be a solid floor. A curved percussion cap is hung from an actual
 * ceiling-mounted iron pipe, not an apparent slope or stair. State
 * highlights belong entirely to the actor. */
function striker(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number,w:number,bank:number,bankFloor:number):void{
  if(w!==3||!ground(r,bank-1,bank,bankFloor,2)||at(r,bank,bankFloor+1)!=='#')return;
  for(let q=x;q<x+w;q++)
    if(at(r,q,y)!=='.'||at(r,q,y+1)!=='.'||at(r,q,bankFloor)!=='~')return;
  // Look upward along the real rear pipe attachment. A true masonry
  // roof and contiguous air are required; no suspended free-standing
  // object appears after a malformed geometry edit.
  let roof=y-1;while(roof>=0&&y-roof<=10&&at(r,x,roof)==='.')roof--;
  if(y-roof>10||at(r,x,roof)!=='#'||at(r,x+1,roof)!=='#')return;
  const a=px(x),b=px(x+w),u=px(x+w/2),v=px(y),stem=a+7,top=px(roof+1);
  ink(c,DARK,stem-8,top,17,7);ink(c,IRON,stem-7,top+1,15,5);ink(c,EDGE,stem-6,top+1,13);
  rivet(c,stem-5,top+4);rivet(c,stem+5,top+4);
  ink(c,DARK,stem-5,top+6,11,v-top-3);
  ink(c,IRON,stem-3,top+6,7,v-top-5);
  ink(c,EDGE,stem-2,top+7,1,v-top-7);
  for(let q=top+13;q<v-9;q+=18){
    ink(c,DARK,stem-6,q,13,4);ink(c,COPPER,stem-5,q+1,11,2);
    ink(c,EDGE,stem-3,q+1,3);
  }
  // The cap joins the casing by a short visibly bent elbow. This
  // mechanical resonator isn't a ladder, bank-to-pad ramp or ledge.
  stroke(c,DARK,stem,v-1,stem+7,v+9,8);stroke(c,IRON,stem,v-1,stem+7,v+9,5);
  stroke(c,DARK,stem+7,v+9,u,v+9,8);stroke(c,IRON,stem+7,v+9,u,v+9,5);
  stroke(c,EDGE,stem-1,v-1,stem+5,v+7);
  // Bowed and tapered steel head has its true strike height at the
  // center, visibly unlike surrounding stone or one-way timber.
  ink(c,DARK,a+2,v+3,b-a-3,7);ink(c,DARK,a+7,v+1,b-a-13,10);
  ink(c,IRON,a+4,v+3,b-a-7,5);ink(c,COPPER,a+8,v+1,b-a-15,3);
  ink(c,PALE,a+10,v,b-a-19,2);
  ink(c,WOOD,u-11,v+8,23,5);ink(c,EDGE,u-9,v+8,19,1);
  for(const q of [a+6,b-7])rivet(c,q,v+5);
}
/** The high contact is a native one-way bracket with real wall backing.
 * Put iron knees under the actual timber, never a fake board. */
function highBracket(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  if(at(r,h+1,f)!=='#'||at(r,h+1,f+1)!=='#'||at(r,h+1,f+2)!=='#')return;
  const a=px(l),b=px(h+1),v=px(f),u=Math.round((a+b)/2),catchX=px(l+.5);
  // The longer authored bracket also has an upper suspension rod at
  // its free end where a true ceiling and contiguous dry headroom
  // exist. It is metal casing behind the timber, not another ladder.
  for(const x of [l+2,h-1]){
    let roof=f-1;while(roof>=0&&f-roof<=6&&at(r,x,roof)==='.')roof--;
    if(f-roof>6||at(r,x,roof)!=='#')continue;
    const q=px(x+.5),top=px(roof+1);
    if(v-top<8)continue;
    ink(c,DARK,q-4,top,9,5);ink(c,IRON,q-3,top+1,7,3);rivet(c,q,top+3);
    ink(c,DARK,q-2,top+5,5,v-top-6);ink(c,EDGE,q,top+6,1,v-top-7);
    ink(c,COPPER,q-3,v-4,7,3);
  }
  // Two thick triangular cantilevers terminate in the true right
  // masonry. Their feet are well below the one-way board.
  for(const [x,y] of [[b-5,v+27],[b-5,v+39]] as const){
    ink(c,DARK,x,y-8,7,15);ink(c,IRON,x+1,y-7,5,13);rivet(c,x+3,y);
  }
  stroke(c,DARK,b-2,v+39,a+8,v+6,5);stroke(c,IRON,b-2,v+39,a+8,v+6,3);
  stroke(c,EDGE,b-2,v+38,a+8,v+5);
  stroke(c,DARK,b-2,v+27,u,v+6,4);stroke(c,WOOD,b-2,v+27,u,v+6,2);
  // The first reachable landing tile, not the distant center of
  // this wide timber. The narrow bolted plate fits entirely within
  // the first existing board cell and guides the genuine short jump.
  ink(c,DARK,catchX-7,v-3,15,5);ink(c,IRON,catchX-6,v-3,13,3);
  ink(c,COPPER,catchX-5,v-3,11,1);rivet(c,catchX-4,v-2);rivet(c,catchX+4,v-2);
}
/** Small dry rest box at the shaft's lower bend. No consumable,
 * invented checkpoint or another interactive marker. */
function serviceBox(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,3))return;
  const u=px(x+.5),v=px(f);
  foot(c,u-12,v);foot(c,u+12,v);
  ink(c,DARK,u-19,v-21,39,17);ink(c,WOOD,u-17,v-19,35,13);
  ink(c,IRON,u-17,v-20,35,3);
  for(const q of [-12,12]){
    ink(c,DARK,u+q-3,v-20,7,15);ink(c,IRON,u+q-2,v-19,5,13);rivet(c,u+q,v-10);
  }
  ink(c,SLATE,u-4,v-16,9,5);ink(c,DARK,u-1,v-14,3,2);
}
function bankLip(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,d:-1|1):void{
  if(!ground(r,x,x,f,2)||at(r,x+d,f)!=='~')return;
  const u=px(x+(d>0?1:0)),v=px(f),a=u+(d<0?0:-12);
  ink(c,DARK,a,v-4,12,4);ink(c,IRON,a+1,v-3,10,3);ink(c,EDGE,a+2,v-3,8);
  rivet(c,a+5,v-2);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,h,y]=P.roof,[,,,eb]=P.entryPool,[al,atop,ah,ab]=P.entryAir;
  wetSpans(c,r,l-1,y,eb,1);wetSpans(c,r,h+1,y,eb,-1);pocketTrim(c,r,al,ah,atop,ab);
  bankLip(c,r,P.entryBank[0],P.entryBank[2],-1);
  wear(c,r,...P.entryBank);wear(c,r,...P.topStep);
  const [a,b]=P.shaft.span;
  for(const f of P.shaft.treads)tread(c,r,a,b,f);
  // Upper dry bend and necessary descent. A quiet rooted service box
  // establishes that this was a working mine, without a fake door.
  mineral(c,r,43,11);serviceBox(c,r,53,11);wear(c,r,34,58,11);
  wear(c,r,...P.launch,true);
  bankLip(c,r,P.launch[1],P.launch[2],1);
  striker(c,r,P.strike[0],P.strike[1],P.strike[2],P.launch[1],P.launch[2]);
  highBracket(c,r,...P.high);
}
/** Only the newly connected wet Siphon service throat is trimmed. Old
 * working currents, upper service pipe and old writer remain untouched. */
function siphonTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,,h,b]=P.siphonShaft,iy=P.intake[2],[,,,eb]=P.siphonElbow;
  // A newly authored safety tread immediately above the dry gate;
  // old f12 intake painter/coords are deliberately not touched.
  tread(c,r,l,h,iy-1);
  wetSpans(c,r,l-1,iy+1,b,1);wetSpans(c,r,h+1,iy+1,eb,-1);
  const [tl,tt,th,tb]=P.siphonThroat;
  wetSpans(c,r,tl-1,tt,tb,1);wetSpans(c,r,th+1,eb+1,tb,-1);
  const [al,atop,ah,ab]=P.siphonAir;pocketTrim(c,r,al,ah,atop,ab);
}
function toolsTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,t,b]=P.tools;
  wear(c,r,x-1,x,b+1,true);
  // A short lintel boot fixed into the cap of the actual new dry face.
  if(at(r,x,t-1)==='#'&&at(r,x,t)==='.'&&at(r,x-1,t)==='.'){
    const u=px(x),v=px(t);
    ink(c,DARK,u-9,v,15,4);ink(c,IRON,u-8,v,13,3);rivet(c,u-4,v+2);
  }
}
/** Both authored faces are independent; showing live architecture
 * never depends on the optional timing reward. Keep previous source
 * painters intact and let callers gate Expedition/non-atlas/non-rush. */
export function fannPipeArchitecture(room:RoomDef,pipe:RoomDef|undefined,neighbors:{tools?:RoomDef;siphon?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredFannPipe(room),sourceT=isAuthoredFannTools(room),sourceS=isAuthoredFannSiphon(room);
  const linkedT=pipeLinked(local?room:pipe,sourceT?room:neighbors.tools,'tools');
  const linkedS=pipeLinked(local?room:pipe,sourceS?room:neighbors.siphon,'siphon');
  if(!(local&&(linkedT||linkedS)||sourceT&&linkedT||sourceS&&linkedS))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else if(sourceT)toolsTrim(c,room);
    else siphonTrim(c,room);
    c.restore();
  };
}
