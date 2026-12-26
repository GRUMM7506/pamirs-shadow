import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {Rng} from '../engine/rng';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost} from '../game/player';
import {newSave} from '../game/save';
import type {Play} from '../game/play';
import {RiverEndSavePoint,riverEndMounted} from '../game/entities/rim-river-end';
import {RIM_RIVER_END_LAYOUT as L,RIM_RIVER_END_RECEIPT} from './river-rim-end-route';
import {RIM_RIVER_ROAD_LAYOUT as P,RIM_RIVER_ROAD_RECEIPT} from './river-rim-road-route';
import {riverEndLinked,riverEndCrossing} from '../story/expedition-river-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {riverRoadDryController} from './river-road-input';
// Explicit authored definitions, not the currently selected global world.
// Native rest, input, collisions and persistence are unchanged; only the UI sink is omitted.
class ReplayRiverEndSavePoint extends RiverEndSavePoint {
 protected override activeScope(p:Play){return !p.rush;}
 protected override openRestMenu(_p:Play):void {}
}
export function replayRiverEnd(def:RoomDef,map:Tilemap,road:RoomDef,preview=true){
 if(!riverEndMounted({def,map},road)||map.solids.length!==0)return false;
 const player=new Player(),input=new Input(),save=newSave();save.flags[RIM_RIVER_ROAD_RECEIPT]=1;save.visited=[road.id,def.id];save.room=save.saveId=road.id;save.coins=77;
 let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:2,maxHearts:5,light:.2,time:0,deathT:0,respawnT:0,modal:null,rng:new Rng(777),parts:{spawn:()=>{},burst:()=>{}},game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:()=>false,rush:null,ents:[]} as unknown as Play;
 const tea=new ReplayRiverEndSavePoint(...L.samovar,def.id,road);p.ents=[tea];
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);player.update(host);tea.t++;tea.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=riverRoadDryController({player,step});if(!c.many(0,4)||!c.fine(L.samovar[0]+.5,33)||tea.sitting||writes!==0)return false;
 player.air=32;if(!step(BIT.up))return false;
 return tea.sitting&&String(player.state)==='sit'&&p.hp===p.maxHearts&&p.light===save.lightMax&&player.air===MOVE.airMax&&writes===(preview?0:1)&&save.room===def.id&&save.saveId===def.id&&save.coins===77&&(preview?!Object.hasOwn(save.flags,RIM_RIVER_END_RECEIPT):save.flags[RIM_RIVER_END_RECEIPT]===1);
}
function cross(road:RoomDef,end:RoomDef,out:boolean,faceRight=false){
 if(!riverEndLinked(end,road))return false;
 const lookup=(x:number,y:number)=>[road,end].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:end,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save:{flags:Record<string,number>}={flags:out?{[RIM_RIVER_ROAD_RECEIPT]:1}:{}};
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};if(out)makeGate(false);
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?P.read:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
  if(!arrived&&((out&&player.cy<0)||(!out&&player.cy>def.h*CELL_H*TILE))){
   const next=out?end:road;if(!riverEndCrossing(def,next,save,out?'u':'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
   const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?Math.min(player.body.vy,-MOVE.jumpVel*1.25):player.body.vy;
   player.place(x,out?(L.bottom[2]+1)*TILE-player.body.h-2:1);player.body.vx=vx;player.body.vy=vy;
   def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;
   if(out){const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}else makeGate(false);
  }
  if(arrived&&!out&&gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=riverRoadDryController({player,step});if(!c.many(0,4))return false;
 if(out){if(!c.fine(51.5,22)||![19,16,13,11].every(n=>c.jump(51.5,n))||!c.fine(44.5,11)||![9,6,3].every(n=>c.jump(44.5,n))||!c.many(0,2)||(faceRight&&!step(BIT.right))||!c.until(()=>arrived,100,BIT.jump))return false;
  // The physical one-way deck catches either facing direction. Walk down the dry bank; descending through the deck is a deliberate action.
  return c.until(()=>c.g(31),100)&&c.fine(75.5,31)&&c.fine(78.5,33);
 }
 if(!c.jump(76.5,31)||!c.fine(74.5,31)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3),100,()=>c.steer(44.5))||!c.until(()=>!!gate?.active,100))return false;
 return [6,9,11].every(c.drop)&&c.fine(51.5,11)&&[13,16,19,22].every(c.drop)&&c.fine(55.5,22);
}
export const replayRiverEndEntrance=(road:RoomDef,end:RoomDef,faceRight=false)=>cross(road,end,true,faceRight);
export const replayRiverEndReturn=(end:RoomDef,road:RoomDef)=>cross(road,end,false);
