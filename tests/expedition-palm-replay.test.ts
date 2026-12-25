import {expect,test} from 'vitest';
import {replayPalm} from '../src/world/palm-replay';
import {parseRoom} from '../src/world/room';
import {makeRuinsPalm} from '../src/world/expedition-ruins-palm';
import {RUINS_PALM_LAYOUT as L} from '../src/world/palm-route';
import type {Ability} from '../src/game/player';
test('actual fixed lamp shadow and fresh aligned Up; no fake key or absent ownership',()=>{
 const d=makeRuinsPalm(true,true);
 expect(replayPalm(d,parseRoom(d).map,new Set<Ability>(['light']))).toBe(true);
 expect(replayPalm(d,parseRoom(d).map,new Set<Ability>())).toBe(false);
 const noActor={...d,ents:d.ents?.filter(e=>e.type!=='ruinsPalmTrial')};expect(replayPalm(noActor,parseRoom(noActor).map,new Set<Ability>(['light']))).toBe(false);
 for(const [x,y,ch] of [[L.baffle[0],L.baffle[1],'.'],[L.control[0],L.control[1]+1,'.'],[24,9,'#'],[L.stance[0],L.stance[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayPalm(changed,parseRoom(changed).map,new Set<Ability>(['light']))).toBe(false);
 }
});
