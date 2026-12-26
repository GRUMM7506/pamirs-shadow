import {expect,test} from 'vitest';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {makeRimCourtEnd} from '../src/world/expedition-rim-court-end';
import {makeRimCourtCache} from '../src/world/expedition-rim-court-cache';
import {RIM_COURT_ROAD_LAYOUT as P} from '../src/world/court-rim-road-route';
import {RIM_COURT_CACHE_LAYOUT as L,RIM_COURT_CACHE_RECEIPT} from '../src/world/court-rim-cache-route';
import {HISOR_THRONE_HATCH} from '../src/game/hisor-throne-ending';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
const receipt='flag:'+RIM_COURT_CACHE_RECEIPT;
function slice(kit:Ability[],hatch:boolean,reverse=false){
 const watch=makeHisorWatchChange(false,false,true),road=makeRimCourtRoad(true,true,true),end=makeRimCourtEnd(true),cache=makeRimCourtCache(true),d=reverse?cache:road;
 const [x,y]=reverse?L.start:P.start;
 d.ents!.push({type:'save',x,y});
 if(!reverse){for(const ability of kit)d.ents!.push({type:'shrine',x,y,ability});if(hatch)d.ents!.push({type:'lever',x,y,flag:HISOR_THRONE_HATCH});}
 let cacheSeen=false,roadSeen=false;
 const rep=validateWorld([watch,road,end,cache],{start:d.id,final:reverse?road.id:cache.id,onReach:(_keys,stand)=>{cacheSeen||=stand.has(cache.id);roadSeen||=stand.has(road.id);}});
 return {rep,cacheSeen,roadSeen};
}
test('hidden linked side route requires both owned arts and canonical hatch, not Copper or prior court payoff',()=>{
 const ok=slice(['hook','light'],true);expect(ok.cacheSeen,JSON.stringify(ok.rep.errors)).toBe(true);expect(ok.rep.order.some(k=>k.startsWith(receipt))).toBe(true);
 for(const [kit,hatch] of [[['hook'],true],[['light'],true],[['hook','light'],false]] as [Ability[],boolean][]){const bad=slice(kit,hatch);expect(bad.cacheSeen).toBe(false);expect(bad.rep.order.some(k=>k.startsWith(receipt))).toBe(false);}
},120000);
test('kitless escape before reward is real and never mints receipt',()=>{
 const back=slice([],false,true);expect(back.roadSeen,JSON.stringify(back.rep.errors)).toBe(true);expect(back.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
