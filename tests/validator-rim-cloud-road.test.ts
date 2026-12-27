import {expect,test} from 'vitest';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeRimCloudRoad} from '../src/world/expedition-rim-cloud-road';
import {RIM_CLOUD_ROAD_LAYOUT as L,RIM_CLOUD_ROAD_RECEIPT} from '../src/world/cloud-rim-road-route';
import {CLOUD_PASTURE_LAYOUT as P} from '../src/world/cloud-pasture-route';
import {validateWorld} from '../src/world/validator';
const receipt='flag:'+RIM_CLOUD_ROAD_RECEIPT;
function slice(double:boolean,win:boolean,reverse=false){const cloud=makeCloudPasture(false,false,true),road=makeRimCloudRoad(true),d=reverse?road:cloud;const[x,y]=reverse?L.start:P.lookout;d.ents!.push({type:'save',x,y});if(!reverse){if(double)d.ents!.push({type:'shrine',x,y,ability:'double'});if(win)d.ents!.push({type:'lever',x,y,flag:'boss:khurshed'});}return validateWorld([cloud,road],{start:d.id,final:reverse?cloud.id:road.id});}
test('native updraft unlocked by Double and Khurshed separately; no ordinary secret quest substitutes',()=>{const ok=slice(true,true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(2);expect(ok.order).toContain(receipt+' (rim_cloud_road)');for(const cold of [slice(false,true),slice(true,false)]){expect(cold.reachableRooms).toBeLessThan(2);expect(cold.order.some(k=>k.startsWith(receipt))).toBe(false);}},120000);
test('reverse route without abilities never forges approach receipt',()=>{const back=slice(false,false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(2);expect(back.order.some(k=>k.startsWith(receipt))).toBe(false);},120000);
