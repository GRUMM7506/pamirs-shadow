import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import type {Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimEchoCacheSeam,RimEchoCacheTrial,echoCacheSeamMounted,echoCacheTrialMounted} from '../game/entities/rim-echo-cache';
import {echoCacheLinked,echoCacheCrossing,echoCachePassKey} from '../story/expedition-echo-cache-route';
import {RIM_ECHO_CACHE_LAYOUT as L,RIM_ECHO_CACHE_RECEIPT,RIM_ECHO_CACHE_FRAME} from './echo-rim-cache-route';
import {RIM_ECHO_ROAD_LAYOUT as R,RIM_ECHO_ROAD_RECEIPT,RIM_ECHO_ROAD_ROOM} from './echo-rim-road-route';
import {RIM_ECHO_END_RECEIPT} from './echo-rim-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_H} from './room';
import {openSeams} from './threshold';
import {echoCacheController} from './echo-cache-input';
type Mode='full'|'entry'|'return'|'claim-return'|'blocked'|'right-only'|'left-only'|'released'|'false-entry';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,mode:Mode,preview=true){
 if(!echoCacheLinked(cache,road))return false;
 const mounted=(d:RoomDef,t:string,[x,y]:readonly[number,number])=>{const a=(d.ents??[]).filter(e=>e.type===t);return a.length===1&&a[0]?.x===x&&a[0]?.y===y;};
 if(!mounted(road,'rimEchoCacheSeam',L.controlRoad)||!mounted(cache,'rimEchoCacheTrial',L.turn))return false;
 const out=mode!=='return'&&mode!=='claim-return'&&mode!=='false-entry';
 const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0,opening=0;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{} as Record<string,number>,visited:[def.id],coins:71,collected:['older-item']};
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:5,light:1,lighting:false,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},has:(a:Ability)=>ab.has(a),autosave:()=>{writes++;},ents:[]} as unknown as Play;
 let seam:RimEchoCacheSeam|undefined,trial:RimEchoCacheTrial|undefined,gate:Solid|undefined;
 const makeGate=([x,t,b]:readonly[number,number,number],active:boolean)=>{gate={x:x*TILE,y:t*TILE,w:TILE,h:(b-t+1)*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);opening=active?0:1;};
 if(out){if(!echoCacheSeamMounted(p,cache))return false;seam=new RimEchoCacheSeam(cache);p.ents=[seam];makeGate(L.road,true);}
 else{if(!echoCacheTrialMounted(p,road))return false;trial=new RimEchoCacheTrial(false,road);p.ents=[trial];makeGate(L.gate,true);}
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[sx,sy]=out?R.read:mode==='claim-return'?L.claim:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const moveGate=(want:boolean)=>{
  if(!gate)return;
  const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;
  if(want){opening=Math.min(1,opening+.03);if(opening>.6)gate.active=false;}
  else if(!overlap){opening=0;gate.active=true;}
 };
 const step=(m=0)=>{
  p.time++;input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;
  if(p.lighting){p.light=Math.max(0,p.light-.0025);if(p.light<=0)p.lighting=false;}
  player.update(host);
  // Actual authored order: Road gate before seam actor, Cache actor before gate.
  if(def.id===RIM_ECHO_ROAD_ROOM){moveGate(!!seam?.gateReady);seam?.update(p);}
  else{trial?.update(p);moveGate(!!trial?.gateReady);}
  if(!arrived&&((out&&player.cx>map.pw)||(!out&&player.cx<0))){
   const next=out?cache:road;
   if(!echoCacheCrossing(def,next,p.save,out?'r':'l',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
   player.place(out?1:(L.road[0]+1)*TILE-player.body.w-1,y);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;trial=undefined;gate=undefined;p.ents=[];save.visited.push(next.id);
   if(out){save.flags[echoCachePassKey()]=1;if(!echoCacheTrialMounted(p,road))return false;trial=new RimEchoCacheTrial(true,road);p.ents=[trial];makeGate(L.gate,true);}
   else makeGate(L.road,false);
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=echoCacheController({player,step});if(!c.many(0,4))return false;
 const noAward=()=>writes===0&&save.coins===71&&save.collected.length===1&&!Object.hasOwn(save.flags,RIM_ECHO_CACHE_RECEIPT);
 if(!out&&mode!=='false-entry'){
  if(mode==='claim-return'&&(!c.claimToGate()||!c.backFromGate()))return false;
  if(!c.cacheStart()||!c.until(()=>arrived,150,BIT.left)||!c.until(()=>!!gate?.active,120,BIT.left)||!c.roadRetreat())return false;
  return noAward()&&!Object.hasOwn(save.flags,echoCachePassKey());
 }
 if(out){
  const a=seam!;if(mode==='blocked')return c.roadApproach()&&c.many(BIT.light,30)&&!a.gateReady&&c.many(BIT.right,100)&&!arrived&&!!gate?.active&&noAward()&&!Object.hasOwn(save.flags,echoCachePassKey());
  if(!c.seam(a)||!c.until(()=>arrived,140,BIT.right)||!c.until(()=>c.g(11),100)||!c.cacheStart()||!trial)return false;
  if(mode==='entry')return true;
 }
 const a=trial as RimEchoCacheTrial;
 if(mode==='right-only'){
  if(!c.fine(26.5,11)||!c.until(()=>c.x()>=27.25,80,BIT.right)||!c.many(0,5)||!c.many(BIT.light,70))return false;
  return !a.turnWitness&&!a.gateReady&&c.many(BIT.light|BIT.right,170)&&!!gate?.active&&player.cx<41*TILE&&noAward();
 }
 if(mode==='left-only'){
  if(!c.left(a)||!c.many(BIT.light,40)||a.gateReady)return false;
  // Leave left-facing stance without fresh turn while the light is off.
  return c.many(0,2)&&c.many(BIT.right,170)&&!!gate?.active&&player.cx<41*TILE&&noAward();
 }
 if(mode==='released'){
  if(!c.left(a)||!c.many(0,1)||!step(BIT.light|BIT.right)||!c.many(BIT.light,40))return false;
  return !a.turnWitness&&!a.gateReady&&c.many(BIT.light|BIT.right,160)&&!!gate?.active&&player.cx<41*TILE&&noAward();
 }
 if(mode==='false-entry'){
  // Actual optical manipulation from test/save-spawn cannot mint entry.
  return c.stanceLeft()&&c.many(BIT.light,24)&&step(BIT.light|BIT.right)&&c.many(BIT.light,30)&&!a.gateReady&&c.many(BIT.light|BIT.right,160)&&!!gate?.active&&noAward()&&!Object.hasOwn(save.flags,echoCachePassKey());
 }
 if(!c.left(a)||!c.turn(a)||!c.pass(a)||!c.downToClaim()||!noAward()||!c.claim()||!a.earned)return false;
 if(Object.hasOwn(save.flags,RIM_ECHO_ROAD_RECEIPT)||Object.hasOwn(save.flags,RIM_ECHO_END_RECEIPT))return false;
 if(preview){if(!noAward())return false;}
 else if(Number(writes)!==1||save.coins!==121||save.flags[RIM_ECHO_CACHE_RECEIPT]!==1||save.collected.filter(k=>k===RIM_ECHO_CACHE_FRAME).length!==1)return false;
 return c.many(0,2)&&c.claim()&&writes===(preview?0:1)&&save.coins===(preview?71:121);
}
export const replayEchoCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>,preview=true)=>run(road,cache,ab,'full',preview);
export const replayEchoCacheEntrance=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,'entry');
export const replayEchoCacheReturn=(cache:RoomDef,road:RoomDef)=>run(road,cache,new Set(),'return');
export const replayEchoCacheClaimReturn=(cache:RoomDef,road:RoomDef)=>run(road,cache,new Set(),'claim-return');
export const replayEchoCacheBlocked=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,'blocked');
export const replayEchoCacheNegative=(road:RoomDef,cache:RoomDef,kind:'right-only'|'left-only'|'released'|'false-entry')=>run(road,cache,new Set(['light','hook']),kind,false);
