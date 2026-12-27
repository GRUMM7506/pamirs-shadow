import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import type {Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimNeonCacheSeam,RimNeonCacheClaim,neonCacheSeamMounted,neonCacheClaimMounted} from '../game/entities/rim-neon-cache';
import {neonCacheLinked,neonCacheCrossing,neonCachePassKey} from '../story/expedition-neon-cache-route';
import {RIM_NEON_CACHE_LAYOUT as L,RIM_NEON_CACHE_RECEIPT,RIM_NEON_CACHE_PLATE} from './neon-rim-cache-route';
import {RIM_NEON_ROAD_ROOM,RIM_NEON_ROAD_RECEIPT} from './neon-rim-road-route';
import {RIM_NEON_END_RECEIPT} from './neon-rim-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_H} from './room';
import {openSeams} from './threshold';
import {neonCacheController} from './neon-cache-input';
type Mode='full'|'entry'|'return'|'claim-return'|'blocked'|'single'|'early'|'late'|'no-reflection'|'false-entry';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,mode:Mode,preview=true,dispatch:unknown=1){
 if(!neonCacheLinked(cache,road))return false;
 const out=mode!=='return'&&mode!=='claim-return'&&mode!=='false-entry';
 const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0,opening=0,inbound=false;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{c_dispatch_done:dispatch as number} as Record<string,number>,visited:[def.id],coins:71,collected:['older-item']};
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},has:(a:Ability)=>ab.has(a),autosave:()=>{writes++;},ents:[]} as unknown as Play;
 let seam:RimNeonCacheSeam|undefined,claim:RimNeonCacheClaim|undefined,gate:Solid|undefined;
 const makeGate=(active:boolean)=>{const[x,t,b]=L.road;gate={x:x*TILE,y:t*TILE,w:TILE,h:(b-t+1)*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);opening=active?0:1;};
 if(out){if(!neonCacheSeamMounted(p,cache))return false;seam=new RimNeonCacheSeam(cache);p.ents=[seam];makeGate(true);}
 else{if(!neonCacheClaimMounted(p,road))return false;claim=new RimNeonCacheClaim(false,road);p.ents=[claim];}
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:(e,x,y)=>{
  if(e==='jump')seam?.recordTakeoff(p,x,y);
  else if(e==='djump')seam?.recordDouble(p,x,y);
  else if(e==='dash'||e==='blink'||e==='walljump'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')seam?.recordInterruption(p);
  if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;
 }};
 const[sx,sy]=out?L.control:mode==='claim-return'?L.claim:L.start;
 player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const moveGate=(want:boolean)=>{
  if(!gate)return;
  const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;
  if(want){opening=Math.min(1,opening+.03);if(opening>.6)gate.active=false;}
  else if(!overlap){opening=0;gate.active=true;}
 };
 const step=(m=0)=>{
  p.time++;input.feed(m);seam?.sample(p);player.update(host);
  if(def.id===RIM_NEON_ROAD_ROOM){moveGate(!!seam?.gateReady);seam?.update(p);}
  else claim?.update(p);
  // IMPORTANT e795 is the INTERNAL right edge of Road's first occupied cell;
  // map.pw is 60*TILE and is not its aperture. x30 collar is opened by openSeams.
  if(!arrived&&((out&&player.cx>=30*TILE)||(!out&&player.cx<0))){
   const next=out?cache:road;
   if(out&&gate?.active||!neonCacheCrossing(def,next,p.save,out?'r':'l',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
   player.place(out?1:(L.road[0]+1)*TILE-player.body.w-1,y);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;claim=undefined;gate=undefined;p.ents=[];save.visited.push(next.id);
   if(out){save.flags[neonCachePassKey()]=1;if(!neonCacheClaimMounted(p,road))return false;claim=new RimNeonCacheClaim(true,road);p.ents=[claim];}
   else{inbound=true;makeGate(false);}
  }
  if(inbound&&gate&&player.x+player.body.w<=gate.x){inbound=false;gate.active=true;}
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=neonCacheController({player,step});if(!c.many(0,4))return false;
 const noAward=()=>writes===0&&save.coins===71&&save.collected.length===1&&!Object.hasOwn(save.flags,RIM_NEON_CACHE_RECEIPT);
 if(!out&&mode!=='false-entry'){
  if(mode==='claim-return'&&!c.retreat())return false;
  return c.cacheStart()&&c.until(()=>arrived,120,BIT.left)&&c.until(()=>!!gate?.active,120,BIT.left)&&c.roadRetreat()&&noAward()&&!Object.hasOwn(save.flags,neonCachePassKey());
 }
 if(out){
  const a=seam!;
  if(mode==='blocked')return c.roadApproach()&&c.many(BIT.right,120)&&!arrived&&!!gate?.active&&noAward()&&!Object.hasOwn(save.flags,neonCachePassKey());
  if(mode==='no-reflection')return c.many(BIT.right|BIT.jump,12)&&c.many(BIT.right,10)&&step(BIT.right|BIT.jump)&&c.many(BIT.right,100)&&!arrived&&!!gate?.active&&!a.landingWitness&&noAward();
  if(mode==='single'||mode==='early'||mode==='late'){
   if(!c.first(a))return false;
   if(mode==='early'&&(!step(BIT.right)||!step(BIT.right|BIT.jump)))return false;
   if(mode==='single'&&!c.many(BIT.right,20))return false;
   if(mode==='late'&&!c.many(0,80))return false;
   return c.many(0,90)&&!a.gateReady&&!!gate?.active&&!arrived&&noAward();
  }
  if(!c.seam(a)||!c.until(()=>!gate?.active,90)||!c.until(()=>arrived,140,BIT.right)||!c.until(()=>c.g(28),120)||!c.cacheStart()||!claim)return false;
  if(mode==='entry')return true;
 }
 if(!claim||!c.climb()||!noAward()||!c.claim())return false;
 if(mode==='false-entry')return !claim.earned&&noAward()&&!Object.hasOwn(save.flags,neonCachePassKey());
 if(!claim.earned||Object.hasOwn(save.flags,RIM_NEON_ROAD_RECEIPT)||Object.hasOwn(save.flags,RIM_NEON_END_RECEIPT))return false;
 if(preview){if(!noAward())return false;}
 else if(Number(writes)!==1||save.coins!==111||save.flags[RIM_NEON_CACHE_RECEIPT]!==1||save.collected.filter(k=>k===RIM_NEON_CACHE_PLATE).length!==1)return false;
 return c.many(0,2)&&c.claim()&&writes===(preview?0:1)&&save.coins===(preview?71:111);
}
export const replayNeonCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>=new Set(['double']),preview=true)=>run(road,cache,ab,'full',preview);
export const replayNeonCacheEntrance=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,'entry');
export const replayNeonCacheReturn=(cache:RoomDef,road:RoomDef)=>run(road,cache,new Set(),'return');
export const replayNeonCacheClaimReturn=(cache:RoomDef,road:RoomDef)=>run(road,cache,new Set(),'claim-return');
export const replayNeonCacheBlocked=(road:RoomDef,cache:RoomDef,ab:Set<Ability>,dispatch:unknown=1)=>run(road,cache,ab,'blocked',true,dispatch);
export const replayNeonCacheNegative=(road:RoomDef,cache:RoomDef,kind:'single'|'early'|'late'|'no-reflection'|'false-entry')=>run(road,cache,new Set(['double']),kind,false);
