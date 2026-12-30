import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimCourtCacheSeam,RimCourtCacheClaim,courtCacheSeamMounted,courtCacheClaimMounted,courtCacheRing} from '../game/entities/rim-court-cache';
import {courtCacheLinked,courtCacheCrossing,courtCachePassKey} from '../story/expedition-court-cache-route';
import {COURT_CACHE_SLIP_KEY} from '../story/expedition-court-cache-reward';
import {HISOR_THRONE_HATCH} from '../game/hisor-throne-ending';
import {RIM_COURT_CACHE_LAYOUT as L,RIM_COURT_CACHE_RECEIPT} from './court-rim-cache-route';
import {RIM_COURT_ROAD_LAYOUT as P} from './court-rim-road-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {courtCacheController} from './court-cache-input';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,out:boolean){
 if(!courtCacheLinked(cache,road)||out&&(!ab.has('hook')||!ab.has('light')))return false;
 if((road.ents??[]).filter(e=>e.type==='rimCourtCacheSeam').length!==1||!(road.ents??[]).some(e=>e.type==='rimCourtCacheSeam'&&e.x===L.control[0]&&e.y===L.control[1])||(cache.ents??[]).filter(e=>e.type==='rimCourtCacheClaim').length!==1||!(cache.ents??[]).some(e=>e.type==='rimCourtCacheClaim'&&e.x===L.claim[0]&&e.y===L.claim[1]))return false;
 const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],flags:{[HISOR_THRONE_HATCH]:1} as Record<string,number>,visited:[def.id],coins:0,collected:[] as string[]};
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,light:2,lighting:false,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},courtCacheArrival:false,toastMsg:()=>{},has:(a:Ability)=>ab.has(a),autosave:()=>{writes++;},ents:[]} as unknown as Play;
 let seam=out?new RimCourtCacheSeam(cache):undefined,claim:RimCourtCacheClaim|undefined,gate:Solid|undefined,opening=0;
 if(out){if(!courtCacheSeamMounted(p,cache))return false;p.ents=[new Anchor(...P.first),new Anchor(...P.second),new Anchor(...L.ring),seam!];}
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[1]*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(true);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:courtCacheRing(e.cx,e.cy)&&seam?.ringReady(p)===true})),wind:()=>0,current:()=>0,event:(e,x,y)=>{if(e==='hook')seam?.recordHook(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')seam?.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?L.control:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{p.time++;input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);player.update(host);seam?.update(p);claim?.update(p);
  if(gate){const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;if(seam?.gateReady){if(++opening>=21)gate.active=false;}else if(!overlap){gate.active=true;opening=0;}}
  if(!arrived&&((out&&player.cx<0)||(!out&&player.cx>def.w*CELL_W*TILE))){
   const next=out?cache:road;if(!courtCacheCrossing(def,next,p.save,out?'l':'r',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const y=player.y+(def.y-next.y)*CELL_H*TILE,vx=player.body.vx,vy=player.body.vy;
   player.place(out?cache.w*CELL_W*TILE-player.body.w-1:1,y);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;gate=undefined;p.ents=[];
   save.visited.push(next.id);
   if(out){save.flags[courtCachePassKey()]=1;p.courtCacheArrival=true;if(!courtCacheClaimMounted(p,road))return false;claim=new RimCourtCacheClaim(p,road);p.ents=[claim];}
   else makeGate(false);
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=courtCacheController({player,step});if(!c.many(0,4))return false;
 if(!out)return c.until(()=>arrived,100,BIT.right)&&c.until(()=>!!gate?.active,100,BIT.right)&&c.fine(9.5,11);
 if(!seam||!c.ring(seam)||!c.illuminate(seam)||!c.drop(11)||!c.until(()=>arrived,100,BIT.left)||!c.until(()=>c.g(28),100))return false;
 return c.climb()&&step(BIT.up)&&!!claim?.earned&&writes===0&&save.coins===0&&!save.collected.includes(COURT_CACHE_SLIP_KEY)&&!Object.hasOwn(save.flags,RIM_COURT_CACHE_RECEIPT);
}
export const replayCourtCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>)=>run(road,cache,ab,true);
export const replayCourtCacheReturn=(cache:RoomDef,road:RoomDef,ab:Set<Ability>=new Set())=>run(road,cache,ab,false);
export function replayCourtCacheGalleryReturn(cache:RoomDef,road:RoomDef){
 if(!courtCacheLinked(cache,road))return false;
 const map=parseRoom(cache).map,player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [x,y]=L.claim;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=courtCacheController({player,step});return c.many(0,4)&&c.descend();
}
