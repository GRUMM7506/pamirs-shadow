import {expect,test} from 'vitest';
import {makeTugaiMoor} from '../src/world/expedition-tugai-moor';
import {makeRimRiverRoad} from '../src/world/expedition-rim-river-road';
import {RIM_RIVER_ROAD_LAYOUT as L,RIM_RIVER_ROAD_RECEIPT} from '../src/world/river-rim-road-route';
import {validateWorld} from '../src/world/validator';
const receipt='flag:'+RIM_RIVER_ROAD_RECEIPT;
function slice(swim:boolean,boar:boolean,reverse=false){
 const moor=makeTugaiMoor(false,false,true),road=makeRimRiverRoad(true),d=reverse?road:moor;
 const [x,y]=reverse?L.start:[55,44];d.ents!.push({type:'save',x,y});
 if(!reverse){if(swim)d.ents!.push({type:'shrine',x,y,ability:'swim'});if(boar)d.ents!.push({type:'lever',x,y,flag:'boss:boar'});}
 return validateWorld([moor,road],{start:d.id,final:reverse?moor.id:road.id});
}
test('linked real Swim and Boar allow river route without Double or fare, missing each denies it',()=>{
 const ok=slice(true,true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(2);expect(ok.order).toContain(receipt+' (rim_river_road)');
 for(const r of [slice(false,true),slice(true,false)]){expect(r.reachableRooms).toBeLessThan(2);expect(r.order.some(k=>k.startsWith(receipt))).toBe(false);}
},120000);
test('free no-kit reverse before result does not grant receipt',()=>{const back=slice(false,false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(2);expect(back.order.some(k=>k.startsWith(receipt))).toBe(false);},120000);
