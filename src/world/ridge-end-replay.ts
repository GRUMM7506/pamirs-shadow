import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {T,type Tilemap,type Solid} from '../engine/tilemap';
import {overlapXYWH} from '../engine/math';
import {RimRidgeCapricorn,ridgeBossMounted} from '../game/entities/rim-ridge-boss';
import {nativeAttackBox,nativeStartMelee,nativeMeleeWindow,nativeMeleeHit} from '../game/native-melee';
import type {Play,AttackState} from '../game/play';
import {Player,type Ability,type PlayerHost} from '../game/player';
import {RIM_RIDGE_END_LAYOUT as L,RIM_RIDGE_PAYOFF,RIM_RIDGE_END_ROOM,isAuthoredRimRidgeEnd} from './ridge-end-route';
import {RIM_RIDGE_APPROACH} from './ridge-route';
import {runRidgeEndInput} from './ridge-end-input';
import {parseRoom,type RoomDef} from './room';
import {ridgeEndCrossing,ridgeEndLinked} from '../story/expedition-ridge-end-route';
/** Production actor, actual native Player and Input, shared exact production
 * native attack creation/window/box/hitset/damage. Ordinary sword only. */
export function replayRidgeEnd(def:RoomDef,map:Tilemap,ab:Set<Ability>=new Set()):boolean{
 if(!isAuthoredRimRidgeEnd(def)||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='rimRidgeBoss')??[];if(actors.length!==1||actors[0]?.x!==L.boss[0]||actors[0]?.y!==L.boss[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[RIM_RIDGE_APPROACH]:1},difficulty:'normal',coins:0,visited:[RIM_RIDGE_END_ROOM]};
 let writes=0,unsafe=false,cd=0,combo=0,comboT=0,buffer=0,hitstop=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,attack:null as AttackState|null,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!ridgeBossMounted(p))return false;const actor=new RimRidgeCapricorn(p);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{
  input.feed(mask);
  if(hitstop>0){hitstop--;return true;}
  p.time++;player.update(host);
  if(cd>0)cd--;if(comboT>0)comboT--;else combo=0;
  if(input.pressed('attack'))buffer=8;else if(buffer>0)buffer--;
  if((player.state==='normal'||player.state==='swim')&&buffer>0&&cd<=0){
   buffer=0;p.attack=nativeStartMelee(player,input,combo);cd=18;combo=p.attack.combo+1;comboT=32;player.attackLock=10;
  }
  const a=p.attack;
  if(a){
   a.t++;
   if(a.t>14)p.attack=null;
   else if(nativeMeleeWindow(a)&&nativeMeleeHit(p,a,actor,nativeAttackBox(player,a),false)){
    hitstop=a.combo===2?6:4;
    if(a.dir==='down'&&!a.pogoDone){a.pogoDone=true;player.pogo();cd=Math.min(cd,10);player.pogoSafe=12;}
    else if(a.dir==='side')player.recoil=-a.facing*1.2;
   }
  }
  actor.update(p);
  if(actor.touchDamage>0&&overlapXYWH(player.x,player.y,player.body.w,player.body.h,actor.x,actor.y,actor.w,actor.h))unsafe=true;
  return !unsafe&&player.x>=0&&player.y>=0&&player.bottom<=map.ph&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const ok=runRidgeEndInput({player,actor,step,attackReady:()=>cd<=0&&hitstop===0});
 return ok&&actor.earned&&actor.claimed&&actor.actualHits>0&&actor.crackCharges>0&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_RIDGE_PAYOFF);
}
export function replayRidgeEndReturn(end:RoomDef,road:RoomDef,ab:Set<Ability>=new Set()):boolean{
 if(!ridgeEndLinked(end,road))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{}};
 const endMap=parseRoom(end).map,roadMap=parseRoom(road).map,[sx,sy]=L.start;
 if(endMap.raw(sx,sy)!==T.EMPTY||endMap.raw(sx,sy-1)!==T.EMPTY||endMap.raw(sx,sy+1)!==T.SOLID)return false;
 let map=endMap,arrived=false,unsafe=false,gate:Solid|undefined;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{input.feed(mask);player.update(host);
  if(!arrived&&player.y>endMap.ph){
   if(!ridgeEndCrossing(end,road,save,'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
   const vx=player.body.vx,vy=player.body.vy;player.place(player.x,1);player.body.vx=vx;player.body.vy=vy;map=host.map=roadMap;arrived=true;
   gate={x:L.road[0]*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);
  }if(gate&&!gate.active&&player.y>=TILE)gate.active=true;
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph+TILE*2&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const x=()=>player.cx/TILE,ground=(f:number)=>player.onGround&&player.body.vy>=0&&player.bottom===f*TILE;
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,f:number)=>{for(let i=0;i<350;i++){if(Math.abs(x()-target)<.125&&ground(f)&&Math.abs(player.body.vx)<.8)return true;if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const drop=(f:number)=>step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>ground(f),100);
 for(let i=0;i<4;i++)if(!step(0))return false;
 if(!fine(74.5,30)||!drop(32)||!step(0)||!step(0)||!step(BIT.down|BIT.jump)||!until(()=>arrived,100)||!until(()=>ground(3),90)||!gate?.active)return false;
 return drop(5)&&drop(8)&&fine(74.5,8);
}
