import {expect,test} from 'vitest';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeRimCloudRoad} from '../src/world/expedition-rim-cloud-road';
import {makeRimCloudCache} from '../src/world/expedition-rim-cloud-cache';
import {RIM_CLOUD_CACHE_LAYOUT as L,RIM_CLOUD_CACHE_RECEIPT} from '../src/world/cloud-rim-cache-route';
import {RIM_CLOUD_ROAD_RECEIPT} from '../src/world/cloud-rim-road-route';
import {RIM_CLOUD_END_RECEIPT} from '../src/world/cloud-rim-end-route';
import {validateWorld} from '../src/world/validator';
const receipt='flag:'+RIM_CLOUD_CACHE_RECEIPT;
function slice(double:boolean,khurshed:boolean,reverse=false){
 const cloud=makeCloudPasture(false,false,true),road=makeRimCloudRoad(true,false,true),cache=makeRimCloudCache(true),d=reverse?cache:road;
 const[x,y]=reverse?L.start:L.control;
 d.ents=d.ents!.filter(e=>e.type!=='start');d.ents.push({type:'start',x,y},{type:'save',x,y});
 if(!reverse){if(double)d.ents.push({type:'shrine',x,y,ability:'double'});if(khurshed)d.ents.push({type:'lever',x,y,flag:'boss:khurshed'});}
 return validateWorld([cloud,road,cache],{start:d.id,final:reverse?road.id:cache.id});
}
test('native hidden seam and late jump require Double and Khurshed separately, not approach or tea',()=>{
 const ok=slice(true,true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(3);expect(ok.order).toContain(receipt+' (rim_cloud_cache)');
 expect(ok.order.some(k=>k.startsWith('flag:'+RIM_CLOUD_END_RECEIPT))).toBe(false);
 for(const cold of [slice(false,true),slice(true,false)]){expect(cold.reachableRooms).toBeLessThan(3);expect(cold.order.some(k=>k.startsWith(receipt))).toBe(false);}
},120000);
test('free secret reverse does not forge reward or prior approach',()=>{
 const back=slice(false,false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(3);expect(back.order.some(k=>k.startsWith(receipt)||k.startsWith('flag:'+RIM_CLOUD_ROAD_RECEIPT))).toBe(false);
},120000);
