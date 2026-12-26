import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import { textWidth, wrapText } from '../src/gfx/font';
import { rootsEcho } from '../src/story/expedition-roots';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { FANN_MAZE_ROOM as MAZE } from '../src/world/fann-maze';
import { FANN_ROOTS_ROOM as ROOTS, ROOTS_SECRET, rootsCheckpoint } from '../src/world/fann-roots';
import { CAMP_LEDGE_PASSAGE_KEY, isAuthoredPamirCamp } from '../src/world/pamir-camp-route';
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
    // The authored map now contains more secret zones than the original Roots release.
    // Count all distinct secret identities (including concealed hints), plus the real
    // Camp–Ledge passage, which is not a local SecretZone.
    const infos = roomInfos();
    const keys = new Set([...infos.values()].flatMap(info => info.secrets));
    expect([...infos.values()].filter(info => isAuthoredPamirCamp(info.def))).toHaveLength(1);
    expect(keys.has(CAMP_LEDGE_PASSAGE_KEY)).toBe(false);
    keys.add(CAMP_LEDGE_PASSAGE_KEY);
    expect(keys.has(ROOTS_SECRET)).toBe(true);
    expect(keys.size).toBeGreaterThanOrEqual(67);
    const s = newSave();
    expect(secretsFound(s)).toEqual([0,keys.size]);
    s.collected = [ROOTS_SECRET];
    expect(secretsFound(s)).toEqual([1,keys.size]);
    s.collected.push(ROOTS_SECRET,'secret:obsolete-regression-fixture');
    expect(secretsFound(s)).toEqual([1,keys.size]);
    s.collected.push(CAMP_LEDGE_PASSAGE_KEY);
    expect(secretsFound(s)).toEqual([2,keys.size]);
    s.collected = [...keys];
    expect(secretsFound(s)).toEqual([keys.size,keys.size]);
  } finally { vi.unstubAllEnvs();vi.resetModules(); }
});


test('Classic still counts only its original 28 cache zones', async () => {
  vi.stubEnv('PAMIR_WORLD','classic');
  vi.resetModules();
  try {
    const { expedition, atlas } = await import('../src/world/expedition-mode');
    const { roomInfos } = await import('../src/ui/worldmap');
    const { secretsFound } = await import('../src/game/completion');
    expect([expedition,atlas]).toEqual([false,false]);
    expect([...roomInfos().values()].flatMap(info => info.secrets)).toHaveLength(28);
    expect(secretsFound(newSave())).toEqual([0,28]);
  } finally { vi.unstubAllEnvs();vi.resetModules(); }
});
