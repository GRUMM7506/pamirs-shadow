import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {underCutLinked} from '../story/expedition-under-cut-route';
import {isAuthoredUnderCut,UNDER_CUT_LAYOUT as C} from '../world/under-cut-route';
import {isAuthoredUnderWaves} from '../world/under-waves-route';
import {isAuthoredChalk} from '../world/chalk-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#302831', WOOD='#51454e', EDGE='#79666f', STONE='#69616c';
const RUST='#90656a', COPPER='#98796c', CLOTH='#543f49', SCREEN='#403941', PALE='#ac9998';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,head=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function foot(c:CanvasRenderingContext2D,x:number,f:number):void{
  ink(c,DARK,x-6,f-4,13,4);ink(c,STONE,x-5,f-4,11,3);ink(c,EDGE,x-4,f-3,9);
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+2,7,v-y-5);ink(c,EDGE,u-2,y+3,1,v-y-7);
  for(let h=y+13;h<v-8;h+=15){ink(c,DARK,u-3,h,7,2);ink(c,COPPER,u-2,h+1,2);}
  foot(c,u,v);
}
function rail(c:CanvasRenderingContext2D,x:number,y:number,w:number):void{
  ink(c,DARK,x,y,w,6);ink(c,WOOD,x+1,y+1,w-2,4);ink(c,EDGE,x+2,y+1,w-4);
  for(let i=4;i<w-4;i+=6)if(hash2(x,i,179)>.57)ink(c,STONE,x+i,y+3,3);
}
function reel(c:CanvasRenderingContext2D,x:number,y:number):void{
  // An octagonal metal spool on a riveted bracket, not a background eye.
  ink(c,DARK,x-4,y-7,9,15);ink(c,DARK,x-7,y-4,15,9);
  ink(c,WOOD,x-3,y-6,7,13);ink(c,WOOD,x-6,y-3,13,7);
  ink(c,STONE,x-2,y-5,5,11);ink(c,EDGE,x-5,y-2,11,5);
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x,y,1,1);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++){
    if(!ground(r,x,x,f)||hash2(x,f,179)<.75)continue;
    const u=px(x),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,STONE,u+3,v-2,10);
    if(hash2(x,f,79)>.6)ink(c,EDGE,u+5,v-3,5);
  }
}
/** Three different production fixtures give the long corridor readable
 * landmarks without changing the identical unobstructed film rectangle.
 * A spare vertical roll, a roof-mounted black-out hood, and a slanting
 * splice rack all have physical anchors and no interactive appearance. */
function stationHousing(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,i:number):void{
  const u=px(x+.5),v=px(f);
  if(i===0&&ground(r,x-5,x-4,f,4)){
    const a=u-77,b=u-56;
    post(c,a+3,v-45,v);post(c,b-3,v-45,v);
    rail(c,a,v-48,b-a+1);rail(c,a,v-12,b-a+1);
    reel(c,a+11,v-22);
    ink(c,CLOTH,a+6,v-40,11,10);ink(c,EDGE,a+7,v-40,1,10);
    stroke(c,DARK,a+3,v-15,b-3,v-34,2);stroke(c,WOOD,a+3,v-15,b-3,v-34);
  }else if(i===1){
    // A short actual ceiling rail; blackout fabric above the projection
    // leaves the story timeline completely visible below it.
    for(let q=x-2;q<=x+2;q++)
      if(at(r,q,f-7)!=='#'||at(r,q,f-6)!=='.'||at(r,q,f-5)!=='.')return;
    const a=u-33,b=u+33,y=v-6*TILE;
    rail(c,a,y,b-a+1);
    for(let q=a+4;q<b-4;q++){
      const n=q-a,fold=Math.sin(n*.4),h=8+Math.floor(4*Math.sin(n*.09)+hash2(x,q,179)*4);
      ink(c,fold>.6?RUST:fold>-.3?CLOTH:'#44343e',q,y+5,1,Math.max(2,h));
    }
    for(const d of [-23,23]){
      ink(c,DARK,u+d-2,y+4,5,29);ink(c,EDGE,u+d,y+5,1,28);
      ink(c,COPPER,u+d-3,y+31,7,3);
    }
  }else if(i===2&&ground(r,x+4,x+5,f,4)){
    const a=u+56,b=u+79;
    post(c,b-5,v-41,v);post(c,a+4,v-26,v);
    stroke(c,DARK,a,v-31,b,v-46,5);stroke(c,WOOD,a+1,v-30,b-1,v-44,3);
    stroke(c,EDGE,a+2,v-30,b-2,v-44);
    rail(c,a,v-13,b-a+1);
    for(const j of [a+8,b-7])ink(c,COPPER,j,v-17,3,3);
    ink(c,DARK,b-8,v-30,7,8);ink(c,RUST,b-6,v-29,3,6);
  }
}
/** A portable matte editing projection mounted on two real feet. Its
 * interior is entirely blank: live footage and chronological marks are
 * only painted by the recording actor. Each station has the same ruler
 * mount and wear, while its old spool housing approaches from a slightly
 * different angle. No station's age/brightness predicts the answer. */
function station(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,i:number):void{
  if(!ground(r,x-3,x+3,f,4))return;
  stationHousing(c,r,x,f,i);
  const u=px(x+.5),v=px(f),a=u-50,b=u+50,y=v-59;
  post(c,a+5,y+2,v);post(c,b-5,y+2,v);
  // Lower legs flare to the floor on either side, not across the path.
  stroke(c,DARK,a+3,v-6,a+11,v-17,3);stroke(c,EDGE,a+3,v-6,a+11,v-17);
  stroke(c,DARK,b-3,v-6,b-11,v-17,3);stroke(c,EDGE,b-3,v-6,b-11,v-17);
  ink(c,DARK,a,y,b-a+1,55);ink(c,WOOD,a+2,y+2,b-a-3,51);
  ink(c,SCREEN,u-44,v-52,89,47);
  ink(c,EDGE,a+3,y+2,b-a-5,2);
  ink(c,EDGE,a+4,y+9,1,40);ink(c,STONE,b-4,y+7,1,41);
  ink(c,DARK,u-44,v-5,89,2);
  // Small film teeth fixed along the crown, keeping the projected
  // drawing area clear. Identical register holes across all films.
  for(let xx=a+8;xx<b-7;xx+=8){
    ink(c,DARK,xx,y+3,3,3);ink(c,COPPER,xx+1,y+3,1);
  }
  for(const q of [a+2,b-3]){
    ink(c,COPPER,q,y+6,2,2);ink(c,EDGE,q,y+49,2,1);
  }
  // Low side spindle visible at the foot of the slate (offset varies
  // only in mount orientation, equally weathered and unlit).
  const side=i===0?-1:1,j=u+side*52;
  if(ground(r,x+side*4,x+side*4,f,2)){
    ink(c,DARK,j-4,v-18,9,10);ink(c,CLOTH,j-3,v-17,7,8);
    reel(c,j,v-13);
    if(i===2)ink(c,COPPER,j-side*3,v-19,5,1);
  }
  ink(c,RUST,u-10,v-3,21,2);
}
function desk(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f),a=u-22,b=u+22;
  post(c,a+7,v-19,v);post(c,b-7,v-19,v);
  stroke(c,DARK,a+8,v-4,b-8,v-14,2);stroke(c,WOOD,a+8,v-4,b-8,v-14);
  ink(c,DARK,a,v-20,45,9);ink(c,WOOD,a+2,v-19,41,6);
  ink(c,EDGE,a+3,v-19,39);
  // Three identical inset film slots: neutral in static art. The local
  // actor handles intentional selection and all feedback.
  for(const dx of [-13,0,13]){
    ink(c,DARK,u+dx-4,v-17,9,4);ink(c,STONE,u+dx-3,v-16,7,2);
    ink(c,COPPER,u+dx-2,v-16,5,1);
  }
  ink(c,RUST,u-4,v-12,9,1);
}
function slate(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,4))return;
  const u=px(x+.5),v=px(f),a=u-32,b=u+32,y=v-58;
  post(c,a+4,y+4,v);post(c,b-4,y+4,v);
  ink(c,DARK,a,y,65,52);ink(c,WOOD,a+2,y+2,61,48);
  ink(c,'#3e363f',u-29,v-53,59,45);
  ink(c,EDGE,a+3,y+2,59,2);ink(c,STONE,b-2,y+8,1,39);
  ink(c,DARK,u-28,v-8,57,2);
  for(const q of [a+1,b-2]){
    ink(c,COPPER,q,y+8,2,2);ink(c,EDGE,q,y+46,2,1);
  }
  // Film splice stamps run along an actual border, never as glyphs
  // in the empty panel where the optional trace eventually appears.
  for(let j=0;j<3;j++)ink(c,RUST,a+7+j*4,y+3,2,1);
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,d:number,f:number):boolean{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return false;
  const u=px(x+(d>0?1:0)),v=px(f),long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.';
  stroke(c,DARK,u+d*2,v+(long?27:16),u-d*16,v+9,4);
  stroke(c,EDGE,u,v+(long?26:15),u-d*16,v+9,2);
  if(long)ink(c,COPPER,u-d*5,v+24,3,2);
  return true;
}
function bed(r:RoomDef,x:number,f:number):number{
  for(let y=f+1;y<=f+4;y++){
    if(at(r,x,y)==='#')return y;
    if(at(r,x,y)!=='.')break;
  }
  return 0;
}
function backed(r:RoomDef,l:number,h:number,f:number,depth=0):boolean{
  if(depth>7||r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return false;
  if(at(r,l-1,f)==='#'||at(r,h+1,f)==='#')return true;
  for(const x of [l,h]){
    if(bed(r,x,f))return true;
    let roof=f-1;
    while(roof>0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof<=5&&(at(r,x,roof)==='#'||backed(r,l,h,roof,depth+1)))return true;
  }
  return false;
}
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(cheek(c,r,x,d,f))continue;
    const u=px(x+.5),v=px(f)+4,b=bed(r,x,f);
    if(b){post(c,u,v,px(b));continue;}
    let roof=f-1;
    while(roof>0&&f-roof<=5&&at(r,x,roof)==='.')roof--;
    if(f-roof>5||at(r,x,roof)!=='#'&&!backed(r,l,h,roof))continue;
    const y=px(roof)+5;
    if(v>y){ink(c,DARK,u-2,y,5,v-y);ink(c,EDGE,u,y,1,v-y);ink(c,COPPER,u-3,v-1,7,2);}
  }
}
function bench(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,3))return;
  const u=px(x+.5),v=px(f),a=u-29,b=u+29;
  post(c,a+8,v-12,v);post(c,b-8,v-12,v);
  rail(c,a,v-14,b-a+1);
  // Three grounded editing reels leaning against the low bench with
  // their bottoms supported by the board rather than floating.
  for(const q of [-14,1,16])reel(c,u+q,v-22);
  ink(c,DARK,a+2,v-18,6,4);ink(c,PALE,a+4,v-18,2,1);
}
/** Extra film stock and a slanted rear cutting rack, attached to
 * actual dry support. Clearly storage, not an actionable fourth record. */
function archiveRack(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!ground(r,x-2,x+2,f,4))return;
  const u=px(x+.5),v=px(f),a=u-29,b=u+29;
  post(c,a+6,v-48,v);post(c,b-6,v-48,v);
  stroke(c,DARK,a+4,v-6,b-4,v-39,3);stroke(c,WOOD,a+4,v-6,b-4,v-39);
  for(const y of [v-16,v-34]){
    rail(c,a,y,b-a+1);
    for(const d of [-16,0,16])reel(c,u+d,y-8);
  }
  // One short old apron attached to an actual top rail. The viewer
  // sees the stock through the rack rather than a solid fake wall.
  rail(c,a+2,v-52,b-a-3);
  for(let q=a+5;q<a+19;q++)ink(c,hash2(q,179,6)>.67?RUST:CLOTH,q,v-46,1,
    8+Math.floor(hash2(q,179,8)*4));
}
/** Scrap film hangs from real roof clips. Hard ceiling above each
 * rail is required; no detached cloth or false horizontal platform. */
function stockRail(c:CanvasRenderingContext2D,r:RoomDef,x:number,y:number):void{
  for(let q=x-2;q<=x+2;q++)if(at(r,q,y-1)!=='#'||at(r,q,y)!=='.'||at(r,q,y+1)!=='.'||at(r,q,y+2)!=='.')return;
  const u=px(x+.5),v=px(y);
  ink(c,DARK,u-33,v,67,4);ink(c,WOOD,u-31,v+1,63,2);
  for(let n=0;n<3;n++){
    const a=u-27+n*23,h=19+Math.floor(hash2(x,n,179)*8);
    ink(c,COPPER,a,v,3,5);ink(c,COPPER,a+12,v,3,5);
    for(let q=0;q<15;q++){
      const d=h-Math.floor(Math.abs(q-8)*.44)+Math.floor(hash2(x,q,n)*3);
      ink(c,q===0||q===14?EDGE:q%3?CLOTH:'#463841',a+q,v+4,1,d);
      if(q===2||q===12)for(let j=4;j<d;j+=5)ink(c,DARK,a+q,v+4+j,1,2);
    }
  }
}
function catchTrim(c:CanvasRenderingContext2D,r:RoomDef):void{
  // The three-tile recess is a real f13 catch. Clamp decoration below
  // the bank; never bridge or advertise a fake traversable beam.
  if(!ground(r,101,103,13,2)||!ground(r,100,100,11)||!ground(r,104,104,11))return;
  for(const [x,d] of [[101,-1],[103,1]] as const){
    const u=px(x+(d===1?1:0)),v=px(11);
    stroke(c,DARK,u+d*1,v+3,u+d*1,v+27,2);
    stroke(c,EDGE,u+d*2,v+4,u+d*2,v+26);
    ink(c,COPPER,u+d*2,v+5,2,2);ink(c,COPPER,u+d*2,v+24,2,2);
  }
  gravel(c,r,101,103,13);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  C.stations.forEach(([x,y],i)=>station(c,r,x,y+1,i));
  desk(c,r,C.choice[0],C.choice[1]+1);
  slate(c,r,C.cue[0],C.cue[1]+1);
  // Quiet rooted reel bench in the lower elbow, well clear of the
  // actual route and optional clue. Never a dead-space fake actor.
  bench(c,r,32,47);
  // A few modest production artifacts separate the long viewing
  // corridor into work zones. None is another recording or a door.
  bench(c,r,34,11);archiveRack(c,r,64,11);bench(c,r,128,11);
  stockRail(c,r,29,5);stockRail(c,r,136,5);
  for(const s of [C.entry,C.lower]){
    const [a,b]=s.span;for(const f of s.treads)tread(c,r,a,b,f);
  }
  gravel(c,r,1,148,11);gravel(c,r,17,58,47);
  catchTrim(c,r);
}
/** The true mutually authored secret pair is required. Any old source
 * painter stays pixel-for-pixel before the newly physical transition
 * trim; neither hidden future exit is painted. */
export function underCutArchitecture(room:RoomDef,cut:RoomDef|undefined,neighbors:{waves?:RoomDef;chalk?:RoomDef},base?:Painter):Painter|undefined{
  const local=isAuthoredUnderCut(room);
  const sourceW=isAuthoredUnderWaves(room),sourceC=isAuthoredChalk(room);
  const w=underCutLinked(local?room:cut,sourceW?room:neighbors.waves,'waves');
  const ch=underCutLinked(local?room:cut,sourceC?room:neighbors.chalk,'chalk');
  if(!(local&&(w||ch)||sourceW&&w||sourceC&&ch))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else if(sourceW){
      // Just the old solid bank's worn ground in the actual new gate.
      gravel(c,room,1,3,11);
    }else if(sourceC){
      const [a,b]=C.chalk;
      tread(c,room,a,b,32);
    }
    c.restore();
  };
}
