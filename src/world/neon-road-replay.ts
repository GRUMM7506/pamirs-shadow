import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import type {Tilemap,Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimNeonRoadTrial,neonRoadMounted} from '../game/entities/rim-neon-road';
import {RIM_NEON_ROAD_RECEIPT,RIM_NEON_ROAD_LAYOUT as L,isAuthoredRimNeonRoad,rimNeonRoadWind} from './neon-rim-road-route';
import {neonRoadLinked,neonRoadCrossing,neonRoadAllows} from '../story/expedition-neon-road-route';
import {parseRoom,ownsCell,type RoomDef,CELL_H} from './room';
import {openSeams} from './threshold';
import {neonRoadController} from './neon-road-input';
type Miss='noDash'|'noDouble'|'earlyDouble';
export function replayNeonRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>,scale=1,misses:readonly Miss[]=[],preview=true,blink=false){
 if(!isAuthoredRimNeonRoad(def)||map.solids.length!==0||!ab.has('dash')||!ab.has('double')||!Number.isFinite(scale)||scale<0)return false;
 const actors=(def.ents??[]).filter(e=>e.type==='rimNeonRoadTrial');if(actors.length!==1||actors[0]?.x!==L.control[0]||actors[0]?.y!==L.control[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{c_dispatch_done:1} as Record<string,number>,coins:71,collected:['older-item'],visited:['c_last_call',def.id]};
 let unsafe=false,writes=0,previewApproach=0;
 const perk=(key:string)=>blink&&key==='blink';
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},recordNeonPreviewApproach:()=>{previewApproach++;},has:(a:Ability)=>ab.has(a),perk,ents:[]} as unknown as Play;
 if(!neonRoadMounted(p))return false;
 const actor=new RimNeonRoadTrial();p.ents=[actor];
 const host:PlayerHost={map,input,has:a=>ab.has(a),perk,anchors:()=>[],current:()=>0,wind:()=>rimNeonRoadWind(player.cx,player.cy,p.time)*scale,event:(e,x,y,dir=0)=>{
  if(e==='jump')actor.recordTakeoff(p,x,y);
  else if(e==='dash')actor.recordDash(p,x,y,dir);
  else if(e==='blink')actor.recordBlink(p,x,y,dir);
  else if(e==='djump')actor.recordDouble(p,x,y);
  else if(e==='walljump'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')actor.recordInterruption(p);
  if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;
 }};
 const[sx,sy]=L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);actor.sample(p);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=neonRoadController({player,step});if(!c.many(0,4)||!c.fromStart())return false;
 const empty=()=>writes===0&&previewApproach===0&&save.coins===71&&save.collected.length===1&&!Object.hasOwn(save.flags,RIM_NEON_ROAD_RECEIPT);
 for(const miss of misses){
  if(!c.miss(miss)||actor.landingWitness||actor.earned||!empty()||!c.retry())return false;
 }
 if(!c.success(actor)||!c.toRead()||actor.earned||!empty()||!c.read()||!actor.earned)return false;
 if(preview){if(writes!==0||Number(previewApproach)!==1||Object.hasOwn(save.flags,RIM_NEON_ROAD_RECEIPT))return false;}
 else if(Number(writes)!==1||previewApproach!==0||save.flags[RIM_NEON_ROAD_RECEIPT]!==1)return false;
 if(save.coins!==71||save.collected.length!==1||save.flags.c_dispatch_done!==1||Object.hasOwn(save.flags,'c_caller_met'))return false;
 return c.many(0,2)&&c.read()&&writes===(preview?0:1)&&previewApproach===(preview?1:0);
}
type Mode='entry'|'return'|'read-return'|'blocked';
function cross(call:RoomDef,road:RoomDef,ab:Set<Ability>,mode:Mode,dispatch:unknown=1){
 if(!neonRoadLinked(road,call))return false;
 const out=mode==='entry'||mode==='blocked',lookup=(x:number,y:number)=>[call,road].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?call:road,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{c_dispatch_done:dispatch as number}};
 const makeGate=(active:boolean)=>{gate={x:L.call[0]*TILE,y:L.call[1]*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(!neonRoadAllows(save));
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>def===road?rimNeonRoadWind(player.cx,player.cy,0):0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 // Missing kit gate test fixture at old collar; legitimate entry and dispatch
 // denied with full kit use actual old crank route.
 const direct=mode==='blocked'&&(!ab.has('dash')||!ab.has('double'));
 const [sx,sy]=out?direct?[56,10] as const:L.oldStart:mode==='read-return'?L.read:L.start;
 player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
  if(!arrived&&(out?player.cx>map.pw:player.cx<0)){
   const next=out?road:call;
   if(out&&gate?.active||!neonRoadCrossing(def,next,save,out?'r':'l',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
   player.place(out?1:(L.call[0]+1)*TILE-player.body.w-1,y);player.body.vx=vx;player.body.vy=vy;
   def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;if(!out)makeGate(false);
  }
  if(arrived&&!out&&gate&&!gate.active&&player.x+player.body.w<=gate.x)gate.active=true;
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=neonRoadController({player,step});if(!c.many(0,4))return false;
 if(out){
  if(direct?!c.fine(56.5,11):!c.oldApproach())return false;
  if(mode==='blocked')return c.many(BIT.right,120)&&!arrived&&!!gate?.active&&def===call;
  return !gate?.active&&c.until(()=>arrived,100,BIT.right)&&def===road&&c.until(()=>c.g(11),100)&&c.fine(4.5,11);
 }
 if(mode==='read-return'&&!c.lowerReturn())return false;
 if(!c.fine(4.5,11)||!c.until(()=>arrived,100,BIT.left)||def!==call)return false;
 return c.oldReturn()&&!!gate?.active;
}
export const replayNeonRoadEntrance=(call:RoomDef,road:RoomDef,ab:Set<Ability>)=>cross(call,road,ab,'entry');
export const replayNeonRoadReturn=(road:RoomDef,call:RoomDef)=>cross(call,road,new Set(),'return');
export const replayNeonRoadReadReturn=(road:RoomDef,call:RoomDef)=>cross(call,road,new Set(),'read-return');
export const replayNeonRoadBlocked=(call:RoomDef,road:RoomDef,ab:Set<Ability>,dispatch:unknown=1)=>cross(call,road,ab,'blocked',dispatch);
