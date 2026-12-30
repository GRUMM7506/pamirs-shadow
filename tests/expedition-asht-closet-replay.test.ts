import {expect,test} from 'vitest';
import {replayCloset} from '../src/world/asht-closet-replay';
import {parseRoom} from '../src/world/room';
import {ASHT_CLOSET_LAYOUT as L} from '../src/world/asht-closet-route';
import {makeAshtCloset} from '../src/world/expedition-asht-closet';
import type {Ability} from '../src/game/player';
test('actual bounded native Charog, submerged bubble, dry chest replay; no fake key',()=>{
 const d=makeAshtCloset(true,true);
 expect(replayCloset(d,parseRoom(d).map,new Set<Ability>(['light','swim']))).toBe(true);
 for(const kit of [['light'],['swim'],[]] as Ability[][])expect(replayCloset(d,parseRoom(d).map,new Set(kit))).toBe(false);
 const bad={...d,ents:d.ents?.filter(e=>e.type!=='ashtClosetTrial')};
 expect(replayCloset(bad,parseRoom(bad).map,new Set<Ability>(['light','swim']))).toBe(false);
 for(const [x,y,ch] of [[L.hinge[0],L.hinge[1]+1,'.'],[L.bubble[0],L.bubble[1],'.'],[L.bell[0],L.bell[1],'#'],[L.chest[0],L.chest[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayCloset(changed,parseRoom(changed).map,new Set<Ability>(['light','swim']))).toBe(false);
 }
});
