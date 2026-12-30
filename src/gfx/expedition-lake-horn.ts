import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {lakeHornLinked,lakeHornPair} from '../story/expedition-lake-horn-route';
import {LAKE_HORN_LAYOUT as H,isAuthoredLakeHorn} from '../world/lake-horn-route';
import {isAuthoredBeachOverlook} from '../world/expedition-beach-overlook';
import {isAuthoredBird} from '../world/bird-route';
import {isAuthoredCloudWheel} from '../world/expedition-cloud-wheel';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';
import {birdShoreExtension} from './expedition-bird';
import type {SceneGlow} from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
type Neighbors={beach?:RoomDef;bird?:RoomDef;wheel?:RoomDef};
const DARK='#26383c', STONE='#657e79', WOOD='#52665f', PALE='#8d9a8a', HEMP='#b7b28a';
const BLACK='#263d40', PATINA='#4c7771', COPPER='#a77b53', RIM='#c8a073', SHADOW='#6d5647';
const px=(x:number)=>Math.round(x*TILE);
const at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function ground(r:RoomDef,l:number,h:number,f:number,n=1):boolean{
  for(let x=l;x<=h;x++){
    if(at(r,x,f)!=='#')return false;
    for(let y=f-n;y<f;y++)if(at(r,x,y)!=='.')return false;
  }
  return true;
}
function plinth(c:CanvasRenderingContext2D,u:number,v:number,w:number):void{
  ink(c,DARK,u-w,v-4,w*2+1,4);ink(c,STONE,u-w+2,v-6,w*2-3,3);
  ink(c,PALE,u-w+3,v-6,w*2-5);
}
function tube(c:CanvasRenderingContext2D,pts:readonly (readonly[number,number])[]):void{
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[x,y]=pts[i]!;
    stroke(c,BLACK,a,b,x,y,8);
  }
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[x,y]=pts[i]!;
    stroke(c,COPPER,a+1,b+1,x+1,y+1,5);
    stroke(c,RIM,a+1,b+1,x+1,y+1,1);
    stroke(c,SHADOW,a+4,b+5,x+4,y+5,1);
  }
}
function strut(c:CanvasRenderingContext2D,x:number,y:number,u:number,v:number):void{
  stroke(c,DARK,x,y,u,v,5);stroke(c,WOOD,x+1,y,u+1,v,3);
  stroke(c,PALE,x+1,y,u+1,v);
}
/** Old hand-blown copper call horn. Both iron uprights terminate on
 * verified ledge stone. Silent bell itself is separate from the live echo. */
function horn(c:CanvasRenderingContext2D,r:RoomDef):void{
  const f=11,u=px(H.horn[0]+.5),v=px(f),mouth=px(H.horn[0]+1.2);
  if(!ground(r,149,154,f,4))return;
  const a=u-27,b=u-1,y=v-29;
  for(const x of [a,b]){strut(c,x,v-3,x,v-38);plinth(c,x,v,8);}
  strut(c,a,v-16,b,v-39);
  const pts=[[u-36,v-16],[u-42,v-22],[u-43,v-40],[u-38,v-47],
    [u-28,v-48],[u-22,v-43],[u-22,v-28],[u-17,v-23],[u-9,v-23],[u-5,v-29]] as const;
  tube(c,pts);
  // Curved seam rings wrap the pipe rather than drawing detached bars.
  for(const [x,v0] of [[u-44,v-36],[u-31,v-49],[u-23,v-34]] as const){
    ink(c,SHADOW,x-1,v0-1,9,2);ink(c,RIM,x,v0-1,7);
  }
  for(let x=u-5;x<=mouth;x++){
    const t=(x-(u-5))/(mouth-(u-5)),h=Math.round(4+t*t*7);
    ink(c,BLACK,x,y-h,1,h*2+1);
    ink(c,COPPER,x,y-h+1,1,h*2-1);
    ink(c,RIM,x,y-h+2,1);
    ink(c,SHADOW,x,y+h-2,1);
  }
  for(let i=-11;i<=11;i++){
    const w=Math.round(4*Math.sqrt(1-(i/12)**2));
    ink(c,BLACK,mouth-w,y+i,2*w+2);
    if(w>1){ink(c,RIM,mouth-w+1,y+i,w*2);ink(c,SHADOW,mouth-w+2,y+i,w*2-2);}
    if(w>2)ink(c,BLACK,mouth-w+3,y+i,w*2-4);
  }
  ink(c,PATINA,mouth-2,y+5,3,3);
  // The mouth's centre is the exact runtime emission point.
  ink(c,SHADOW,u-39,v-14,9,2);
}
/** Fixed rear support for the actual rotating reflector. Do not bake a
 * second vane or signal: the dynamic actor mounts on this pivot. */
function reflectorMount(c:CanvasRenderingContext2D,r:RoomDef):void{
  const tx=H.reflector[0],u=px(tx+.5),v=px(11);
  if(!ground(r,tx-1,tx+1,11,3))return;
  strut(c,u-11,v-3,u,v-23);strut(c,u+11,v-3,u,v-23);
  plinth(c,u,v,16);
  ink(c,DARK,u-6,v-24,13,7);ink(c,COPPER,u-5,v-23,11,5);
  ink(c,PATINA,u-2,v-23,5,5);ink(c,RIM,u-3,v-23,7);
}
function gearSign(c:CanvasRenderingContext2D,r:RoomDef):void{
  const tx=174,u=px(tx+.5),v=px(11),y=v-26;
  if(!ground(r,tx-1,tx+1,11,4))return;
  strut(c,u-8,v-3,u-8,y-9);plinth(c,u-8,v,7);
  strut(c,u-8,y+8,u+8,y+8);
  // Weathered, stationary wheel motif. No pulse, gate or remote mechanism.
  for(let i=-13;i<=13;i++){
    const w=Math.round(Math.sqrt(Math.max(0,169-i*i)));
    ink(c,DARK,u-w,y+i,w*2+1);
    if(w>2)ink(c,WOOD,u-w+2,y+i,w*2-3);
    if(w>5)ink(c,'#395552',u-w+4,y+i,w*2-7);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=u+Math.round(Math.cos(a)*13),z=y+Math.round(Math.sin(a)*13);
    ink(c,STONE,x-2,z-2,5,5);stroke(c,PALE,u,y,x,z,2);
  }
  ink(c,DARK,u-3,y-3,7,7);ink(c,HEMP,u-2,y-2,5,5);
}
function gravel(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number,all=false):void{
  for(let i=l;i<=h;i++){
    if(!ground(r,i,i,f)||(!all&&hash2(i,f,174)<.72))continue;
    const u=px(i),v=px(f);
    ink(c,DARK,u+2,v-2,12,2);ink(c,STONE,u+3,v-3,10,2);
    if(hash2(i,f,75)>.6)ink(c,PALE,u+5,v-4,5,2);
  }
}
function rearGuide(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(!ground(r,l,h,f,2))return;
  const a=px(l+.5),b=px(h+.5),v=px(f),y=v-17;
  for(const x of [a,b]){strut(c,x,v-2,x,y);plinth(c,x,v,5);}
  stroke(c,DARK,a,y+3,(a+b)/2,y+7,2);stroke(c,DARK,(a+b)/2,y+7,b,y+3,2);
  stroke(c,HEMP,a,y+3,(a+b)/2,y+7);stroke(c,HEMP,(a+b)/2,y+7,b,y+3);
}
function cheek(c:CanvasRenderingContext2D,r:RoomDef,x:number,d:number,f:number):boolean{
  if(at(r,x,f)!=='='||at(r,x+d,f)!=='#')return false;
  const u=px(x+(d>0?1:0)),v=px(f),long=at(r,x+d,f+1)==='#'&&at(r,x,f+1)==='.';
  stroke(c,DARK,u+d*2,v+(long?29:16),u-d*16,v+10,4);
  stroke(c,WOOD,u,v+(long?28:15),u-d*16,v+10,2);
  if(long)ink(c,HEMP,u-d*5,v+24,3,2);
  else ink(c,HEMP,u-d*13,v+4,3,2);
  return true;
}
function bed(r:RoomDef,x:number,f:number):number{
  for(let y=f+1;y<=f+3;y++){
    if(at(r,x,y)==='#')return y;
    if(at(r,x,y)!=='.')break;
  }
  return 0;
}
function backing(r:RoomDef,l:number,h:number,f:number,depth=0):boolean{
  if(depth>5||r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return false;
  if(at(r,l-1,f)==='#'||at(r,h+1,f)==='#')return true;
  for(const x of [l,h]){
    if(bed(r,x,f))return true;
    let roof=f-1;
    while(roof>0&&f-roof<=4&&at(r,x,roof)==='.')roof--;
    if(f-roof<=4&&(at(r,x,roof)==='#'||backing(r,l,h,roof,depth+1)))return true;
  }
  return false;
}
function tread(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,f:number):void{
  if(r.rows[f]?.slice(l,h+1)!=='='.repeat(h-l+1))return;
  for(const [x,d] of [[l,-1],[h,1]] as const){
    if(cheek(c,r,x,d,f))continue;
    const u=px(x+.5),v=px(f)+4,b=bed(r,x,f);
    if(b){
      const y=px(b);strut(c,u,v,u,y-3);plinth(c,u,y,5);continue;
    }
    let roof=f-1;
    while(roof>0&&f-roof<=4&&at(r,x,roof)==='.')roof--;
    if(f-roof>4||at(r,x,roof)!=='#'&&!backing(r,l,h,roof))continue;
    const top=px(roof)+5;
    if(v>top){ink(c,DARK,u-1,top,3,v-top);ink(c,HEMP,u,top,1,v-top);ink(c,STONE,u-3,v-1,7,2);}
  }
}
function span(c:CanvasRenderingContext2D,r:RoomDef,l:number,h:number,from:number,to:number):void{
  for(let f=from;f<=to;f++)if(r.rows[f]?.slice(l,h+1)==='='.repeat(h-l+1))tread(c,r,l,h,f);
}
function native(c:CanvasRenderingContext2D,r:RoomDef):void{
  span(c,r,13,16,28,48);span(c,r,72,75,11,25);
  gravel(c,r,1,75,28);
  gravel(c,r,66,178,11);
  for(const [l,h] of [[112,114],[135,137]] as const){
    if(r.rows[11]?.slice(l,h+1)!=='...')continue;
    gravel(c,r,l-1,l-1,11,true);gravel(c,r,h+1,h+1,11,true);
    gravel(c,r,l,h,14,true);
  }
  rearGuide(c,r,81,87,11);rearGuide(c,r,122,128,11);
  horn(c,r);reflectorMount(c,r);gearSign(c,r);
}
/** Only route-local static additions, no remote wheel phase or sound. */
export function lakeHornArchitecture(room:RoomDef,hornRoom:RoomDef|undefined,neighbors:Neighbors,base?:Painter):Painter|undefined{
  const local=isAuthoredLakeHorn(room),horn=local?room:hornRoom;
  const beach=isAuthoredBeachOverlook(room)?room:neighbors.beach;
  const bird=isAuthoredBird(room)?room:neighbors.bird;
  const wheel=isAuthoredCloudWheel(room)?room:neighbors.wheel;
  const south=lakeHornLinked(horn,beach,'beach'),west=lakeHornLinked(horn,bird,'bird'),east=lakeHornLinked(horn,wheel,'wheel');
  const b=south&&room===beach,g=west&&room===bird,w=east&&room===wheel;
  if((local&&!south&&!west&&!east)||(!local&&!b&&!g&&!w))return base;
  return(c,lights)=>{
    if(!local)base?.(c,lights);
    c.save();
    if(local)native(c,room);
    if(b)for(const platform of [H.beachLower,H.beachUpper,H.beachRoof]){
      const [a,z]=platform.shaft;for(const f of platform.treads)tread(c,room,a,z,f);
    }
    if(g){birdShoreExtension(c,room);gravel(c,room,81,88,11,true);rearGuide(c,room,83,86,11);}
    if(w){span(c,room,8,10,28,28);gravel(c,room,1,7,28,true);}
    c.restore();
  };
}
/** All three mutual static previews use the real reciprocal pair, not
 * the existence of a similarly named room. Other previews retain base. */
export function lakeHornPreviewArchitecture(room:RoomDef,from:RoomDef|undefined,base?:Painter):Painter|undefined{
  if(!from||!lakeHornPair(from,room))return base;
  const local=isAuthoredLakeHorn(room),horn=local?room:from,neighbor=local?from:room;
  return lakeHornArchitecture(room,horn,{
    beach:isAuthoredBeachOverlook(neighbor)?neighbor:undefined,
    bird:isAuthoredBird(neighbor)?neighbor:undefined,
    wheel:isAuthoredCloudWheel(neighbor)?neighbor:undefined,
  },base);
}
