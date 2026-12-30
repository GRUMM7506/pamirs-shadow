import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {T,type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimMirrorRoadTrial,mirrorRoadTrialMounted} from '../game/entities/rim-mirror-road-trial';
import {phasedCurrent} from '../game/swim-current';
import {RIM_MIRROR_ROAD_LAYOUT as L,RIM_MIRROR_ROAD_RECEIPT,RIM_MIRROR_ROAD_ROOM,isAuthoredRimMirrorRoad} from './mirror-road-route';
import {mirrorRoadLinked,mirrorRoadCrossing} from '../story/expedition-mirror-road-route';
import {parseRoom,type RoomDef} from './room';
import {openSeams} from './threshold';
import {mirrorRoadController} from './mirror-road-input';
export function replayMirrorRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>){
 if(!isAuthoredRimMirrorRoad(def)||!ab.has('swim')||!ab.has('double')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimMirrorRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]).length!==1)return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['nahang'],flags:{},visited:[RIM_MIRROR_ROAD_ROOM]};let unsafe=false,writes=0,t=0;
 const current=(x:number,y:number)=>x>=37*TILE&&x<49*TILE&&y>=25*TILE&&y<29*TILE&&map.at(x,y)===T.WATER?phasedCurrent(L.flow,L.period,t):0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},current,toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!mirrorRoadTrialMounted(p))return false;const actor=new RimMirrorRoadTrial(),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current,lakeCurrents:true,event:(e,x,y)=>{if(e==='jump')actor.recordSurface(p,x,y);else if(e==='djump')actor.recordSecond(p,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);actor.sampleCurrent(p,phasedCurrent(L.flow,L.period,t));player.update(host);t++;actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;
 const c=mirrorRoadController({player,actor,map,step,phaseTick:()=>t});return c.pocket()&&c.cross()&&c.jump()&&c.read()&&writes===0&&!Object.hasOwn(save.flags,RIM_MIRROR_ROAD_RECEIPT);
}
export function replayMirrorRoadReturn(road:RoomDef,chime:RoomDef,ab:Set<Ability>=new Set()){
 if(!mirrorRoadLinked(road,chime))return false;let map=parseRoom(road).map,arrived=false,gate:Solid|undefined,unsafe=false;openSeams(road,map);
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:[],flags:{}},host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='hazard'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);if(!arrived&&player.y>map.ph){if(!mirrorRoadCrossing(road,chime,save,'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;const x=player.x+(road.x-chime.x)*30*TILE,vx=player.body.vx,vy=player.body.vy;player.place(x,1);player.body.vx=vx;player.body.vy=vy;map=host.map=parseRoom(chime).map;openSeams(chime,map);gate={x:13*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);arrived=true;}if(gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const x=()=>player.cx/TILE,g=(n:number)=>player.onGround&&player.body.vy>=0&&player.bottom===n*TILE;
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,f:number)=>{for(let i=0;i<450;i++){if(Math.abs(x()-target)<.125&&g(f)&&Math.abs(player.body.vx)<.7)return step(0)&&step(0)&&step(0);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const drop=(f:number)=>step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>g(f),100);
 for(let i=0;i<4;i++)if(!step())return false;
 return until(()=>x()<=14.5,110,BIT.left)&&until(()=>g(26),90)&&drop(29)&&drop(32)&&step(0)&&step(0)&&step(BIT.down|BIT.jump)&&until(()=>arrived,100)&&until(()=>g(3),100)&&!!gate?.active&&drop(6)&&drop(8)&&drop(11)&&fine(9.5,11);
}
