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
  s.flags.p_observatory_shutter = 1; // old mechanism receipt alone is not Farhod's acceptance
  const journal = questsForJournal();
  expect(journal.map((q) => q.id)).toEqual([
    'expedition_price_of_light', 'expedition_house_four', 'expedition_first_bus',
    'expedition_day_flag', 'expedition_blue_float', 'expedition_last_boat', 'expedition_three_knocks',
    'market_measure', 'flooded_home', 'flood_record', 'mill_flour', 'observatory',
  ]);
  const mill = journal.find((q) => q.id === 'mill_flour')!;
  const observatory = journal.find((q) => q.id === 'observatory')!;
  expect(mill.known(s)).toBe(false);
  expect(observatory.known(s)).toBe(false);
  expect(questsDone(s)).toEqual([0, 12]);
  s.flags['q:mill_flour'] = 2;
  expect(questsDone(s)).toEqual([1, 12]);
  s.flags['q:observatory'] = 1;
  expect(questState(s, observatory)).toBe('active');
  expect(observatory.progress!(s)).toEqual([1, 2]);
  expect(questsDone(s)).toEqual([1, 12]);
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

test('Address circuit • the last switch completes the same story on either route', async () => {
  const { addressExchange, addressRoute } = await import('../src/story/lost-address');
  const { expeditionConversation, cityQuote } = await import('../src/story/expedition-dialogue');
  const q = EXPEDITION_QUESTS[1];
  const flags = ['c_rating_start', 'c_rating_report', 'c_rating_gate', 'c_rating_wheel', 'c_service_bridge_hatch', 'c_address_return'];
  for (const order of [flags, [flags[5], flags[0], flags[4], ...flags.slice(1, 4)]]) {
    const s = newSave();
    expect(questState(s, q)).toBe('unknown');
    s.flags['boss:serpent'] = 1;
    for (const [i, flag] of order.entries()) {
      expect(q.progress!(s)).toEqual([i, 6]);
      expect(questState(s, q)).toBe('active');
      expect(EXPEDITION.some(r => r.id === addressRoute(s).room)).toBe(true);
      s.flags[flag] = 1;
      const speech = addressExchange(flag, s)!;
      expect(speech.some(line => line.text.includes('Шестое'))).toBe(i === 5);
    }
    expect(questState(s, q)).toBe('done');
    expect(addressRoute(s).room).toBeNull();
    s.flags.c_house_lit = 1;
    for (const lang of ['ru', 'tg', 'en']) {
      const scene = expeditionConversation(s, 'rafik', lang)!;
      expect(scene.lines.length).toBe(3);
      expect(cityQuote(s, 'rafik', lang)).toBe('');
    }
    s.flags['talk:expedition:sixth'] = 1;
    expect(cityQuote(s, 'rafik', 'ru')).toContain('на лестнице');
  }
});

test.each([
  ['ru', /люк.*ленту у турникета/u, /постучи|стукни/u],
  ['tg', /дарича.*навори назди турникет/u, /тақ-тақ/u],
  ['en', /hatch.*tape at the turnstile/u, /knock/i],
] as const)('Night Yard radio leads to the real hatch: %s', async (lang, route, phantom) => {
  const { addressExchange, addressRoute } = await import('../src/story/lost-address');
  const { setLang: setFixtureLang } = await import('../src/ui/i18n');
  const s = newSave();
  s.flags.c_rating_start = 1;
  setFixtureLang(lang);
  const reply = addressExchange('c_rating_start', s)?.at(-1)?.text;
  expect(reply).toMatch(route);
  expect(reply).not.toMatch(phantom);
  expect(addressRoute(s).room).toBe('c_rating_scan');
});

test('First bus keeps an early print and waits for both stories', async () => {
  const { deskScene } = await import('../src/story/line-four');
  const { cityQuote, expeditionConversation } = await import('../src/story/expedition-dialogue');
  const s = newSave();
  const q = EXPEDITION_QUESTS[2];
  const f = s.flags;
  f['boss:serpent'] = f.c_manizha_printed = f.c_house_lit = 1;
  expect(questState(s, q)).toBe('unknown');
  expect(deskScene(f)).toBe('square');
  f['talk:q_let_bobo'] = 1;
  expect(questState(s, q)).toBe('active');
  expect(deskScene(f)).toBe('printed');
  f['talk:line4:walk'] = 1;
  expect(deskScene(f)).toBe('firstBus');
  expect(q.progress!(s)).toEqual([2, 4]);
  f['talk:line4:firstBus'] = 1;
  for (const lang of ['ru', 'en', 'tg']) {
    expect(cityQuote(s, 'seda', lang)).toBeTruthy();
    expect(expeditionConversation(s, 'bobo', lang)?.key).toBe('talk:expedition:fare');
  }
  f['talk:expedition:fare'] = 1;
  expect(questState(s, q)).toBe('done');
  expect(cityQuote(s, 'bobo', 'ru')).toContain('каёмке');
});

test('the last boat follows the line, west switch and beacon across saves', () => {
  const s = newSave();
  const quest = EXPEDITION_QUESTS.find(q=>q.id === 'expedition_last_boat')!;
  expect(questState(s,quest)).toBe('unknown');
  s.flags.v_float_line = 1;
  expect(questState(s,quest)).toBe('active');
  expect(quest.progress!(s)).toEqual([0,3]);
  s.visited.push('l_aqueduct');
  expect(quest.progress!(s)).toEqual([1,3]);
  s.flags.l_supply_live = 1;
  expect(quest.progress!(s)).toEqual([2,3]);
  s.flags.l_lantern_lit = 1;
  expect(questState(s,quest)).toBe('done');
  expect(quest.progress!(s)).toEqual([3,3]);
});
