import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid,type Tilemap} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimCloudCacheSeam,RimCloudCacheTrial,cloudCacheSeamMounted,cloudCacheTrialMounted} from '../game/entities/rim-cloud-cache';
import {cloudCacheLinked,cloudCacheCrossing,cloudCachePassKey} from '../story/expedition-cloud-cache-route';
import {RIM_CLOUD_CACHE_LAYOUT as L,RIM_CLOUD_CACHE_RECEIPT,RIM_CLOUD_CACHE_NOTE} from './cloud-rim-cache-route';
import {parseRoom,ownsCell,type RoomDef,CELL_H} from './room';
import {openSeams} from './threshold';
import {cloudCacheController} from './cloud-cache-input';

type Mode='full'|'entry'|'return'|'blocked';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,mode:Mode,misses:readonly number[]=[],boss=true,preview=true){
 if(!cloudCacheLinked(cache,road))return false;
 if((road.ents??[]).filter(e=>e.type==='rimCloudCacheSeam').length!==1||!(road.ents??[]).some(e=>e.type==='rimCloudCacheSeam'&&e.x===L.control[0]&&e.y===L.control[1])||(cache.ents??[]).filter(e=>e.type==='rimCloudCacheTrial').length!==1||!(cache.ents??[]).some(e=>e.type==='rimCloudCacheTrial'&&e.x===L.belt[0]&&e.y===L.belt[1]))return false;
 const out=mode!=='return',lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:boss&&out?['khurshed']:[],flags:{} as Record<string,number>,visited:[def.id],coins:71,collected:['older-item']};
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},has:(a:Ability)=>ab.has(a),autosave:()=>{writes++;},ents:[]} as unknown as Play;
 let seam=out?new RimCloudCacheSeam(cache):undefined,trial:RimCloudCacheTrial|undefined,gate:Solid|undefined,opening=0;
 if(out){if(!cloudCacheSeamMounted(p,cache))return false;p.ents=[seam!];}
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[1]*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(true);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='jump')trial?.recordTakeoff(p,x,y);else if(e==='djump')trial?.recordDouble(p,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')trial?.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[sx,sy]=out?L.control:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{
  p.time++;input.feed(m);trial?.sample(p);player.update(host);seam?.update(p);trial?.update(p);
  if(gate){const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;if(seam?.gateReady){if(++opening>=21)gate.active=false;}else if(!overlap){gate.active=true;opening=0;}}
  if(!arrived&&((out&&player.cx<L.road[0]*TILE)||(!out&&player.cx>=(L.east[0]+1)*TILE))){
   const next=out?cache:road;if(!cloudCacheCrossing(def,next,p.save,out?'l':'r',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
   player.place(out?(L.east[0]+1)*TILE-player.body.w-1:L.road[0]*TILE+1,y);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;gate=undefined;p.ents=[];save.visited.push(next.id);
   if(out){save.flags[cloudCachePassKey()]=1;if(!cloudCacheTrialMounted(p,road))return false;trial=new RimCloudCacheTrial(true,road);p.ents=[trial];}else makeGate(false);
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=cloudCacheController({player,step});if(!c.many(0,4))return false;
 if(!out)return c.exit()&&c.until(()=>arrived,100,BIT.right)&&c.until(()=>!!gate?.active,100,BIT.right)&&c.returnRoad();
 if(!seam||!c.fine(33.5,11)||!step(BIT.up))return false;
 if(mode==='blocked')return !seam.gateReady&&c.many(BIT.left,75)&&!arrived&&!!gate?.active&&def===road&&writes===0&&!Object.hasOwn(save.flags,cloudCachePassKey());
 if(!seam.gateReady||!c.many(0,21)||!c.until(()=>arrived,100,BIT.left)||!c.until(()=>c.g(28),100)||!c.fine(56.5,28)||!trial)return false;
 if(mode==='entry')return true;
 const a=trial as RimCloudCacheTrial;
 for(const t of misses){if(!c.jumpLate(a,t))return false;const start=p.time;if(!c.retry()||p.time-start>=240)return false;}
 if(!c.jumpLate(a)||!c.climb()||a.earned||writes!==0||!step(BIT.up)||!a.earned)return false;
 if(preview){if(writes!==0||save.coins!==71||save.collected.length!==1||Object.hasOwn(save.flags,RIM_CLOUD_CACHE_RECEIPT))return false;}
 else if(Number(writes)!==1||save.coins!==116||save.flags[RIM_CLOUD_CACHE_RECEIPT]!==1||save.collected.filter(k=>k===RIM_CLOUD_CACHE_NOTE).length!==1)return false;
 return c.many(0,2)&&step(BIT.up)&&writes===(preview?0:1)&&save.coins===(preview?71:116);
}
export const replayCloudCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>,misses:readonly number[]=[],preview=true)=>run(road,cache,ab,'full',misses,true,preview);
export const replayCloudCacheEntrance=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,'entry');
export const replayCloudCacheBlocked=(road:RoomDef,cache:RoomDef,ab:Set<Ability>,boss=true)=>run(road,cache,ab,'blocked',[],boss);
export const replayCloudCacheReturn=(cache:RoomDef,road:RoomDef)=>run(road,cache,new Set(),'return');
export function replayCloudCacheGalleryReturn(cache:RoomDef,road:RoomDef){
 if(!cloudCacheLinked(cache,road))return false;
 const map:Tilemap=parseRoom(cache).map,player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[x,y]=L.note;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=cloudCacheController({player,step});return c.many(0,4)&&c.descend();
}
