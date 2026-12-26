import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type Ability,type PlayerHost} from '../game/player';
import type {Play} from '../game/play';
import {RimKilnEndTrial,kilnEndTrialMounted} from '../game/entities/rim-kiln-end-trial';
import {RIM_KILN_END_LAYOUT as L,RIM_KILN_END_RECEIPT,RIM_KILN_END_ROOM,isAuthoredRimKilnEnd} from './kiln-rim-end-route';
import {RIM_KILN_ROAD_RECEIPT} from './kiln-rim-road-route';
import {kilnEndLinked,kilnEndCrossing} from '../story/expedition-kiln-end-route';
import {parseRoom,type RoomDef} from './room';
import {openSeams} from './threshold';
import {kilnEndController} from './kiln-end-input';
export function replayKilnEnd(def:RoomDef,map:Tilemap,ab:Set<Ability>){
 if(!isAuthoredRimKilnEnd(def)||!ab.has('light')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimKilnEndTrial'&&e.x===L.control[0]&&e.y===L.control[1]).length!==1)return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[RIM_KILN_ROAD_RECEIPT]:1},amulets:[] as string[],equipped:[] as string[],visited:[RIM_KILN_END_ROOM]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,light:2,lighting:false,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!kilnEndTrialMounted(p))return false;const actor=new RimKilnEndTrial(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;
 const c=kilnEndController({player,actor,step});return c.align()&&c.claim()&&writes===0&&save.amulets.length===0&&!Object.hasOwn(save.flags,RIM_KILN_END_RECEIPT);
}
export function replayKilnEndReturn(end:RoomDef,road:RoomDef,ab:Set<Ability>=new Set()){
 if(!kilnEndLinked(end,road))return false;let map=parseRoom(end).map,arrived=false,gate:Solid|undefined,unsafe=false;openSeams(end,map);const player=new Player(),input=new Input(),save={flags:{}},host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);if(!arrived&&player.y>map.ph){if(!kilnEndCrossing(end,road,save,'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;const x=player.x+(end.x-road.x)*30*TILE,vx=player.body.vx,vy=player.body.vy;player.place(x,1);player.body.vx=vx;player.body.vy=vy;map=host.map=parseRoom(road).map;openSeams(road,map);gate={x:43*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);arrived=true;}if(gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const x=()=>player.cx/TILE,g=(n:number)=>player.onGround&&player.body.vy>=0&&player.bottom===n*TILE;
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,f:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(f)&&Math.abs(player.body.vx)<.7)return step(0)&&step(0)&&step(0);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const drop=(f:number)=>step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>g(f),100);
 for(let i=0;i<4;i++)if(!step())return false;
 if(!until(()=>x()<=74.5,100,BIT.left)||!until(()=>g(14),90)||!fine(74.5,14))return false;
 for(const f of [17,20,23,26,29,32])if(!drop(f))return false;
 return step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>arrived,100)&&until(()=>g(3),100)&&!!gate?.active&&drop(6)&&drop(8)&&until(()=>x()<=41.5,90,BIT.left)&&until(()=>g(11),90)&&fine(41.5,11);
}
