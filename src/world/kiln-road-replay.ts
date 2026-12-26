import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type Ability,type PlayerHost} from '../game/player';
import type {Play} from '../game/play';
import {RimKilnRoadTrial,kilnRoadTrialMounted} from '../game/entities/rim-kiln-road-trial';
import {RIM_KILN_ROAD_LAYOUT as L,RIM_KILN_ROAD_RECEIPT,RIM_KILN_ROAD_ROOM,isAuthoredRimKilnRoad} from './kiln-rim-road-route';
import {kilnRoadLinked,kilnRoadCrossing} from '../story/expedition-kiln-road-route';
import {parseRoom,type RoomDef} from './room';
import {openSeams} from './threshold';
import {kilnRoadController} from './kiln-road-input';
export function replayKilnRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>){
 if(!isAuthoredRimKilnRoad(def)||!ab.has('light')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimKilnRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]).length!==1)return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['bronze'],flags:{},visited:[RIM_KILN_ROAD_ROOM]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,light:2,lighting:false,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!kilnRoadTrialMounted(p))return false;const actor=new RimKilnRoadTrial(),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='djump'||e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);actor.applyDraft(p);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;
 const c=kilnRoadController({player,actor,step});return c.light1()&&c.first()&&actor.stage===1&&c.light2()&&c.second()&&c.read()&&writes===0&&!Object.hasOwn(save.flags,RIM_KILN_ROAD_RECEIPT);
}
export function replayKilnRoadReturn(road:RoomDef,kiln:RoomDef,ab:Set<Ability>=new Set()){
 if(!kilnRoadLinked(road,kiln))return false;let map=parseRoom(road).map,arrived=false,gate:Solid|undefined,unsafe=false;openSeams(road,map);
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:[],flags:{}},host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='hazard'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);if(!arrived&&player.y>map.ph){if(!kilnRoadCrossing(road,kiln,save,'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;const x=player.x+(road.x-kiln.x)*30*TILE,vx=player.body.vx,vy=player.body.vy;player.place(x,1);player.body.vx=vx;player.body.vy=vy;map=host.map=parseRoom(kiln).map;openSeams(kiln,map);gate={x:13*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);arrived=true;}if(gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const x=()=>player.cx/TILE,g=(n:number)=>player.onGround&&player.body.vy>=0&&player.bottom===n*TILE;
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,f:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(f)&&Math.abs(player.body.vx)<.7)return step(0)&&step(0)&&step(0);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const drop=(f:number)=>step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>g(f),100);
 for(let i=0;i<4;i++)if(!step())return false;
 return until(()=>x()<=14.5,110,BIT.left)&&until(()=>g(29),90)&&drop(32)&&step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>arrived,100)&&until(()=>g(3),100)&&!!gate?.active&&drop(6)&&drop(8)&&drop(11)&&fine(18.5,11);
}
