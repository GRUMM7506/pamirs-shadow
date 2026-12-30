import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {parseRoom} from '../src/world/room';
import {makeRimShiftEnd} from '../src/world/expedition-rim-shift-end';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {replayShiftEnd,replayShiftEndReturn} from '../src/world/shift-end-replay';
import {replayShiftRoad} from '../src/world/shift-road-replay';
import {shiftEndLinked,shiftEndTraversal,shiftEndCrossing,shiftEndPaid,shiftEndHasLantern,SHIFT_LANTERN_KEY,shiftEndArchive} from '../src/story/expedition-shift-end-route';
import {RIM_SHIFT_END_ROOM as end,RIM_SHIFT_END_RECEIPT as receipt} from '../src/world/shift-rim-end-route';
import {RIM_SHIFT_ROAD_ROOM as road,RIM_SHIFT_ROAD_RECEIPT as approach} from '../src/world/shift-rim-road-route';
import {newSave} from '../src/game/save';

test('actual no-kit native ordinary sword and two physical alternating rockfall tiers, exposed defeat and fresh claim',()=>{
 const d=makeRimShiftEnd(true);
 expect(replayShiftEnd(d,parseRoom(d).map)).toBe(true);
 const m=parseRoom(d).map;m.set(75,28,T.SOLID);expect(replayShiftEnd(d,m)).toBe(false);
 const no={...d,ents:d.ents?.filter(e=>e.type!=='rimShiftGul')};expect(replayShiftEnd(no,parseRoom(no).map)).toBe(false);
 const extra={...d,ents:[...(d.ents??[]),{type:'rimShiftGul',x:76,y:30}]};expect(replayShiftEnd(extra,parseRoom(extra).map)).toBe(false);
});
test('strict owned directional prior receipt and exact supplied pair, actual native return no kit',()=>{
 const r=makeRimShiftRoad(true,true),d=makeRimShiftEnd(true),s=newSave();
 expect(shiftEndLinked(d,r)).toBe(true);expect(shiftEndLinked(d,makeRimShiftRoad(true))).toBe(false);
 expect(shiftEndTraversal(r,d,s)).toBe(false);expect(shiftEndTraversal(d,r,s)).toBe(true);expect(replayShiftEndReturn(d,r)).toBe(true);
 for(const v of [0,2,-1,'1',true,NaN,Infinity]){s.flags[approach]=v as number;expect(shiftEndTraversal(r,d,s)).toBe(false);}
 s.flags[approach]=1;expect(shiftEndTraversal(r,d,s)).toBe(true);expect(shiftEndCrossing(r,d,s,'d',14,33)).toBe(true);expect(shiftEndCrossing(d,r,s,'u',44,-1)).toBe(true);expect(shiftEndCrossing(r,d,s,'u',14,33)).toBe(false);
});
test('previous authentic bridge still replays after exact four soft tiles only with explicit linked End, missing or malformed pair denied',()=>{
 const r=makeRimShiftRoad(true,true),d=makeRimShiftEnd(true),ab=new Set<'light'|'double'>(['light','double']);
 expect(replayShiftRoad(makeRimShiftRoad(true),parseRoom(makeRimShiftRoad(true)).map,ab)).toBe(true);
 expect(replayShiftRoad(r,parseRoom(r).map,ab,d)).toBe(true);
 expect(replayShiftRoad(r,parseRoom(r).map,ab)).toBe(false);
 const wrong={...d,x:d.x+1};expect(replayShiftRoad(r,parseRoom(r).map,ab,wrong)).toBe(false);
 const m=parseRoom(r).map;m.set(12,31,T.ONEWAY);expect(replayShiftRoad(r,m,ab,d)).toBe(false);
});
test('strict raw payoff and distinct actual lantern; independent rooted archive',()=>{
 const r=makeRimShiftRoad(true,true),d=makeRimShiftEnd(true),s=newSave();s.visited=[road,end];s.flags[approach]=1;
 expect(shiftEndArchive(s,d,r,true)).toBe(true);expect(shiftEndArchive(s,d,r,false)).toBe(false);
 s.collected=[SHIFT_LANTERN_KEY];expect(shiftEndHasLantern(s)).toBe(false);s.flags[receipt]=1;expect(shiftEndPaid(s)).toBe(true);expect(shiftEndHasLantern(s)).toBe(true);
 s.collected=[];expect(shiftEndHasLantern(s)).toBe(false);s.flags[receipt]=2;expect(shiftEndPaid(s)).toBe(false);
});
