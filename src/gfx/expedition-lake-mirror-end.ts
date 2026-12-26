import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimMirrorEnd,RIM_MIRROR_END_LAYOUT as L} from '../world/mirror-end-route';
import {isAuthoredRimMirrorRoad} from '../world/mirror-road-route';
import {mirrorEndLinked} from '../story/expedition-mirror-end-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const D='#293b40',W='#776b57',P='#cab99a',B='#a68560',T='#638d91';
function ink(c:C,col:string,x:number,y:number,w:number,h=1){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h:number){for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function treads(c:C,r:RoomDef,a:number,b:number,fs:readonly number[]){for(const f of fs)for(const x of [a,b]){if(at(r,x,f)!=='=')continue;const u=p(x+.5),v=p(f);let j=f-1;while(j>=0&&at(r,x,j)==='.')j--;if(j<0||!['=','#'].includes(at(r,x,j)??''))continue;stroke(c,D,u,p(j)+5,u,v+4,3);stroke(c,P,u,p(j)+5,u,v+4);ink(c,B,u-2,v+2,5,2);}}
function vista(c:C,r:RoomDef){const a=7,b=27,f=11;if(!dry(r,a,b,f,5))return;const u=p(a),v=p(f),w=p(b-a+1);
 for(let j=0;j<w;j++){const k=j/(w-1),edge=Math.sin(Math.PI*k),h=Math.round(edge*(32+18*Math.sin(k*13)+7*Math.sin(k*31))),near=Math.round(edge*(12+8*Math.sin(k*16+2))),lake=Math.round(edge*10);
  ink(c,'#284e59',u+j,v-h,1,h);ink(c,'#42666a',u+j,v-near,1,near);ink(c,'#528489',u+j,v-lake,1,lake);
  if(hash2(j,f,217)>.92&&lake>=6)ink(c,'#9cbdb8',u+j,v-lake+3,2);
 }
 const x=p(23.5),y=v-38;
 for(const d of [-1,1]){stroke(c,D,x,y+7,x+d*20,v-1,5);stroke(c,W,x,y+7,x+d*20,v-1,3);stroke(c,P,x,y+8,x+d*20,v-2);}
 stroke(c,D,x,y+5,x,v-1,4);stroke(c,B,x,y+5,x,v-1,2);ink(c,D,x-4,v-3,9,3);
 for(let j=-17;j<=17;j++){const h=Math.floor(11*Math.sqrt(Math.max(0,1-(j/17)**2)));ink(c,D,x-h,y+j,h*2+1);if(h>=2){ink(c,B,x-h+1,y+j,h*2-1);ink(c,T,x-h+3,y+j,h*2-5);}}
 stroke(c,'#b5ceca',x-5,y-11,x+2,y+3,2);stroke(c,'#91b4b2',x-3,y-13,x+4,y+1);
 ink(c,D,x+12,y-4,8,9);ink(c,B,x+13,y-3,6,7);ink(c,P,x+18,y-1,2,3);
}
function roof(c:C,r:RoomDef){const [a,b,f]=L.roof;if(!dry(r,a,b,f,3))return;
 for(const tx of [64,71]){if(at(r,tx,3)!=='#')continue;const x=p(tx+.5);stroke(c,D,x,p(4),x,p(f),5);stroke(c,W,x,p(4),x,p(f),3);ink(c,B,x-4,p(4)+1,9,3);ink(c,B,x-4,p(f)-4,9,4);}
 for(let x=a;x<=b;x++){ink(c,D,p(x)+1,p(f)+1,TILE-2,3);if(hash2(x,f,32)>.6)ink(c,B,p(x)+4,p(f)+1,7);}
 const x=p(L.claim[0]+.5),v=p(f);ink(c,D,x-4,v-9,9,9);ink(c,W,x-3,v-8,7,8);ink(c,D,x-15,v-12,31,5);ink(c,B,x-14,v-11,29,3);ink(c,P,x-12,v-12,25);
}
function native(c:C,r:RoomDef){treads(c,r,L.shaft[0],L.shaft[1],L.shaftTreads);vista(c,r);roof(c,r);
 for(const s of [...L.westTerraces,L.eastBank,L.launch,L.catch])for(let x=s[0];x<=s[1];x++)if(dry(r,x,x,s[2],1)&&hash2(x,s[2],217)>.62){ink(c,D,p(x)+2,p(s[2])-2,11,2);ink(c,B,p(x)+4,p(s[2])-2,6);}}
export function rimMirrorEndArchitecture(room:RoomDef,end:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimMirrorEnd(room),old=isAuthoredRimMirrorRoad(room);if((!local&&!old)||!mirrorEndLinked(local?room:end,old?room:road))return base;
 return(c,lights)=>{if(!local)base?.(c,lights);c.save();if(local)native(c,room);else treads(c,room,L.road[0],L.road[1],L.roadTreads);c.restore();};
}
