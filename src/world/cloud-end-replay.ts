import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {Rng} from '../engine/rng';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost} from '../game/player';
import {newSave} from '../game/save';
import type {Play} from '../game/play';
import {CloudEndSavePoint,cloudEndMounted} from '../game/entities/rim-cloud-end';
import {RIM_CLOUD_END_LAYOUT as L,RIM_CLOUD_END_RECEIPT} from './cloud-rim-end-route';
import {RIM_CLOUD_ROAD_LAYOUT as P,RIM_CLOUD_ROAD_RECEIPT} from './cloud-rim-road-route';
import {cloudEndLinked,cloudEndCrossing} from '../story/expedition-cloud-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {cloudEndController} from './cloud-end-input';

class ReplayCloudEndSavePoint extends CloudEndSavePoint{
 protected override activeScope(p:Play){return !p.rush;}
 protected override openRestMenu(_p:Play):void {}
}
export function replayCloudEnd(def:RoomDef,map:Tilemap,road:RoomDef,preview=true,...proof:unknown[]){
 const approach=proof.length?proof[0]:1;
 if(!cloudEndMounted({def,map},road)||map.solids.length!==0)return false;
 const player=new Player(),input=new Input(),save=newSave();
 if(approach!==undefined)save.flags[RIM_CLOUD_ROAD_RECEIPT]=approach as number;save.visited=[road.id,def.id];save.room=save.saveId=road.id;save.coins=77;
 let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:preview?-1:0,disposablePreview:preview,hp:2,maxHearts:5,light:.2,time:0,deathT:0,respawnT:0,modal:null,rng:new Rng(777),parts:{spawn:()=>{},burst:()=>{}},game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:()=>false,rush:null,ents:[]} as unknown as Play;
 const tea=new ReplayCloudEndSavePoint(...L.samovar,def.id,road);p.ents=[tea];
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);player.update(host);tea.t++;tea.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=cloudEndController({player,step});if(!c.many(0,4)||!c.entryToTea()||tea.sitting||writes!==0)return false;
 player.air=32;if(!step(BIT.up))return false;
 if(approach!==1)return !tea.sitting&&p.hp===2&&p.light===.2&&writes===0&&save.room===road.id&&save.saveId===road.id&&!Object.hasOwn(save.flags,RIM_CLOUD_END_RECEIPT);
 return tea.sitting&&String(player.state)==='sit'&&p.hp===p.maxHearts&&p.light===save.lightMax&&player.air===MOVE.airMax&&writes===(preview?0:1)&&save.room===def.id&&save.saveId===def.id&&save.coins===77&&(preview?!Object.hasOwn(save.flags,RIM_CLOUD_END_RECEIPT):save.flags[RIM_CLOUD_END_RECEIPT]===1);
}
function cross(road:RoomDef,end:RoomDef,out:boolean,faceRight=false,approach:unknown=1,expectBlocked=false){
 if(!cloudEndLinked(end,road))return false;
 const lookup=(x:number,y:number)=>[road,end].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:end,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save:{flags:Record<string,number>}={flags:out&&approach!==null?{[RIM_CLOUD_ROAD_RECEIPT]:approach as number}:{}};
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};if(out)makeGate(approach!==1);
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?P.read:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
  if(!arrived&&((out&&player.cy<0)||(!out&&player.cy>def.h*CELL_H*TILE))){
   const next=out?end:road;if(!cloudEndCrossing(def,next,save,out?'u':'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
   const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?Math.min(player.body.vy,-MOVE.jumpVel*1.25):player.body.vy;
   player.place(x,out?(L.bottom[2]+1)*TILE-player.body.h-2:1);player.body.vx=vx;player.body.vy=vy;
   def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;
   if(out){const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}else makeGate(false);
  }
  if(arrived&&!out&&gate&&!gate.active&&player.y>=TILE)gate.active=true;
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=cloudEndController({player,step});if(!c.many(0,4))return false;
 if(out){
  if(!c.toRoof()||(faceRight&&!step(BIT.right)))return false;
  if(expectBlocked)return !!gate?.active&&c.many(BIT.jump,75)&&c.many(0,4)&&!arrived&&player.cy>=0&&c.g(3);
  return c.until(()=>arrived,100,BIT.jump)&&c.entryFromRoof();
 }
 if(!c.bridgeToExit()||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3),120,()=>c.steer(75))||!c.until(()=>!!gate?.active,100))return false;
 return c.roofDown();
}
export const replayCloudEndEntrance=(road:RoomDef,end:RoomDef,faceRight=false)=>cross(road,end,true,faceRight);
export const replayCloudEndReturn=(end:RoomDef,road:RoomDef)=>cross(road,end,false);
export const replayCloudEndBlocked=(road:RoomDef,end:RoomDef,approach:unknown)=>approach!==1&&cross(road,end,true,false,approach===undefined?null:approach,true);
export function replayCloudEndTeaToStart(def:RoomDef,map:Tilemap,road:RoomDef){
 if(!cloudEndMounted({def,map},road)||map.solids.length!==0)return false;
 const player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[x,y]=L.samovar;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=cloudEndController({player,step});return c.many(0,4)&&c.teaToEntry();
}
