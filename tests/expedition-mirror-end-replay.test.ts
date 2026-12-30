import {expect,test} from 'vitest';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeRimMirrorEnd} from '../src/world/expedition-rim-mirror-end';
import {replayMirrorEnd,replayMirrorEndReturn} from '../src/world/mirror-end-replay';
import {parseRoom} from '../src/world/room';
test('native actual turn and delayed own Double or no-kit free return',()=>{const e=makeRimMirrorEnd(true),r=makeRimMirrorRoad(true,true);expect(replayMirrorEnd(e,parseRoom(e).map,new Set(['double']))).toBe(true);expect(replayMirrorEndReturn(e,r)).toBe(true);expect(replayMirrorEnd(e,parseRoom(e).map,new Set())).toBe(false);});
