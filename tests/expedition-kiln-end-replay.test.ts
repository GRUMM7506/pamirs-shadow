import {expect,test} from 'vitest';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeRimKilnEnd} from '../src/world/expedition-rim-kiln-end';
import {replayKilnEnd,replayKilnEndReturn} from '../src/world/kiln-end-replay';
import {parseRoom} from '../src/world/room';
test('actual native simultaneous base150 reflected light, open physical niche and free dry return',()=>{const e=makeRimKilnEnd(true),r=makeRimKilnRoad(true,true);expect(replayKilnEnd(e,parseRoom(e).map,new Set(['light']))).toBe(true);expect(replayKilnEndReturn(e,r)).toBe(true);expect(replayKilnEnd(e,parseRoom(e).map,new Set())).toBe(false);});
