import {expect,test} from 'vitest';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {RIM_ECHO_ROAD_LAYOUT as L,RIM_ECHO_ROAD_RECEIPT} from '../src/world/echo-rim-road-route';
import {UNDER_CUT_LAYOUT as C} from '../src/world/under-cut-route';
import {validateWorld} from '../src/world/validator';
const receipt='flag:'+RIM_ECHO_ROAD_RECEIPT;
function slice(light:boolean,hook:boolean,reverse=false){
 const cut=makeUnderCut(false,false,false,true),road=makeRimEchoRoad(true),d=reverse?road:cut,[x,y]=reverse?L.start:C.start;
 d.ents=d.ents!.filter(e=>e.type!=='start');d.ents.push({type:'start',x,y},{type:'save',x,y});
 if(!reverse){if(light)d.ents.push({type:'shrine',x,y,ability:'light'});if(hook)d.ents.push({type:'shrine',x,y,ability:'hook'});}
 return validateWorld([cut,road],{start:d.id,final:reverse?cut.id:road.id});
}
test('actual Echo crossing and native light+hook proof require both owned skills independently',()=>{
 const ok=slice(true,true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(2);expect(ok.order).toContain(receipt+' (rim_echo_road)');
 for(const cold of [slice(true,false),slice(false,true)]){expect(cold.reachableRooms).toBe(1);expect(cold.order.some(k=>k.startsWith(receipt))).toBe(false);}
},120000);
test('dry return without abilities reaches old Cut, never forges Echo receipt',()=>{
 const back=slice(false,false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(2);expect(back.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
