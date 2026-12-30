/**
 * Expedition 4.0 — narrative contracts. See docs/NARRATIVE_CAUSALITY_AUDIT.md.
 * NC-* are ordinary assertions expected to fail on fff51f2. No inverted
 * assertions, snapshots of broken behaviour or exceptions swallowed as XFAIL.
 * "control" cases must stay green. The test config opts into this file.
 */
import { AuthoredHisorThroneKeeper } from '../src/game/entities/authored-hisor-throne-finale';
import { EchoDial, ECHO_FLAG } from '../src/game/entities/echo-dial';
import { Lamb } from '../src/game/entities/flock';
import { echoWords } from '../src/story/expedition-echo';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { AFTERWATCH, afterwatchGoal, canSeeAfterwatch } from '../src/game/afterwatch';
import { cityRoute } from '../src/game/city-route';
import { HisorAfterwatch } from '../src/game/entities/hisor-afterwatch';
import { HisorLedger } from '../src/game/entities/hisor-ledger';
import { applyGift, Npc, pickTalk } from '../src/game/entities/npcs';
import type { Game } from '../src/game/game';
import {
  canChooseHisorThroneEnding,
  hisorThroneDawn,
  hisorThroneEpilogue,
  hisorThroneExplanation,
  hisorThroneOptions,
  HISOR_THRONE_COPY,
  HISOR_THRONE_HATCH,
  HISOR_THRONE_READY,
} from '../src/game/hisor-throne-ending';
import { FRESCO_IDS, LAMB_IDS, npcPlace, rafikRoom, SONG } from '../src/game/lore';
import { Play } from '../src/game/play';
import { PRICE_ENDINGS, type PriceEnding } from '../src/game/price-ending';
import { questsForJournal, questState } from '../src/game/quests';
import { deserialize, HISOR_GUARDIANS, newSave, serialize, type SaveData } from '../src/game/save';
import type { Lang } from '../src/game/settings';
import { ASHT_BROTHER_ANSWERED, ASHT_BROTHER_INVITED } from '../src/story/expedition-asht-fold';
import { cityQuote } from '../src/story/expedition-dialogue';
import {
  deliveredEnvelopeCount,
  letterPossession,
  letterReceipt,
  RAFIK_ENVELOPE_IDS,
} from '../src/story/expedition-rafik-letters';
import { FIFTH, FIFTH_TALK, fifthStage } from '../src/story/expedition-rating';
import { underStageWon } from '../src/story/expedition-under-stage';
import { waterlineStage } from '../src/story/expedition-waterline';
import { deskScene, lineFour } from '../src/story/line-four';
import { addressRoute, firstBusRoute } from '../src/story/lost-address';
import { floatGoal, nasibaCall } from '../src/story/varzob';
import { DialogModal } from '../src/ui/dialog';
import { setLang } from '../src/ui/i18n';
import { whereNext } from '../src/ui/wherenext';
import { ASHT_WATER } from '../src/world/asht-water';
import { EXPEDITION } from '../src/world/expedition';
import { HISOR_GATE_LAYOUT } from '../src/world/expedition-hisor-gate';
import { HISOR_OPEN_LEDGER_LAYOUT } from '../src/world/expedition-hisor-ledger';
import { HISOR_THRONE_LAYOUT, HISOR_THRONE_PROOF } from '../src/world/expedition-hisor-throne';
import { UPPER_PIER_NET } from '../src/world/expedition-upper-pier';
import { hisorShadowWon } from '../src/world/hisor-throne-combat';
import { namesMissing, SOGD_NAMES } from '../src/world/sogd-names';
import { SURVEY } from '../src/world/tugai-survey';
import { surveyForkCanMark, SURVEY_FORK_OBSERVATIONS } from '../src/world/tugai-survey-fork-route';
import { getRoom } from '../src/world/world';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn(), checkAchievements: vi.fn() }));
// Static sprite initializers need a drawing surface. Do not stub story selectors,
// world data, movement of NPCs, dialogue completion, reward or save codecs.
vi.hoisted(() => {
  const canvas: unknown = new Proxy(function () {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : canvas),
    set: () => true,
    apply: () => canvas,
    construct: () => canvas as object,
  });
  vi.stubGlobal('OffscreenCanvas', canvas);
  vi.stubGlobal('document', canvas);
  vi.stubGlobal(
    'ImageData',
    class {
      readonly data: Uint8ClampedArray;
      constructor(
        readonly width: number,
        readonly height: number,
      ) {
        this.data = new Uint8ClampedArray(width * height * 4);
      }
    },
  );
});

const languages = ['ru', 'tg', 'en'] as const;
const journal = (id: string) => questsForJournal().find((q) => q.id === id)!;
const flag = (s: SaveData, ...keys: string[]) => {
  for (const key of keys) s.flags[key] = 1;
};
function won(s: SaveData, ...ids: string[]) {
  for (const id of ids) {
    if (!s.bosses.includes(id)) s.bosses.push(id);
    flag(s, 'boss:' + id);
  }
}
function city() {
  const s = newSave();
  s.abilities.push('dash');
  won(s, 'serpent');
  flag(
    s,
    'market_awning',
    'c_dispatch_dash',
    'c_dispatch_signal',
    'c_dispatch_called',
    'c_dispatch_done',
    'c_caller_shutter',
    'c_caller_met',
    'c_depot_gate',
    'qi:let_bobo',
    'talk:q_let_bobo',
  );
  return s;
}
function address(s: SaveData) {
  flag(
    s,
    'c_rating_start',
    'c_rating_report',
    'c_rating_gate',
    'c_rating_wheel',
    'c_service_bridge_hatch',
    'c_address_return',
    'c_house_lit',
  );
}
function six() {
  const s = city();
  address(s);
  s.abilities.push('pogo', 'wall', 'swim', 'light', 'double', 'hook');
  won(s, ...HISOR_GUARDIANS);
  flag(
    s,
    'c_manizha_printed',
    'talk:line4:walk',
    'talk:line4:firstBus',
    'v_road_done',
    'p_return_report_sent',
  );
  return s;
}
function throne(end?: PriceEnding) {
  const s = six();
  won(s, 'shadow');
  flag(
    s,
    ...HISOR_THRONE_PROOF,
    'hisor_trace_read',
    'h_ledger_order_read',
    'h_ledger_receipt_read',
    HISOR_THRONE_READY,
  );
  if (end) {
    s.ending = end;
    flag(s, 'ending:' + end, 'hisor_finale_chosen');
    if (end === 'dawn') {
      flag(s, ...SONG.map((l) => 'song:' + l.id));
      s.frescoes = [...FRESCO_IDS];
    }
  }
  return s;
}
function restored(s: SaveData) {
  return deserialize(serialize(s));
}
function view(s: SaveData, room: string, lang: Lang) {
  const def = getRoom(room);
  if (!def) throw new Error('Missing Expedition room ' + room);
  return { save: s, def, game: { settings: { lang } } } as Play;
}
const say = (s: SaveData, room: string, id: string, lang: Lang) => pickTalk(view(s, room, lang), id);
const words = (t: ReturnType<typeof pickTalk>) => t.lines.map(([, text]) => text).join(' ');

// Actor-level checks start on the specified landing. Slot -1 never writes to disk.
function visit(s: SaveData, room: string, lang: Lang, x: number, floor: number) {
  const game = {
    input: new Input(),
    settings: { shake: false, vibrate: false, lang },
    fadeTo: vi.fn(),
    setScene: vi.fn(),
  } as unknown as Game;
  const p = new Play(game, s, -1);
  Object.assign(p, { weather: () => {}, prepareSeamCamera: () => {}, hintOnce: () => {} });
  p.loadRoom(room, { x: x * TILE - p.player.body.w / 2, y: floor * TILE - p.player.body.h });
  expect(p.def.id).toBe(room);
  return p;
}
const actors = (p: Play, id: string) => p.ents.filter((e): e is Npc => e instanceof Npc && e.id === id);
async function read(p: Play, id: string) {
  const list = actors(p, id);
  expect(list).toHaveLength(1);
  const npc = list[0]!;
  expect(npc.near(p)).toBe(true);
  npc.talk(p);
  await vi.waitFor(() => expect(p.modal).toBeInstanceOf(DialogModal), { interval: 5 });
  return finishDialogue(p);
}
function finishDialogue(p: Play) {
  expect(p.modal).toBeInstanceOf(DialogModal);
  const dialog = p.modal as DialogModal;
  for (let frame = 0; frame < dialog.script.length * 24 && !dialog.done; frame++) {
    p.input.feed(frame % 2 ? mask('confirm') : 0);
    dialog.update(p);
  }
  expect(dialog.done).toBe(true);
  p.modal = null;
  p.input.feed(0);
  return dialog.script.map((l) => l.text).join(' ');
}

it('control · each of the eight letters has exactly one source, including the restored Sogdian envelope', () => {
  const placed = EXPEDITION.flatMap((r) => r.ents ?? []).filter(
    (e) => e.type === 'qitem' && String(e.id).startsWith('let_'),
  );
  expect(placed.map((e) => e.id).sort()).toEqual(RAFIK_ENVELOPE_IDS.map((id) => 'let_' + id).sort());
});

describe.each(languages)('Expedition %s', (lang) => {
  beforeEach(() => setLang(lang));
  afterEach(() => setLang('ru'));

  it('control · the native journal includes the 21 audited chains exactly once with usable titles', () => {
    const entries = questsForJournal();
    for (const id of [
      'expedition_price_of_light',
      'expedition_house_four',
      'expedition_first_bus',
      'expedition_day_flag',
      'expedition_blue_float',
      'expedition_last_boat',
      'expedition_three_knocks',
      'market_measure',
      'flooded_home',
      'flood_record',
      'mill_flour',
      'rafik_rating',
      'stone',
      'line',
      'fann_trail',
      'boot',
      'yarn',
      'observatory',
      'tugai_survey',
      'lambs',
      'asht_water',
    ]) {
      const matches = entries.filter((q) => q.id === id);
      expect(matches, id).toHaveLength(1);
      expect(matches[0]!.name.trim().length, id).toBeGreaterThan(0);
    }
  });

  it('control · a Depot delivery before the call cannot reveal the name or bypass the shutter', () => {
    const s = newSave();
    flag(s, 'qi:let_bobo', 'talk:q_let_bobo');
    expect(cityRoute(s).room).not.toBeNull();
    for (const key of ['', 'c_dispatch_called', 'c_dispatch_done', 'c_caller_met']) {
      if (key) flag(s, key);
      expect(
        lineFour(deskScene(s.flags), lang)
          .map((l) => l.text)
          .join(' '),
      ).not.toMatch(/Маниж|Manizha/i);
    }
    won(s, 'serpent');
    expect(lineFour(deskScene(s.flags), lang).some((l) => /Маниж|Manizha/i.test(l.text))).toBe(true);
    expect(nasibaCall(s, lang)[0]?.text).toMatch(/Маниж|Manizha/i);
  });

  it('control · six house stops and the signed time correction require separate evidence', () => {
    const s = city();
    expect(fifthStage(s)).toBe('busy');
    address(s);
    expect(addressRoute(s).room).toBeNull();
    expect(fifthStage(s)).toBe('offer');
    flag(s, FIFTH.quest, FIFTH.wheel);
    expect(fifthStage(s)).toBe('active');
    flag(s, FIFTH.tape);
    expect(fifthStage(restored(s))).toBe('return');
    expect(deliveredEnvelopeCount(s)).toBe(1);
  });

  it('control · possession is not a delivery and an eight-letter report pays just once', async () => {
    const s = six();
    flag(s, 'talk:r5', 'talk:r6', 'q:letters', ...RAFIK_ENVELOPE_IDS.map(letterPossession));
    expect(deliveredEnvelopeCount(s)).toBe(1);
    for (const id of RAFIK_ENVELOPE_IDS) flag(s, letterReceipt(id));
    const p = visit(restored(s), 'h_gate', lang, 27.5, 15);
    const hp = p.save.maxHp;
    expect(pickTalk(p, 'rafik').key).toBe('talk:q_letters_done');
    await read(p, 'rafik');
    expect(p.save.flags['q:letters']).toBe(2);
    expect(p.save.maxHp).toBe(hp + 1);
    expect(say(restored(p.save), 'h_gate', 'rafik', lang).gift?.heart).toBeFalsy();
  });

  it('control · the flock reward requires all five different lambs and cannot repeat', () => {
    const s = newSave();
    s.visited.push('a_camp');
    flag(s, 'talk:u1', ...LAMB_IDS.slice(0, -1).map((id) => 'lamb:' + id));
    expect(say(s, 'a_camp', 'umed', lang).gift?.heart).toBeFalsy();
    flag(s, 'lamb:fold');
    expect(say(s, 'a_camp', 'umed', lang).gift).toMatchObject({ heart: true, flag: 'lambs:reward' });
    flag(s, 'lambs:reward');
    expect(say(restored(s), 'a_camp', 'umed', lang).gift?.heart).toBeFalsy();
    expect(questState(s, journal('lambs'))).toBe('done');
  });

  it('NC-01 · late offer must not send the courier back for the delivered Depot envelope', async () => {
    const s = city();
    expect(rafikRoom(s)).toBe('v_camp');
    const p = visit(s, 'v_camp', lang, 12.5, 30);
    await read(p, 'rafik');
    expect(deliveredEnvelopeCount(s)).toBe(1);
    const offer = await read(p, 'rafik');
    expect(s.flags['q:letters']).toBe(1);
    expect(offer).not.toMatch(/загляни в почтовые ящики|қуттиҳои почтаро|check the mailboxes/i);
  });

  it('NC-02 · the accepted eight-envelope errand remains trackable separately from the house', async () => {
    const s = newSave();
    const p = visit(s, 'c_bazaar', lang, 8.5, 11);
    await read(p, 'rafik');
    await read(p, 'rafik');
    expect(s.flags['q:letters']).toBe(1);
    const q = journal('letters');
    expect(q, 'quest note exists but no journal entry').toBeDefined();
    expect(questState(restored(s), q)).toBe('active');
    flag(s, letterReceipt('bobo'));
    expect(q.progress?.(s)).toEqual([1, 8]);
    s.flags['q:letters'] = 2;
    expect(questState(s, q)).toBe('done');
  });

  it('NC-03 · a first encounter on the lake must introduce the lost parcel before the courier asks about it', () => {
    const s = city();
    won(s, 'dev');
    expect(rafikRoom(s)).toBe('l_shore');
    const t = say(s, 'l_shore', 'rafik', lang);
    const parcel = t.lines.find(([, text]) => /посылк|баста|марсула|parcel|package/i.test(text));
    expect(t.lines.length).toBeGreaterThan(0);
    if (parcel) expect(parcel[0], 'no previous parcel conversation: ' + words(t)).toBe('rafik');
  });

  it('NC-18 · the signed rating must have an audible follow-up at an actual Rafik location', async () => {
    const s = city();
    address(s);
    flag(s, FIFTH.wheel, FIFTH.tape, 'talk:expedition:delivered', 'q:letters', 'talk:q_letters');
    s.flags[FIFTH.quest] = 2;
    expect(fifthStage(s)).toBe('done');
    const bazaar = visit(restored(s), 'c_bazaar', lang, 8.5, 11);
    const p = actors(bazaar, 'rafik').length ? bazaar : visit(bazaar.save, 'v_camp', lang, 12.5, 30);
    expect(actors(p, 'rafik')).toHaveLength(1);
    const before = p.save.coins;
    for (let i = 0; i < 6 && !p.save.flags[FIFTH_TALK]; i++) {
      const next = pickTalk(p, 'rafik');
      if (!next.key) break;
      await read(p, 'rafik');
    }
    expect(p.save.flags[FIFTH_TALK], p.def.id).toBe(1);
    expect(p.save.coins).toBe(before);
  });

  it('NC-04 · First Bus must still have a reachable last conversation after the sixth guardian', async () => {
    const s = restored(six());
    expect(questState(s, journal('expedition_first_bus'))).toBe('active');
    const destination = firstBusRoute(s).room!;
    const [x, y] = destination === 'h_gate' ? [9.5, 15] : [25.5, 13];
    const here = visit(s, destination, lang, x, y);
    const actual = npcPlace(s, 'bobo')?.room ?? 'c_teahouse';
    expect(actors(here, 'bobo'), 'journal → ' + destination + ', Safar → ' + actual).toHaveLength(1);
    // The gate song may legitimately precede a catch-up conversation.
    for (let i = 0; i < 5 && !s.flags['talk:expedition:fare']; i++) await read(here, 'bobo');
    expect(firstBusRoute(restored(s)).room).toBeNull();
  });

  it('control · before the relocation the same exchange can still follow the confession', () => {
    const s = six();
    s.bosses.pop();
    delete s.flags['boss:leopard'];
    flag(s, 'song:water');
    expect(npcPlace(s, 'bobo')).toBeNull();
    expect(say(s, 'c_teahouse', 'bobo', lang).key).toBe('talk:b_past');
    flag(s, 'talk:b_past');
    expect(say(s, 'c_teahouse', 'bobo', lang).key).toBe('talk:expedition:fare');
    flag(s, 'talk:expedition:fare');
    expect(firstBusRoute(s).room).toBeNull();
    expect(say(s, 'c_teahouse', 'bobo', lang).gift).toBeUndefined();
  });

  it('NC-05 · a floating-line hand-in must follow Hamid to the pier', async () => {
    const s = city();
    s.abilities.push('pogo', 'wall', 'swim');
    flag(
      s,
      'v_road_done',
      'v_river_sluice',
      'v_float_line',
      'v_upper_lantern',
      'l_lantern_lit',
      'l_guide_done',
    );
    won(s, 'dev', 'nahang');
    const q = journal('expedition_blue_float');
    const p = visit(s, 'l_pier', lang, 80.5, 11);
    expect(actors(p, 'baliqchi')).toHaveLength(1);
    const hint = q.hint(s),
      target = floatGoal(s).room;
    const before = s.heartShards;
    // f3/f2 can legitimately take precedence. Never count them as delivery.
    for (let i = 0; i < 4 && !s.flags.v_float_delivered; i++) await read(p, 'baliqchi');
    expect(questState(restored(s), q)).toBe('done');
    expect(s.heartShards).toBe(before + 1);
    expect(target, hint).toBe(p.def.id);
    expect(hint).toMatch(/пирс|Пирс|бандар|pier/i);
  });

  it('NC-06 · direct upper route to Sitora without a float or an aqueduct visit', () => {
    const s = city();
    won(s, 'dev');
    s.abilities.push('pogo', 'wall');
    // The village switch tests lamp alignment, not the optional shallows relay.
    flag(s, 'v_upper_lantern', 'l_lantern_lit');
    s.visited.push('v_pass', 'l_shore', 'l_cliffs', 'l_village', 'l_pier');
    const t = say(s, 'l_pier', 'sitora', lang);
    expect(t.lines.some(([who]) => who === 'sitora')).toBe(true);
    const hero = t.lines
      .filter(([who]) => who === 'hero')
      .map(([, text]) => text)
      .join(' ');
    expect(hero).not.toMatch(/поплавк|шиноварак|\bfloat\b/i);
  });

  it('control · boat reward, ninth survivor and both waterline prerequisites stay independent', () => {
    const s = city();
    s.abilities.push('swim');
    flag(s, 'l_lantern_lit', 'l_guide_done', 'l_hold_drained');
    expect(say(s, 'l_wreck', 'm_lake', lang).gift).toEqual({ flag: 'l_boat_log', shard: true });
    flag(s, 'l_boat_log', 'qi:flood_record');
    expect(say(s, 'l_wreck', 'm_lake', lang).gift).toBeUndefined();
    const book = say(s, 'l_pier', 'sitora', lang);
    expect(book.key).toBe('talk:q_flood_return');
    expect(book.gift?.flag).toBe('lake_names_restored');
    expect(waterlineStage(s)).toBe('locked');
    s.flags['q:flood_record'] = 2;
    flag(s, 'lake_names_restored', 'talk:expedition:safePier', UPPER_PIER_NET);
    expect(waterlineStage(s)).toBe('locked');
    expect(say(s, 'l_pier', 'sitora', lang).key).toBe('talk:q_flood_after');
    flag(s, 'talk:q_flood_after');
    expect(waterlineStage(restored(s))).toBe('offer');
    expect(say(s, 'l_pier', 'sitora', lang).gift?.quest).toBe('line');
  });

  it('NC-07 · one lamb has already rejoined the flock before meeting Umed', () => {
    const s = newSave();
    const lamb = getRoom('a_trail')!.ents!.find((e) => e.type === 'lamb' && e.id === 'trail')!;
    const p = visit(s, 'a_trail', lang, lamb.x + 0.5, lamb.y + 1);
    p.player.onGround = true;
    const animal = p.ents.find((e): e is Lamb => e instanceof Lamb && e.id === 'trail')!;
    animal.onTouch(p);
    expect(s.flags['lamb:trail']).toBe(1);
    expect(s.flags['talk:u1']).toBeUndefined();
    const t = say(restored(s), 'a_camp', 'umed', lang);
    expect(t.lines.length).toBeGreaterThan(0);
    expect(words(t)).not.toMatch(/недосчитался пятерых|панҷто намерасад|five are missing/i);
  });

  it('control · Asht invitation and the namesake are independent of the Hisor guardian', () => {
    const s = newSave();
    won(s, 'khurshed');
    flag(s, 'talk:kh1', 'talk:kh2');
    expect(say(s, 'a_fold', 'khurshed', lang).key).toBeNull();
    s.flags[ASHT_WATER.quest] = 2;
    expect(say(s, 'a_fold', 'khurshed', lang).gift?.flag).toBe(ASHT_BROTHER_INVITED);
    flag(s, ASHT_BROTHER_INVITED, 'talk:h1', 'talk:h3', 'song:wind');
    won(s, 'dark');
    expect(say(s, 'p_kishlak', 'chopon', lang).gift?.flag).toBe(ASHT_BROTHER_ANSWERED);
    flag(s, ASHT_BROTHER_ANSWERED);
    expect(say(s, 'p_kishlak', 'chopon', lang).gift?.flag).not.toBe(ASHT_BROTHER_ANSWERED);
    expect(hisorShadowWon(s)).toBe(false);
    won(s, 'shadow');
    expect(say(s, 'a_fold', 'khurshed', lang).key).toBe('talk:kh3');
  });

  it('control · two independent witnesses in Panjakent and two field observations in Tugai, either order', () => {
    for (const order of [
      [0, 1],
      [1, 0],
    ]) {
      const s = newSave();
      flag(s, SURVEY.quest);
      expect(namesMissing(s.flags)).toBe('both');
      for (const [step, k] of order.entries()) {
        flag(s, SOGD_NAMES.needs[k]!, SURVEY_FORK_OBSERVATIONS[k]!);
        expect(namesMissing(s.flags) === null).toBe(step === 1);
        expect(surveyForkCanMark(s)).toBe(step === 1);
      }
      expect(s.flags['sogd_public:open']).toBeUndefined();
      expect(s.flags[SURVEY.route]).toBeUndefined();
    }
  });

  it('control · wrong addresses give feedback, only the traveller lights the path, no song is awarded', () => {
    const s = newSave();
    s.abilities.push('light', 'double');
    const dial = new EchoDial(38, 10, true);
    const toastMsg = vi.fn(),
      input = new Input();
    const p = {
      save: s,
      player: { cx: dial.cx, cy: dial.cy, onGround: true },
      game: { settings: { lang } },
      has: (a: SaveData['abilities'][number]) => s.abilities.includes(a),
      input,
      lighting: true,
      toastMsg,
      autosave: vi.fn(),
    } as unknown as Play;
    for (let target = 0; target < 3; target++) {
      input.feed(0);
      dial.update(p);
      if (target) {
        input.feed(mask('up'));
        dial.update(p);
      }
      for (let i = 0; i < 38; i++) {
        input.feed(mask('light'));
        dial.update(p);
      }
      expect(toastMsg.mock.lastCall?.[0]).toBe(echoWords[lang].replies[target]);
      expect(!!s.flags[ECHO_FLAG]).toBe(target === 2);
      expect(hisorThroneDawn(s).lines).toBe(0);
    }
  });

  it('control · a side boss is neither a sixth seal nor a final decision', () => {
    const s = six();
    s.bosses.pop();
    delete s.flags['boss:leopard'];
    won(s, 'boar', 'albasty', 'khurshed');
    expect(underStageWon(s)).toBe(false);
    s.bosses.push('tigran');
    expect(underStageWon(restored(s))).toBe(true);
    expect(npcPlace(s, 'bobo')).toBeNull();
    expect(canChooseHisorThroneEnding(s, 'duty')).toBe(false);
    expect(s.ending).toBeNull();
  });

  it('control · a journal quotation is localized but cannot award knowledge or advance the rescue', () => {
    const s = newSave();
    flag(s, 'talk:line4:desk');
    const before = serialize(s);
    expect(cityQuote(s, 'seda', lang)).toBe(
      lineFour('desk', lang)
        .filter((l) => l.who === 'seda')
        .at(-1)?.text,
    );
    expect(cityQuote(s, 'signmaker', lang)).toBe('');
    expect(serialize(s)).toBe(before);
  });

  it('control · first song and optional confession are allowed before Hisor', () => {
    const s = city();
    won(s, 'dev');
    flag(s, 'talk:c1', 'talk:c2');
    const spring = say(s, 'v_spring', 'chashma', lang);
    expect(spring.gift?.song).toBe('water');
    expect(words(spring)).toMatch(/Сафар|Safar/);
    flag(s, 'song:water');
    expect(say(s, 'c_teahouse', 'bobo', lang).key).toBe('talk:b_past');
    expect(say(s, 'v_spring', 'chashma', lang).gift).toBeUndefined();
  });

  it('control · after Dark, Vadim recovers an interrupted song before offering his trail', () => {
    const s = six();
    flag(s, 'talk:v3');
    const talk = () => say(s, 'c_teahouse', 'spelunker', lang);
    expect(talk().gift?.song).toBe('dark');
    flag(s, 'song:dark');
    expect(talk().gift?.quest).toBe('fann_trail');
  });

  it.each([
    ['bread', 'kampir', 'l_village', 'k2', 'k3'],
    ['fire', 'sogdian', 'r_market', 's2', 's3'],
    ['wind', 'chopon', 'p_kishlak', 'h1', 'h3'],
    ['stars', 'astronom', 'p_star', 'o1', 'o3'],
    ['last', 'bobo', 'h_gate', 'b_past', 'b_late_song'],
  ] as const)(
    'NC-08 · imported opening marker without song:%s must allow recovery',
    (line, id, room, prior, opened) => {
      const s = throne();
      flag(s, 'talk:' + prior, 'talk:' + opened, 'sogd_public:open', 'lake_names_restored');
      s.flags['q:observatory'] = 2;
      for (const other of SONG) if (other.id !== line) flag(s, 'song:' + other.id);
      // Simulated incomplete old slot, not a claim that autosave normally interrupts a modal.
      const old = deserialize(JSON.stringify({ ...s, version: 2 }));
      expect(hisorThroneDawn(old)).toMatchObject({ lines: 6, witness: true, ready: false });
      const seen: string[] = [];
      for (let i = 0; i < 10; i++) {
        const t = say(old, room, id, lang);
        if (t.gift?.song === line) {
          const p = visit(old, room, lang, 1, 1);
          applyGift(p, t.gift, 0, 0);
          expect(canChooseHisorThroneEnding(restored(old), 'dawn')).toBe(true);
          return;
        }
        if (!t.key) break;
        seen.push(t.key);
        flag(old, t.key);
      }
      expect.fail('No second chance for song:' + line + ' after ' + opened + ' → ' + seen.join(', '));
    },
  );

  it('control · only a sent Pamir report licenses the arrivals book to mention Madina', () => {
    for (const sent of [false, true]) {
      const s = six();
      if (!sent) delete s.flags.p_return_report_sent;
      flag(s, 'p_return_vane_raised', 'hisor_trace_read', 'hisor_watch_kept');
      const [x, y] = HISOR_OPEN_LEDGER_LAYOUT.receipt;
      const p = visit(restored(s), 'h_open_ledger', lang, x + 0.5, y + 1);
      const book = p.ents.find((e): e is HisorLedger => e instanceof HisorLedger && e.x === x * TILE)!;
      const toast = vi.fn();
      p.toastMsg = toast;
      p.player.onGround = true;
      p.input.feed(mask('up'));
      book.update(p);
      expect(p.save.flags.h_ledger_receipt_read).toBe(1);
      expect(p.save.flags.h_ledger_witnessed).toBeUndefined();
      expect(/Мадин|Madina/.test(toast.mock.lastCall?.[0])).toBe(sent);
    }
  });

  it('control · both evidence paths, all seven named lines, consent and a read-only ending', () => {
    const s = throne();
    expect(hisorThroneExplanation(lang).some((l) => l.who === 'hisor_final_keeper')).toBe(true);
    expect(HISOR_THRONE_COPY[lang].save).toMatch(/сохран|сабт|save/i);
    s.flags[HISOR_THRONE_READY] = 0;
    expect(PRICE_ENDINGS.some((end) => canChooseHisorThroneEnding(s, end))).toBe(false);
    flag(s, HISOR_THRONE_READY, 'song:all', 'sogd_public:open');
    expect(canChooseHisorThroneEnding(s, 'duty')).toBe(true);
    expect(canChooseHisorThroneEnding(s, 'defer')).toBe(true);
    flag(s, ...SONG.map((l) => 'song:' + l.id));
    expect(canChooseHisorThroneEnding(s, 'dawn')).toBe(false);
    flag(s, 'lake_names_restored');
    expect(canChooseHisorThroneEnding(s, 'dawn')).toBe(true);
    delete s.flags['sogd_public:open'];
    expect(canChooseHisorThroneEnding(s, 'dawn')).toBe(false);
    delete s.flags.lake_names_restored;
    s.frescoes = [...FRESCO_IDS];
    expect(canChooseHisorThroneEnding(s, 'dawn')).toBe(true);
    for (const l of SONG) {
      s.flags['song:' + l.id] = 0;
      expect(canChooseHisorThroneEnding(s, 'dawn')).toBe(false);
      flag(s, 'song:' + l.id);
    }
    const options = hisorThroneOptions(lang);
    expect(new Set(PRICE_ENDINGS.map((id) => options[id].consequence)).size).toBe(3);
    for (const id of PRICE_ENDINGS) {
      expect(options[id].action.length).toBeGreaterThan(0);
      expect(hisorThroneEpilogue(id, lang)).toHaveLength(4);
    }
    for (const ending of [...PRICE_ENDINGS, 'plain', 'true']) {
      const old = restored({ ...s, ending });
      expect(PRICE_ENDINGS.some((end) => canChooseHisorThroneEnding(old, end))).toBe(false);
      expect(canSeeAfterwatch(old)).toBe(ending !== 'plain' && ending !== 'true');
    }
  });

  it.each(PRICE_ENDINGS)('control · table, reload, frame and repeat never rewrite %s', (end) => {
    const s = throne(end);
    const interact = (slot: SaveData, point: readonly [number, number]) => {
      const [x, y] = point;
      const p = visit(restored(slot), 'h_gate', lang, x + 0.5, y + 1);
      const prop = p.ents.find(
        (e): e is HisorAfterwatch => e instanceof HisorAfterwatch && e.x === x * TILE,
      )!;
      p.input.feed(mask('up'));
      prop.update(p);
      return p;
    };
    const table = interact(s, HISOR_GATE_LAYOUT.table);
    expect(table.save.flags[AFTERWATCH.cloth]).toBeUndefined();
    finishDialogue(table);
    expect(table.save.flags[AFTERWATCH.cloth]).toBe(1);
    expect(table.save.flags[AFTERWATCH.done]).toBeUndefined();
    const frame = interact(table.save, HISOR_GATE_LAYOUT.frame);
    const reply = finishDialogue(frame);
    expect(frame.save.flags[AFTERWATCH.done]).toBe(1);
    expect(afterwatchGoal(frame.save)).toBeNull();
    const repeat = interact(frame.save, HISOR_GATE_LAYOUT.frame);
    expect(finishDialogue(repeat)).toBe(reply);
    expect(repeat.save.ending).toBe(end);
    expect(repeat.save.maxHp).toBe(s.maxHp);
    expect(repeat.save.coins).toBe(s.coins);
  });

  it.each(PRICE_ENDINGS)('NC-09 · no packing for a future journey after %s', (end) => {
    const s = restored(throne(end));
    flag(s, 'talk:b_gate', 'song:last');
    const t = say(s, 'h_gate', 'bobo', lang);
    expect(t.key).toBe(end === 'defer' ? 'talk:b_end_defer' : 'talk:b_end_return');
    flag(s, t.key!);
    const again = say(restored(s), 'h_gate', 'bobo', lang);
    expect(again.key, words(again)).not.toBe('talk:b3');
  });

  it('NC-10 · the guard cannot announce a first meeting with Shadow after defer', () => {
    const s = restored(throne('defer'));
    const t = say(s, 'h_gate', 'guard', lang);
    expect(words(t)).not.toMatch(/когда увидишь себя|when you see yourself|худатро бин/i);
  });

  it('NC-11 · a list-only victory accepted at the rim must enable its post-credits actors', () => {
    const slot = throne();
    delete slot.flags['boss:shadow'];
    const s = deserialize(JSON.stringify({ ...slot, version: 2 }));
    expect(canChooseHisorThroneEnding(s, 'duty')).toBe(true);
    // Visit the Keeper and confirm twice so the actual Play.startEnding writes the outcome.
    const spot = HISOR_THRONE_LAYOUT.keeper;
    const hall = visit(s, 'h_throne', lang, spot.entity[0] + 0.5, spot.floor);
    hall.player.onGround = true;
    hall.roomFade = 0;
    const keeper = hall.ents.find(
      (e): e is AuthoredHisorThroneKeeper => e instanceof AuthoredHisorThroneKeeper,
    )!;
    hall.input.feed(0);
    keeper.update(hall);
    hall.input.feed(mask('up'));
    keeper.update(hall);
    const choice = hall.modal;
    if (!choice) throw new Error('No decision offered after the recorded victory');
    for (let step = 0; step < 2; step++) {
      expect(hall.save.ending).toBeNull();
      for (let i = 0; i < 12; i++) {
        hall.input.feed(0);
        choice.update(hall);
      }
      hall.input.feed(mask('confirm'));
      choice.update(hall);
    }
    expect(hall.save.ending).toBe('duty');
    expect(hall.save.flags.hisor_finale_chosen).toBe(1);
    const p = visit(restored(hall.save), 'h_gate', lang, 11.5, 27);
    expect(hisorShadowWon(p.save)).toBe(true);
    expect(p.ents.filter((e) => e instanceof HisorAfterwatch)).toHaveLength(2);
  });

  it.each(['table', 'frame'] as const)(
    'NC-12 · after credits guide to the %s before suggesting replay',
    (stage) => {
      const s = throne('defer');
      flag(s, HISOR_THRONE_HATCH);
      if (stage === 'frame') flag(s, AFTERWATCH.cloth);
      expect(afterwatchGoal(s)).not.toBeNull();
      const goal = whereNext(restored(s), 'h_gate');
      expect(goal.room, goal.text).toBe('h_gate');
      expect(goal.text).toMatch(stage === 'frame' ? /рам|чорчӯб|frame/i : /стол|миз|table/i);
    },
  );

  it('NC-13 · the keeper at the table cannot place Safar downstairs while he is here', () => {
    const s = throne('duty');
    const [x, y] = HISOR_GATE_LAYOUT.table;
    const p = visit(s, 'h_gate', lang, x + 0.5, y + 1);
    const table = p.ents.find((e): e is HisorAfterwatch => e instanceof HisorAfterwatch && e.x === x * TILE)!;
    p.input.feed(mask('up'));
    table.update(p);
    expect(p.modal).toBeInstanceOf(DialogModal);
    const request = (p.modal as DialogModal).script[0]!.text;
    if (actors(p, 'bobo').length)
      expect(request).not.toMatch(/Бобо остался внизу|Bobo stayed below|Бобо дар поён монд/i);
  });

  it.each(['bobo', 'guard'])(
    'NC-16 · %s must not certify a change of watch between the fight and the explanation',
    (id) => {
      const s = throne();
      s.flags[HISOR_THRONE_READY] = 0;
      flag(s, 'talk:g1', 'talk:b_gate', 'song:last');
      expect(canChooseHisorThroneEnding(s, 'duty')).toBe(false);
      const t = say(restored(s), 'h_gate', id, lang);
      expect(
        ['b_after', 'g2'].map((k) => 'talk:' + k),
        words(t),
      ).not.toContain(t.key);
    },
  );

  it('NC-17 · when the promised pump has run, remind the courier about Saodat before leaving the wreck', () => {
    const s = city();
    won(s, 'dev', 'nahang');
    s.abilities.push('swim', 'pogo', 'wall');
    flag(s, 'l_guide_done', 'talk:expedition:trapped', 'l_hold_drained', 'l_lantern_lit', 'l_supply_live');
    s.visited.push('l_wreck', 'l_deep');
    const goal = whereNext(s, 'l_wreck');
    expect(say(s, 'l_wreck', 'm_lake', lang).gift?.flag).toBe('l_boat_log');
    expect(goal.text).toMatch(
      /поговори|загляни|выслушай|лист|гап зан|суҳбат|роҳхат|speak|talk|sheet|check on/i,
    );
    flag(s, 'l_boat_log');
    expect(whereNext(s, 'l_wreck').room).toBe('l_tunnel');
  });

  if (lang !== 'ru') {
    it.each(PRICE_ENDINGS)('NC-14 · the playable %s coda continues in the selected language', (end) => {
      const s = throne(end);
      const [x, y] = HISOR_GATE_LAYOUT.table;
      const p = visit(s, 'h_gate', lang, x + 0.5, y + 1);
      const table = p.ents.find(
        (e): e is HisorAfterwatch => e instanceof HisorAfterwatch && e.x === x * TILE,
      )!;
      p.input.feed(mask('up'));
      table.update(p);
      expect(p.modal).toBeInstanceOf(DialogModal);
      const prompt = (p.modal as DialogModal).script.map((l) => l.text).join(' ');
      expect(prompt).toMatch(
        lang === 'tg' ? /нишон|аломат|чорчӯба|матоъ|порча/i : /notice|watch|mark|sign|frame|cloth/i,
      );
    });
    it.each([
      ['chopon', 'p_kishlak', 'h1', 'wind'],
      ['sogdian', 'r_market', 's2', 'fire'],
      ['astronom', 'p_star', 'o1', 'stars'],
      ['bobo', 'h_gate', 'b_past', 'last'],
    ] as const)('NC-15 · %s should sing the line in the selected language', (id, room, prior, line) => {
      const s = six();
      flag(s, 'talk:' + prior);
      s.flags['q:observatory'] = 2;
      const t = say(s, room, id, lang);
      expect(t.gift?.song).toBe(line);
      // Catalogue punctuation differs from the quoted verse in a dialogue.
      const russian = SONG.find((l) => l.id === line)!.line.replace(/[.!?]+$/u, '');
      expect(words(t)).not.toContain(russian);
      expect(words(t)).toMatch(lang === 'tg' ? /[ӯғҳҷқӣ]/iu : /[a-z]{3}/i);
    });
  }
});
