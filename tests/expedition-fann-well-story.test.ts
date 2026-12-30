import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import type { Play } from '../src/game/play';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { FANN_ASCENT_ROOM as ASCENT } from '../src/world/fann-ascent';
import { FANN_ECHO_ROOM as ECHO, FANN_ECHO_FLAG as PROOF } from '../src/world/fann-echo';
import { FANN_WELL_ROOM as WELL, FANN_WELL_MASK, hasFannPassage, wellCheckpoint } from '../src/world/fann-well';
import { FANN_ROOTS_ROOM as ROOTS } from '../src/world/fann-roots';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { wrapText } from '../src/gfx/font';

vi.mock('../src/ui/dialog',()=>({DialogModal:class {}}));
const mature=[true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true] as const;
afterEach(()=>{setLang('ru');vi.unstubAllEnvs();vi.resetModules();});

test('old Hall and Well addresses cannot manufacture passage proof or a collectible',()=>{
  const s=newSave(), fallback=()=>wellCheckpoint(s.flags,s.bosses);
  s.flags[PROOF]=-1;
  s.flags['boss:dark']=-1;
  s.flags.k_fann_drain_latch=1;
  s.visited.push(WELL,ECHO);
  expect(fallback()).toBe(NAMES_ROOM);
  s.flags[SOGD_PUBLIC]=1;
  expect(hasFannPassage(s.flags,s.bosses)).toBe(false);
  expect(fallback()).toBe(ASCENT);
  s.bosses.push('dark');
  expect(fallback()).toBe(WELL);
  expect(s.flags[PROOF]).toBe(-1);
  s.bosses=[];
  s.flags['boss:dark']=1;
  expect(fallback()).toBe(WELL);
  delete s.flags['boss:dark'];
  s.flags[PROOF]=1;
  expect(fallback()).toBe(WELL);
  expect(s.collected).toEqual([]);
});

test.each(['ru','tg','en'] as const)('journal guides the completed loop without promising a future path (%s)',lang=>{
  setLang(lang);
  const s=newSave();
  const goal=(id:string,well=true)=>expeditionThresholdGoal(s,id,...mature,well);
  s.flags[SOGD_PUBLIC]=1;
  expect(goal(ECHO)?.room).toBe(ECHO);
  expect(goal(WELL)?.room).toBe(ECHO);
  s.bosses.push('dark');
  expect(goal(ECHO)?.room).toBe(WELL);
  expect(goal(WELL)?.room).toBe(ASCENT);
  expect(goal(ASCENT)?.room).toBe(ROOTS);
  expect(goal(ECHO,false)?.room).toBe(ECHO);
  for(const id of [ECHO,WELL,ASCENT])expect(wrapText(goal(id)!.text,200).length).toBeLessThanOrEqual(5);
  expect(s.flags[PROOF]).toBeUndefined();
});

test.each([['expedition',true],['atlas',false],['classic',false]] as const)('legacy gate exception is local to authored Expedition (%s)',async(mode,open)=>{
  vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();
  const { gateOpen }=await import('../src/game/entities/mech');
  const save=newSave();
  const p={def:{id:WELL,w:3,h:3,footprint:FANN_WELL_MASK},save} as unknown as Play;
  save.bosses.push('dark');
  expect(gateOpen(p,PROOF)).toBe(open);
  expect(gateOpen(p,'k_fann_drain_latch')).toBe(false);
  expect(save.flags[PROOF]).toBeUndefined();
  save.bosses=[];
  save.flags[PROOF]=1;
  expect(gateOpen(p,PROOF)).toBe(true);
});
