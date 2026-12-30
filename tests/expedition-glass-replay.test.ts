import {expect,test} from 'vitest';
import {replayGlass} from '../src/world/glass-replay';
import {parseRoom} from '../src/world/room';
import {makeFannGlass} from '../src/world/expedition-fann-glass';
import {FANN_GLASS_LAYOUT as L} from '../src/world/glass-route';
import type {Ability} from '../src/game/player';
test('actual underwater dive, true surface leap, fully clear lip and genuine consumed Double before local read',()=>{
 const d=makeFannGlass(true,true);
 expect(replayGlass(d,parseRoom(d).map,new Set<Ability>(['swim','double']))).toBe(true);
 for(const kit of [['swim'],['double'],[]] as Ability[][])expect(replayGlass(d,parseRoom(d).map,new Set(kit))).toBe(false);
 const noActor={...d,ents:d.ents?.filter(e=>e.type!=='fannGlassTrial')};expect(replayGlass(noActor,parseRoom(noActor).map,new Set<Ability>(['swim','double']))).toBe(false);
 for(const [x,y,ch] of [[L.control[0],L.control[1]+1,'.'],[L.lip[0],L.lip[2],'.'],[L.poolWater[0],L.poolWater[1],'.'],[L.ledge[0],L.ledge[2],'.'],[L.read[0],L.read[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayGlass(changed,parseRoom(changed).map,new Set<Ability>(['swim','double']))).toBe(false);
 }
});
