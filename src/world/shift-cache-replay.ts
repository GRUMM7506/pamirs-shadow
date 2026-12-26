import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimShiftCacheSeam,RimShiftCacheClaim,shiftCacheSeamMounted,shiftCacheClaimMounted} from '../game/entities/rim-shift-cache';
import {shiftCacheLinked,shiftCacheCrossing,shiftCachePassKey} from '../story/expedition-shift-cache-route';
import {RIM_SHIFT_CACHE_LAYOUT as L,RIM_SHIFT_CACHE_RECEIPT} from './shift-rim-cache-route';
import {FANN_ECHO_FLAG} from './fann-echo';
import {parseRoom,ownsCell,type RoomDef,CELL_H,CELL_W} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {shiftCacheController} from './shift-cache-input';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,out:boolean){
 if(!shiftCacheLinked(cache,road)||out&&(!ab.has('light')||!ab.has('double')))return false;
 if((road.ents??[]).filter(e=>e.type==='rimShiftCacheSeam').length!==1||!(road.ents??[]).some(e=>e.type==='rimShiftCacheSeam'&&e.x===L.control[0]&&e.y===L.control[1])||(cache.ents??[]).filter(e=>e.type==='rimShiftCacheClaim').length!==1||!(cache.ents??[]).some(e=>e.type==='rimShiftCacheClaim'&&e.x===L.claim[0]&&e.y===L.claim[1]))return false;
 const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[FANN_ECHO_FLAG]:1} as Record<string,number>,visited:[def.id],coins:0};
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,light:2,lighting:false,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},shiftCacheArrival:false,toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 let seam=out?new RimShiftCacheSeam(cache):undefined,claim:RimShiftCacheClaim|undefined,gate:Solid|undefined;
 if(out&&!shiftCacheSeamMounted(p,cache))return false;
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(true);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='jump')seam?.recordTakeoff(p,x,y);else if(e==='djump')seam?.recordDouble(p,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')seam?.recordInterruption();if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?L.control:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{p.time++;p.roomTime++;input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);
  seam?.sample(p);player.update(host);seam?.update(p);claim?.update(p);
  if(gate){const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;if(seam?.gateReady)gate.active=false;else if(!overlap)gate.active=true;}
  if(!arrived&&((out&&player.cy>17*TILE)||(!out&&player.cy<0))){
   const next=out?cache:road;if(!shiftCacheCrossing(def,next,p.save,out?'d':'u',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?player.body.vy:Math.min(player.body.vy,-MOVE.jumpVel*1.25);
   player.place(x,out?1:(L.road[2]+1)*TILE-player.body.h-2);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;gate=undefined;
   save.visited.push(next.id);
   if(out){save.flags[shiftCachePassKey()]=1;p.shiftCacheArrival=true;if(!shiftCacheClaimMounted(p,road))return false;claim=new RimShiftCacheClaim(p,road);}
   else{makeGate(false);const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=shiftCacheController({player,step});
 if(!c.many(0,4))return false;
 if(!out){
  if(!c.fine(14.5,11))return false;
  for(const f of [...L.roofTreads].reverse())if(!c.jump(14.5,f))return false;
  return c.many(0,2)&&c.until(()=>arrived,100,BIT.jump)&&c.until(()=>player.onGround,100)&&c.until(()=>!!gate?.active,100)&&c.fine(78.5,16)&&c.jump(78.5,13)&&c.fine(80.5,13);
 }
 if(!seam||!c.inspect(seam)||!c.high(seam)||!c.drop(13)||!c.drop(16)||!c.until(()=>arrived,100,BIT.left)||!c.until(()=>c.g(3),100))return false;
 for(const f of [6,8,11])if(!c.drop(f))return false;
 if(!c.until(()=>c.x()>=42.5,350,BIT.right)||!c.until(()=>c.g(13),100)||!c.fine(45.5,13))return false;
 for(const f of [16,19,22,25,28,30])if(!c.drop(f))return false;
 return c.fine(39.5,30)&&step(BIT.up)&&!!claim?.earned&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_SHIFT_CACHE_RECEIPT);
}
export const replayShiftCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,true);
export const replayShiftCacheReturn=(cache:RoomDef,road:RoomDef,ab:Set<Ability>=new Set())=>run(road,cache,ab,false);
