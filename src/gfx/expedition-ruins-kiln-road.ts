import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimKilnRoad,RIM_KILN_ROAD_LAYOUT as L} from '../world/kiln-rim-road-route';
import {isAuthoredKiln} from '../world/kiln-route';
import {kilnRoadLinked} from '../story/expedition-kiln-road-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const D='#493337',W='#775253',B='#a57962',P='#c6a488',WOOD='#765547';
function ink(c:C,col:string,x:number,y:number,w:number,h=1){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h:number){for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function tether(c:C,r:RoomDef,a:number,b:number,f:number){for(const x of [a,b]){if(at(r,x,f)!=='=')continue;const u=p(x+.5),v=p(f);let j=f-1;while(j>=0&&at(r,x,j)==='.')j--;if(j<0||!['=','#'].includes(at(r,x,j)??''))continue;stroke(c,D,u,p(j)+4,u,v+4,3);stroke(c,P,u,p(j)+4,u,v+4);ink(c,B,u-2,v+2,5,2);}}
function slat(c:C,r:RoomDef,a:number,b:number,f:number){if(r.rows[f]?.slice(a,b+1)!=='='.repeat(b-a+1))return;
 for(const [tx,d] of [[a,-1],[b,1]] as const){const u=p(tx+.5),v=p(f);const wall=tx+d;
  let j=f-1;while(j>=f-7&&at(r,wall,j)!=='#')j--;if(j<f-7)continue;stroke(c,D,p(wall+.5),p(j+.8),u,v+4,3);stroke(c,P,p(wall+.5),p(j+.8),u,v+4);ink(c,B,u-3,v+1,7,3);}
}
function duct(c:C,r:RoomDef,tx:number,ty:number,far:number){const f=ty+2;if(!dry(r,tx,tx,f,2))return;const x=p(tx+.5),y=p(ty+.5),u=p(far+.5),v=p(f);
 ink(c,D,x-7,y+3,15,v-y-3);ink(c,W,x-6,y+4,13,v-y-4);ink(c,B,x-5,y+6,11,3);
 if(!Array.from({length:far-tx+1},(_,j)=>at(r,tx+j,ty)).every(t=>t==='.'))return;
 stroke(c,D,x+7,y+3,u,y+3,7);stroke(c,W,x+7,y+3,u,y+3,5);stroke(c,B,x+7,y+2,u,y+2,2);
 for(let q=x+12;q<u;q+=9)ink(c,D,q,y+2,1,5);ink(c,D,u-4,y-4,9,8);ink(c,B,u-3,y-3,7,6);ink(c,D,u-2,y-4,5,2);
}
function shop(c:C,r:RoomDef,tx:number){const f=11;if(!dry(r,tx-2,tx+2,f,3))return;const x=p(tx+.5),v=p(f);
 for(const d of [-1,1]){ink(c,D,x+d*20-3,v-23,7,23);ink(c,WOOD,x+d*20-2,v-22,5,22);}
 ink(c,D,x-26,v-27,53,5);ink(c,B,x-25,v-26,51,3);
 for(const [dx,h,w] of [[-13,10,7],[6,17,8]] as const){const u=x+dx;for(let j=0;j<h;j++){const k=j<3?w-2:j<h-3?w:w-2;ink(c,D,u-k,v-27-h+j,2*k+1);ink(c,B,u-k+1,v-27-h+j,2*k-1);}ink(c,P,u-w+3,v-27-h+3,w);}
}
function native(c:C,r:RoomDef){for(const f of L.westTreads)tether(c,r,L.westShaft[0],L.westShaft[1],f);for(const f of L.eastTreads)tether(c,r,L.eastShaft[0],L.eastShaft[1],f);
 for(const s of [L.retry1,L.retry2])slat(c,r,s[0],s[1],s[2]);
 const [sx,sy]=L.smooth;if(dry(r,sx,sx,sy+2,2)){const x=p(sx+.5),v=p(sy+2);ink(c,D,x-7,v-19,15,19);ink(c,W,x-6,v-18,13,18);ink(c,B,x-5,v-15,11,3);}
 duct(c,r,L.vent1[0],L.vent1[1],34);duct(c,r,L.vent2[0],L.vent2[1],44);
 for(const s of [L.launch1,L.middle,L.ledge,L.catch])for(let x=s[0];x<=s[1];x++)if(dry(r,x,x,s[2],1)&&hash2(x,s[2],219)>.58){ink(c,D,p(x)+2,p(s[2])-2,11,2);ink(c,B,p(x)+4,p(s[2])-2,6);}
 const [tx,ty]=L.read,x=p(tx+.5),v=p(ty+1);if(dry(r,tx-1,tx+1,ty+1,2)){ink(c,D,x-4,v-18,9,18);ink(c,W,x-3,v-17,7,17);ink(c,D,x-15,v-31,31,24);ink(c,B,x-14,v-30,29,22);}
 shop(c,r,26);shop(c,r,37);
}
export function rimKilnRoadArchitecture(room:RoomDef,road:RoomDef|undefined,kiln:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimKilnRoad(room),old=isAuthoredKiln(room);if((!local&&!old)||!kilnRoadLinked(local?room:road,old?room:kiln))return base;
 return(c,lights)=>{if(!local)base?.(c,lights);c.save();if(local)native(c,room);else for(const f of L.kilnTreads)tether(c,room,L.kiln[0],L.kiln[1],f);c.restore();};
}
