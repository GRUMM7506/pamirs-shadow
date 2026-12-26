import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimWindRoad,RIM_WIND_ROAD_LAYOUT as L} from '../world/wind-rim-road-route';
import {isAuthoredPamirTrack07} from '../world/pamir-track07-route';
import {windRoadLinked} from '../story/expedition-wind-road-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const DARK='#30303f',IRON='#52616f',STEEL='#91a4b3',SNOW='#dae6e8',WOOD='#6c5659',HEMP='#b9a089',RUST='#9d6864',INDIGO='#547788';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function bolt(c:C,x:number,y:number):void{ink(c,DARK,x-3,y-2,7,5);ink(c,IRON,x-2,y-1,5,3);ink(c,SNOW,x-1,y-1,2);}
function foot(c:C,x:number,y:number,v:number):void{if(v-y<4)return;ink(c,DARK,x-4,y,9,v-y);ink(c,IRON,x-3,y+1,7,v-y-1);ink(c,STEEL,x-2,y+1,1,v-y-3);ink(c,DARK,x-6,v-4,13,4);ink(c,WOOD,x-5,v-3,11,3);}
function ladder(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){const u=p(tx+.5),v=p(f);let y=f-1;while(y>=f-4&&at(r,tx,y)==='.')y--;
  if(y>=f-4&&['#','='].includes(at(r,tx,y)??'')){stroke(c,DARK,u,p(y)+4,u,v+4,3);stroke(c,HEMP,u,p(y)+4,u,v+4);bolt(c,u,v+4);}
  else if(at(r,tx+d,f)==='#'){const x=p(tx+(d===1?1:0));stroke(c,DARK,x,v+15,u,v+3,3);stroke(c,WOOD,x,v+15,u,v+3);bolt(c,u,v+3);}
 }
}
/** Actual native Anchor only: two distinct real copper/steel lashings
 * stop at existing ring top. No duplicate glowing ring or extra hook. */
function ringMount(c:C,r:RoomDef,tx:number,ty:number,roof:number,upper:boolean):void{
 if(r.ents?.filter(e=>e.type==='anchor'&&e.x===tx&&e.y===ty).length!==1||at(r,tx,roof)!=='#'||!r.rows.slice(roof+1,ty+1).every(s=>s[tx]==='.'))return;
 const x=p(tx+.5),top=p(roof+1),end=p(ty+.5)-4;
 ink(c,DARK,x-9,top-2,19,8);ink(c,IRON,x-8,top-1,17,6);ink(c,STEEL,x-7,top-1,15);bolt(c,x-6,top+3);bolt(c,x+6,top+3);
 stroke(c,DARK,x,top+5,x,end,4);
 for(let y=top+6;y<end-3;y+=6){ink(c,IRON,x-1,y,3,4);ink(c,STEEL,x-2,y+1,1,3);ink(c,SNOW,x,y,1);}
 const y=end-11;ink(c,DARK,x-5,y,11,7);ink(c,upper?INDIGO:RUST,x-4,y+1,9,5);ink(c,HEMP,x-4,y+2,9);
 if(upper)ink(c,HEMP,x-4,y+4,9);
 ink(c,DARK,x-3,end-4,7,4);ink(c,STEEL,x-2,end-3,5,3);
}
/** Grounded staff at actual cold sheltered control point. Existing
 * actor's cloth is tied to the physical top bolt. */
function staff(c:C,r:RoomDef,tx:number,f:number,upper:boolean):void{
 if(!dry(r,tx,tx,f,3))return;const x=p(tx+.5),v=p(f),y=v-32;
 foot(c,x,y,v);ink(c,DARK,x-6,y-4,13,8);ink(c,IRON,x-5,y-3,11,6);ink(c,STEEL,x-4,y-3,9);bolt(c,x,y);
 // Fixed clapper housing of the actual phase witness; no lit ring.
 ink(c,DARK,x-3,y+7,11,11);ink(c,IRON,x-2,y+8,9,9);ink(c,DARK,x+2,y+9,4,7);ink(c,HEMP,x-1,y+8,6);
 ink(c,upper?INDIGO:RUST,x-4,v-12,9,4);ink(c,HEMP,x-3,v-12,7);if(upper)ink(c,HEMP,x-3,v-10,7);
}
/** Mid and far ledges are actual solid slabs over a real catch bed:
 * two grounded stanchions, thin knees, never extra horizontal surface. */
function landingSupport(c:C,r:RoomDef,a:number,b:number,f:number):void{
 const bed=L.catch[2];if(!dry(r,a,b,f)||bed<=f+2)return;
 for(const [tx,d] of [[a,1],[b,-1]] as const){if(at(r,tx,bed)!=='#'||!r.rows.slice(f+1,bed).every(s=>s[tx]==='.'||s[tx]==='='))continue;
  const x=p(tx+.5),y=p(f+1),v=p(bed);foot(c,x,y,v);const n=Math.min(16,p(b-a+1)/3);
  stroke(c,DARK,x,y+23,x+d*n,y+4,4);stroke(c,WOOD,x,y+23,x+d*n,y+4,2);bolt(c,x+d*n,y+3);
 }
}
function retrySupport(c:C,r:RoomDef,a:number,b:number,f:number):void{
 const bed=L.catch[2];if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1)||bed<=f+1)return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){if(at(r,tx,bed)!=='#'||!r.rows.slice(f+1,bed).every(s=>s[tx]==='.'||s[tx]==='='))continue;
  const x=p(tx+.5)+d*2,v=p(f),bottom=p(bed);foot(c,x,v+4,bottom);ink(c,DARK,x-4,v+3,9,4);ink(c,WOOD,x-3,v+4,7,2);bolt(c,x,v+4);
 }
}
function brakeStand(c:C,r:RoomDef):void{
 const [tx,ty]=L.read,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f),y=v-37;
 foot(c,x,y+18,v);ink(c,DARK,x-16,y,33,26);ink(c,IRON,x-15,y+1,31,24);ink(c,'#485767',x-13,y+3,27,20);ink(c,STEEL,x-13,y+3,27);bolt(c,x-14,y+5);bolt(c,x+14,y+5);
}
function coil(c:C,r:RoomDef):void{
 const tx=50,f=L.lowerRest[2];if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f);
 for(let j=0;j<13;j++){const w=Math.max(2,Math.floor(15*Math.sqrt(Math.max(0,1-((j-6)/7)**2))));ink(c,DARK,x-w,v-13+j,2*w+1);ink(c,WOOD,x-w+1,v-13+j,2*w-1);if(j%3===1)ink(c,HEMP,x-w+2,v-13+j,2*w-3);}
 stroke(c,STEEL,x-6,v-11,x+8,v-5);ink(c,DARK,x+12,v-2,11,2);ink(c,WOOD,x+13,v-2,9);
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,225)>.57){ink(c,DARK,p(x)+2,p(f)-2,11,2);ink(c,IRON,p(x)+3,p(f)-2,9);if(hash2(x,f,226)>.61)ink(c,SNOW,p(x)+5,p(f)-2,5);}}
/** Actual high shelf vista only. Snow ridges and tiny distant shelter
 * window are depth silhouettes in the existing air toward the east.
 * The lower future gate is never painted or previewed. */
function vista(c:C,r:RoomDef):void{
 const [a,b,f]=L.upperVista,u=p(a),v=p(f),w=p(b-a+1);
 if(!r.rows[f]?.slice(a,b+1).split('').every(t=>t==='#'||t==='='))return;
 const ridges=[[0,0],[.14,18],[.23,44],[.31,35],[.46,65],[.52,48],[.63,57],[.71,31],[.80,42],[.91,16],[1,0]] as const;
 const h=(k:number)=>{for(let i=1;i<ridges.length;i++)if(k<=ridges[i]![0]){const [l,y]=ridges[i-1]!,[q,z]=ridges[i]!;return Math.round(y+(z-y)*(k-l)/(q-l));}return 0;};
 function pixel(x:number,y:number,col:string):void{if(at(r,Math.floor(x/TILE),Math.floor(y/TILE))==='.')ink(c,col,x,y,1);}
 for(let j=0;j<w;j++){const peak=h(j/Math.max(1,w-1)),near=Math.round(Math.sin(Math.PI*j/Math.max(1,w-1))*14);
  for(let k=0;k<peak;k++)pixel(u+j,v-peak+k,k<4&&peak>30?SNOW:'#405465');
  for(let k=0;k<near;k++)pixel(u+j,v-near+k,k<2?'#879aa5':'#566b7c');
 }
 const cx=p(53.5),base=v-7;
 // Distant little roof silhouette, not rendered as a reachable tile.
 for(let j=-8;j<=8;j++){const height=7-Math.floor(Math.abs(j)/3);for(let k=0;k<height;k++)pixel(cx+j,base-height+k,'#394b5b');}
 for(let j=0;j<2;j++)for(let k=0;k<3;k++)pixel(cx+2+j,base-5+k,'#d4a97a');
}
function collar(c:C,r:RoomDef,face:readonly[number,number,number],d:1|-1):void{
 const [x,t,b]=face;if(!r.rows.slice(t,b+1).every(s=>s[x]==='.'&&s[x+d]==='.')||at(r,x,b+1)!=='#'||at(r,x+d,b+1)!=='#')return;
 const u=p(d===1?x:x-1),v=p(b+1);
 ink(c,DARK,u+1,v-3,30,3);ink(c,IRON,u+2,v-3,28,2);ink(c,HEMP,u+3,v-3,26);
 for(const n of [5,19,27])bolt(c,u+n,v-2);
}
function local(c:C,r:RoomDef):void{
 collar(c,r,L.west,1);for(const f of L.leftTreads)ladder(c,r,L.leftShaft[0],L.leftShaft[1],f);for(const f of L.rightTreads)ladder(c,r,L.rightShaft[0],L.rightShaft[1],f);
 ringMount(c,r,L.first[0],L.first[1],L.firstRoof[1],false);ringMount(c,r,L.second[0],L.second[1],L.secondRoof[1],true);
 staff(c,r,L.control[0],L.control[1]+1,false);staff(c,r,L.stop[0],L.stop[1]+1,true);brakeStand(c,r);
 for(const s of [L.middle,L.ledge])landingSupport(c,r,s[0],s[1],s[2]);for(const s of L.retryLocal)retrySupport(c,r,s[0],s[1],s[2]);
 for(const s of [L.entry,L.launch,L.middle,L.ledge,L.catch,L.lowerRest])wear(c,r,s[0],s[1],s[2]);coil(c,r);vista(c,r);
}
export function rimWindRoadArchitecture(room:RoomDef,road:RoomDef|undefined,prior:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimWindRoad(room),old=isAuthoredPamirTrack07(room);
 if((!here&&!old)||!windRoadLinked(here?room:road,old?room:prior))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);else collar(c,room,L.track,-1);c.restore();};
}
