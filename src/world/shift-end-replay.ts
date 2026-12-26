import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type Ability,type PlayerHost} from '../game/player';
import type {Play,AttackState} from '../game/play';
import {RimShiftGul,shiftGulMounted} from '../game/entities/rim-shift-gul';
import {nativeAttackBox,nativeStartMelee,nativeMeleeWindow,nativeMeleeHit} from '../game/native-melee';
import {RIM_SHIFT_END_LAYOUT as L,RIM_SHIFT_END_RECEIPT,RIM_SHIFT_END_ROOM,isAuthoredRimShiftEnd} from './shift-rim-end-route';
import {RIM_SHIFT_ROAD_RECEIPT} from './shift-rim-road-route';
import {SHIFT_LANTERN_KEY,shiftEndCrossing,shiftEndLinked} from '../story/expedition-shift-end-route';
import {parseRoom,ownsCell,type RoomDef} from './room';
import {ledgeOnMap} from './ledge';
import {openSeams} from './threshold';
import {runShiftEndInput} from './shift-end-input';
export function replayShiftEnd(def:RoomDef,map:Tilemap,ab:Set<Ability>=new Set()){
 if(!isAuthoredRimShiftEnd(def)||map.solids.length!==0)return false;
 const actors=(def.ents??[]).filter(e=>e.type==='rimShiftGul');if(actors.length!==1||actors[0]?.x!==L.boss[0]||actors[0]?.y!==L.boss[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[RIM_SHIFT_ROAD_RECEIPT]:1},difficulty:'normal',coins:0,collected:[] as string[],visited:[RIM_SHIFT_END_ROOM]};let writes=0,unsafe=false,cd=0,combo=0,comboT=0,buffer=0,hitstop=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,attack:null as AttackState|null,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},damage:()=>{unsafe=true;}} as unknown as Play;
 if(!shiftGulMounted(p))return false;const actor=new RimShiftGul(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(mask:number)=>{
  input.feed(mask);if(hitstop>0){hitstop--;return true;}p.time++;player.update(host);
  if(cd>0)cd--;if(comboT>0)comboT--;else combo=0;
  if(input.pressed('attack'))buffer=8;else if(buffer>0)buffer--;
  if((player.state==='normal'||player.state==='swim')&&buffer>0&&cd<=0){buffer=0;p.attack=nativeStartMelee(player,input,combo);cd=18;combo=p.attack.combo+1;comboT=32;player.attackLock=10;}
  const a=p.attack;if(a){a.t++;if(a.t>14)p.attack=null;else if(nativeMeleeWindow(a)&&nativeMeleeHit(p,a,actor,nativeAttackBox(player,a),false)){
   hitstop=a.combo===2?6:4;if(a.dir==='down'&&!a.pogoDone){a.pogoDone=true;player.pogo();cd=Math.min(cd,10);player.pogoSafe=12;}else if(a.dir==='side')player.recoil=-a.facing*1.2;
  }}actor.update(p);
  return !unsafe&&player.x>=0&&player.y>=0&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const ok=runShiftEndInput({player,actor,step,attackReady:()=>cd<=0&&hitstop===0});
 return ok&&actor.earned&&actor.claimed&&actor.waveCount>=2&&actor.actualHits>0&&writes===0&&save.coins===0&&!save.collected.includes(SHIFT_LANTERN_KEY)&&!Object.hasOwn(save.flags,RIM_SHIFT_END_RECEIPT);
}
export function replayShiftEndReturn(end:RoomDef,road:RoomDef,ab:Set<Ability>=new Set()){
 if(!shiftEndLinked(end,road))return false;const lookup=(x:number,y:number)=>[end,road].find(d=>ownsCell(d,x-d.x,y-d.y));let map=parseRoom(end).map,arrived=false,gate:Solid|undefined,unsafe=false;openSeams(end,map,lookup);const player=new Player(),input=new Input(),save={flags:{}},host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='hazard'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(mask=0)=>{input.feed(mask);player.update(host);if(!arrived&&player.cy<0){
  if(!shiftEndCrossing(end,road,save,'u',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
  const x=player.x+(end.x-road.x)*30*TILE,y=(L.road[2]+1)*TILE-player.body.h-2,vx=player.body.vx,vy=Math.min(player.body.vy,-MOVE.jumpVel*1.25);
  player.place(x,y);player.body.vx=vx;player.body.vy=vy;map=host.map=parseRoom(road).map;openSeams(road,map,lookup);
  gate={x:L.road[0]*TILE,y:L.road[2]*TILE,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);arrived=true;
  const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);
  if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;
 }if(gate&&!gate.active&&player.bottom<=gate.y)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const x=()=>player.cx/TILE,g=(f:number)=>player.onGround&&player.body.vy>=0&&player.bottom===f*TILE;
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(player.body.vx)<.3)return step()&&step()&&step();if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!step()||!step())return false;for(let i=0;i<110;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return step()&&step()&&step();if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 for(let i=0;i<4;i++)if(!step())return false;
 if(!fine(44.5,11))return false;
 for(const f of [9,6,3])if(!jump(44.5,f))return false;
 if(!step()||!step())return false;for(let i=0;i<100&&!arrived;i++)if(!step(BIT.jump))return false;if(!arrived)return false;
 for(let i=0;i<100&&!g(L.roadTread[2]);i++)if(!step())return false;
 return g(L.roadTread[2])&&!!gate?.active&&fine(18.5,L.roadTread[2]);
}
