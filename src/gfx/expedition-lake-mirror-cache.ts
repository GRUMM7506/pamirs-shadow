import {TILE} from '../config';
import {hash2} from '../engine/rng';
import {line} from './bossfx';
import {isAuthoredRimMirrorCache,RIM_MIRROR_CACHE_LAYOUT as L} from '../world/mirror-cache-route';
import {isAuthoredRimMirrorRoad} from '../world/mirror-road-route';
import {mirrorCacheLinked} from '../story/expedition-mirror-cache-route';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';
type C=CanvasRenderingContext2D;type Painter=(c:C,l:SceneGlow[])=>void;
const p=(n:number)=>Math.round(n*TILE),at=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const D='#253c42',W='#796e59',H='#b1a182',B='#a38460',R='#a75a4b',T='#618a88';
function ink(c:C,col:string,x:number,y:number,w:number,h=1){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
function dry(r:RoomDef,a:number,b:number,f:number,h:number){for(let x=a;x<=b;x++){if(at(r,x,f)!=='#')return false;for(let y=f-h;y<f;y++)if(at(r,x,y)!=='.')return false;}return true;}
function treads(c:C,r:RoomDef,a:number,b:number,fs:readonly number[]){for(const f of fs)for(const x of [a,b]){if(at(r,x,f)!=='=')continue;const u=p(x+.5),v=p(f);let j=f-1;while(j>=0&&at(r,x,j)==='.')j--;if(j<0||!['=','#'].includes(at(r,x,j)??''))continue;stroke(c,D,u,p(j)+5,u,v+4,3);stroke(c,H,u,p(j)+5,u,v+4);ink(c,B,u-2,v+2,5,2);}}
function mount(c:C,r:RoomDef){const [tx,ty]=L.floatAnchor;if(at(r,tx,ty-1)!=='#'||at(r,tx,ty)!=='.')return;const x=p(tx+.5),y=p(ty);
 ink(c,D,x-8,y-2,17,5);ink(c,B,x-7,y-1,15,3);ink(c,D,x-3,y+3,7,7);ink(c,W,x-2,y+4,5,5);ink(c,H,x-1,y+5,2,3);ink(c,R,x+4,y+2,2,5);
}
function boardStand(c:C,r:RoomDef){const [tx,ty]=L.claim,f=ty+1;if(!dry(r,tx-1,tx+1,f,3))return;const x=p(tx+.5),v=p(f);
 ink(c,D,x-4,v-38,9,38);ink(c,W,x-3,v-37,7,37);ink(c,H,x-2,v-35,1,31);ink(c,D,x-10,v-38,21,5);ink(c,B,x-9,v-37,19,3);ink(c,D,x-7,v-4,15,4);
}
function gallery(c:C,r:RoomDef){const f=21;for(const x0 of [26,44]){if(!dry(r,x0-2,x0+2,f,3))continue;const x=p(x0+.5),v=p(f);
 for(const d of [-1,1]){ink(c,D,x+d*20-3,v-31,7,31);ink(c,W,x+d*20-2,v-30,5,30);}
 ink(c,D,x-26,v-33,53,7);ink(c,B,x-25,v-32,51,4);
 if(x0===26){for(let j=-8;j<=8;j++){const w=Math.max(2,Math.floor(15*Math.sqrt(Math.max(0,1-(j/8)**2))));ink(c,D,x-w,v-41+j,w*2+1);ink(c,H,x-w+2,v-41+j,w*2-3);}stroke(c,W,x-11,v-45,x+10,v-38,2);}
 else{for(const dx of [-12,5]){ink(c,D,x+dx,v-30,11,23);ink(c,T,x+dx+1,v-29,9,21);ink(c,H,x+dx+2,v-10,7);}}
}}
function native(c:C,r:RoomDef){mount(c,r);boardStand(c,r);gallery(c,r);
 treads(c,r,L.eastShaft[0],L.eastShaft[1],L.eastTreads);treads(c,r,L.westShaft[0],L.westShaft[1],L.westTreads);
 for(const s of [L.bank,L.eastBank,L.dryGallery])for(let x=s[0];x<=s[1];x++)if(dry(r,x,x,s[2],1)&&hash2(x,s[2],218)>.63){ink(c,D,p(x)+3,p(s[2])-2,10,2);ink(c,H,p(x)+5,p(s[2])-2,5);}
 // Real underside wet mineral stains, no fake bubbles/air sources.
 for(let x=L.sill[0];x<=L.sill[2];x++)if(at(r,x,27)==='#'&&at(r,x,28)==='~'){ink(c,'#42646b',p(x)+2,p(28)-3,12,3);ink(c,'#729699',p(x)+5,p(28)-2,4);}
}
export function rimMirrorCacheArchitecture(room:RoomDef,cache:RoomDef|undefined,road:RoomDef|undefined,base?:Painter):Painter|undefined{
 const local=isAuthoredRimMirrorCache(room),old=isAuthoredRimMirrorRoad(room);if((!local&&!old)||!mirrorCacheLinked(local?room:cache,old?room:road))return base;
 return(c,lights)=>{if(!local)base?.(c,lights);c.save();if(local)native(c,room);else if(dry(room,1,5,11,3)){for(const x of [1,3,5]){ink(c,D,p(x)+3,p(11)-2,9,2);ink(c,H,p(x)+4,p(11)-2,4);}}c.restore();};
}
