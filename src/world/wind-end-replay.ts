import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {Rng} from '../engine/rng';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import {newSave} from '../game/save';
import type {Play} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimWindEndTrial,WindEndSavePoint,windEndMounted} from '../game/entities/rim-wind-end';
import {RIM_WIND_END_LAYOUT as L,RIM_WIND_END_RECEIPT,isAuthoredRimWindEnd} from './wind-rim-end-route';
import {RIM_WIND_ROAD_LAYOUT as P,RIM_WIND_ROAD_ROOM,RIM_WIND_ROAD_RECEIPT} from './wind-rim-road-route';
import {windEndLinked,windEndCrossing} from '../story/expedition-wind-end-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {windEndController} from './wind-end-input';
// The headless witness runs native rest; it cannot mount a visual menu.
class ReplayWindEndSavePoint extends WindEndSavePoint {
 protected override openRestMenu(_p:Play):void {}
}
export function replayWindEnd(def:RoomDef,map:Tilemap,ab:Set<Ability>){
 if(!isAuthoredRimWindEnd(def)||!ab.has('hook')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimWindEndTrial').length!==1||!(def.ents??[]).some(e=>e.type==='rimWindEndTrial'&&e.x===L.control[0]&&e.y===L.control[1]))return false;
 const player=new Player(),input=new Input(),save=newSave();save.abilities=[...ab];save.bosses=['leopard'];save.flags[RIM_WIND_ROAD_RECEIPT]=1;save.visited=[RIM_WIND_ROAD_ROOM,def.id];save.room=save.saveId=RIM_WIND_ROAD_ROOM;
 let unsafe=false,saveCalls=0,writes=0;
 // The actual SavePoint.rest runs unchanged: native sitting, HP/light,
 // checkpoint and preview persistence policy. Only presentation sinks
 // are replaced, never the native rest or receipt/witness logic.
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:2,maxHearts:5,light:.2,time:0,deathT:0,respawnT:0,modal:null,rng:new Rng(777),parts:{spawn:()=>{},burst:()=>{}},game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{saveCalls++;if(!p.disposablePreview)writes++;},has:(a:Ability)=>ab.has(a),rush:null,ents:[]} as unknown as Play;
 if(!windEndMounted(p))return false;
 const actor=new RimWindEndTrial(p),samovar=new ReplayWindEndSavePoint(...L.samovar,def.id);
 p.ents=[new Anchor(...L.ring),actor,samovar];Object.defineProperty(p,'windEndTrial',{get:()=>actor});
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:true})),wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='hook')actor.recordHook(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')actor.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{p.time++;input.feed(m);actor.sample(p);player.update(host);actor.t++;actor.update(p);samovar.t++;samovar.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;
 const c=windEndController({player,actor,step});
 if(actor.ladderDeployed||!c.hook()||actor.ladderDeployed||saveCalls!==0||!c.lowerLadder()||saveCalls!==0||!actor.steps.every(s=>s.active&&map.solids.includes(s))||!c.rest())return false;
 return samovar.sitting&&actor.rested&&p.hp===p.maxHearts&&p.light===save.lightMax&&player.air===MOVE.airMax&&saveCalls===0&&writes===0&&save.room===def.id&&save.saveId===def.id&&save.coins===0&&!Object.hasOwn(save.flags,RIM_WIND_END_RECEIPT);
}
function cross(road:RoomDef,end:RoomDef,ab:Set<Ability>,out:boolean){
 if(!windEndLinked(end,road))return false;
 const lookup=(x:number,y:number)=>[road,end].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:end,map=parseRoom(def).map,arrived=false,unsafe=false,gate:Solid|undefined;openSeams(def,map,lookup);
 const input=new Input(),player=new Player(),save:{flags:Record<string,number>}={flags:out?{[RIM_WIND_ROAD_RECEIPT]:1}:{}};
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[1]*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(false);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?P.rest:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);if(!arrived&&(out?player.cx>def.w*CELL_W*TILE:player.cx<0)){
  const next=out?end:road;if(!windEndCrossing(def,next,save,out?'r':'l',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;
  const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
  player.place(out?1:next.w*CELL_W*TILE-player.body.w-1,y);player.body.vx=vx;player.body.vy=vy;
  def=next;map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;gate=undefined;if(!out)makeGate(false);
 }if(arrived&&!out&&gate&&!gate.active&&player.x+player.body.w<=gate.x)gate.active=true;
 return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step())return false;
 for(let i=0;i<150&&!arrived;i++)if(!step(out?BIT.right:BIT.left))return false;if(!arrived)return false;
 const target=(out?L.start[0]:P.rest[0])+.5,floor=out?L.start[1]+1:P.rest[1]+1;
 for(let i=0;i<180;i++){const x=player.cx/TILE;if(Math.abs(x-target)<.125&&player.onGround&&player.bottom===floor*TILE&&Math.abs(player.body.vx)<.3)return (out||!!gate?.active)&&step()&&step()&&step();if(!step(Math.abs(x-target)<.125?0:x<target?BIT.right:BIT.left))return false;}
 return false;
}
export const replayWindEndEntrance=(road:RoomDef,end:RoomDef,ab:Set<Ability>=new Set())=>cross(road,end,ab,true);
export const replayWindEndReturn=(end:RoomDef,road:RoomDef,ab:Set<Ability>=new Set())=>cross(road,end,ab,false);

// Independently prove the actual ordinary dry retreat from the upper tea
// platform BEFORE the emergency ladder is lowered. No Hook or paid save,
// no dynamic support creation and no synthetic reverse entry reward.
export function replayWindEndTeaToStart(def:RoomDef,map:Tilemap,ab:Set<Ability>=new Set()){
 if(!windEndMounted({def,map})||map.solids.length!==0)return false;
 const player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.samovar[0]+.5)*TILE-player.body.w/2,(L.samovar[1]+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const x=()=>player.cx/TILE,f=()=>player.bottom/TILE,g=(n:number)=>player.onGround&&player.body.vy>=0&&f()===n;
 const many=(m=0,n=1)=>{for(let i=0;i<n;i++)if(!step(m))return false;return true;};
 const until=(ok:()=>boolean,n:number,m=0)=>{for(let i=0;i<n&&!ok();i++)if(!step(m))return false;return ok();};
 const fine=(target:number,floor:number)=>{for(let i=0;i<600;i++){if(Math.abs(x()-target)<.125&&g(floor)&&Math.abs(player.body.vx)<.3)return many(0,3);if(!step(Math.abs(x()-target)<.125?0:x()<target?BIT.right:BIT.left))return false;}return false;};
 const jump=(target:number,floor:number)=>{if(!many(0,2))return false;for(let i=0;i<110;i++){if(i>0&&g(floor)&&Math.abs(x()-target)<.26)return many(0,4);if(!step((Math.abs(x()-target)<.2?0:x()<target?BIT.right:BIT.left)|(i<24?BIT.jump:0)))return false;}return false;};
 const drop=(floor:number)=>many(0,2)&&step(BIT.down|BIT.jump)&&until(()=>g(floor),100)&&many(0,3);
 if(!many(0,4)||!until(()=>x()<=44.5,100,BIT.left)||!until(()=>g(33),100)||!fine(38.5,33)||!jump(38.5,30)||!fine(38.5,30)||!many(0,2)||!until(()=>f()<=26.95,90,BIT.jump)||!until(()=>x()<=36.5,90,BIT.left|BIT.jump)||!until(()=>g(27),100)||!fine(31.5,27))return false;
 for(const floor of [30,33,36,39,42,45])if(!drop(floor))return false;
 return fine(L.start[0]+.5,L.start[1]+1);
}
