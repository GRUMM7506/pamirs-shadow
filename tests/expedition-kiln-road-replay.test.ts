import {expect,test} from 'vitest';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeKiln} from '../src/world/expedition-kiln';
import {replayKilnRoad,replayKilnRoadReturn} from '../src/world/kiln-road-replay';
import {parseRoom} from '../src/world/room';
test('actual native two true soot vent drafts, ordinary leap and supported receipt, no-kit free return',()=>{const r=makeRimKilnRoad(true),k=makeKiln(true,true);expect(replayKilnRoad(r,parseRoom(r).map,new Set(['light']))).toBe(true);expect(replayKilnRoadReturn(r,k)).toBe(true);expect(replayKilnRoad(r,parseRoom(r).map,new Set())).toBe(false);});
