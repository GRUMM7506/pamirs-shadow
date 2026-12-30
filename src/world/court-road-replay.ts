import {courtCacheLinked} from '../story/expedition-court-cache-route';
import {RIM_COURT_CACHE_LAYOUT as C} from './court-rim-cache-route';
import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid,type Tilemap} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimCourtRoadTrial,courtRoadMounted} from '../game/entities/rim-court-road';
import {courtRoadLinked,courtRoadCrossing} from '../story/expedition-court-road-route';
import {HISOR_THRONE_HATCH} from '../game/hisor-throne-ending';
import {RIM_COURT_ROAD_LAYOUT as L,RIM_COURT_ROAD_RECEIPT,isAuthoredRimCourtRoad} from './court-rim-road-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {courtRoadController} from './court-road-input';
export function replayCourtRoad(def:RoomDef,map:Tilemap,ab:Set<Ability>,cache?:RoomDef){
 if(!isAuthoredRimCourtRoad(def)||!ab.has('hook')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimCourtRoadTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimCourtRoadTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[HISOR_THRONE_HATCH]:1} as Record<string,number>,coins:0,visited:[def.id]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:(a:Ability)=>ab.has(a),ents:[]} as unknown as Play;
 if(!courtRoadMounted(p,cache))return false;const actor=new RimCourtRoadTrial(cache);p.ents=[new Anchor(...L.first),new Anchor(...L.second),...(courtCacheLinked(cache,def)?[new Anchor(...C.ring)]:[]),actor];
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:actor.ringReady(p,e.cx,e.cy)})),wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='hook')actor.recordHook(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;const c=courtRoadController({player,step});return c.first(actor)&&c.second(actor)&&c.read(actor)&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_COURT_ROAD_RECEIPT);
}
function cross(watch:RoomDef,road:RoomDef,ab:Set<Ability>,out:boolean){
 if(!courtRoadLinked(road,watch)||out&&!ab.has('hook'))return false;
 const lookup=(x:number,y:number)=>[road,watch].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?watch:road,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save:{abilities:Ability[],flags:Record<string,number>}={abilities:[...ab],flags:out?{[HISOR_THRONE_HATCH]:1}:{}};
 const makeGate=(active:boolean)=>{gate={x:L.watch[0]*TILE,y:L.watch[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(false);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?[18,12]:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
 if(!arrived&&((out&&player.cy<0)||(!out&&player.cy>def.h*CELL_H*TILE))){const next=out?road:watch;if(!courtRoadCrossing(def,next,save,out?'u':'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
 const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?Math.min(player.body.vy,-MOVE.jumpVel*1.25):player.body.vy;player.place(x,out?(L.bottom[2]+1)*TILE-player.body.h-2:1);player.body.vx=vx;player.body.vy=vy;
 def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;if(out){const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}else makeGate(false);
 }if(arrived&&!out&&gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=courtRoadController({player,step});if(!c.many(0,4))return false;
 if(out){if(!c.jump(14.5,11)||!c.jump(14.5,9)||!c.jump(14.5,6)||!c.jump(14.5,3)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.jump)||!c.until(()=>[28,31,33].some(f=>c.g(f)),100))return false;
 if(c.g(28)&&!c.drop(31))return false;if(c.g(31)&&!c.fine(14.5,31))return false;if(c.g(31)&&!c.until(()=>c.x()>=17.5,100,BIT.right))return false;return c.until(()=>c.g(33),100)&&c.fine(18.5,33);}
 if(!c.jump(14.5,31)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3),100)||!c.until(()=>!!gate?.active,100))return false;
 for(const f of [6,9,11])if(!c.drop(f))return false;return c.until(()=>c.x()>=18.5,100,BIT.right)&&c.until(()=>c.g(13),100)&&c.fine(18.5,13);
}
export const replayCourtRoadEntrance=(watch:RoomDef,road:RoomDef,ab:Set<Ability>)=>cross(watch,road,ab,true);
export const replayCourtRoadReturn=(road:RoomDef,watch:RoomDef,ab:Set<Ability>=new Set())=>cross(watch,road,ab,false);

/** Real ordinary retreat from the read ledge, independent of the two-hook proof. */
export function replayCourtRoadRetreat(def:RoomDef,map:Tilemap,cache?:RoomDef){
 if(!courtRoadMounted({def,map},cache)||map.solids.length!==0)return false;
 const player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [x,y]=L.read;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=courtRoadController({player,step});return c.many(0,4)&&c.fine(25.5,33)&&c.fine(L.start[0]+.5,L.start[1]+1);
}
