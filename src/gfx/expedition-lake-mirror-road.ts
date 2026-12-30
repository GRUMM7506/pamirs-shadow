import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {RIM_MIRROR_ROAD_LAYOUT as L,isAuthoredRimMirrorRoad} from '../world/mirror-road-route';
import {isAuthoredLakeChime} from '../world/lake-chime-route';
import {mirrorRoadLinked} from '../story/expedition-mirror-road-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const DARK='#253b40',ROCK='#537078',DEEP='#33545e',PATINA='#557871',COPPER='#a8825a',PALE='#cfbc9e',HEMP='#a99e83',WOOD='#6e7365',WET='#83aeb3',GLINT='#c5dfd5';
const p=(u:number)=>Math.round(u*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function bolt(c:C,x:number,y:number):void{ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,PALE,x-1,y-1,2);}
function post(c:C,x:number,y:number,f:number):void{if(f-y<6)return;ink(c,DARK,x-4,y,9,f-y);ink(c,WOOD,x-3,y+1,7,f-y-1);ink(c,HEMP,x-2,y+1,1,f-y-4);ink(c,DARK,x-6,f-4,13,4);ink(c,PATINA,x-5,f-3,11,3);}
function tread(c:C,r:RoomDef,a:number,b:number,f:number):void{
 for(let tx=a;tx<=b;){if(at(r,tx,f)!=='='){tx++;continue;}const l=tx;while(tx<=b&&at(r,tx,f)==='=')tx++;const h=tx-1,v=p(f);
  for(const [t,d] of [[l,-1],[h,1]] as const){const x=p(t+(d===1?1:0));
   if(at(r,t+d,f)==='#'){stroke(c,DARK,x,v+20,x-d*17,v+4,4);stroke(c,WOOD,x,v+19,x-d*17,v+4,2);bolt(c,x-d*4,v+5);}
   else{let q=f-1;while(q>=f-3&&at(r,t,q)==='.')q--;if(q>=f-3&&['#','='].includes(at(r,t,q)??'')){const u=p(t+.5);stroke(c,DARK,u,p(q)+4,u,v+4,3);stroke(c,HEMP,u,p(q)+4,u,v+4);bolt(c,u,v+4);}}
  }
 }
}
/** Actual underside mineral facets, no invented oxygen or light. */
function glint(c:C,r:RoomDef,tx:number,ty:number):void{
 const below=at(r,tx,ty+1);if(at(r,tx,ty)!=='#'||(below!=='~'&&below!=='.'))return;
 const u=p(tx),v=p(ty+1);ink(c,DARK,u+2,v-3,12,3);stroke(c,ROCK,u+3,v-3,u+9,v-1,2);
 ink(c,WET,u+6,v-1,5);ink(c,GLINT,u+7,v-1,2);ink(c,WET,u+10,v,3);ink(c,GLINT,u+11,v,1);ink(c,ROCK,u+4,v+1,3);
}
function wetLip(c:C,r:RoomDef,a:number,b:number,y:number):void{
 for(let x=a;x<=b;x++)if(at(r,x,y)==='#'&&at(r,x,y+1)==='.'){const u=p(x),v=p(y+1);ink(c,DARK,u+1,v-2,14,2);ink(c,ROCK,u+3,v-3,8,1);if(hash2(x,y,251)>.44)stroke(c,DEEP,u+6,v-1,u+10,v+2);}
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{
 for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,253)>.34){const u=p(x),v=p(f);ink(c,DARK,u+2,v-2,11,2);ink(c,COPPER,u+4,v-3,6);if(hash2(x,f,257)>.75)ink(c,PALE,u+5,v-3,3);}
}
function pocket(c:C,r:RoomDef):void{
 const [a,b,f]=L.pocketShelf;if(!dry(r,a,b,f,3)||at(r,38,25)!=='~'||at(r,38,24)!=='.'||at(r,38,21)!=='#')return;
 for(let x=33;x<=38;x++)if(at(r,x,22)!=='.'||at(r,x,23)!=='.')return;
 const u=p(L.rest[0]+.5),v=p(f),y=v-29;post(c,u,y,v);ink(c,DARK,u-10,y-5,21,9);ink(c,PATINA,u-9,y-4,19,7);bolt(c,u,y);
 stroke(c,DARK,u+5,y,u+48,y+3,3);stroke(c,COPPER,u+5,y,u+48,y+3);
 stroke(c,DARK,u+48,y+3,u+96,y+13,3);stroke(c,COPPER,u+48,y+3,u+96,y+13);
 stroke(c,DARK,u+96,p(22),u+96,y+46,3);stroke(c,COPPER,u+96,p(22),u+96,y+46);bolt(c,u+96,p(22)+2);bolt(c,u+96,y+13);
 ink(c,DARK,p(a)+3,v-5,18,5);ink(c,WOOD,p(a)+4,v-4,16,4);ink(c,PALE,p(a)+6,v-4,11);
}
function plaque(c:C,r:RoomDef):void{
 const [tx,ty]=L.read,f=ty+1;if(!dry(r,tx-1,tx+1,f,2))return;const u=p(tx+.5),v=p(f),y=v-19;post(c,u,v-14,v);
 ink(c,DARK,u-16,y-11,33,24);ink(c,WOOD,u-15,y-10,31,22);ink(c,COPPER,u-13,y-8,27,18);ink(c,'#75847a',u-11,y-7,23,16);for(const d of [-1,1])bolt(c,u+d*13,y-8);
}
function dryingRail(c:C,r:RoomDef):void{
 const tx=29,f=15;if(!dry(r,tx-4,tx+4,f,4))return;const u=p(tx+.5),v=p(f),y=v-45;
 for(const d of [-1,1]){post(c,u+d*36,y,v);bolt(c,u+d*36,y+3);}stroke(c,DARK,u-36,y+5,u+36,y+5,5);stroke(c,HEMP,u-36,y+5,u+36,y+5,2);
 for(const [dx,w,h] of [[-20,18,27],[5,22,33]] as const){const x=u+dx;ink(c,DARK,x,y+5,w,h);ink(c,WOOD,x+1,y+6,w-2,h-2);for(let q=2;q<w-2;q+=5)ink(c,PATINA,x+q,y+8,1,h-5);ink(c,HEMP,x+2,y+h+2,w-4);bolt(c,x+3,y+4);}
}
/** Restore old Chime panorama only if linked f8 actual one-way tread
 * invalidates its original dry-five predicate. Clip exact old
 * contour to raw dry air, preserving true old visible pixels. */
function oldChimeVista(c:C,r:RoomDef):void{
 const a=6,b=15,f=11;if(dry(r,a,b,f,5)||!dry(r,a,12,f,5)||r.rows[8]?.slice(13,17)!=='====')return;
 const u=p(a),v=p(f),w=p(b-a+1);
 const col=(x:number,from:number,color:string)=>{for(let y=from;y<v;y++)if(at(r,Math.floor(x/TILE),Math.floor(y/TILE))==='.')ink(c,color,x,y,1);};
 for(let j=0;j<w;j++){
  const k=j/(w-1),edge=Math.sin(Math.PI*k),ridge=v-Math.round(edge*(28+15*Math.sin(k*12)+9*Math.sin(k*27)));
  if(ridge<v)col(u+j,ridge,'#284c57');const near=v-Math.round(edge*(13+8*Math.sin(k*16+2)));if(near<v)col(u+j,near,'#365d60');
  const water=v-Math.round(edge*9);if(water<v)col(u+j,water,'#477c82');
  if(hash2(j,191,f)>.83&&water<v-4)for(let q=0;q<Math.min(3,w-j);q++)if(at(r,Math.floor((u+j+q)/TILE),Math.floor((water+2)/TILE))==='.')ink(c,'#779b98',u+j+q,water+2,1);
 }
}
function native(c:C,r:RoomDef):void{
 for(const f of L.shaftTreads)tread(c,r,L.shaft[0],L.shaft[1],f);
 for(const f of L.returnTreads)tread(c,r,L.returnShaft[0],L.returnShaft[1],f);
 for(const [x,y] of L.glints)glint(c,r,x,y);wetLip(c,r,L.lip[0],L.lip[2],L.lip[3]);
 for(const a of [L.bank,L.pocketShelf,L.ledge])wear(c,r,a[0],a[1],a[2]);pocket(c,r);plaque(c,r);dryingRail(c,r);
}
export function rimMirrorRoadArchitecture(room:RoomDef,road:RoomDef|undefined,chime:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimMirrorRoad(room),old=isAuthoredLakeChime(room);
 if((!local&&!old)||!mirrorRoadLinked(local?room:road,old?room:chime))return base;
 return(c,lights)=>{if(!local)base?.(c,lights);c.save();if(local)native(c,room);else{oldChimeVista(c,room);for(const f of L.chimeTreads)tread(c,room,L.chime[0],L.chime[1],f);}c.restore();};
}
