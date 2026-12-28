import {hasShearsTally,SHEARS_TALLY as A} from '../world/expedition-shears';
import {T,type Tilemap} from '../engine/tilemap';
import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {shearsLinked} from '../story/expedition-shears-route';
import type {RoomDef} from '../world/room';
import {isAuthoredSatchel} from '../world/satchel-route';
import {SHEARS_LAYOUT as S,isAuthoredShears} from '../world/shears-route';
import {line} from './bossfx';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const DARK='#443d35', WOOD='#7f6b50', HEMP='#b8a37a', SLATE='#71695c', CHALK='#b6aa91';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D, color:string, x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function clearFloor(r:RoomDef,l:number,h:number,f:number,head=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-head;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function post(c:CanvasRenderingContext2D,r:RoomDef,x:number,roof:number,f:number):void{
  if(at(r,x,roof)!=='#'||!clearFloor(r,x,x,f,f-roof-1))return;
  const u=px(x+.5),a=px(roof+1),b=px(f);
  ink(c,DARK,u-4,a,9,b-a);ink(c,WOOD,u-3,a+2,6,b-a-4);
  ink(c,HEMP,u-1,a+4,1,b-a-8);
  for(let y=a+15;y<b-8;y+=18)ink(c,DARK,u-3,y,6,2);
  ink(c,WOOD,u-7,a,15,4);ink(c,WOOD,u-6,b-4,13,4);
}
function rearBrackets(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')continue;
    const u=px(x+(d>0?1:0)),v=px(f)+4,a=u-d*14,b=u+d*2;
    stroke(c,DARK,a,v,b,v+11,3);
    stroke(c,WOOD,a,v,b,v+10);
    ink(c,HEMP,a,v,3,2);
  }
}
function suspendedRest(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  const top=f-3;
  if(![l,h].every(x=>at(r,x,f)==='='&&at(r,x,top)==='='))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(at(r,x+d,top)!=='#'||at(r,x,top+1)!=='.'||at(r,x,top+2)!=='.')continue;
    const u=px(x+.5),a=px(top)+5,b=px(f)+4;
    stroke(c,DARK,u,a,u,b,3);stroke(c,WOOD,u+1,a,u+1,b);
    ink(c,HEMP,u-2,a,5,2);ink(c,HEMP,u-2,b-2,5,2);
  }
}
function wornRest(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number):void{
  if(!clearFloor(r,x-1,x+1,f,1))return;
  const u=px(x+.5),v=px(f);
  ink(c,DARK,u-16,v-3,33,3);
  ink(c,SLATE,u-14,v-10,29,7);
  ink(c,CHALK,u-12,v-11,22,2);
  ink(c,WOOD,u+5,v-8,7);
  // Low work marks close to the actual surface, not a glyph or sign.
  for(let i=0;i<6;i++)ink(c,i%2?CHALK:SLATE,u-12+i*3,v-3,2);
}
function floorWear(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  for(let x=l;x<=h;x++){
    const n=hash2(x,f,169);
    if(!clearFloor(r,x,x,f)||n<.48)continue;
    ink(c,SLATE,px(x)+3,px(f)-2,9,2);
    ink(c,CHALK,px(x)+6,px(f)-3,2+Math.floor(n*3));
  }
}
function pen(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  // Rear low fence, not an impassable foreground wall or a doorway.
  if(!clearFloor(r,l,h,f,3))return;
  const a=px(l+.5),b=px(h+.5),y=px(f);
  for(const [drop,width] of [[19,3],[33,4]] as const){
    ink(c,DARK,a,y-drop,b-a,width);
    ink(c,WOOD,a+1,y-drop,b-a-1,1);
  }
  for(let x=l;x<h+1;x+=3){
    const u=px(x+.5);
    ink(c,DARK,u-3,y-38,6,38);
    ink(c,WOOD,u-2,y-36,4,35);
    ink(c,HEMP,u-2,y-33,5,2);
    ink(c,HEMP,u-2,y-19,5,2);
    ink(c,SLATE,u-5,y-3,11,3);
  }
}
function clothRail(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(!clearFloor(r,l,h,f,3))return;
  const a=px(l+.5),b=px(h+.5),y=px(f);
  for(const x of [a,b]){
    ink(c,DARK,x-3,y-37,7,37);ink(c,WOOD,x-2,y-35,5,33);ink(c,HEMP,x-1,y-32,1,30);
    ink(c,SLATE,x-5,y-3,11,3);
  }
  ink(c,DARK,a,y-34,b-a,4);ink(c,WOOD,a+1,y-34,b-a-2);
  for(let i=0;i<24;i++){
    const w=24-Math.floor(i/8);
    ink(c,i<2?'#ac8d66':i%7===0?'#82684e':'#997b58',a+10,y-32+i,w);
    if(i>22)ink(c,HEMP,a+10,y-32+i,w);
  }
}
/** Static mounts only; no flock, score, future routes, or actor state. */
export function shearsArchitecture(room:RoomDef,satchelRoom:RoomDef|undefined,shearsRoom:RoomDef|undefined,
  base?:Painter):Painter|undefined{
  const native=isAuthoredShears(room),satchel=isAuthoredSatchel(room)?room:satchelRoom;
  if(!shearsLinked(satchel,native?room:shearsRoom)||(!native&&satchel!==room))return base;
  return(c,lights)=>{
    if(!native)base?.(c,lights);
    c.save();
    if(native){
      pen(c,room,...S.pen);
      clothRail(c,room,30,35,S.station[1]+1);
      floorWear(c,room,29,84,S.station[1]+1);
      const [l,h]=S.shears;
      rearBrackets(c,room,l,h,14);
    }else{
      const A=S.satchelApproach,[l,h]=A.spine;
      for(const f of A.steps)rearBrackets(c,room,l,h,f);
      rearBrackets(c,room,l,h,78);
      for(const f of A.roofTreads)rearBrackets(c,room,S.satchel[0],S.satchel[1],f);
      suspendedRest(c,room,l,h,31);suspendedRest(c,room,l,h,52);
      wornRest(c,room,43,55);wornRest(c,room,55,34);
      for(const x of [66,92])post(c,room,x,75,82);
      for(const x of [81,139])post(c,room,x,5,11);
      floorWear(c,room,31,120,82);
      floorWear(c,room,54,166,11);
      for(const [a,b,f] of A.upperTerraces){
        floorWear(c,room,a,b,f);
        post(c,room,Math.floor((a+b)/2),5,f);
      }
    }
    c.restore();
  };
}


type TallyBody={x:number;y:number;w:number;h:number};
function tallyEntered(r:RoomDef,map:Tilemap,body:TallyBody):boolean{
  if(!hasShearsTally(r))return false;
  for(let y=A.top;y<=A.bottom;y++)if(map.raw(A.wall,y)!==T.EMPTY)return false;
  return body.x<(A.right+1)*TILE&&body.x+body.w>A.left*TILE&&body.y<(A.bottom+1)*TILE&&body.y+body.h>A.top*TILE;
}
/** Backdrop only when the real body has entered past the broken seal. The
 * normal fake layer controls the fade, and actors draw in front of the back. */
export function drawShearsTallyBack(c:CanvasRenderingContext2D,r:RoomDef,map:Tilemap,body:TallyBody,cx:number,cy:number):void{
  if(!tallyEntered(r,map,body))return;
  const x=A.left*TILE-cx,y=A.top*TILE-cy,w=(A.wall-A.left)*TILE,h=(A.bottom-A.top+1)*TILE;
  ink(c,'#625044',x,y,w,h);
  for(let t=8;t<w;t+=16)ink(c,'#514236',x+t,y+4,1,h-8);
  ink(c,'#937858',x+7,y+9,w-14,2);
  // Five groups of old tally marks: no numeric puzzle code and no glow.
  for(let g=0;g<4;g++){
    for(let j=0;j<4;j++)ink(c,'#ae9672',x+10+g*20+j*3,y+15,1,7);
    stroke(c,'#ae9672',x+8+g*20,y+21,x+21+g*20,y+14);
  }
}
/** Closed seam shows only worn pole ends beside the high joint; no reveal
 * from another room. After authentic entry outline the actual solid shelf. */
export function drawShearsTallyTerrain(c:CanvasRenderingContext2D,r:RoomDef,map:Tilemap,body:TallyBody,cx:number,cy:number):void{
  if(!hasShearsTally(r))return;
  const u=(A.wall+1)*TILE-cx,v=A.floor*TILE-cy;
  if(map.raw(A.wall,A.bottom)===T.BREAK){
    // One short frayed dowel crosses the edge of the crack high above the lower floor.
    stroke(c,DARK,u-2,v-18,u+12,v-20,3);
    stroke(c,WOOD,u-1,v-19,u+11,v-21,2);
    ink(c,HEMP,u+10,v-21,2,2);
    return;
  }
  if(!tallyEntered(r,map,body))return;
  const x=A.left*TILE-cx,y=A.top*TILE-cy;
  for(let tx=A.left;tx<=A.wall;tx++)if(map.raw(tx,A.floor)===T.SOLID){
    ink(c,'#806348',tx*TILE-cx,v,TILE,7);ink(c,'#c0a17d',tx*TILE-cx,v,TILE,2);
    ink(c,'#4d3e35',tx*TILE-cx,v+6,TILE,1);
  }
  // The strip is on actual solid tiles, never over the character or reward.
  if(map.raw(A.left-1,A.top)===T.SOLID)ink(c,'#9f8567',x-2,y,2,(A.bottom-A.top+1)*TILE);
}
