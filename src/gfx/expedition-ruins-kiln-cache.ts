import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimKilnCache,RIM_KILN_CACHE_LAYOUT as L} from '../world/kiln-rim-cache-route';
import {isAuthoredRimKilnRoad} from '../world/kiln-rim-road-route';
import {kilnCacheLinked} from '../story/expedition-kiln-cache-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const D='#3d2a20',WOOD='#6f503b',CLAY='#a47b56',WEAR='#c1a27b',SLIP='#8d7460',PATINA='#74817a';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h=1):boolean{for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function rung(c:C,r:RoomDef,a:number,b:number,f:number):void{
 if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){const u=p(tx+.5),v=p(f);let mount=f-1;
  while(mount>=f-5&&at(r,tx,mount)==='.')mount--;
  if(mount>=f-5&&['#','='].includes(at(r,tx,mount)??'')){stroke(c,D,u,p(mount)+4,u,v+4,3);stroke(c,WOOD,u,p(mount)+4,u,v+4);ink(c,WEAR,u-2,v+2,5,2);}
  else if(at(r,tx+d,f)==='#'){const q=p(tx+(d===1?1:0));stroke(c,D,q,v+14,u,v+3,3);stroke(c,WOOD,q,v+14,u,v+3);ink(c,CLAY,u-2,v+2,5,2);}
 }
}
function foot(c:C,x:number,y:number,v:number):void{if(v-y<3)return;ink(c,D,x-4,y,9,v-y);ink(c,WOOD,x-3,y+1,7,v-y-1);ink(c,WEAR,x-2,y+1,1,v-y-2);ink(c,D,x-6,v-3,13,3);}
function pottery(c:C,x:number,v:number,h:number,w:number):void{
 for(let j=0;j<h;j++){const k=j<3?Math.max(2,w-4):j<h-3?w:Math.max(2,w-2);ink(c,D,x-k,v-h+j,2*k+1);ink(c,CLAY,x-k+1,v-h+j,2*k-1);
  if(j===3)ink(c,WEAR,x-k+2,v-h+j,2*k-3);
  if(j===h-5)ink(c,PATINA,x-k+2,v-h+j,2*k-3);}
}
function serviceShelf(c:C,r:RoomDef):void{
 // Lower west bank: grounded potter's repaired brush tray away from the
 // real recharge crystal and signed note.
 const tx=17,f=25;if(dry(r,15,19,f,3)){const x=p(tx+.5),v=p(f),y=v-21;
  for(const d of [-1,1])foot(c,x+d*23,y,v);
  ink(c,D,x-29,y-4,59,6);ink(c,WOOD,x-28,y-3,57,4);ink(c,WEAR,x-26,y-4,53);
  pottery(c,x-12,y-4,14,8);pottery(c,x+7,y-4,9,10);
  stroke(c,D,x+14,y-5,x+24,y-17,2);stroke(c,WEAR,x+15,y-6,x+24,y-17);ink(c,PATINA,x+21,y-18,4,3);
 }
 // Middle stage: the real dry repair stock, pieces of curved glaze stacked
 // horizontally with shadow seams; no additional collision or handhold.
 const mx=35,mf=27;if(dry(r,mx-2,mx+2,mf,3)){const x=p(mx+.5),v=p(mf);
  foot(c,x-18,v-16,v);foot(c,x+19,v-16,v);ink(c,D,x-25,v-20,51,5);ink(c,WOOD,x-24,v-19,49,4);ink(c,WEAR,x-23,v-20,47);
  for(let j=0;j<3;j++){const y=v-24-j*4,u=x-15+j*2;ink(c,D,u,y,28-j*3,4);ink(c,SLIP,u+1,y+1,26-j*3,2);ink(c,PATINA,u+8,y+1,7-j);}
  ink(c,CLAY,x+15,v-32,4,12);ink(c,WEAR,x+16,v-31,1,8);
 }
}

function deliveryBasket(c:C,r:RoomDef):void{
 // At the actual dry entrance bank: low woven carrying pannier with
 // repaired tile offcuts, a grounded directional landmark, not a chest.
 const tx=48,f=L.eastBank[2];if(!dry(r,tx-2,tx+2,f,3))return;const x=p(tx+.5),v=p(f);
 for(let j=0;j<15;j++){const w=j<3?17:j>11?12:15;ink(c,D,x-w,v-15+j,w*2+1);ink(c,WOOD,x-w+1,v-15+j,w*2-1);
  if(j%3===1)ink(c,SLIP,x-w+2,v-15+j,w*2-3);}
 for(let q=-12;q<=12;q+=6)stroke(c,WEAR,x+q,v-14,x+Math.round(q*.82),v-2);
 // The visible fragments sit inside the open basket, below its rim.
 for(const [dx,h,w] of [[-9,11,5],[1,15,4],[10,8,5]] as const){const u=x+dx,y=v-15-h;stroke(c,D,u,y,u-3,v-15,4);stroke(c,CLAY,u,y,u-3,v-15,2);ink(c,PATINA,u+w-4,y+2,3,2);}
 stroke(c,D,x-16,v-16,x+16,v-16,3);stroke(c,WEAR,x-15,v-16,x+15,v-16);
}
function ledgerMount(c:C,r:RoomDef):void{
 const [tx,ty]=L.claim,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f);
 foot(c,x,v-12,v);ink(c,D,x-15,v-13,31,4);ink(c,WOOD,x-14,v-12,29,3);ink(c,WEAR,x-13,v-13,27);
}
function panelRim(c:C,r:RoomDef):void{
 // Only actual stone above/below the two actor-owned moving plates.
 // Keep raw air x10/y7..10 clear; never paint across an opened doorway.
 const [a,t,b]=L.panels[0],bottom=L.panels[1][2]+1;
 if(b+1!==L.panels[1][1]||at(r,a,t-1)!=='#'||at(r,a,bottom)!=='#'||!r.rows.slice(t,bottom).every(s=>s[a]==='.'))return;
 for(const row of [t-1,bottom]){const u=p(a),v=p(row);ink(c,D,u+1,v+(row===t-1?13:0),14,3);ink(c,WOOD,u+3,v+(row===t-1?14:1),10);ink(c,SLIP,u+5,v+(row===t-1?14:1),5);}
}
function wear(c:C,r:RoomDef,a:number,b:number,f:number):void{for(let x=a;x<=b;x++)if(dry(r,x,x,f)&&hash2(x,f,221)>.66){ink(c,D,p(x)+1,p(f)-2,12,2);ink(c,SLIP,p(x)+4,p(f)-2,5);}}
function local(c:C,r:RoomDef):void{
 for(const f of L.shaftTreads)rung(c,r,L.shaft[0],L.shaft[1],f);
 for(const s of [L.westBank,L.middleBank,L.eastBank,L.upper])wear(c,r,s[0],s[1],s[2]);
 panelRim(c,r);serviceShelf(c,r);deliveryBasket(c,r);ledgerMount(c,r);
}
export function rimKilnCacheArchitecture(room:RoomDef,cache:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const here=isAuthoredRimKilnCache(room),old=isAuthoredRimKilnRoad(room);
 if((!here&&!old)||!kilnCacheLinked(here?room:cache,old?room:road))return base;
 return(c,lights)=>{if(!here)base?.(c,lights);c.save();if(here)local(c,room);
  else if(dry(room,L.roadCollar[0],L.roadCollar[1],L.roadCollar[2],3))wear(c,room,L.roadCollar[0],L.roadCollar[1],L.roadCollar[2]);c.restore();};
}
