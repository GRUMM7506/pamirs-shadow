import {expect,test} from 'vitest';
import {replayCoin} from '../src/world/coin-replay';
import {parseRoom} from '../src/world/room';
import {makeRuinsCoin} from '../src/world/expedition-ruins-coin';
import {RUINS_COIN_LAYOUT as L} from '../src/world/coin-route';
import type {Ability} from '../src/game/player';
test('actual checked measures, visible cargo, genuine cage carrier, timed jump and explicit read work without movement abilities',()=>{
 const d=makeRuinsCoin(true,true);
 expect(replayCoin(d,parseRoom(d).map,new Set<Ability>())).toBe(true);
 const noActor={...d,ents:d.ents?.filter(e=>e.type!=='ruinsCoinTrial')};expect(replayCoin(noActor,parseRoom(noActor).map,new Set<Ability>())).toBe(false);
 for(const [x,y,ch] of [[L.measures[1][0],L.measures[1][1]+1,'.'],[L.pickup[0],L.pickup[1]+1,'.'],[L.cageRest[0],L.cageRest[2],'#'],[L.cageTop[0],L.cageTop[2],'#'],[L.read[0],L.read[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayCoin(changed,parseRoom(changed).map,new Set<Ability>())).toBe(false);
 }
});
