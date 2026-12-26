import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability,windGust} from '../game/player';
import type {Play} from '../game/play';
import {RimCloudRoadTrial,cloudRoadTrialMounted} from '../game/entities/rim-cloud-road-trial';
import {RIM_CLOUD_ROAD_LAYOUT as L,RIM_CLOUD_ROAD_RECEIPT,isAuthoredRimCloudRoad} from './cloud-rim-road-route';
import {CLOUD_PASTURE_LAYOUT as P} from './cloud-pasture-route';
import {cloudRoadLinked,cloudRoadCrossing} from '../story/expedition-cloud-road-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {cloudRoadController} from './cloud-road-input';
import {riverRoadDryController} from './river-road-input';
export function replayCloudRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>,missPhases:readonly number[]=[]){
 if(!isAuthoredRimCloudRoad(def)||!ab.has('double')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimCloudRoadTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimCloudRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['khurshed'],flags:{} as Record<string,number>,coins:0,visited:[def.id]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:(a:Ability)=>ab.has(a),ents:[]} as unknown as Play;
 if(!cloudRoadTrialMounted(p))return false;const actor=new RimCloudRoadTrial();p.ents=[actor];
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='jump')actor.recordTakeoff(p,x,y);else if(e==='djump')actor.recordDouble(p,x,y);else if(e==='dash'||e==='walljump'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep'||e==='drown')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [x,y]=L.start;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);actor.applyDraft(p);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=cloudRoadController({player,step});return c.many(0,4)&&c.launch()&&missPhases.every(phase=>c.missAndRetry(actor,phase,()=>p.time))&&c.ascent(actor)&&c.read()&&actor.earned&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_CLOUD_ROAD_RECEIPT);
}
function cross(cloud:RoomDef,road:RoomDef,ab:Set<Ability>,out:boolean,gust?:number){
 if(!cloudRoadLinked(road,cloud)||out&&!ab.has('double'))return false;
 const lookup=(x:number,y:number)=>[cloud,road].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?cloud:road,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined,time=0;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save={abilities:[...ab],bosses:out?['khurshed']:[],flags:{}};
 const makeGate=(active:boolean)=>{gate={x:L.cloud[0]*TILE,y:L.cloud[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};if(out)makeGate(false);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>def===cloud?(cloud.wind??0)*(gust??windGust(time)):0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[sx,sy]=out?P.lookout:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{time++;input.feed(m);player.update(host);
  if(!arrived&&((out&&player.cy<0)||(!out&&player.cy>def.h*CELL_H*TILE))){
   const next=out?road:cloud;if(!cloudRoadCrossing(def,next,save,out?'u':'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
   const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?Math.min(player.body.vy,-MOVE.jumpVel*1.25):player.body.vy;player.place(x,out?(L.bottom[2]+1)*TILE-player.body.h-2:1);player.body.vx=vx;player.body.vy=vy;
   def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;
   if(out){const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}else makeGate(false);
  }
  if(arrived&&!out&&gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=riverRoadDryController({player,step});if(!c.many(0,4))return false;
 if(out){if(!c.fine(104.5,11)||![9,6,3].every(f=>c.jump(104.5,f))||!c.many(0,2)||!c.until(()=>arrived,100,BIT.jump)||!c.until(()=>c.g(31),150,()=>c.steer(50.5)))return false;return c.fine(50.5,31);}
 if(!c.fine(44.5,31)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3),150,()=>c.steer(104.5))||!c.until(()=>!!gate?.active,100))return false;
 return ([[3,6],[6,9],[9,11]] as const).every(([from,to])=>c.fine(105,from)&&c.drop(to))&&c.fine(115.5,11);
}
export const replayCloudRoadEntrance=(cloud:RoomDef,road:RoomDef,ab:Set<Ability>,gust?:number)=>cross(cloud,road,ab,true,gust);
export const replayCloudRoadReturn=(road:RoomDef,cloud:RoomDef,gust?:number)=>cross(cloud,road,new Set(),false,gust);
export function replayCloudRoadRetreat(def:RoomDef,map:Tilemap){
 if(!cloudRoadTrialMounted({def,map})||map.solids.length!==0)return false;
 const player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const[x,y]=L.read;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=cloudRoadController({player,step});return c.many(0,4)&&c.retreat();
}
