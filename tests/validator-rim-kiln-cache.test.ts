import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,BIT} from '../src/engine/input';
import {Player,type Ability,type PlayerHost} from '../src/game/player';
import type {Play} from '../src/game/play';
import {RimKilnCacheTrial,kilnCacheTrialMounted} from '../src/game/entities/rim-kiln-cache-trial';
import {kilnCacheController} from '../src/world/kiln-cache-input';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeRimKilnCache} from '../src/world/expedition-rim-kiln-cache';
import {RIM_KILN_ROAD_RECEIPT} from '../src/world/kiln-rim-road-route';
import {RIM_KILN_END_RECEIPT} from '../src/world/kiln-rim-end-route';
import {RIM_KILN_CACHE_GATE,RIM_KILN_CACHE_LAYOUT as L,RIM_KILN_CACHE_RECEIPT} from '../src/world/kiln-rim-cache-route';
import {kilnCacheCrossing,kilnCacheDiscovered,kilnCacheLinked,kilnCachePassKey} from '../src/story/expedition-kiln-cache-route';
import {replayKilnCache,replayKilnCacheReturn} from '../src/world/kiln-cache-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const rooms=()=>({road:makeRimKilnRoad(false,false,true),cache:makeRimKilnCache(true)});
const receipt='flag:'+RIM_KILN_CACHE_RECEIPT;
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(light=true,bronze=true,mutation?:(road:RoomDef,cache:RoomDef)=>void){
 const {road,cache}=rooms();start(road,9,10);
 // Independent branch does not require any old approach or amulet.
 road.ents=road.ents!.filter(e=>e.type!=='rimKilnRoadTrial');
 if(light)road.ents!.push({type:'shrine',x:9,y:10,ability:'light'});
 if(bronze)road.ents!.push({type:'lever',x:9,y:10,flag:'boss:bronze'});
 mutation?.(road,cache);
 return {road,cache,rep:validateWorld([road,cache],{start:road.id,final:cache.id})};
}
test('strict own Light and Bronze on exact paired hidden seam, physical no-kit return before receipt',()=>{
 const {road,cache}=rooms(),cold={abilities:[] as Ability[],bosses:[] as string[],flags:{}},warm={abilities:['light'] as Ability[],bosses:['bronze'],flags:{}};
 expect(kilnCacheLinked(cache,road)).toBe(true);expect(kilnCacheCrossing(road,cache,warm,'l',-1,8)).toBe(true);
 for(const s of [cold,{...warm,abilities:[]},{...warm,bosses:[]},{...warm,bosses:[],flags:{'boss:bronze':'1'} as never},{...warm,bosses:[],flags:{'boss:bronze':NaN}}])
  expect(kilnCacheCrossing(road,cache,s,'l',-1,8)).toBe(false);
 expect(kilnCacheCrossing(cache,road,cold,'r',60,25)).toBe(true);expect(replayKilnCacheReturn(cache,road)).toBe(true);expect(replayKilnCacheReturn(cache,road,new Set(['dash']))).toBe(true);
 const bad=structuredClone(road);bad.ents!.find(e=>e.flag===RIM_KILN_CACHE_GATE)!.h=4;
 expect(kilnCacheLinked(cache,bad)).toBe(false);expect(replayKilnCacheReturn(cache,bad)).toBe(false);
 const pass=kilnCachePassKey();expect(pass).toBe('pass:rim_kiln_cache|rim_kiln_road@x-36,-195.5');
 expect(kilnCacheDiscovered({visited:[road.id,cache.id],flags:{}})).toBe(false);
 expect(kilnCacheDiscovered({visited:[road.id,cache.id],flags:{[pass]:true} as never})).toBe(false);
 expect(kilnCacheDiscovered({visited:[road.id,cache.id],flags:{[pass]:1}})).toBe(true);
});
test('native same-support side optics and fresh distinct slab removals; fake discovery cannot mint reward',()=>{
 const {cache:def}=rooms(),{map}=parseRoom(def),player=new Player(),input=new Input(),save={abilities:['light'],bosses:['bronze'],flags:{},coins:73,visited:[def.id]};
 // Deliberately missing real hidden pass. Even actual local puzzle completion
 // cannot pay an ordinary slot unless crossing supplied the canonical discovery.
 let writes=0;const p={def,map,player,input,save,slot:0,disposablePreview:false,hp:5,light:2,lighting:false,deathT:0,respawnT:0,modal:null,game:{settings:{lang:'en'}},toastMsg:()=>{},autosave:()=>{writes++;}} as unknown as Play;
 const actor=new RimKilnCacheTrial(p),host:PlayerHost={map,input,has:a=>a==='light',anchors:()=>[],wind:()=>0,current:()=>0,event:()=>{}};
 player.place(17.5*TILE-player.body.w/2,11*TILE-player.body.h);
 const step=(m=0)=>{input.feed(m);p.lighting=input.down('light')&&p.light>0;if(p.lighting)p.light=Math.max(0,p.light-.0025);player.update(host);actor.update(p);return !map.solidRect(player.x,player.y,player.body.w,player.body.h);};
 const many=(m:number,n:number)=>{for(let i=0;i<n;i++)expect(step(m)).toBe(true);};many(0,4);
 const c=kilnCacheController({player,actor,step});expect(c.fine(11.5,11)).toBe(true);many(BIT.left,1);many(0,4);many(BIT.light,24);
 expect(actor.rays).toEqual([false,false]);expect(actor.holdTicks).toBe(0);
 expect(c.fine(17.5,11)).toBe(true);many(BIT.left,1);many(0,5);many(BIT.light,17);expect(actor.rays).toEqual([true,true]);expect(actor.revealed).toBe(false);expect(actor.holdTicks).toBe(17);
 many(0,1);expect(actor.holdTicks).toBe(0);many(BIT.light,18);expect(actor.revealed).toBe(true);expect(actor.removedCount).toBe(0);
 expect(c.fine(11.5,11)).toBe(true);many(BIT.up,24);expect(actor.removedCount).toBe(1);expect(actor.slabs[1]?.active).toBe(true);many(0,1);many(BIT.up,1);expect(actor.removedCount).toBe(2);
 expect(c.claim()).toBe(true);expect(actor.earned).toBe(true);expect(save.coins).toBe(73);expect(writes).toBe(0);expect(save.flags).toEqual({});
});
test('replay refuses wrong actor, slab or real intervening ray obstruction even when mount remains valid',()=>{
 const {cache}=rooms(),replay=(d:RoomDef,ab=new Set<Ability>(['light']))=>replayKilnCache(d,parseRoom(d).map,ab);
 expect(replay(cache)).toBe(true);expect(replay(cache,new Set())).toBe(false);
 for(const mode of ['missing','shifted','duplicate','wrong-slab','blocked-face','ceiling','mark','claim','secret','ray']){
  const d=structuredClone(cache),a=d.ents!.find(e=>e.type==='rimKilnCacheTrial')!;
  if(mode==='missing')d.ents=d.ents!.filter(e=>e!==a);
  if(mode==='shifted')a.x++;
  if(mode==='duplicate')d.ents!.push({...a});
  if(mode==='wrong-slab')change(d,L.panels[0][0],L.panels[0][1],'#');
  if(mode==='blocked-face')change(d,L.panels[1][0]+1,L.panels[1][1],'#');
  if(mode==='ceiling')change(d,L.panels[0][0],L.panels[0][1]-1,'.');
  if(mode==='mark')change(d,L.control[0],L.control[1]+1,'.');
  if(mode==='claim')change(d,L.claim[0],L.claim[1],'#');
  if(mode==='secret')d.secret=false;
  if(mode==='ray'){change(d,14,9,'#');expect(kilnCacheTrialMounted({def:d,map:parseRoom(d).map})).toBe(true);}
  expect(replay(d),mode).toBe(false);
 }
});
test('small-world own Light+Bronze earns Cache independently of old stamp, approach and amulet',()=>{
 const {rep,cache}=slice();expect(rep.reachableRooms).toBe(2);expect(rep.order).toContain(receipt+' ('+cache.id+')');
 expect(rep.order.some(k=>k.startsWith('flag:'+RIM_KILN_ROAD_RECEIPT)||k.startsWith('flag:'+RIM_KILN_END_RECEIPT)||k.startsWith('flag:r_kiln_fired_stamp'))).toBe(false);
 expect(rep.errors.some(e=>e.includes('косой свет')||e.includes('Ключ недостижим: '+receipt))).toBe(false);
},90000);
test('small-world each missing proof and malformed physical seam cannot bypass through generic graph exits',()=>{
 for(const [light,bronze] of [[true,false],[false,true]]){
  const {rep}=slice(light,bronze);expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
 for(const mutate of [(r:RoomDef)=>{r.ents!.find(e=>e.flag===RIM_KILN_CACHE_GATE)!.h=4;},(r:RoomDef)=>change(r,1,8,'#')]){
  const {rep}=slice(true,true,mutate);expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
},90000);
test('small-world lawful entry but missing actor or obstructed ray cannot award Cache proof',()=>{
 for(const mutation of [(_r:RoomDef,c:RoomDef)=>{c.ents=c.ents!.filter(e=>e.type!=='rimKilnCacheTrial');},(_r:RoomDef,c:RoomDef)=>change(c,14,9,'#')]){
  const {rep}=slice(true,true,mutation);expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);expect(rep.errors).toContainEqual(expect.stringContaining('косой свет, две съёмные плитки и реальный тайник не подтверждены вводом'));
 }
},90000);
test('small-world no-kit Cache start reaches Road without receipt',()=>{
 const {road,cache}=rooms();start(cache,...L.start);const rep=validateWorld([road,cache],{start:cache.id,final:road.id});
 expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
