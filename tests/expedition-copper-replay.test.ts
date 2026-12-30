import {expect,test} from 'vitest';
import {replayCopper} from '../src/world/copper-replay';
import {parseRoom} from '../src/world/room';
import {makePamirCopper} from '../src/world/expedition-pamir-copper';
import {PAMIR_COPPER_LAYOUT as L} from '../src/world/copper-route';
import type {Ability} from '../src/game/player';
test('actual owned Hook and native signed reverse gust, exact native pop and real hard landing before fresh read',()=>{
 const d=makePamirCopper(true,true);
 expect(replayCopper(d,parseRoom(d).map,new Set<Ability>(['hook']))).toBe(true);
 expect(replayCopper(d,parseRoom(d).map,new Set<Ability>())).toBe(false);
 for(const kind of ['pamirCopperTrial','anchor']){const removed={...d,ents:d.ents?.filter(e=>e.type!==kind)};expect(replayCopper(removed,parseRoom(removed).map,new Set<Ability>(['hook']))).toBe(false);}
 const moved={...d,ents:d.ents?.map(e=>e.type==='anchor'?{...e,x:e.x+1}:e)};expect(replayCopper(moved,parseRoom(moved).map,new Set<Ability>(['hook']))).toBe(false);
 for(const [x,y,ch] of [[L.control[0],L.control[1]+1,'.'],[L.catch[0],L.catch[2],'.'],[L.read[0],L.read[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayCopper(changed,parseRoom(changed).map,new Set<Ability>(['hook']))).toBe(false);
 }
});
