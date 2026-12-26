import {expect,test} from 'vitest';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeRimMirrorCache} from '../src/world/expedition-rim-mirror-cache';
import {replayMirrorCache,replayMirrorCacheReturn} from '../src/world/mirror-cache-replay';
import {parseRoom} from '../src/world/room';
test('native opposed current, real head-clear refill, surface jump and dry read; no-kit free return',()=>{const c=makeRimMirrorCache(true),r=makeRimMirrorRoad(true,true,true);expect(replayMirrorCache(c,parseRoom(c).map,new Set(['swim','double']))).toBe(true);expect(replayMirrorCacheReturn(c,r)).toBe(true);expect(replayMirrorCache(c,parseRoom(c).map,new Set(['swim']))).toBe(false);});
