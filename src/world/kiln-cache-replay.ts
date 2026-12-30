import {TILE} from '../config';
import {Input,BIT} from '../engine/input';
import {type Tilemap,type Solid} from '../engine/tilemap';
import {Player,type Ability,type PlayerHost} from '../game/player';
import type {Play} from '../game/play';
import {RimKilnCacheTrial,kilnCacheTrialMounted} from '../game/entities/rim-kiln-cache-trial';
import {RIM_KILN_CACHE_LAYOUT as L,RIM_KILN_CACHE_RECEIPT,RIM_KILN_CACHE_ROOM,isAuthoredRimKilnCache} from './kiln-rim-cache-route';
import {kilnCacheLinked,kilnCacheCrossing} from '../story/expedition-kiln-cache-route';
import {parseRoom,type RoomDef} from './room';
import {openSeams} from './threshold';
import {kilnCacheController} from './kiln-cache-input';

export function replayKilnCache(def:RoomDef,map:Tilemap,ab:Set<Ability>){
 if(!isAuthoredRimKilnCache(def)||!ab.has('light')||map.solids.length!==0||(def.ents??[]).filter(e=>e.type==='rimKilnCacheTrial'&&e.x===L.control[0]&&e.y===L.control[1]).length!==1)return false;
 const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:['bronze'],flags:{},coins:0,visited:[RIM_KILN_CACHE_ROOM]};let unsafe=false,writes=0;
 const p={def,map,player,input,save,slot:-1,disposablePreview:true,hp:5,light:2,lighting:false,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 if(!kilnCacheTrialMounted(p))return false;
 const actor=new RimKilnCacheTrial(p),host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],wind:()=>0,current:()=>0,event:e=>{if(e==='hazard'||e==='deep'||e==='drown')unsafe=true;}};
 player.place((L.control[0]+.5)*TILE-player.body.w/2,(L.control[1]+1)*TILE-player.body.h);
 const step=(m:number)=>{input.feed(m);p.lighting=ab.has('light')&&input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);player.update(host);actor.update(p);return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step(0))return false;
 const c=kilnCacheController({player,actor,step});
 return c.reveal()&&c.remove()&&c.claim()&&writes===0&&save.coins===0&&!Object.hasOwn(save.flags,RIM_KILN_CACHE_RECEIPT);
}
export function replayKilnCacheReturn(cache:RoomDef,road:RoomDef,ab:Set<Ability>=new Set()){
 if(!kilnCacheLinked(cache,road))return false;let map=parseRoom(cache).map,arrived=false,gate:Solid|undefined,unsafe=false;openSeams(cache,map);const player=new Player(),input=new Input(),save={abilities:[...ab],bosses:[],flags:{}},host:PlayerHost={map,input,has:a=>ab.has(a),anchors:()=>[],current:()=>0,wind:()=>0,event:e=>{if(e==='deep'||e==='hazard'||e==='drown')unsafe=true;}};
 player.place((L.start[0]+.5)*TILE-player.body.w/2,(L.start[1]+1)*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);player.update(host);if(!arrived&&player.cx>map.pw){if(!kilnCacheCrossing(cache,road,save,'r',Math.floor(player.cx/TILE),Math.floor(player.cy/TILE)))return false;const y=player.y+(cache.y-road.y)*17*TILE,vx=player.body.vx,vy=player.body.vy;player.place(1,y);player.body.vx=vx;player.body.vy=vy;map=host.map=parseRoom(road).map;openSeams(road,map);gate={x:0,y:6*TILE,w:TILE,h:5*TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(gate);arrived=true;}if(gate&&!gate.active&&player.x>=TILE)gate.active=true;return !unsafe&&!map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 for(let i=0;i<4;i++)if(!step())return false;for(let i=0;i<110&&!arrived;i++)if(!step(BIT.right))return false;if(!arrived)return false;
 for(let i=0;i<320;i++){const x=player.cx/TILE;if(Math.abs(x-9.5)<.125&&player.onGround&&player.body.vy>=0&&player.bottom===11*TILE&&Math.abs(player.body.vx)<.7)return !!gate?.active;if(!step(Math.abs(x-9.5)<.125?0:x<9.5?BIT.right:BIT.left))return false;}
 return false;
}
