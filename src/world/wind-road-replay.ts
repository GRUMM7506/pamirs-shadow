import {windCacheLinked} from '../story/expedition-wind-cache-route';
import {RIM_WIND_CACHE_LAYOUT as C} from './wind-rim-cache-route';
import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid,type Tilemap} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimWindRoadTrial,windRoadMounted} from '../game/entities/rim-wind-road';
import {RIM_WIND_ROAD_LAYOUT as L,RIM_WIND_ROAD_RECEIPT,isAuthoredRimWindRoad,rimWindRoadWind} from './wind-rim-road-route';
import {PAMIR_TRACK07_LAYOUT as P} from './pamir-track07-route';
import {windRoadLinked,windRoadCrossing} from '../story/expedition-wind-road-route';
import {windRoadRingAvailable} from './wind-road-wind';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {windRoadController} from './wind-road-input';
// Actual native player and two native Anchor instances; preview witness never writes.
// Wind multiplier exercises identical normalized timing with no, normal or reduced force.
export function replayWindRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>,windScale=1,cache?:RoomDef){
 if(!isAuthoredRimWindRoad(def)||!ab.has('hook')||!Number.isFinite(windScale)||windScale<0||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimWindRoadTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimWindRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['leopard'],flags:{} as Record<string,number>,coins:0,visited:[def.id]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:(a:Ability)=>ab.has(a),ents:[]} as unknown as Play;
 if(!windRoadMounted(p,cache))return false;const actor=new RimWindRoadTrial(cache);p.ents=[new Anchor(...L.first),new Anchor(...L.second),...(windCacheLinked(cache,def)?[new Anchor(...C.ring)]:[]),actor];
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:windRoadRingAvailable(e.cx,e.cy,p.time)})),wind:()=>rimWindRoadWind(player.cx,player.cy,p.time)*windScale,current:()=>0,event:(e,x,y)=>{if(e==='hook')actor.recordHook(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;
 const c=windRoadController({player,actor,step,time:()=>p.time});return c.lower()&&c.upper()&&c.read()&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_WIND_ROAD_RECEIPT);
}
function cross(prior:RoomDef,road:RoomDef,ab:Set<Ability>,out:boolean){
 if(!windRoadLinked(road,prior)||out&&!ab.has('hook'))return false;
 const lookup=(x:number,y:number)=>[prior,road].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?prior:road,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save={abilities:[...ab],bosses:out?['leopard']:[],flags:{}};
 const makeGate=(active:boolean)=>{gate={x:L.prior[0]*TILE,y:L.prior[1]*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(false);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?P.start:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);if(!arrived&&(out?player.cx>def.w*CELL_W*TILE:player.cx<0)){
  const next=out?road:prior;if(!windRoadCrossing(def,next,save,out?'r':'l',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
  const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
  player.place(out?1:next.w*CELL_W*TILE-player.body.w-1,y);player.body.vx=vx;player.body.vy=vy;
  def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;if(!out)makeGate(false);
 }if(arrived&&!out&&gate&&!gate.active&&player.x+player.body.w<=gate.x)gate.active=true;
 return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step())return false;
 for(let i=0;i<150&&!arrived;i++)if(!step(out?BIT.right:BIT.left))return false;if(!arrived)return false;
 const target=(out?L.start[0]:P.start[0])+.5;
 for(let i=0;i<180;i++){const x=player.cx/TILE;if(Math.abs(x-target)<.125&&player.onGround&&player.bottom===11*TILE&&Math.abs(player.body.vx)<.3)return (out||!!gate?.active)&&step()&&step()&&step();if(!step(Math.abs(x-target)<.125?0:x<target?BIT.right:BIT.left))return false;}
 return false;
}
export const replayWindRoadEntrance=(prior:RoomDef,road:RoomDef,ab:Set<Ability>)=>cross(prior,road,ab,true);
export const replayWindRoadReturn=(road:RoomDef,prior:RoomDef,ab:Set<Ability>=new Set())=>cross(prior,road,ab,false);
