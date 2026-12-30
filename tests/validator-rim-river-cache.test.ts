import {expect,test} from 'vitest';
import {makeRimRiverRoad} from '../src/world/expedition-rim-river-road';
import {makeRimRiverCache} from '../src/world/expedition-rim-river-cache';
import {makeTugaiMoor} from '../src/world/expedition-tugai-moor';
import {RIM_RIVER_CACHE_LAYOUT as L,RIM_RIVER_CACHE_RECEIPT} from '../src/world/river-rim-cache-route';
import {validateWorld} from '../src/world/validator';
const receipt='flag:'+RIM_RIVER_CACHE_RECEIPT;
function slice(swim:boolean,boar:boolean,reverse=false){
 const moor=makeTugaiMoor(false,false,true),road=makeRimRiverRoad(true,false,true),cache=makeRimRiverCache(true),d=reverse?cache:road;
 const[x,y]=reverse?L.start:L.control;d.ents!.push({type:'save',x,y});
 if(!reverse){if(swim)d.ents!.push({type:'shrine',x,y,ability:'swim'});if(boar)d.ents!.push({type:'lever',x,y,flag:'boss:boar'});}
 return validateWorld([moor,road,cache],{start:d.id,final:reverse?road.id:cache.id});
}
test('native secret requires Swim and Boar independently, never existing ford receipt or tea',()=>{
 const ok=slice(true,true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(3);expect(ok.order).toContain(receipt+' (rim_river_cache)');
 for(const cold of [slice(false,true),slice(true,false)]){expect(cold.reachableRooms).toBeLessThan(3);expect(cold.order.some(k=>k.startsWith(receipt))).toBe(false);}
},120000);
test('free secret reverse does not forge a reward or impassable old gate',()=>{const back=slice(false,false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(3);expect(back.order.some(k=>k.startsWith(receipt))).toBe(false);},120000);
