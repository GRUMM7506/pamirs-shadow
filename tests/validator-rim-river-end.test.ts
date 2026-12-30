import {expect,test} from 'vitest';
import {makeRimRiverRoad} from '../src/world/expedition-rim-river-road';
import {makeRimRiverEnd} from '../src/world/expedition-rim-river-end';
import {makeTugaiMoor} from '../src/world/expedition-tugai-moor';
import {RIM_RIVER_ROAD_LAYOUT as P,RIM_RIVER_ROAD_RECEIPT} from '../src/world/river-rim-road-route';
import {RIM_RIVER_END_RECEIPT} from '../src/world/river-rim-end-route';
import {validateWorld} from '../src/world/validator';
const receipt='flag:'+RIM_RIVER_END_RECEIPT;
function slice(approach:boolean,reverse=false){
 const moor=makeTugaiMoor(false,false,true),road=makeRimRiverRoad(true,true),end=makeRimRiverEnd(true),d=reverse?end:road;
 if(!reverse){const[x,y]=P.read;road.ents!.push({type:'save',x,y});if(approach)road.ents!.push({type:'lever',x,y,flag:RIM_RIVER_ROAD_RECEIPT});}
 return validateWorld([moor,road,end],{start:d.id,final:reverse?road.id:end.id});
}
test('earned approach alone unlocks dry island and real tea, no kit; absent proof cannot enter',()=>{
 const ok=slice(true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(3);expect(ok.order).toContain(receipt+' (rim_river_end)');
 const cold=slice(false);expect(cold.reachableRooms).toBeLessThan(3);expect(cold.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
test('start on island with no proof or abilities can return; no false completion',()=>{const back=slice(false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(3);expect(back.order.some(k=>k.startsWith(receipt))).toBe(false);},120000);
