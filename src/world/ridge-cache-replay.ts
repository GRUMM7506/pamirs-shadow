import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability,windGust} from '../game/player';
import type {Play} from '../game/play';
import {RimRidgeCacheSeam,RimRidgeCacheClaim,ridgeCacheSeamMounted,ridgeCacheClaimMounted} from '../game/entities/rim-ridge-cache';
import {ridgeCacheLinked,ridgeCacheCrossing,ridgeCachePassKey} from '../story/expedition-ridge-cache-route';
import {RIM_RIDGE_CACHE_LAYOUT as L,RIM_RIDGE_CACHE_RECEIPT} from './ridge-cache-route';
import {parseRoom,ownsCell,type RoomDef,CELL_H,CELL_W} from './room';
import {openSeams} from './threshold';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,out:boolean){
 if(!ridgeCacheLinked(cache,road)||out&&!ab.has('wall'))return false;
 if((road.ents??[]).filter(e=>e.type==='rimRidgeCacheSeam'&&e.x===L.control[0]&&e.y===L.control[1]).length!==1||(cache.ents??[]).filter(e=>e.type==='rimRidgeCacheClaim'&&e.x===L.claim[0]&&e.y===L.claim[1]).length!==1)return false;
 // Validator slices are explicit; the active UI world may be Classic or a different draft.
 const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:out?['dev']:[],flags:{} as Record<string,number>,visited:[def.id],coins:0};
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,time:0,roomTime:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},ridgeCacheArrival:false,toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 let seam=out?new RimRidgeCacheSeam(cache):undefined,claim:RimRidgeCacheClaim|undefined,gate:Solid|undefined;
 if(out&&!ridgeCacheSeamMounted(p,cache))return false;
 const makeGate=(active:boolean)=>{gate={x:30*TILE,y:6*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(true);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>windGust(p.time)*(def.wind??0),current:()=>0,event:(e,x,y,dir=0)=>{
  if(e==='walljump')seam?.recordWallJump(p,x,y,dir);else if(e==='jump'||e==='djump'||e==='dash'||e==='blink'||e==='hook'||e==='pogo'||e==='hazard'||e==='deep')seam?.reset();
  if(e==='deep'||e==='hazard'||e==='drown')unsafe=true;
 }};
 const [sx,sy]=out?L.control:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(mask=0)=>{p.time++;p.roomTime++;input.feed(mask);player.update(host);seam?.update(p);claim?.update(p);
  if(gate){const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;if(seam?.gateReady)gate.active=false;else if(!overlap)gate.active=true;}
  if(!arrived&&((out&&player.cx<30*TILE)||(!out&&player.cx>60*TILE))){
   const next=out?cache:road;if(!ridgeCacheCrossing(def,next,p.save,out?'l':'r',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;player.place(out?cache.w*CELL_W*TILE-player.body.w-1:30*TILE+1,y);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;gate=undefined;
   save.visited.push(next.id);if(out){save.flags[ridgeCachePassKey()]=1;p.ridgeCacheArrival=true;if(!ridgeCacheClaimMounted(p,road))return false;claim=new RimRidgeCacheClaim(p,road);}else makeGate(false);
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const x=()=>player.cx/TILE,f=()=>player.bottom/TILE,g=(n:number)=>player.onGround&&player.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<600;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(player.body.vx)<.7)return many(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!many(0,2))return false;for(let i=0;i<110;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return many(0,5);if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 if(!many(0,4))return false;
 if(!out)return until(()=>arrived,100,BIT.right)&&until(()=>g(15),110,BIT.right)&&fine(34.5,15)&&!!gate?.active;
 if(!fine(34.5,15)||!many(BIT.jump,7)||!until(()=>player.wallDir===1,80,BIT.right|BIT.jump)||!many(BIT.right,4)||!step(BIT.left|BIT.jump)||!seam?.gateReady||!until(()=>arrived,65,BIT.left|BIT.jump)||!until(()=>g(28),100))return false;
 if(!fine(42.5,28)||!many(0,2)||!until(()=>f()<=25.95,50,BIT.jump)||!until(()=>x()<=39.5,80,BIT.left|BIT.jump)||!until(()=>g(26),100)||!fine(32.5,26)||!many(0,2)||!until(()=>f()<=23.95,50,BIT.jump)||!until(()=>x()<=29.5,80,BIT.left|BIT.jump)||!until(()=>g(24),100)||!fine(22.5,24))return false;
 for(const floor of [23,20,17,14,11])if(!jump(22.5,floor))return false;
 return fine(12.5,11)&&step(BIT.up)&&!!claim?.earned&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_RIDGE_CACHE_RECEIPT);
}
export const replayRidgeCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,true);
export const replayRidgeCacheReturn=(cache:RoomDef,road:RoomDef,ab:Set<Ability>=new Set())=>run(road,cache,ab,false);
