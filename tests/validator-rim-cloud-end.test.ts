import {expect,test} from 'vitest';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeRimCloudRoad} from '../src/world/expedition-rim-cloud-road';
import {makeRimCloudEnd} from '../src/world/expedition-rim-cloud-end';
import {RIM_CLOUD_ROAD_LAYOUT as P,RIM_CLOUD_ROAD_RECEIPT} from '../src/world/cloud-rim-road-route';
import {RIM_CLOUD_END_RECEIPT} from '../src/world/cloud-rim-end-route';
import {validateWorld} from '../src/world/validator';
const receipt='flag:'+RIM_CLOUD_END_RECEIPT;
function slice(approach:boolean,reverse=false){
 const cloud=makeCloudPasture(false,false,true),road=makeRimCloudRoad(true,true),end=makeRimCloudEnd(true),d=reverse?end:road;
 if(!reverse){const[x,y]=P.read;road.ents=road.ents!.filter(e=>e.type!=='start');road.ents.push({type:'start',x,y},{type:'save',x,y});if(approach)road.ents.push({type:'lever',x,y,flag:RIM_CLOUD_ROAD_RECEIPT});}
 return validateWorld([cloud,road,end],{start:d.id,final:reverse?road.id:end.id});
}
test('strict earned approach alone opens actual roof and native rest with no kit',()=>{
 const ok=slice(true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(3);expect(ok.order).toContain(receipt+' (rim_cloud_end)');
 const cold=slice(false);expect(cold.reachableRooms).toBeLessThan(3);expect(cold.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
test('isolated start on tea side with no kit or proof returns without false payoff',()=>{
 const back=slice(false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(3);expect(back.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
