import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {T,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimRiverCacheSeam,RimRiverCacheClaim,riverCacheSeamMounted,riverCacheClaimMounted} from '../game/entities/rim-river-cache';
import {riverCacheLinked,riverCacheCrossing,riverCachePassKey} from '../story/expedition-river-cache-route';
import {RIM_RIVER_CACHE_LAYOUT as L,RIM_RIVER_CACHE_RECEIPT,RIM_RIVER_CACHE_BIRD} from './river-rim-cache-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {riverCacheController} from './river-cache-input';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,out:boolean,holdSurface=true){
 if(!riverCacheLinked(cache,road)||out&&!ab.has('swim'))return false;
 if((road.ents??[]).filter(e=>e.type==='rimRiverCacheSeam').length!==1||!(road.ents??[]).some(e=>e.type==='rimRiverCacheSeam'&&e.x===L.control[0]&&e.y===L.control[1])||(cache.ents??[]).filter(e=>e.type==='rimRiverCacheClaim').length!==1||!(cache.ents??[]).some(e=>e.type==='rimRiverCacheClaim'&&e.x===L.claim[0]&&e.y===L.claim[1]))return false;
 const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:out?['boar']:[],flags:{} as Record<string,number>,visited:[def.id],coins:0,collected:[] as string[]};
 const [cx,cy,cw,ch]=L.current,current=(x:number,y:number)=>def===road&&map.at(x,y)===T.WATER&&x>=cx*TILE&&x<(cx+cw)*TILE&&y>=cy*TILE&&y<(cy+ch)*TILE?L.flow:0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},has:(a:Ability)=>ab.has(a),current,autosave:()=>{writes++;},ents:[]} as unknown as Play;
 let seam=out?new RimRiverCacheSeam(cache):undefined,claim:RimRiverCacheClaim|undefined,gate:Solid|undefined,opening=0;
 if(out){if(!riverCacheSeamMounted(p,cache))return false;p.ents=[seam!];}
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[1]*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};if(out)makeGate(true);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current,event:(e,x,y)=>{if(e==='jump')seam?.recordSurface(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')seam?.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?L.control:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{
  p.time++;input.feed(m);seam?.sample(p);player.update(host);seam?.update(p);claim?.update(p);
  if(gate){const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;if(seam?.gateReady){if(++opening>=21)gate.active=false;}else if(!overlap){gate.active=true;opening=0;}}
  if(!arrived&&((out&&player.cx<0)||(!out&&player.cx>def.w*CELL_W*TILE))){
   const next=out?cache:road;if(!riverCacheCrossing(def,next,p.save,out?'l':'r',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;player.place(out?cache.w*CELL_W*TILE-player.body.w-1:1,y);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;gate=undefined;p.ents=[];save.visited.push(next.id);
   if(out){save.flags[riverCachePassKey()]=1;if(!riverCacheClaimMounted(p,road))return false;claim=new RimRiverCacheClaim(true,road);p.ents=[claim];}else makeGate(false);
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=riverCacheController({player,step,map:()=>map});if(!c.many(0,4))return false;
 if(!out)return c.until(()=>arrived,100,BIT.right)&&c.until(()=>!!gate?.active,100,BIT.right)&&c.back();
 if(!seam||!c.swim(seam,holdSurface)||!c.until(()=>arrived,100,BIT.left)||!c.until(()=>c.g(28),100))return false;
 return c.climb()&&step(BIT.up)&&!!claim?.earned&&writes===0&&save.coins===0&&!save.collected.includes(RIM_RIVER_CACHE_BIRD)&&!Object.hasOwn(save.flags,RIM_RIVER_CACHE_RECEIPT);
}
export const replayRiverCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,true);
export const replayRiverCacheShortTap=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,true,false);
export const replayRiverCacheReturn=(cache:RoomDef,road:RoomDef)=>run(road,cache,new Set(),false);
export function replayRiverCacheGalleryReturn(cache:RoomDef,road:RoomDef){
 if(!riverCacheLinked(cache,road))return false;
 const map=parseRoom(cache).map,player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[x,y]=L.claim;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=riverCacheController({player,step,map:()=>map});return c.many(0,4)&&c.descend();
}
