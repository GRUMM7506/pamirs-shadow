import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {T,type Tilemap,type Solid} from '../engine/tilemap';
import {RimRidgeTrial,ridgeTrialMounted} from '../game/entities/rim-ridge-trial';
import type {Play} from '../game/play';
import {Player,type Ability,type PlayerHost} from '../game/player';
import {RIM_RIDGE_LAYOUT as L,RIM_RIDGE_APPROACH,RIM_RIDGE_ROOM,isAuthoredRimRidge} from './ridge-route';
import {runRidgeInput} from './ridge-input';
import {parseRoom,type RoomDef} from './room';
import {ridgeCrossing,ridgeLinked} from '../story/expedition-ridge-route';
export function replayRidge(def:RoomDef,map:Tilemap,ab:Set<Ability>):boolean{
 if(!isAuthoredRimRidge(def)||!ab.has('wall')||map.solids.length!==0)return false;
 const actors=def.ents?.filter(e=>e.type==='rimRidgeTrial')??[];if(actors.length!==1||actors[0]?.x!==L.control[0]||actors[0]?.y!==L.control[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['dev'],flags:{},visited:[RIM_RIDGE_ROOM]};
 let writes=0,unsafe=false;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!ridgeTrialMounted(p))return false;const actor=new RimRidgeTrial(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:(e,x,y,dir=0)=>{
  if(e==='walljump')actor.recordWallJump(p,x,y,dir);else if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='djump'||e==='dash'||e==='blink'||e==='hook'||e==='hazard'||e==='pogo'||e==='deep')actor.recordInterruption(p);if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;
 }};
 const [sx,sy]=L.control;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{p.time++;input.feed(mask);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 return runRidgeInput({player,actor,step})&&actor.earned&&actor.wallJumps===2&&actor.gapWitness&&writes===0&&!Object.hasOwn(save.flags,RIM_RIDGE_APPROACH);
}
export function replayRidgeReturn(road:RoomDef,ribs:RoomDef,ab:Set<Ability>=new Set()):boolean{
 if(!ridgeLinked(road,ribs))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:[],flags:{}};
 const roadMap=parseRoom(road).map,ribsMap=parseRoom(ribs).map,[sx,sy]=L.start;
 if(roadMap.raw(sx,sy)!==T.EMPTY||roadMap.raw(sx,sy-1)!==T.EMPTY||roadMap.raw(sx,sy+1)!==T.SOLID)return false;
 let map=roadMap,arrived=false,unsafe=false,gate:Solid|undefined;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='drown'||e==='hazard')unsafe=true;}};
 player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask:number)=>{input.feed(mask);player.update(host);
  if(!arrived&&player.y>roadMap.ph){
   if(!ridgeCrossing(road,ribs,save,'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
   const vx=player.body.vx,vy=player.body.vy;player.place(player.x+(road.x-ribs.x)*30*TILE,1);player.body.vx=vx;player.body.vy=vy;map=host.map=ribsMap;arrived=true;
   gate={x:L.ribs[0]*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);
  }if(gate&&!gate.active&&player.y>=TILE)gate.active=true;
  return !unsafe&&player.x>=0&&player.y>=0&&player.x+player.body.w<=map.pw&&player.bottom<=map.ph+TILE*2&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const x=()=>player.cx/TILE,ground=(f:number)=>player.onGround&&player.body.vy>=0&&player.bottom===f*TILE;
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,f:number)=>{for(let i=0;i<350;i++){if(Math.abs(x()-target)<.125&&ground(f)&&Math.abs(player.body.vx)<.8)return true;if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const drop=(f:number)=>step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>ground(f),100);
 for(let i=0;i<4;i++)if(!step(0))return false;
 if(!fine(44.5,30)||!drop(32)||!step(0)||!step(0)||!step(BIT.down|BIT.jump)||!until(()=>arrived,100)||!until(()=>ground(3),90)||!gate?.active)return false;
 return drop(6)&&drop(9)&&drop(12)&&drop(15)&&drop(17)&&step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>ground(19),100,BIT.right)&&fine(75.5,19);
}
