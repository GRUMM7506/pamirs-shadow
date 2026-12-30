import {expect,test} from 'vitest';
import {replayWhisper} from '../src/world/whisper-replay';
import {parseRoom} from '../src/world/room';
import {makeTugaiWhisper} from '../src/world/expedition-tugai-whisper';
import {TUGAI_WHISPER_LAYOUT as L} from '../src/world/whisper-route';
import type {Ability} from '../src/game/player';
test('actual neutral root dwell, far dive under real partition, true emergence, and fresh fence interaction',()=>{
 const d=makeTugaiWhisper(true,true,true);
 expect(replayWhisper(d,parseRoom(d).map,new Set<Ability>(['swim','double']))).toBe(true);
 for(const kit of [['swim'],['double'],[]] as Ability[][])expect(replayWhisper(d,parseRoom(d).map,new Set(kit))).toBe(false);
 const noActor={...d,ents:d.ents?.filter(e=>e.type!=='tugaiWhisperTrial')};expect(replayWhisper(noActor,parseRoom(noActor).map,new Set<Ability>(['swim','double']))).toBe(false);
 for(const [x,y,ch] of [[L.root[0],L.root[1]+1,'.'],[L.partition[0],L.partition[1],'.'],[L.water[0],L.water[1],'.'],[L.water[0],L.water[3]+1,'.'],[L.fence[0],L.fence[1]+1,'.']] as const){
  const changed={...d,rows:[...d.rows]};changed.rows[y]=changed.rows[y]!.slice(0,x)+ch+changed.rows[y]!.slice(x+1);
  expect(replayWhisper(changed,parseRoom(changed).map,new Set<Ability>(['swim','double']))).toBe(false);
 }
});
