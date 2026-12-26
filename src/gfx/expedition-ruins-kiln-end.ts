import {TILE} from '../config';
import {line} from './bossfx';
import {isAuthoredRimKilnEnd,RIM_KILN_END_LAYOUT as L} from '../world/kiln-rim-end-route';
import {isAuthoredRimKilnRoad} from '../world/kiln-rim-road-route';
import {kilnEndLinked} from '../story/expedition-kiln-end-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const D='#493337',W='#765547',B='#a57962',P='#c6a488',COLD='#8d675b';
function ink(c:C,col:string,x:number,y:number,w:number,h=1){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h:number){for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function tethers(c:C,r:RoomDef,a:number,b:number,f:number){for(const x of [a,b]){if(at(r,x,f)!=='=')continue;const u=p(x+.5),v=p(f);let j=f-1;while(j>=0&&at(r,x,j)==='.')j--;if(j<0||!['=','#'].includes(at(r,x,j)??''))continue;stroke(c,D,u,p(j)+4,u,v+4,3);stroke(c,P,u,p(j)+4,u,v+4);ink(c,B,u-2,v+2,5,2);}}
function hand(c:C,x:number,y:number,d:1|-1){ink(c,'#9d765f',x-4,y-1,9,10);for(let j=0;j<4;j++){const u=x-4+j*3;ink(c,'#b09074',u,y-6-(j===1||j===2?3:0),2,7);}stroke(c,'#b09074',x+d*4,y+4,x+d*8,y-1,2);}
function fixtures(c:C,r:RoomDef){for(const [i,v] of L.reflectors.entries()){const [tx,ty]=v,d=i===0?1:-1;if(at(r,tx-d,ty)!=='#'||at(r,tx,ty)!=='.')continue;const x=p(tx+.5),y=p(ty+.5),u=p(tx+(d===1?0:1));stroke(c,D,u,y,x,y,7);stroke(c,B,u,y,x,y,4);ink(c,W,u-(d===1?0:3),y-9,3,19);ink(c,P,u-(d===1?0:2),y-8,2,2);}
 for(const [i,tx] of L.fins.entries()){if(at(r,tx,9)!=='#')continue;const d=i===0?1:-1,x=p(tx+(d===1?1:0)),y=p(9.4);ink(c,COLD,x+(d===1?0:-3),y-10,3,20);hand(c,x+d*7,y,d as 1|-1);}
 const [tx,ty]=L.mark;if(dry(r,tx,tx,ty+1,1)){const x=p(tx+.5),y=p(ty+1);ink(c,D,x-8,y-2,17,2);ink(c,P,x-6,y-3,13);ink(c,B,x-2,y-4,5);}
 const [gx,gy,gz]=L.nicheCover;if(at(r,gx,gy-1)==='#'&&at(r,gx,gz+1)==='#'){const x=p(gx),y=p(gy),f=p(gz+1);ink(c,D,x-2,y-2,TILE+4,3);ink(c,B,x,y-1,TILE,2);ink(c,D,x-2,f-2,TILE+4,3);ink(c,B,x,f-2,TILE,1);}
 const [rx,ry]=L.claim;if(dry(r,rx,rx,ry+1,2)){const x=p(rx+.5),f=p(ry+1);ink(c,D,x-4,f-11,9,11);ink(c,W,x-3,f-10,7,10);ink(c,D,x-8,f-13,17,4);ink(c,B,x-7,f-12,15,2);}
}
function pottery(c:C,r:RoomDef,tx:number,f:number){if(!dry(r,tx-2,tx+2,f,3))return;const x=p(tx+.5),v=p(f);for(const d of [-1,1]){ink(c,D,x+d*18-3,v-23,7,23);ink(c,W,x+d*18-2,v-22,5,22);}ink(c,D,x-24,v-27,49,6);ink(c,B,x-23,v-26,47,4);
 for(const [dx,w,h] of [[-10,7,12],[9,6,15]] as const){const u=x+dx;for(let j=0;j<h;j++){const k=j<3?w-2:j<h-2?w:w-1;ink(c,D,u-k,v-27-h+j,k*2+1);ink(c,B,u-k+1,v-27-h+j,k*2-1);}ink(c,P,u-w+3,v-27-h+5,w);}
}
function native(c:C,r:RoomDef){for(const f of L.shaftTreads)tethers(c,r,L.shaft[0],L.shaft[1],f);for(const s of L.treads)tethers(c,r,s[0],s[1],s[2]);tethers(c,r,L.escape[0],L.escape[1],L.escape[2]);fixtures(c,r);pottery(c,r,22,11);pottery(c,r,86,13);pottery(c,r,106,13);}
export function rimKilnEndArchitecture(room:RoomDef,end:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimKilnEnd(room),old=isAuthoredRimKilnRoad(room);if((!local&&!old)||!kilnEndLinked(local?room:end,old?room:road))return base;
 return(c,lights)=>{if(!local)base?.(c,lights);c.save();if(local)native(c,room);else for(const f of L.roadTreads)tethers(c,room,L.road[0],L.road[1],f);c.restore();};
}
