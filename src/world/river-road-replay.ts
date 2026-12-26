import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {T,type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {RimRiverRoadTrial,riverRoadTrialMounted} from '../game/entities/rim-river-road-trial';
import {RIM_RIVER_ROAD_LAYOUT as L,RIM_RIVER_ROAD_RECEIPT,RIM_RIVER_ROAD_ROOM,isAuthoredRimRiverRoad} from './river-rim-road-route';
import {riverRoadLinked,riverRoadCrossing} from '../story/expedition-river-road-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {riverRoadController,riverRoadDryController} from './river-road-input';
export function replayRiverRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>){
 if(!isAuthoredRimRiverRoad(def)||!ab.has('swim')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimRiverRoadTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimRiverRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['boar'],flags:{},visited:[RIM_RIVER_ROAD_ROOM],coins:0};let unsafe=false,writes=0;
 const [cx,cy,cw,ch]=L.current,current=(x:number,y:number)=>x>=cx*TILE&&x<(cx+cw)*TILE&&y>=cy*TILE&&y<(cy+ch)*TILE&&map.at(x,y)===T.WATER?L.flow:0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},current,has:(a:Ability)=>ab.has(a),toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!riverRoadTrialMounted(p))return false;const actor=new RimRiverRoadTrial(),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current,event:(e,x,y)=>{if(e==='jump')actor.recordSurface(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);actor.sample(p);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=riverRoadController({player,actor,map,step});return c.many(0,4)&&c.first()&&c.second()&&c.bank()&&c.read()&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_RIVER_ROAD_RECEIPT);
}
function cross(moor:RoomDef,road:RoomDef,ab:Set<Ability>,out:boolean){
 if(!riverRoadLinked(road,moor)||out&&!ab.has('swim'))return false;
 const lookup=(x:number,y:number)=>[road,moor].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?moor:road,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save={abilities:[...ab],bosses:out?['boar']:[],flags:{}};
 const makeGate=(active:boolean)=>{gate={x:L.moor[0]*TILE,y:L.moor[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};if(out)makeGate(false);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?[14,10]:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
 if(!arrived&&((out&&player.cy<0)||(!out&&player.cy>def.h*CELL_H*TILE))){
  const next=out?road:moor;if(!riverRoadCrossing(def,next,save,out?'u':'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
  const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?Math.min(player.body.vy,-MOVE.jumpVel*1.25):player.body.vy;player.place(x,out?(L.bottom[2]+1)*TILE-player.body.h-2:1);player.body.vx=vx;player.body.vy=vy;
  def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;
  if(out){const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}else makeGate(false);
 }
 if(arrived&&!out&&gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=riverRoadDryController({player,step});if(!c.many(0,4))return false;
 if(out){
  if(![9,6,3].every(f=>c.jump(14.5,f))||!c.many(0,2)||!c.until(()=>arrived,100,BIT.jump)||!c.until(()=>[25,28,31,33].some(f=>c.g(f)),100))return false;
  const f=c.f();if(f===25&&!c.drop(28))return false;if(c.g(28)&&!c.drop(31))return false;
  return c.fine(L.start[0]+.5,33);
 }
 if(!c.jump(14.5,31)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3),100)||!c.until(()=>!!gate?.active,100))return false;
 return [6,9,11].every(c.drop)&&c.fine(14.5,11);
}
export const replayRiverRoadEntrance=(moor:RoomDef,road:RoomDef,ab:Set<Ability>)=>cross(moor,road,ab,true);
export const replayRiverRoadReturn=(road:RoomDef,moor:RoomDef,ab:Set<Ability>=new Set())=>cross(moor,road,ab,false);
export function replayRiverRoadRetreat(def:RoomDef,map:Tilemap){
 if(!riverRoadTrialMounted({def,map})||map.solids.length!==0)return false;
 const player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [x,y]=L.read;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=riverRoadDryController({player,step});return c.many(0,4)&&c.retreat();
}
