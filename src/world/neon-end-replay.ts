import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {Rng} from '../engine/rng';
import type {Tilemap,Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import {newSave} from '../game/save';
import type {Play} from '../game/play';
import {NeonEndSavePoint,neonEndMounted} from '../game/entities/rim-neon-end';
import {RIM_NEON_END_LAYOUT as L,RIM_NEON_END_RECEIPT} from './neon-rim-end-route';
import {RIM_NEON_ROAD_LAYOUT as P,RIM_NEON_ROAD_RECEIPT} from './neon-rim-road-route';
import {neonEndLinked,neonEndCrossing} from '../story/expedition-neon-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_H} from './room';
import {openSeams} from './threshold';
import {neonEndController} from './neon-end-input';
import {replayNeonRoad} from './neon-road-replay';
class ReplayNeonEndSavePoint extends NeonEndSavePoint{
 protected override activeScope(p:Play){return !p.rush;}
 protected override openRestMenu(_p:Play):void {}
}
type RestMode='preview'|'disposable'|'ordinary';
const actualPreviewProof=(road:RoomDef)=>replayNeonRoad(road,parseRoom(road).map,new Set<Ability>(['dash','double']),1,[],true);
export function replayNeonEnd(def:RoomDef,map:Tilemap,road:RoomDef,mode:RestMode='preview',approach:unknown=1,previousPreview=false){
 if(!neonEndMounted({def,map},road)||map.solids.length!==0)return false;
 const localPreview=previousPreview&&actualPreviewProof(road);
 if(previousPreview&&!localPreview)return false;
 const player=new Player(),input=new Input(),save=newSave();
 if(approach!==undefined&&approach!==null)save.flags[RIM_NEON_ROAD_RECEIPT]=approach as number;
 save.visited=[road.id,def.id];save.room=save.saveId=road.id;save.coins=77;
 let unsafe=false,writes=0,beforeRestAir=0;
 const p={def,map,player,input,save,slot:mode==='preview'?-1:0,disposablePreview:mode==='disposable',neonEndPreviewApproach:localPreview,hp:2,maxHearts:5,light:.2,time:0,deathT:0,respawnT:0,modal:null,rng:new Rng(777),parts:{spawn:()=>{},burst:()=>{}},game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:()=>false,rush:null,ents:[]} as unknown as Play;
 const tea=new ReplayNeonEndSavePoint(...L.samovar,def.id,road);p.ents=[tea];
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);player.update(host);beforeRestAir=player.air;tea.t++;tea.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=neonEndController({player,step});if(!c.many(0,4)||!c.entryToTea()||tea.sitting||writes!==0)return false;
 player.air=32;if(!step(BIT.up)||beforeRestAir>=MOVE.airMax)return false;
 const allow=approach===1||mode!=='ordinary'&&localPreview;
 if(!allow)return !tea.sitting&&p.hp===2&&p.light===.2&&player.air===beforeRestAir&&writes===0&&save.room===road.id&&save.saveId===road.id&&!Object.hasOwn(save.flags,RIM_NEON_END_RECEIPT);
 const paid=()=>tea.sitting&&String(player.state)==='sit'&&p.hp===p.maxHearts&&p.light===save.lightMax&&player.air===MOVE.airMax&&save.room===def.id&&save.saveId===def.id&&save.coins===77&&(mode==='ordinary'?save.flags[RIM_NEON_END_RECEIPT]===1:!Object.hasOwn(save.flags,RIM_NEON_END_RECEIPT));
 if(!paid()||writes!==(mode==='ordinary'?1:0))return false;
 // Holding Up while seated is not a second interaction. Actual movement stands
 // up, then a fresh Up is a normal repeat checkpoint, not an extra payoff.
 if(!step(BIT.up)||!paid()||writes!==(mode==='ordinary'?1:0)||!step(BIT.right)||tea.sitting||!c.many(0,3)||!step(BIT.up)||!paid())return false;
 return writes===(mode==='ordinary'?2:0)&&(!previousPreview||mode==='ordinary'||!Object.hasOwn(save.flags,RIM_NEON_ROAD_RECEIPT)||approach===1);
}
type CrossMode='entry'|'return'|'tea-return'|'blocked';
function cross(road:RoomDef,end:RoomDef,mode:CrossMode,approach:unknown=1,previousPreview=false){
 if(!neonEndLinked(end,road))return false;
 const actualPreview=previousPreview&&actualPreviewProof(road);if(previousPreview&&!actualPreview)return false;
 const out=mode==='entry'||mode==='blocked',lookup=(x:number,y:number)=>[road,end].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:end,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save:{flags:Record<string,number>}={flags:{}};
 if(out&&approach!==undefined&&approach!==null)save.flags[RIM_NEON_ROAD_RECEIPT]=approach as number;
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[1]*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(approach!==1&&!actualPreview);
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[sx,sy]=out?P.read:mode==='tea-return'?L.samovar:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
  if(!arrived&&(out?player.cx>map.pw:player.cx<0)){
   const next=out?end:road;if(out&&gate?.active||!neonEndCrossing(def,next,save,out?'r':'l',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),actualPreview))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
   player.place(out?1:(L.road[0]+1)*TILE-player.body.w-1,y);player.body.vx=vx;player.body.vy=vy;
   def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;if(!out)makeGate(false);
  }
  if(arrived&&!out&&gate&&!gate.active&&player.x+player.body.w<=gate.x)gate.active=true;
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=neonEndController({player,step});if(!c.many(0,4))return false;
 if(out){
  if(!c.fine(56.5,45))return false;
  if(mode==='blocked')return !!gate?.active&&c.many(BIT.right,100)&&!arrived&&def===road;
  return !gate?.active&&c.until(()=>arrived,100,BIT.right)&&def===end&&c.until(()=>c.g(62),100)&&c.fine(7.5,62);
 }
 if(mode==='tea-return'&&!c.teaToEntry())return false;
 return c.fine(7.5,62)&&c.until(()=>arrived,180,BIT.left)&&def===road&&c.until(()=>!!gate?.active,80,BIT.left)&&c.fine(56.5,45);
}
export const replayNeonEndEntrance=(road:RoomDef,end:RoomDef)=>cross(road,end,'entry');
export const replayNeonEndPreviewEntrance=(road:RoomDef,end:RoomDef)=>cross(road,end,'entry',null,true);
export const replayNeonEndReturn=(end:RoomDef,road:RoomDef)=>cross(road,end,'return');
export const replayNeonEndTeaReturn=(end:RoomDef,road:RoomDef)=>cross(road,end,'tea-return');
export const replayNeonEndBlocked=(road:RoomDef,end:RoomDef,approach:unknown)=>approach!==1&&cross(road,end,'blocked',approach===undefined?null:approach);
