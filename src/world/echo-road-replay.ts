import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimEchoRoadTrial,echoRoadMounted,echoRoadRing} from '../game/entities/rim-echo-road';
import {RIM_ECHO_ROAD_LAYOUT as L,RIM_ECHO_ROAD_RECEIPT,isAuthoredRimEchoRoad} from './echo-rim-road-route';
import {UNDER_CUT_LAYOUT as P} from './under-cut-route';
import {echoRoadLinked,echoRoadCrossing} from '../story/expedition-echo-road-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {echoRoadController} from './echo-road-input';
import {riverRoadDryController} from './river-road-input';

export function replayEchoRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>,preview=true,negative=false){
 if(!isAuthoredRimEchoRoad(def)||!ab.has('light')||!ab.has('hook')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimEchoRoadTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimEchoRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const aa=(def.ents??[]).filter(e=>e.type==='anchor');if(aa.length!==1||aa[0]?.x!==L.ring[0]||aa[0]?.y!==L.ring[1])return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{} as Record<string,number>,coins:71,visited:[def.id],collected:['older-item']};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:5,light:2,lighting:false,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:(a:Ability)=>ab.has(a),ents:[]} as unknown as Play;
 if(!echoRoadMounted(p))return false;const actor=new RimEchoRoadTrial();p.ents=[new Anchor(...L.ring),actor];
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:echoRoadRing(e.cx,e.cy)&&actor.ringReady(p)})),wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='hook')actor.recordHook(p,x,y);else if(e==='dash'||e==='jump'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [x,y]=L.start;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;if(p.lighting){p.light=Math.max(0,p.light-.0025);if(p.light<=0)p.lighting=false;}player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=echoRoadController({player,step});if(!c.many(0,4))return false;
 if(negative){
  if(!c.fine(21.5,11)||!c.many(BIT.light,20)||actor.ringReady(p)||player.aimAnchor(host)||!step(BIT.right|BIT.dash)||player.state==='hook')return false;
  if(!c.many(0,20)||!c.miss()||!c.rightUp()||!c.read()||actor.earned||writes!==0||Object.hasOwn(save.flags,RIM_ECHO_ROAD_RECEIPT))return false;
  if(!c.retreat())return false;
 }
 if(!c.light(actor)||!c.hook(actor)||!c.land(actor)||actor.earned||writes!==0||!c.read()||!actor.earned)return false;
 if(save.coins!==71||save.collected.length!==1||writes!==(preview?0:1)||(preview?Object.hasOwn(save.flags,RIM_ECHO_ROAD_RECEIPT):save.flags[RIM_ECHO_ROAD_RECEIPT]!==1))return false;
 return c.many(0,2)&&step(BIT.up)&&writes===(preview?0:1);
}
function cross(cut:RoomDef,road:RoomDef,ab:Set<Ability>,out:boolean,blocked=false){
 if(!echoRoadLinked(road,cut))return false;
 const lookup=(x:number,y:number)=>[cut,road].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?cut:road,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save={abilities:[...ab],flags:{}};
 const makeGate=(active:boolean)=>{gate={x:L.cut[0]*TILE,y:L.cut[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};if(out)makeGate(blocked);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[sx,sy]=out?P.start:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
  if(!arrived&&((out&&player.cy>=(L.cut[2]+1)*TILE)||(!out&&player.cy<0))){
   const next=out?road:cut;if(!echoRoadCrossing(def,next,save,out?'d':'u',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
   const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?player.body.vy:Math.min(player.body.vy,-MOVE.jumpVel*1.25);
   player.place(x,out?1:(L.cut[2]+1)*TILE-player.body.h-2);player.body.vx=vx;player.body.vy=vy;
   def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;
   if(!out){makeGate(false);const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}
  }
  if(arrived&&!out&&gate&&!gate.active&&player.bottom<=gate.y)gate.active=true;
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=riverRoadDryController({player,step});if(!c.many(0,4))return false;
 if(out){
  if(!c.fine(104.5,11)||!c.jump(100.5,11)||!c.fine(74.5,11)||!c.drop(14))return false;
  if(blocked)return c.many(BIT.down|BIT.jump,75)&&!arrived&&!!gate?.active&&def===cut;
  if(!c.many(0,2)||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3),100))return false;
  return c.drop(6)&&c.drop(9)&&c.drop(11)&&c.fine(L.start[0]+.5,11);
 }
 if(!c.fine(14.5,11)||![9,6,3].every(f=>c.jump(14.5,f))||!c.many(0,2)||!c.until(()=>arrived,100,BIT.jump))return false;
 if(!c.until(()=>c.g(14)||c.g(11),100,()=>c.steer(74.5))||!c.until(()=>!!gate?.active,100))return false;
 if(c.g(14)&&!c.jump(74.5,11))return false;
 return c.fine(78.5,11);
}
export const replayEchoRoadEntrance=(cut:RoomDef,road:RoomDef,ab:Set<Ability>)=>cross(cut,road,ab,true);
export const replayEchoRoadReturn=(road:RoomDef,cut:RoomDef)=>cross(cut,road,new Set(),false);
export const replayEchoRoadBlocked=(cut:RoomDef,road:RoomDef,ab:Set<Ability>)=>cross(cut,road,ab,true,true);
export function replayEchoRoadRetreat(def:RoomDef,map:Tilemap){
 if(!echoRoadMounted({def,map})||map.solids.length!==0)return false;
 const input=new Input(),player=new Player();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[x,y]=L.read;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=echoRoadController({player,step});return c.many(0,4)&&c.retreat();
}
