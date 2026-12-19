import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import { textWidth, wrapText } from '../src/gfx/font';
import { rootsEcho } from '../src/story/expedition-roots';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { FANN_MAZE_ROOM as MAZE } from '../src/world/fann-maze';
import { FANN_ROOTS_ROOM as ROOTS, ROOTS_SECRET, rootsCheckpoint } from '../src/world/fann-roots';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

afterEach(() => setLang('ru'));

test.each(['ru','tg','en'] as const)('the journal never points at an unopened path, and the native echo fits the font (%s)', lang => {
  setLang(lang);
  const s = newSave();
  const built = [true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true] as const;
  const goal = (id: string, enabled = true) => expeditionThresholdGoal(s, id, ...built, enabled);
  expect(goal(ROOTS)?.room).toBe(NAMES_ROOM);
  s.flags[SOGD_PUBLIC] = 1;
  s.abilities.push('double');
  expect(goal(MAZE, false)?.room).not.toBe(ROOTS);
  expect(goal(MAZE)?.room).toBe(ROOTS);
  expect(goal(ROOTS)?.room).toBe(ROOTS);
  s.saveId = ROOTS;
  expect(goal(ROOTS)?.room).toBe(MAZE);
  for (const id of [ROOTS, MAZE]) expect(wrapText(goal(id)!.text,180).length).toBeLessThanOrEqual(4);
  for (const name of [rootsEcho[lang].maker, rootsEcho[lang].son]) expect(textWidth(name)).toBeLessThan(64);
  expect(rootsEcho[lang].echo).not.toMatch(/[“”’]/u);
});

test('only the real public reading exposes the new tea stop and the legacy cache still counts without map hints', async () => {
  expect(rootsCheckpoint({'sogd_edict:open':1,'sogd_cloth:open':1,'boss:dark':1})).toBe(NAMES_ROOM);
  expect(rootsCheckpoint({[SOGD_PUBLIC]:1})).toBe(ROOTS);
  vi.stubEnv('PAMIR_WORLD','expedition');
  vi.resetModules();
  try {
    const { roomInfos, travelStops } = await import('../src/ui/worldmap');
    const { secretsFound } = await import('../src/game/completion');
    expect(roomInfos().get(ROOTS)).toMatchObject({save:true,secrets:[ROOTS_SECRET],hintedSecrets:[]});
    expect(travelStops([ROOTS],{'boss:dark':1}).map(r=>r.id)).toEqual([]);
    expect(travelStops([ROOTS],{[SOGD_PUBLIC]:1}).map(r=>r.id)).toEqual([ROOTS]);
    const s = newSave();
    s.collected = [ROOTS_SECRET];
    expect(secretsFound(s)).toEqual([1,56]);
  } finally { vi.unstubAllEnvs();vi.resetModules(); }
});
