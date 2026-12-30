import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid,type Tilemap} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimCourtEndTrial,courtEndMounted} from '../game/entities/rim-court-end';
import {courtEndLinked,courtEndCrossing} from '../story/expedition-court-end-route';
import {RIM_COURT_ROAD_RECEIPT} from './court-rim-road-route';
import {RIM_COURT_END_LAYOUT as L,RIM_COURT_END_RECEIPT,isAuthoredRimCourtEnd} from './court-rim-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {courtEndController} from './court-end-input';
export function replayCourtEnd(def:RoomDef,map:Tilemap,ab:Set<Ability>){
 if(!isAuthoredRimCourtEnd(def)||!ab.has('hook')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimCourtEndTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimCourtEndTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[RIM_COURT_ROAD_RECEIPT]:1} as Record<string,number>,coins:0,amulets:[] as string[],equipped:[] as string[],visited:[def.id]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;},has:(a:Ability)=>ab.has(a),ents:[]} as unknown as Play;
 if(!courtEndMounted(p))return false;const actor=new RimCourtEndTrial();p.ents=[new Anchor(...L.ring),actor];
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:true})),wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='hook')actor.recordHook(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);actor.sample(p);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;const c=courtEndController({player,step});return !actor.revealed(p)&&c.hook(actor)&&actor.revealed(p)&&c.read(actor)&&writes===0&&save.coins===0&&save.amulets.length===0&&save.equipped.length===0&&!Object.hasOwn(save.flags,RIM_COURT_END_RECEIPT);
}
function cross(road:RoomDef,end:RoomDef,ab:Set<Ability>,out:boolean){
 if(!courtEndLinked(end,road))return false;
 const lookup=(x:number,y:number)=>[road,end].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:end,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save:{flags:Record<string,number>}={flags:out?{[RIM_COURT_ROAD_RECEIPT]:1}:{}};
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};if(out)makeGate(false);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?[45,10]:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);
 if(!arrived&&((out&&player.cy<0)||(!out&&player.cy>def.h*CELL_H*TILE))){const next=out?end:road;if(!courtEndCrossing(def,next,save,out?'u':'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
 const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?Math.min(player.body.vy,-MOVE.jumpVel*1.25):player.body.vy;player.place(x,out?(L.bottom[2]+1)*TILE-player.body.h-2:1);player.body.vx=vx;player.body.vy=vy;
 def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;if(out){const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}else makeGate(false);
 }if(arrived&&!out&&gate&&!gate.active&&player.y>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=courtEndController({player,step});if(!c.many(0,4))return false;
 if(out){if(!c.jump(43.5,9)||!c.jump(43.5,6)||!c.jump(43.5,3)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.jump)||!c.until(()=>player.onGround&&player.body.vy>=0,100))return false;
 const f=c.f(),treads=[28,31];if(treads.includes(f)){if(!c.fine(74.5,f))return false;for(const next of treads.filter(n=>n>f))if(!c.drop(next))return false;}
 return c.fine(78.5,33);}
 if(!c.jump(74.5,31)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3),100)||!c.until(()=>!!gate?.active,100)||!c.fine(43.5,3))return false;
 for(const f of [6,9,11])if(!c.drop(f))return false;return c.fine(45.5,11);
}
export const replayCourtEndEntrance=(road:RoomDef,end:RoomDef,ab:Set<Ability>=new Set())=>cross(road,end,ab,true);
export const replayCourtEndReturn=(end:RoomDef,road:RoomDef,ab:Set<Ability>=new Set())=>cross(road,end,ab,false);
export function replayCourtEndRetreat(def:RoomDef,map:Tilemap){
 if(!courtEndMounted({def,map})||map.solids.length!==0)return false;
 const player=new Player(),input=new Input();let unsafe=false;const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [x,y]=L.claim;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};const c=courtEndController({player,step});return c.many(0,4)&&c.fine(94.5,33)&&c.fine(L.start[0]+.5,L.start[1]+1);
}
