import {expect,test} from 'vitest';
import {makeRimWindEnd} from '../src/world/expedition-rim-wind-end';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {replayWindEnd,replayWindEndEntrance,replayWindEndReturn,replayWindEndTeaToStart} from '../src/world/wind-end-replay';
import {windEndLinked,windEndTraversal,windEndPaid,windEndArchive,windEndSaveMounted} from '../src/story/expedition-wind-end-route';
import {RIM_WIND_END_RECEIPT as receipt} from '../src/world/wind-rim-end-route';
import {RIM_WIND_ROAD_RECEIPT as approach} from '../src/world/wind-rim-road-route';
import {parseRoom} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['hook']);
test('actual native final Hook and real supported landing, true physical slats, authentic native SavePoint rest in preview replay',()=>{
 const d=makeRimWindEnd(true);expect(replayWindEnd(d,parseRoom(d).map,kit)).toBe(true);expect(replayWindEnd(d,parseRoom(d).map,new Set())).toBe(false);
 const wrong={...d,ents:d.ents?.map(e=>e.type==='anchor'?{...e,x:e.x+1}:e)};expect(replayWindEnd(wrong,parseRoom(wrong).map,kit)).toBe(false);
 const blocked=parseRoom(d).map;blocked.set(41,18,T.EMPTY);expect(replayWindEnd(d,blocked,kit)).toBe(false);
 const extra={...d,ents:[...(d.ents??[]),{type:'save',x:51,y:23}]};expect(windEndSaveMounted(extra)).toBe(false);expect(replayWindEnd(extra,parseRoom(extra).map,kit)).toBe(false);
});
test('strict one-way raw approach, actual free no-kit reciprocal and ordinary dry upper escape before lowering',()=>{
 const r=makeRimWindRoad(true,true),d=makeRimWindEnd(true),s=newSave();expect(windEndLinked(d,r)).toBe(true);expect(windEndLinked(d,makeRimWindRoad(true))).toBe(false);
 for(const v of [0,2,true,'1',-1]){s.flags[approach]=v as number;expect(windEndTraversal(r,d,s)).toBe(false);expect(windEndTraversal(d,r,s)).toBe(true);}
 s.flags[approach]=1;expect(windEndTraversal(r,d,s)).toBe(true);expect(replayWindEndEntrance(r,d)).toBe(true);expect(replayWindEndReturn(d,r)).toBe(true);expect(replayWindEndTeaToStart(d,parseRoom(d).map)).toBe(true);
 s.visited=[r.id,d.id];expect(windEndArchive(s,d,r,true)).toBe(false);for(const v of [0,2,true,'1',-1]){s.flags[receipt]=v as number;expect(windEndPaid(s)).toBe(false);expect(windEndArchive(s,d,r,true)).toBe(false);}
 s.flags[receipt]=1;expect(windEndArchive(s,d,r,true)).toBe(true);expect(windEndArchive(s,d,r,false)).toBe(false);
});
