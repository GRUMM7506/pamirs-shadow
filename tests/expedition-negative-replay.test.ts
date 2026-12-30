import {expect,test} from 'vitest';
import {replayNegative} from '../src/world/negative-replay';
import {parseRoom} from '../src/world/room';
import {makeUnderNegative} from '../src/world/expedition-under-negative';
import {UNDER_NEGATIVE_LAYOUT as L} from '../src/world/negative-route';
import type {Ability} from '../src/game/player';
test('actual shutter, reverse drip, active collider physical traversal and fresh far read',()=>{
 const d=makeUnderNegative(true,true);
 expect(replayNegative(d,parseRoom(d).map,new Set<Ability>(['double']))).toBe(true);
 expect(replayNegative(d,parseRoom(d).map,new Set<Ability>())).toBe(false);
 const noActor={...d,ents:d.ents?.filter(e=>e.type!=='underNegativeTrial')};expect(replayNegative(noActor,parseRoom(noActor).map,new Set<Ability>(['double']))).toBe(false);
 for(const [x,y,ch] of [[L.control[0],L.control[1]+1,'.'],[L.square[0],L.square[1],'.'],[L.catch[0],L.catch[2],'.'],[L.gap[0],L.gap[2],'#'],[L.read[0],L.read[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayNegative(changed,parseRoom(changed).map,new Set<Ability>(['double']))).toBe(false);
 }
});
