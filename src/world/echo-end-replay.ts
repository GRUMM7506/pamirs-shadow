import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid} from '../engine/tilemap';
import {Player,type PlayerHost} from '../game/player';
import {RIM_ECHO_END_LAYOUT as L} from './echo-rim-end-route';
import {RIM_ECHO_ROAD_LAYOUT as P,RIM_ECHO_ROAD_RECEIPT} from './echo-rim-road-route';
import {echoEndLinked,echoEndCrossing,echoEndDropCrossing} from '../story/expedition-echo-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W} from './room';
import {openSeams} from './threshold';
import {echoRoadController} from './echo-road-input';
import {echoEndController} from './echo-end-input';
type ReturnFrom='foyer'|'control'|'catch'|'far';
function physical(road:RoomDef,end:RoomDef,out:boolean,approach:unknown,origin:ReturnFrom='foyer'){
 if(!echoEndLinked(end,road))return;
 const lookup=(x:number,y:number)=>[road,end].find(r=>ownsCell(r,x-r.x,y-r.y));
 let def=out?road:end,map=parseRoom(def).map,gate:Solid|undefined,arrived=false,unsafe=false;
 openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save:{flags:Record<string,number>}={flags:{}};
 if(out&&approach!==undefined)save.flags[RIM_ECHO_ROAD_RECEIPT]=approach as number;
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(approach!==1);
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const start=out?P.read:origin==='control'?L.control:origin==='catch'?[45,48] as const:origin==='far'?L.claim:L.start;
 player.place((start[0]+.5)*TILE-player.body.w/2,(start[1]+1)*TILE-player.body.h);
 const step=(m=0)=>{
  input.feed(m);player.update(host);
  // The border one-way clamps outside the room. The authored e787 transition
  // occurs once the actual fresh drop enters the last lip row, while
  // dropT is still live. An ordinary walk cannot trigger this predicate.
  const x=Math.floor(player.cx/TILE),y=Math.floor(player.cy/TILE);
  const down=out&&echoEndDropCrossing(road,end,save,player,map.ph);
  // Generic upward transition waits until the whole player has cleared the room.
  const up=!out&&player.bottom<0;
  if(!arrived&&(down||up)){
   if(out&&gate?.active)return false;
   const next=out?end:road;
   if(!echoEndCrossing(def,next,save,out?'d':'u',x,y))return false;
   const px=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?player.body.vy:Math.min(player.body.vy,-MOVE.jumpVel*1.25);
   player.place(px,out?1:(L.road[2]+1)*TILE-player.body.h-2);player.body.vx=vx;player.body.vy=vy;
   def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;
   if(!out)makeGate(false);
  }
  if(arrived&&!out&&gate&&!gate.active){
   const q=player,overlap=q.x<gate.x+gate.w&&q.x+q.body.w>gate.x&&q.y<gate.y+gate.h&&q.bottom>gate.y;
   if(!overlap)gate.active=true;
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const driver={player,step},roadCtl=echoRoadController(driver),endCtl=echoEndController(driver);
 if(!roadCtl.many(0,4))return;
 return {player,step,roadCtl,endCtl,arrived:()=>arrived,gate:()=>gate,room:()=>def.id,save};
}
export type EchoEndDropMode='release'|'held'|'down-hold';
export function replayEchoEndEntrance(road:RoomDef,end:RoomDef,mode:EchoEndDropMode='release',idle=2){
 const p=physical(road,end,true,1);if(!p)return false;
 const {roadCtl:c,endCtl:e,step,arrived,gate,room}=p;
 if(!gate()||gate()!.active||!c.rightDown()||!c.fine(14.5,33)||!c.many(0,idle)||arrived())return false;
 const down=mode==='down-hold'?BIT.down:BIT.down|BIT.jump;
 if(!step(down)||!c.until(arrived,30,mode==='held'?down:BIT.down)||room()!==end.id)return false;
 return e.fromRoof()&&e.entryToControl();
}
export function replayEchoEndBlocked(road:RoomDef,end:RoomDef,approach?:unknown){
 if(approach===1)return false;
 const p=physical(road,end,true,approach);if(!p)return false;
 const {roadCtl:c,step,arrived,gate,room}=p;
 if(!gate()?.active||!c.rightDown()||!c.fine(14.5,33)||!c.many(0,2)||!step(BIT.down|BIT.jump))return false;
 return c.many(BIT.down,75)&&c.many(0,8)&&!arrived()&&room()===road.id&&!!gate()?.active;
}
export function replayEchoEndWalkway(road:RoomDef,end:RoomDef){
 const p=physical(road,end,true,1);if(!p)return false;
 const c=p.roadCtl;
 return !p.gate()?.active&&c.rightDown()&&c.fine(11.5,33)&&c.fine(18.5,33)&&c.fine(11.5,33)&&!p.arrived()&&p.room()===road.id;
}
function returnFrom(end:RoomDef,road:RoomDef,origin:ReturnFrom){
 const p=physical(road,end,false,undefined,origin);if(!p)return false;
 const {roadCtl:c,endCtl:e,arrived,gate,room}=p;
 if(origin==='far'&&!e.farToCatch())return false;
 if((origin==='far'||origin==='catch')&&!e.catchToControl())return false;
 if(origin!=='foyer'&&!e.controlToFoyer())return false;
 if(!e.toRoof()||!e.until(arrived,100,BIT.jump)||room()!==road.id)return false;
 if(!c.until(()=>c.g(33),120,()=>c.steer(14.5))||!c.until(()=>gate()?.active===true,120))return false;
 return c.fine(9.5,33)&&c.fromCatch()&&p.save.flags[RIM_ECHO_ROAD_RECEIPT]===undefined;
}
export const replayEchoEndReturn=(end:RoomDef,road:RoomDef)=>returnFrom(end,road,'foyer');
export const replayEchoEndControlReturn=(end:RoomDef,road:RoomDef)=>returnFrom(end,road,'control');
export const replayEchoEndLowerReturn=(end:RoomDef,road:RoomDef)=>returnFrom(end,road,'catch');
export const replayEchoEndFarReturn=(end:RoomDef,road:RoomDef)=>returnFrom(end,road,'far');
