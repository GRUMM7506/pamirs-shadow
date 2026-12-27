import {expect,test} from 'vitest';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {makeRimEchoEnd} from '../src/world/expedition-rim-echo-end';
import {replayEchoEndNegative,type EchoEndNegative} from '../src/world/echo-end-combat-replay';
import {parseRoom} from '../src/world/room';
const cases:EchoEndNegative[]=['stationary','contact','leave-left','fall-catch','second-no-hook'];
test.each(cases)('true native negative courier path %s without reward',scenario=>{
 const road=makeRimEchoRoad(true,true),end=makeRimEchoEnd(true);
 expect(replayEchoEndNegative(end,parseRoom(end).map,road,scenario)).toBe(true);
});
