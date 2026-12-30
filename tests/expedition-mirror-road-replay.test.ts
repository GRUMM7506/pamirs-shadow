import {expect,test} from 'vitest';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeLakeChime} from '../src/world/expedition-lake-chime';
import {replayMirrorRoad,replayMirrorRoadReturn} from '../src/world/mirror-road-replay';
import {parseRoom} from '../src/world/room';
test('actual native reverse, pocket, true owned double and free return',()=>{
 const r=makeRimMirrorRoad(true);expect(replayMirrorRoad(r,parseRoom(r).map,new Set(['swim','double']))).toBe(true);expect(replayMirrorRoadReturn(r,makeLakeChime(true,true,true))).toBe(true);
});
