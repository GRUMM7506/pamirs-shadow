import {TILE,MOVE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Solid} from '../engine/tilemap';
import {Player,type PlayerHost,type Ability} from '../game/player';
import type {Play} from '../game/play';
import {Anchor} from '../game/entities/items';
import {RimWindCacheSeam,RimWindCacheClaim,windCacheSeamMounted,windCacheClaimMounted,windCacheWind,windCacheRing} from '../game/entities/rim-wind-cache';
import {windCacheLinked,windCacheCrossing,windCachePassKey,WIND_CACHE_PATCH_KEY} from '../story/expedition-wind-cache-route';
import {RIM_WIND_CACHE_LAYOUT as L,RIM_WIND_CACHE_RECEIPT} from './wind-rim-cache-route';
import {RIM_WIND_ROAD_LAYOUT as P,rimWindRoadWind} from './wind-rim-road-route';
import {parseRoom,ownsCell,type RoomDef,CELL_W,CELL_H} from './room';
import {openSeams} from './threshold';
import {ledgeOnMap} from './ledge';
import {windCacheController} from './wind-cache-input';
function run(road:RoomDef,cache:RoomDef,ab:Set<Ability>,out:boolean,windScale=1){
 if(!windCacheLinked(cache,road)||out&&!ab.has('hook')||!Number.isFinite(windScale)||windScale<0)return false;
 if((road.ents??[]).filter(e=>e.type==='rimWindCacheSeam').length!==1||!(road.ents??[]).some(e=>e.type==='rimWindCacheSeam'&&e.x===L.control[0]&&e.y===L.control[1])||(cache.ents??[]).filter(e=>e.type==='rimWindCacheClaim').length!==1||!(cache.ents??[]).some(e=>e.type==='rimWindCacheClaim'&&e.x===L.claim[0]&&e.y===L.claim[1]))return false;
 const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
 let def=out?road:cache,map=parseRoom(def).map,arrived=false,unsafe=false,writes=0;openSeams(def,map,lookup);
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:out?['leopard']:[],flags:{} as Record<string,number>,visited:[def.id],coins:0,collected:[] as string[]};
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,time:0,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},windCacheArrival:false,toastMsg:()=>{},has:(a:Ability)=>ab.has(a),autosave:()=>{writes++;},ents:[]} as unknown as Play;
 let seam=out?new RimWindCacheSeam(cache):undefined,claim:RimWindCacheClaim|undefined,gate:Solid|undefined;
 if(out){if(!windCacheSeamMounted(p,cache))return false;p.ents=[new Anchor(...P.first),new Anchor(...P.second),new Anchor(...L.ring),seam!];}
 const makeGate=(active:boolean)=>{gate={x:L.road[0]*TILE,y:L.road[2]*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 if(out)makeGate(true);
 const host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>p.ents.filter(e=>e instanceof Anchor).map(e=>({x:e.cx,y:e.cy,active:windCacheRing(e.cx,e.cy)&&seam?.ringReady(p)===true})),wind:()=>def===road?(rimWindRoadWind(player.cx,player.cy,p.time)+windCacheWind(player.cx,player.cy,p.time))*windScale:0,current:()=>0,event:(e,x,y)=>{if(e==='hook')seam?.recordHook(p,x,y);else if(e==='dash'||e==='walljump'||e==='djump'||e==='blink'||e==='pogo'||e==='hazard'||e==='deep')seam?.recordInterruption(p);if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [sx,sy]=out?L.control:L.start;player.place((sx+.5)*TILE-player.body.w/2,(sy+1)*TILE-player.body.h);
 const step=(m=0)=>{p.time++;input.feed(m);player.update(host);seam?.update(p);claim?.update(p);
  if(gate){const overlap=player.x<gate.x+gate.w&&player.x+player.body.w>gate.x&&player.y<gate.y+gate.h&&player.bottom>gate.y;if(seam?.gateReady)gate.active=false;else if(!overlap)gate.active=true;}
  if(!arrived&&((out&&player.cy<0)||(!out&&player.cy>def.h*CELL_H*TILE))){
   const next=out?cache:road;if(!windCacheCrossing(def,next,p.save,out?'u':'d',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE),seam?.canCross(p)))return false;
   const x=player.x+(def.x-next.x)*CELL_W*TILE,vx=player.body.vx,vy=out?Math.min(player.body.vy,-MOVE.jumpVel*1.25):player.body.vy;
   player.place(x,out?(L.bottom[2]+1)*TILE-player.body.h-2:1);player.body.vx=vx;player.body.vy=vy;
   def=p.def=next;map=p.map=host.map=parseRoom(next).map;openSeams(next,map,lookup);arrived=true;seam=undefined;gate=undefined;p.ents=[];
   save.visited.push(next.id);
   if(out){save.flags[windCachePassKey()]=1;p.windCacheArrival=true;if(!windCacheClaimMounted(p,road))return false;claim=new RimWindCacheClaim(p,road);p.ents=[claim];const spot=ledgeOnMap(map,player.x,player.y,player.body.w,player.body.h,player.facing);if(spot){player.place(spot.x,spot.y);player.body.vx=0;player.body.vy=-1.5;}else player.body.vx=player.facing*1.6;}
   else makeGate(false);
  }
  return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);
 };
 const c=windCacheController({player,step});if(!c.many(0,4))return false;
 if(!out){if(!c.jump(14.5,31)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.down|BIT.jump)||!c.until(()=>c.g(3)||c.g(5),100)||!c.until(()=>!!gate?.active,100))return false;if(c.g(3)&&!c.drop(5))return false;return c.drop(11)&&c.fine(53.5,11);}
 if(!seam||!c.ring(seam)||!c.jump(43.5,3)||!c.many(0,2)||!c.until(()=>arrived,100,BIT.jump)||!c.until(()=>L.shaftTreads.some(f=>c.g(f))||c.g(L.shoulder[2]),100))return false;
 const treads=[...L.shaftTreads].reverse();
 let arrivedAt=treads.findIndex(f=>c.g(f)&&c.x()>=L.shaft[0]&&c.x()<L.shaft[1]+1);
 if(arrivedAt<0){if(!c.g(L.shoulder[2])||c.x()<L.shoulder[0]||c.x()>=L.shoulder[1]+1||!c.jump(14.5,31))return false;arrivedAt=0;}
 for(const f of treads.slice(arrivedAt+1))if(!c.jump(14.5,f))return false;
 return c.fine(43.5,11)&&step(BIT.up)&&!!claim?.earned&&writes===0&&save.coins===0&&!save.collected.includes(WIND_CACHE_PATCH_KEY)&&!Object.hasOwn(save.flags,RIM_WIND_CACHE_RECEIPT);
}
export const replayWindCache=(road:RoomDef,cache:RoomDef,ab:Set<Ability>,windScale=1)=>run(road,cache,ab,true,windScale);
export const replayWindCacheReturn=(cache:RoomDef,road:RoomDef,ab:Set<Ability>=new Set(),windScale=1)=>run(road,cache,ab,false,windScale);

/** Gallery retreat is independently verified with ordinary controls, without a Kit or a reward. */
export function replayWindCacheGalleryReturn(cache:RoomDef,road:RoomDef){
 if(!windCacheLinked(cache,road))return false;
 const map=parseRoom(cache).map,player=new Player(),input=new Input();let unsafe=false;
 const host:PlayerHost={map,input,has:()=>false,anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 const [x,y]=L.claim;player.place((x+.5)*TILE-player.body.w/2,(y+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const c=windCacheController({player,step});
 if(!c.many(0,4)||!c.fine(14.5,11))return false;
 for(const floor of L.shaftTreads.slice(1))if(!c.drop(floor))return false;
 return c.fine(L.start[0]+.5,L.start[1]+1);
}
