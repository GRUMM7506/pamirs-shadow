import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {ASHT_CLOSET_LAYOUT as L,isAuthoredAshtCloset} from '../world/asht-closet-route';
import {isAuthoredHomeStairs} from '../world/expedition-home-stairs';
import {isAuthoredAshtSalt} from '../world/asht-salt-route';
import {closetLinked} from '../story/expedition-asht-closet-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#29363b', WOOD='#635244', WARM='#937555',
  PALE='#bfa37b', METAL='#596f6d', EDGE='#91a096', ALGAE='#477b77', RUST='#825e4a';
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
function rivet(c:CanvasRenderingContext2D,x:number,y:number):void{
  ink(c,DARK,x-2,y-1,5,3);ink(c,WARM,x-1,y-1,3,2);ink(c,PALE,x,y-1,1);
}
function foot(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-7,v-4,15,4);ink(c,METAL,u-6,v-3,13,3);ink(c,EDGE,u-5,v-3,11);
}
function wear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let x=l;x<=h;x++)if(ground(r,x,x,f,1)&&(all||hash2(x,f,186)>.61)){
    const a=px(x),v=px(f);ink(c,DARK,a+2,v-2,12,2);ink(c,ALGAE,a+3,v-2,10);
  }
}
function post(c:CanvasRenderingContext2D,u:number,y:number,v:number):void{
  if(v-y<8)return;
  ink(c,DARK,u-4,y,9,v-y);ink(c,WOOD,u-3,y+1,7,v-y-4);
  ink(c,WARM,u-2,y+3,1,v-y-6);
  foot(c,u,v);
}
/** Native Rock treads sit against true stone, their brackets remain
 * within the new vertical collar. No old waterline details change. */
function anchoredTread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  const v=px(f);
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x+d,f)!=='#')continue;
    const u=px(x+(d===1?1:0)),b=v+(at(r,x+d,f+1)==='#'?24:13);
    ink(c,DARK,u+(d<0?-3:0),v+4,3,b-v);
    stroke(c,DARK,u+d,b,u-d*18,v+5,4);stroke(c,METAL,u+d,b,u-d*18,v+5,2);
    stroke(c,EDGE,u,b-1,u-d*18,v+5);rivet(c,u-d*4,v+7);
  }
}
function jar(c:CanvasRenderingContext2D,u:number,v:number):void{
  ink(c,DARK,u-5,v-15,11,4);ink(c,PALE,u-4,v-14,9,2);
  ink(c,WOOD,u-3,v-11,7,3);ink(c,DARK,u-8,v-9,17,8);
  ink(c,RUST,u-7,v-8,15,7);ink(c,WARM,u-6,v-7,2,5);ink(c,DARK,u+5,v-7,2,5);
  ink(c,ALGAE,u-5,v-3,11,3);
}
function landingShelf(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,kind:0|1):void{
  if(!ground(r,x-1,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1])post(c,u+d*14,v-23,v);
  ink(c,DARK,u-18,v-24,37,5);ink(c,WOOD,u-17,v-23,35,3);ink(c,WARM,u-16,v-23,33);
  if(kind===0)jar(c,u+6,v-24);
  else{
    for(const q of [-8,6]){ink(c,DARK,u+q-6,v-30,13,6);ink(c,METAL,u+q-5,v-29,11,4);ink(c,WARM,u+q-4,v-29,9);}
  }
}
/** The real dry door leaf is a weathered panel tied to its
 * grounded feet, not another traversable opening. Native actor
 * draws the two actual illuminated hinges at their true centers. */
function dryLeaf(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [tx,ty]=L.hinge,f=ty+1;if(!ground(r,tx-2,tx+1,f,3))return;
  const x=px(tx+.5),v=px(f),y=v-44,a=x-25,b=x+24;
  for(let j=0;j<44;j++){
    const inset=Math.floor((44-j)/14);ink(c,DARK,a+inset,y+j,b-a-2*inset);
    ink(c,WOOD,a+inset+2,y+j,b-a-2*inset-4);
    if(j%7===0)ink(c,WARM,a+inset+3,y+j,b-a-2*inset-6);
  }
  for(const d of [-1,1]){
    post(c,x+d*18,y+2,v);rivet(c,x+d*18,y+8);rivet(c,x+d*18,v-7);
  }
  // Old silt strip only low on the dry timber; subtle pale salt
  // grains above the true upper mark, no giant luminous marker.
  ink(c,'#4c6762',a+3,v-12,b-a-6,3);ink(c,ALGAE,a+5,v-12,b-a-10,1);
  for(const [u,h] of [[a+8,18],[a+11,24],[b-9,19],[b-12,27]] as const){
    ink(c,PALE,u,v-h,2,1);if(hash2(u,h,204)>.4)ink(c,'#d5c6a4',u+1,v-h-1,1,1);
  }
}
/** Actual wooden/metal supports descend from a true shelf to
 * its real bed. Water stays water; narrow rear piles never
 * add collision, fake air, bubbles or spike geometry. */
function shelfPile(c:CanvasRenderingContext2D,r:RoomDef,tx:number,top:number,bed:number,wet:boolean):void{
  if(at(r,tx,top-1)!=='#'||at(r,tx,bed)!=='#')return;
  for(let y=top;y<bed;y++)if(at(r,tx,y)!==(wet?'~':'.'))return;
  const x=px(tx+.5),a=px(top),v=px(bed);
  post(c,x,a,v);
  if(wet){ink(c,METAL,x-3,a+2,7,v-a-6);ink(c,ALGAE,x-2,a+3,2,v-a-8);}
  stroke(c,DARK,x,v-5,x+(tx%2?13:-13),a+5,4);stroke(c,wet?METAL:WARM,x,v-5,x+(tx%2?13:-13),a+5,2);rivet(c,x,a+5);
}
/** Actual head-clear air cavity beneath the chest cap. Visible
 * dry ceiling and warm metal edges meet native turquoise water
 * with no invented bubbles, air mechanics or opaque fake wall. */
function bellFrame(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,t,h,b]=L.bell;
  for(let x=l;x<=h;x++){
    if(at(r,x,t-1)!=='#'||at(r,x,b+1)!=='~')return;
    for(let y=t;y<=b;y++)if(at(r,x,y)!=='.')return;
  }
  if(![l-1,h+1].every(x=>Array.from({length:b-t+1},(_,i)=>at(r,x,t+i)==='#').every(Boolean)))return;
  const a=px(l),z=px(h+1),top=px(t),wet=px(b+1);
  ink(c,DARK,a,top,z-a,7);ink(c,METAL,a+1,top+1,z-a-2,4);ink(c,PALE,a+2,top+1,z-a-4);
  for(const [u,d] of [[a,1],[z,-1]] as const){
    const x=u+(d<0?-4:0);ink(c,DARK,x,top+6,4,wet-top-6);ink(c,WARM,x+1,top+7,2,wet-top-11);
    for(let y=top+10;y<wet-9;y+=12)rivet(c,x+1,y);
    ink(c,ALGAE,x,wet-6,4,5);ink(c,EDGE,x+1,wet-5,2,3);
  }
  // A small pair of real metal knees connects chest shelf to
  // surrounding stone, clear of the head-space and wet mouth.
  stroke(c,DARK,a+3,top+17,a+15,top+5,4);stroke(c,WARM,a+3,top+17,a+15,top+5,2);
  stroke(c,DARK,z-4,top+16,z-16,top+5,4);stroke(c,WARM,z-4,top+16,z-16,top+5,2);
}
function wetBed(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [l,t,h,b]=L.pool;
  for(let x=l;x<=h;x++)if(at(r,x,b)==='~'&&at(r,x,b+1)==='#'){
    const u=px(x),v=px(b+1);ink(c,DARK,u+2,v-3,12,3);ink(c,ALGAE,u+4,v-3,8);
    if(hash2(x,b,204)>.6)ink(c,EDGE,u+6,v-4,4);
  }
  for(const [x,d] of [[l-1,1],[h+1,-1]] as const)for(let y=t;y<=b;y++)if(at(r,x,y)==='#'&&at(r,x+d,y)==='~'){
    const u=px(x+(d===1?1:0)),v=px(y);ink(c,DARK,u+(d<0?-4:0),v+1,4,14);ink(c,ALGAE,u+(d<0?-3:1),v+3,2,10);
  }
}
/** A dry raised chest shelf is a true solid contact. Small
 * crate shoes and back posts anchor it without baking a second
 * chest or the earned scarf into the room's cached art. */
function chestMount(c:CanvasRenderingContext2D,r:RoomDef):void{
  const [x,y]=L.chest,f=y+1;if(!ground(r,x-2,x+1,f,2))return;
  const u=px(x+.5),v=px(f);
  for(const d of [-1,1]){ink(c,DARK,u+d*14-5,v-5,11,5);ink(c,WOOD,u+d*14-4,v-4,9,4);ink(c,WARM,u+d*14-3,v-4,7);}
}
/** Subtle real old Stairs dry clue. Thin jamb is physically
 * tied to actual right stone, clear of existing Door hook at
 * x12/f11. Above the old dark water mark only small salt traces
 * remain; no dynamic reveal or glowing route marker. */
function oldStairsJamb(c:CanvasRenderingContext2D,r:RoomDef):void{
  const x=17,u=px(x);
  for(let y=1;y<=4;y++)if(at(r,x,y)!=='#'||!['.','='].includes(at(r,x-1,y)??''))return;
  const top=px(1),bottom=px(5);
  ink(c,DARK,u-7,top,7,bottom-top);ink(c,WOOD,u-6,top+1,5,bottom-top-2);ink(c,WARM,u-5,top+2,3,bottom-top-4);
  for(const v of [top+18,top+45]){ink(c,DARK,u-10,v,10,5);ink(c,METAL,u-9,v+1,8,3);rivet(c,u-5,v+2);}
  ink(c,'#42605b',u-6,bottom-11,6,3);ink(c,ALGAE,u-5,bottom-11,4,1);
  for(const [dx,dy] of [[-8,10],[-6,15],[-7,24],[-4,27]] as const)ink(c,'#c4b197',u+dx,top+dy,2,1);
}
function treadRun(c:CanvasRenderingContext2D,r:RoomDef,a:number,b:number,fs:readonly number[]):void{
  for(const f of fs)for(let x=a;x<=b;){
    if(at(r,x,f)!=='='){x++;continue;}const l=x;while(x<=b&&at(r,x,f)==='=')x++;
    anchoredTread(c,r,l,x-1,f);
  }
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  treadRun(c,r,L.shaft.span[0],L.shaft.span[1],L.shaft.treads);
  for(const [l,h,f] of L.shoreSteps){
    anchoredTread(c,r,l,h,f);
    for(const tx of [l,h]){
      let z=f+1;while(z<=f+5&&at(r,tx,z)==='.')z++;
      if(z<=f+5&&['#','='].includes(at(r,tx,z)??''))post(c,px(tx+.5),px(f)+5,px(z));
    }
  }
  anchoredTread(c,r,L.bottom[0],L.bottom[1],31);
  dryLeaf(c,r);chestMount(c,r);bellFrame(c,r);wetBed(c,r);
  for(const tx of [26,38])shelfPile(c,r,tx,25,31,true);
  for(const tx of [48,51])shelfPile(c,r,tx,25,31,false);
  wear(c,r,22,51,24);wear(c,r,L.chestDeck[0],L.chestDeck[1],L.chestDeck[2]);wear(c,r,47,58,31);
  landingShelf(c,r,55,31,0);
}
function stairsSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  for(const [a,b,f] of L.stairsSteps)anchoredTread(c,r,a,b,f);
  // Lower new dry collar has no stone sides inside the old
  // shoulder. Real narrow feet root both new treads into the
  // existing f11 hard deck, entirely east of the old hook.
  for(const tx of [14,16])if(at(r,tx,8)==='='&&at(r,tx,9)==='.'&&at(r,tx,10)==='.'&&at(r,tx,11)==='#'){
    const u=px(tx+.5);post(c,u,px(8)+4,px(11));rivet(c,u,px(8)+5);
    if(at(r,tx,6)==='='&&at(r,tx,7)==='.')post(c,u,px(6)+4,px(8));
  }
  oldStairsJamb(c,r);
}
function saltSide(c:CanvasRenderingContext2D,r:RoomDef):void{
  // Exact protected west service shaft and separate lower dry
  // collar. Never decorate the independent old blind pocket,
  // vessel or wolf route; restored old f46 stays hard and plain.
  for(const [a,b,f] of L.saltSteps)anchoredTread(c,r,a,b,f);
  for(const [a,b] of [[3,12],[17,22]] as const)for(let x=a;x<=b;x++)if(ground(r,x,x,49,1)){
    const u=px(x),v=px(49);ink(c,'#9c876a',u+2,v-2,10);ink(c,'#cbbca0',u+5,v-3,5);
    if(hash2(x,49,204)>.45)ink(c,'#e0ccb0',u+8,v-4,2);
  }
}
/** Exact independent reciprocal secret links. Old scenery
 * stays as the native prefix. No new static secret preview,
 * global light, fake water or hidden cache exposure. */
export function ashtClosetArchitecture(room:RoomDef,closet:RoomDef|undefined,stairs:RoomDef|undefined,salt:RoomDef|undefined,base?:Painter):Painter|undefined{
  const local=isAuthoredAshtCloset(room),oldStairs=isAuthoredHomeStairs(room),oldSalt=isAuthoredAshtSalt(room);
  const stairsLinked=closetLinked(local?room:closet,oldStairs?room:stairs,'stairs');
  const saltLinked=closetLinked(local?room:closet,oldSalt?room:salt,'salt');
  if(local?!stairsLinked&&!saltLinked:oldStairs?!stairsLinked:oldSalt?!saltLinked:true)return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    else if(oldStairs)stairsSide(c,room);
    else saltSide(c,room);
    c.restore();
  };
}
