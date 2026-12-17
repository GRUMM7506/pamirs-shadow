import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import { EXPEDITION_QUESTS, questState } from '../src/game/quests';
import { cityRoute } from '../src/game/city-route';
import { setLang } from '../src/ui/i18n';
import { EXPEDITION } from '../src/world/expedition';

afterEach(() => {
  setLang('ru');
  vi.unstubAllEnvs();
  vi.resetModules();
});

test('expedition journal hides classic errands, including stale imported flags', async () => {
  vi.stubEnv('PAMIR_WORLD', 'expedition');
  vi.resetModules();
  const { questsForJournal, questsDone } = await import('../src/game/quests');
  const s = newSave();
  s.flags['q:letters'] = 1;
  s.flags['q:hunt'] = 2;
  expect(questsForJournal().map((q) => q.id)).toEqual(['expedition_price_of_light']);
  expect(questsDone(s)).toEqual([0, 1]);
});

test('classic journal keeps its original 21 errands', async () => {
  vi.stubEnv('PAMIR_WORLD', 'classic');
  vi.resetModules();
  const { questsForJournal, QUESTS, questsDone } = await import('../src/game/quests');
  expect(questsForJournal()).toBe(QUESTS);
  expect(questsDone(newSave())).toEqual([0, 21]);
});

test('master conversation continues to the Square, Depot and actual letter delivery', () => {
  const s = newSave();
  const q = EXPEDITION_QUESTS[0];
  s.flags.c_caller_met = 1;
  expect(questState(s, q)).toBe('active');
  expect(cityRoute(s).room).toBe('c_boss');
  s.flags['boss:serpent'] = 1;
  expect(cityRoute(s)).toMatchObject({ room: 'c_boss', step: 11 });
  s.flags.c_depot_gate = 1;
  expect(cityRoute(s).room).toBe('c_metro');
  s.visited.push('c_metro', 'c_depot');
  expect(cityRoute(s).room).toBe('c_depot');
  s.flags['qi:let_bobo'] = 1;
  expect(cityRoute(s).room).toBe('c_teahouse');
  expect(q.done(s)).toBe(false);
  s.flags['talk:q_let_bobo'] = 1;
  expect(questState(s, q)).toBe('done');
  expect(q.progress!(s)).toEqual([15, 15]);
});

test('localized goals target playable rooms and never mutate progress', () => {
  const s = newSave();
  s.flags.c_caller_met = 1;
  const before = structuredClone(s);
  const hints = new Set<string>();
  for (const lang of ['ru', 'tg', 'en'] as const) {
    setLang(lang);
    const goal = cityRoute(s);
    expect(EXPEDITION.some((r) => r.id === goal.room)).toBe(true);
    hints.add(EXPEDITION_QUESTS[0].hint(s));
  }
  expect(hints.size).toBe(3);
  expect(s).toEqual(before);
});
