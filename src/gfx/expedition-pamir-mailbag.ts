import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {PAMIR_MAILBAG_LAYOUT as L,isAuthoredPamirMailbag} from '../world/mailbag-route';
import {mailbagLinked} from '../story/expedition-mailbag-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;
type Painter=(c:C,lights:SceneGlow[])=>void;
const DARK='#303542', IRON='#4b606f', STEEL='#9badb6', SNOW='#d4e1e4', WOOD='#6a555b', COPPER='#a77659', HEMP='#a99b8b';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function rock(r:RoomDef,x:number,y:number):boolean{return ['#','I'].includes(at(r,x,y)??'');}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{
  for(let x=a;x<=b;x++){
    if(!rock(r,x,f))return false;
    for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;
  }return true;
}
function rivet(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,SNOW,x,y-1,1);
}
function foot(c:C,x:number,v:number):void{
  ink(c,DARK,x-7,v-4,15,4);ink(c,IRON,x-6,v-3,13,3);ink(c,STEEL,x-5,v-3,11);
}
function post(c:C,x:number,y:number,v:number):void{
  if(v-y<7)return;
  ink(c,DARK,x-4,y,9,v-y);ink(c,WOOD,x-3,y+1,7,v-y-3);
  ink(c,HEMP,x-2,y+3,1,v-y-6);
  for(let j=y+13;j<v-6;j+=15){ink(c,DARK,x-5,j,11,4);rivet(c,x,j+1);}
  foot(c,x,v);
}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
  if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
  for(const [x,d] of [[a,-1],[b,1]] as const){
    const u=px(x+(d>0?1:0)),v=px(f);
    if(rock(r,x+d,f)&&rock(r,x+d,f+1)&&at(r,x,f+1)==='.'){
      stroke(c,DARK,u,v+23,u-d*15,v+5,4);stroke(c,IRON,u,v+22,u-d*15,v+6,2);
      stroke(c,STEEL,u,v+22,u-d*15,v+6);rivet(c,u-d*4,v+7);
    }else{
      let y=f+1;while(y<=f+4&&at(r,x,y)==='.')y++;
      if(y<=f+4&&rock(r,x,y))post(c,px(x+.5),v+4,px(y));
    }
  }
}
function runs(c:C,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
  for(const f of fs)for(let x=a;x<=b;){
    if(at(r,x,f)!=='='){x++;continue;}const l=x;
    while(x<=b&&at(r,x,f)==='=')x++;
    tread(c,r,l,x-1,f);
  }
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,210)>.54){
    const u=px(x),v=px(f);ink(c,DARK,u+2,v-2,12,2);ink(c,IRON,u+3,v-2,10);
    if(hash2(x,f,91)>.65)ink(c,SNOW,u+5,v-3,5);
  }
}
function roofAbove(r:RoomDef,x:number,y:number):number{
  let roof=y-1;while(roof>=0&&at(r,x,roof)==='.')roof--;
  return roof>=0&&rock(r,x,roof)?roof:-1;
}
/** Single true native anchor. The stock sprite and aim stay
 * native; the chain simply bolts to the actual raw roof above it. */
function ringMount(c:C,r:RoomDef,x:number,y:number):void{
  const roof=roofAbove(r,x,y);
  if(roof<0||r.ents?.filter(e=>e.type==='anchor'&&e.x===x&&e.y===y).length!==1)return;
  const u=px(x+.5),a=px(roof+1),v=px(y+.5)-4;
  if(v-a<8)return;
  ink(c,DARK,u-8,a,17,6);ink(c,IRON,u-7,a+1,15,4);ink(c,STEEL,u-6,a+1,13);
  rivet(c,u-4,a+3);rivet(c,u+4,a+3);
  stroke(c,DARK,u,a+5,u,v,4);
  for(let j=a+7;j<v-3;j+=6){ink(c,IRON,u-1,j,3,4);ink(c,STEEL,u-2,j+1,1,3);ink(c,SNOW,u,j,1);}
  ink(c,DARK,u-3,v-4,7,5);ink(c,COPPER,u-2,v-3,5,3);
}
/** Separate pulley and clasp mounting on actual rock, not a
 * second interactable ring. A short riveted brace connects the true
 * roof to the supplied mechanical center, never crossing stone. */
function fixture(c:C,r:RoomDef,x:number,y:number,kind:'sack'|'clasp'):void{
  const roof=roofAbove(r,x,y);if(roof<0)return;
  const u=px(x+.5),a=px(roof+1),v=px(y+.5)-(kind==='sack'?9:12);
  if(v<a-2)return;
  ink(c,DARK,u-7,a,15,5);ink(c,IRON,u-6,a+1,13,3);ink(c,STEEL,u-5,a+1,11);
  for(const d of [-1,1])rivet(c,u+d*4,a+2);
  if(v>a+4){
    ink(c,DARK,u-3,a+4,7,v-a-4);ink(c,IRON,u-2,a+4,5,v-a-4);ink(c,HEMP,u-1,a+5,1,v-a-6);
  }
}
/** Fixed roller anchored to real far shelf under the true dynamic
 * deck. It does not span the gap before collider is active. */
function roller(c:C,r:RoomDef,x:number,f:number):void{
  if(!rock(r,x,f)||at(r,x-1,f)!=='.')return;
  const u=px(x),v=px(f);
  ink(c,DARK,u-10,v+3,10,12);ink(c,IRON,u-9,v+4,8,10);
  ink(c,COPPER,u-7,v+6,6,3);
  for(const j of [9,12])ink(c,HEMP,u-7,v+j,5,1);
  rivet(c,u+2,v+6);rivet(c,u+2,v+12);
}
function catchBed(c:C,r:RoomDef,a:number,b:number,f:number):void{
  for(let x=a;x<=b;x++)if(dry(r,x,x,f)){
    const u=px(x),v=px(f);ink(c,DARK,u,v-4,16,4);
    for(const j of [0,8]){stroke(c,WOOD,u+j,v-4,u+j+6,v-1);stroke(c,HEMP,u+j+6,v-4,u+j,v-1);}
  }
}
function side(c:C,r:RoomDef,face:readonly[number,number,number],inward:1|-1):void{
  const [x,t,b]=face,f=b+1;
  if(!dry(r,x,x,f)||!rock(r,x,t-1))return;
  for(let y=t;y<=b;y++)if(at(r,x,y)!=='.'||at(r,x+inward,y)!=='.')return;
  const u=px(x+(inward<0?1:0)),v=px(t),l=inward>0?u:u-24;
  ink(c,DARK,l,v-2,24,6);ink(c,IRON,l+1,v-1,22,4);ink(c,STEEL,l+2,v-1,20);
  rivet(c,l+6,v+1);rivet(c,l+17,v+1);wear(c,r,x,x,f);
}
function hatch(c:C,r:RoomDef,a:number,b:number,y:number,d:1|-1):void{
  if(r.rows[y]?.slice(a,b+1)!=='.'.repeat(b-a+1))return;
  const v=px(y+(d<0?1:0));
  for(const [x,k] of [[a,-1],[b,1]] as const){
    if(!rock(r,x+k,y))continue;
    const u=px(x+(k>0?1:0)),z=u+(k>0?-5:0);
    ink(c,DARK,z,v+(d<0?-7:0),5,7);ink(c,IRON,z+1,v+(d<0?-6:1),3,4);rivet(c,u-k*2,v+d*3);
  }
}
function native(c:C,r:RoomDef):void{
  runs(c,r,L.upperShaft.span[0],L.upperShaft.span[1],L.upperShaft.treads);
  ringMount(c,r,L.ring[0],L.ring[1]);
  fixture(c,r,L.block[0],L.block[3]+1,'sack');
  fixture(c,r,L.clasp[0],L.clasp[1],'clasp');
  roller(c,r,L.ledge[0],L.ledge[2]);
  catchBed(c,r,L.catch[0],L.catch[1],L.catch[2]);
  for(const [a,b,f] of [L.leftRecovery,L.rightRecovery])tread(c,r,a,b,f);
  runs(c,r,L.bottom[0],L.bottom[1],[29,31,32]);
  wear(c,r,L.launch[0],L.launch[1],L.launch[2]);
  wear(c,r,L.ledge[0],L.ledge[1],L.ledge[2]);
  side(c,r,L.west,1);hatch(c,r,L.bottom[0],L.bottom[1],L.bottom[2],-1);
}
function oldBoard(c:C,r:RoomDef):void{
  side(c,r,L.board,-1);
  runs(c,r,L.boardShaft.span[0],L.boardShaft.span[1],L.boardShaft.treads);
}
function oldScree(c:C,r:RoomDef):void{
  hatch(c,r,L.scree[0],L.scree[1],L.scree[2],1);
  runs(c,r,L.scree[0],L.scree[1],L.screeTreads);
}
export function pamirMailbagArchitecture(room:RoomDef,mailbag:RoomDef|undefined,board:RoomDef|undefined,scree:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredPamirMailbag(room),oldB=room.id==='p_watch_board',oldS=room.id==='p_scree';
  const b=mailbagLinked(local?room:mailbag,oldB?room:board,'board'),s=mailbagLinked(local?room:mailbag,oldS?room:scree,'scree');
  if(local?!b&&!s:oldB?!b:oldS?!s:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();if(local)native(c,room);else if(oldB)oldBoard(c,room);else oldScree(c,room);c.restore();
  };
}
