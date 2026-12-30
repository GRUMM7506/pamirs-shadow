import {expect,test} from 'vitest';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {makeRimEchoEnd} from '../src/world/expedition-rim-echo-end';
import {RIM_ECHO_ROAD_LAYOUT as R,RIM_ECHO_ROAD_RECEIPT} from '../src/world/echo-rim-road-route';
import {RIM_ECHO_END_LAYOUT as E,RIM_ECHO_END_RECEIPT} from '../src/world/echo-rim-end-route';
import {validateWorld} from '../src/world/validator';
const payoff='flag:'+RIM_ECHO_END_RECEIPT;
function slice(approach:boolean,hook:boolean,reverse=false){
 const cut=makeUnderCut(false,false,false,true),road=makeRimEchoRoad(true,true),end=makeRimEchoEnd(true),d=reverse?end:road,[x,y]=reverse?E.start:R.read;
 // Isolated graph fixture only: a lever supplies an already-earned prerequisite;
 // native entry/combat/reward separately replayed with actual Player/Input.
 d.ents=d.ents!.filter(e=>e.type!=='start');d.ents.push({type:'start',x,y},{type:'save',x,y});
 if(!reverse){if(approach)d.ents.push({type:'lever',x,y,flag:RIM_ECHO_ROAD_RECEIPT});if(hook)d.ents.push({type:'shrine',x,y,ability:'hook'});}
 return validateWorld([cut,road,end],{start:d.id,final:reverse?cut.id:end.id});
}
test('directed Echo End admits a genuine prior receipt, but actual combat payoff requires Hook',()=>{
 const ok=slice(true,true);expect(ok.reachableRooms,JSON.stringify(ok.errors)).toBe(3);expect(ok.order).toContain(payoff+' (rim_echo_end)');
 const noHook=slice(true,false);expect(noHook.reachableRooms).toBe(3);expect(noHook.order.some(k=>k.startsWith(payoff))).toBe(false);
 const noReceipt=slice(false,true);expect(noReceipt.reachableRooms).toBeLessThan(3);expect(noReceipt.order.some(k=>k.startsWith(payoff))).toBe(false);
},120000);
test('Echo End free no-kit return reaches earlier Cut without minting payoff',()=>{
 const back=slice(false,false,true);expect(back.reachableRooms,JSON.stringify(back.errors)).toBe(3);expect(back.order.some(k=>k.startsWith(payoff))).toBe(false);
},120000);
