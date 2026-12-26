import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type Ability,type PlayerHost} from '../game/player';
import type {Play} from '../game/play';
import {RimShiftRoadTrial,shiftRoadTrialMounted} from '../game/entities/rim-shift-road-trial';
import {RIM_SHIFT_ROAD_LAYOUT as L,RIM_SHIFT_ROAD_RECEIPT,RIM_SHIFT_ROAD_ROOM,isAuthoredRimShiftRoad} from './shift-rim-road-route';
import {FANN_ECHO_FLAG} from './fann-echo';
import {shiftRoadLinked,shiftRoadCrossing} from '../story/expedition-shift-road-route';
import {parseRoom,ownsCell,type RoomDef} from './room';
import {ledgeOnMap} from './ledge';
import {openSeams} from './threshold';
import {shiftRoadController} from './shift-road-input';
export function replayShiftRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>,end?:RoomDef){
 if(!isAuthoredRimShiftRoad(def)||!ab.has('light')||!ab.has('double')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimShiftRoadTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimShiftRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[FANN_ECHO_FLAG]:1},coins:0,visited:[RIM_SHIFT_ROAD_ROOM]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,light:2,lighting:false,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!shiftRoadTrialMounted(p,end))return false;const actor=new RimShiftRoadTrial(p,end),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='djump')actor.recordDouble(p,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);actor.sample(p);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;
 const c=shiftRoadController({player,actor,step});return c.inspect(0)&&c.first()&&c.inspect(1)&&c.second()&&c.finish()&&c.read()&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_SHIFT_ROAD_RECEIPT);
}
export function replayShiftRoadReturn(road:RoomDef,tools:RoomDef,ab:Set<Ability>=new Set()){
 if(!shiftRoadLinked(road,tools))return false;const lookup=(x:number,y:number)=>[road,tools].find(d=>ownsCell(d,x-d.x,y-d.y));let map=parseRoom(road).map,arrived=false,gate:Solid|undefined,unsafe=false;openSeams(road,map,lookup);const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{}},host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='hazard'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);if(!arrived&&player.cy<0){
  if(!shiftRoadCrossing(road,tools,save,'u',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
  const x=player.x+(road.x-tools.x)*30*TILE,y=(L.tools[2]+1)*TILE-player.body.h-2,vx=player.body.vx,vy=Math.min(player.body.vy,-MOVE.jumpVel*1.25);
  player.place(x,y);player.body.vx=vx;player.body.vy=vy;map=host.map=parseRoom(tools).map;openSeams(tools,map,lookup);
  gate={x:L.tools[0]*TILE,y:L.tools[2]*TILE,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);arrived=true;
  const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);
  if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;
 }if(gate&&!gate.active&&player.bottom<=gate.y)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const x=()=>player.cx/TILE,g=(n:number)=>player.onGround&&player.body.vy>=0&&player.bottom===n*TILE;
 const fine=(target:number,floor:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(player.body.vx)<.3)return step()&&step()&&step();if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!step()||!step())return false;for(let i=0;i<110;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return step()&&step()&&step();if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 for(let i=0;i<4;i++)if(!step())return false;
 if(!fine(44.5,11))return false;
 for(const f of L.roofTreads.slice().reverse())if(!jump(44.5,f))return false;
 if(!step()||!step())return false;for(let i=0;i<100&&!arrived;i++)if(!step(BIT.jump))return false;if(!arrived)return false;
 for(let i=0;i<100&&!g(14);i++)if(!step())return false;
 return g(14)&&!!gate?.active&&jump(14.5,11)&&fine(18.5,11);
}
