import { afterEach,expect,test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { FANN_ASCENT_ROOM } from '../src/world/fann-ascent';
import { FANN_DRAIN_LATCH, FANN_DRAIN_ROOM, drainCheckpoint } from '../src/world/fann-drain';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { FANN_WELL_ROOM } from '../src/world/fann-well';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

const built = [true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true] as const;
afterEach(()=>setLang('ru'));

test('old Drain checkpoint never grants passage evidence, Swim, or a latch',()=>{
  const s=newSave();
  const address=()=>drainCheckpoint(s.flags,s.bosses);
  s.flags[FANN_ECHO_FLAG]=-1;
  s.flags[FANN_DRAIN_LATCH]=1;
  s.visited=[FANN_DRAIN_ROOM];
  expect(address()).toBe(NAMES_ROOM);
  s.flags[SOGD_PUBLIC]=1;
  expect(address()).toBe(FANN_ASCENT_ROOM);
  s.bosses.push('dark');
  expect(address()).toBe(FANN_DRAIN_ROOM);
  expect(s.flags[FANN_ECHO_FLAG]).toBe(-1);
  s.bosses=[];
  s.flags[FANN_ECHO_FLAG]=1;
  expect(address()).toBe(FANN_DRAIN_ROOM);
  expect(s.flags[FANN_DRAIN_LATCH]).toBe(1);
  expect(s.abilities).toEqual([]);
  expect(s.collected).toEqual([]);
});

test.each(['ru','tg','en'] as const)('the Drain journal points back to a real exit, before and after Swim (%s)',lang=>{
  setLang(lang);
  const s=newSave();
  s.flags[SOGD_PUBLIC]=1;
  s.flags[FANN_ECHO_FLAG]=1;
  const goal=(builtDrain=true)=>expeditionThresholdGoal(s,FANN_DRAIN_ROOM,...built,builtDrain);
  const dry=goal();
  expect(dry?.room).toBe(FANN_WELL_ROOM);
  s.abilities.push('swim');
  const wet=goal();
  expect(wet?.room).toBe(FANN_WELL_ROOM);
  expect(wet?.text).not.toBe(dry?.text);
  expect(goal(false)).not.toMatchObject({room:FANN_WELL_ROOM});
  for(const text of [dry!.text,wet!.text])expect(wrapText(text,204).length).toBeLessThanOrEqual(5);
});

test.each(['ru','tg','en'] as const)('the Siphon journal follows the opened hatch but not a missing gift (%s)',lang=>{
  setLang(lang);
  const s=newSave();
  s.flags[SOGD_PUBLIC]=1;
  s.flags[FANN_ECHO_FLAG]=1;
  s.abilities.push('swim','double');
  const goal=(room:string)=>expeditionThresholdGoal(s,room,...built,true,true);
  expect(goal(FANN_DRAIN_ROOM)?.room).toBe(FANN_WELL_ROOM);
  s.bosses.push('dark');
  expect(goal(FANN_WELL_ROOM)?.room).toBe(FANN_DRAIN_ROOM);
  expect(goal(FANN_DRAIN_ROOM)?.room).toBe('k_siphon');
  expect(goal('k_siphon')?.room).toBe(FANN_DRAIN_ROOM);
  for(const id of [FANN_WELL_ROOM,FANN_DRAIN_ROOM,'k_siphon']) expect(wrapText(goal(id)!.text,204).length).toBeLessThanOrEqual(5);
  s.abilities=s.abilities.filter(ability=>ability!=='double');
  expect(goal(FANN_DRAIN_ROOM)?.room).toBe(FANN_WELL_ROOM);
});

test.each(['ru','tg','en'] as const)('Bellows wayfinding keeps both the live passage and retreat readable (%s)',lang=>{
  setLang(lang);
  const s=newSave();
  s.flags[SOGD_PUBLIC]=1;
  s.bosses.push('dark');
  s.abilities.push('swim','double','pogo');
  const goal=(room:string)=>expeditionThresholdGoal(s,room,...built,true,true,true);
  expect(goal('k_siphon')?.room).toBe('k_bellows');
  expect(goal('k_bellows')?.room).toBe('k_siphon');
  for(const id of ['k_siphon','k_bellows']) expect(wrapText(goal(id)!.text,204).length).toBeLessThanOrEqual(5);
  s.visited.push('k_bellows');
  expect(goal('k_siphon')?.room).toBe(FANN_DRAIN_ROOM);
});
