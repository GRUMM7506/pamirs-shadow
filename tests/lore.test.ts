import { describe, expect, it } from 'vitest';
import { allRooms } from '../src/world/world';
import { parseRoom } from '../src/world/room';
import { FRESCO_IDS, FRESCOES, MOVERS, NPCS, npcPlace, rafikRoom, SONG, songCount, trueEnding } from '../src/game/lore';
import { T } from '../src/engine/tilemap';
import { newSave } from '../src/game/save';
import { test } from '../src/story/cond';
import { BOSS_IDS, completion, HIDDEN_ZONES, secretsFound } from '../src/game/completion';
import { ABILITIES } from '../src/game/player';
import { AMULETS, SHOPS } from '../src/game/amulets';
import { QUESTS, questsDone } from '../src/game/quests';
import { wrapText } from '../src/gfx/font';
import { LOOKS, lookOf } from '../src/gfx/looks';

const ents = allRooms().flatMap((r) => parseRoom(r).ents.map((e) => ({ ...e, room: r.id }) as { type: string; x: number; y: number; room: string; id?: unknown }));

describe('лор', () => {
  it('у всех зарегистрированных жителей есть собственный облик, без мужского fallback', () => {
    for (const id of Object.keys(NPCS)) expect(Object.hasOwn(LOOKS, id), id).toBe(true);
  });
  it('женские персонажи и мельник используют подходящие модели', () => {
    for (const id of ['nasiba', 'seda', 'zebo', 'arzu', 'zarrina', 'bolo', 'alpinist', 'm_lake', 'm_pamir'])
      expect(lookOf(id).build, id).toBe('woman');
    for (const id of ['gulchehra', 'sitora', 'kampir']) expect(lookOf(id).build, id).toBe('oldwoman');
    expect(lookOf('halim').build).toBe('old');
    expect(lookOf('chashma').build).toBe('spirit');
    expect(lookOf('kampir').apron).toBe(true);
    expect(lookOf('sitora').apron).toBeUndefined();
  });
  it('у каждого NPC в мире есть описание и реплики', () => {
    const ids = ents.filter((e) => e.type === 'npc').map((e) => String(e.id));
    expect(ids.length).toBeGreaterThanOrEqual(10);
    for (const id of ids) {
      expect(NPCS[id], id).toBeDefined();
      expect(NPCS[id]!.talks.length + NPCS[id]!.idle.length).toBeGreaterThan(0);
    }
  });
  it('все фрески мира описаны, их девять, и каждая встречается один раз', () => {
    const ids = ents.filter((e) => e.type === 'fresco').map((e) => String(e.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual([...FRESCO_IDS].sort());
    expect(FRESCO_IDS.length).toBe(9);
    for (const id of ids) expect(FRESCOES[id]!.text.length).toBeGreaterThan(10);
  });
  it('у каждого NPC в каждом состоянии есть хотя бы одна реплика', () => {
    const s = newSave();
    for (const [id, d] of Object.entries(NPCS)) {
      if (Object.values(SHOPS).some((sh) => sh.keeper === id)) continue; // продавцы говорят в лавке
      expect(d.talks.some((t) => test(t.when, s)) || d.idle.length > 0, id).toBe(true);
    }
  });
  it('Рафик ходит по чайханам по мере прогресса', () => {
    const s = newSave();
    expect(rafikRoom(s)).toBe('c_bazaar');
    s.abilities.push('dash');
    expect(rafikRoom(s)).toBe('v_camp');
    s.flags['boss:dev'] = 1;
    expect(rafikRoom(s)).toBe('l_shore');
    s.flags['boss:nahang'] = 1;
    s.flags['boss:dark'] = 1;
    expect(rafikRoom(s)).toBe('p_kishlak');
    const rooms = new Set(allRooms().map((r) => r.id));
    for (const r of ['c_bazaar', 'v_camp', 'l_shore', 'k_entry', 'p_kishlak']) expect(rooms.has(r)).toBe(true);
  });
  it('истинная концовка — только со всеми фресками', () => {
    const s = newSave();
    s.frescoes = FRESCO_IDS.slice(0, 8);
    expect(trueEnding(s)).toBe(false);
    s.frescoes = [...FRESCO_IDS];
    expect(trueEnding(s)).toBe(true);
  });
  it('100% требуют последнюю учитываемую комнату и последнее поручение', () => {
    const s = newSave();
    expect(completion(s)).toBe(0);
    s.abilities = [...ABILITIES];
    for (const b of BOSS_IDS) s.flags['boss:' + b] = 1;
    s.frescoes = [...FRESCO_IDS];
    s.visited = allRooms().filter((r) => !HIDDEN_ZONES.includes(r.zone)).map((r) => r.id);
    s.amulets = AMULETS.map((a) => a.id);
    s.collected = ents.filter((e) => e.type === 'heart' || e.type === 'vessel' || e.type === 'secret').map((e) => `${e.type}:${e.room}:${e.x},${e.y}`);
    expect(s.collected.length).toBeGreaterThan(0);
    // без поручений — не сто
    expect(completion(s)).toBe(95);
    for (const q of ['letters', 'bread', 'float', 'hunt', 'flags', 'chain', 'edge', 'yard_address', 'flood_record', 'mill_flour', 'market_measure', 'tugai_survey', 'rafik_rating', 'flooded_home', 'fann_trail', 'observatory', 'asht_water']) s.flags['q:' + q] = 2;
    for (const f of ['talk:r5', 'talk:o2', 'song:all', 'lambs:reward']) s.flags[f] = 1;
    expect(questsDone(s)).toEqual([QUESTS.length, QUESTS.length]);
    expect(completion(s)).toBe(100);

    s.flags['q:market_measure'] = 1;
    expect(completion(s)).toBe(99);
    s.flags['q:market_measure'] = 2;

    s.visited = s.visited.filter((id) => id !== 'r_measure_workshop');
    expect(completion(s)).toBe(99);
    s.visited.push('r_measure_workshop');
    expect(completion(s)).toBe(100);
    expect(completion(s,true)).toBe(99);
    s.amulets.push('quiet_water','unknown-id');
    expect(completion(s)).toBe(100);expect(completion(s,true)).toBe(99);
    s.amulets.push('warm_clay');
    expect(completion(s,true)).toBe(99);
    s.amulets.push('copper_glint');
    expect(completion(s)).toBe(100);expect(completion(s,true)).toBe(100);
  });
  it('песня: семь строк, каждую дарит свой персонаж', () => {
    expect(SONG.length).toBe(7);
    for (const l of SONG) {
      const gifts = NPCS[l.who]!.talks.filter((t) => t.gift?.song === l.id);
      // У последней строки есть запасной диалог после боя, но даритель тот же.
      expect(gifts.map((t) => t.id).includes('b_late_song')).toBe(l.id === 'last');
      expect(gifts.length, l.id).toBe(l.id === 'last' ? 2 : 1);
      for (const gift of gifts) expect(gift.lines.some(([, text]) => text.includes(l.line.replace(/\.$/, ''))), l.id).toBe(true);
      expect(Object.entries(NPCS).flatMap(([id, npc]) => npc.talks.filter((t) => t.gift?.song === l.id).map(() => id)).every((id) => id === l.who), l.id).toBe(true);
    }
    const s = newSave();
    expect(songCount(s)).toBe(0);
    for (const l of SONG) s.flags['song:' + l.id] = 1;
    expect(songCount(s)).toBe(7);
  });
  it('реплики «после победы» не звучат до победы', () => {
    const s = newSave();
    const fits = (id: string, talk: string): boolean => test(NPCS[id]!.talks.find((t) => t.id === talk)!.when, s);
    expect(fits('baliqchi', 'f2')).toBe(false);
    expect(fits('kampir', 'k2')).toBe(false);
    expect(fits('sogdian', 's2')).toBe(false);
    expect(fits('astronom', 'o2')).toBe(false);
    s.flags['boss:dev'] = 1;
    expect(fits('baliqchi', 'f2')).toBe(true);
  });
  it('реплики «до победы» не звучат после неё, даже если их не успели услышать', () => {
    const s = newSave();
    const fits = (id: string, talk: string): boolean => test(NPCS[id]!.talks.find((t) => t.id === talk)!.when, s);
    s.flags['talk:h1'] = 1;
    for (const [id, talk] of [['spelunker', 'v2'], ['alpinist', 'a2'], ['chopon', 'h4'], ['baliqchi', 'f1'], ['kampir', 'k1'], ['sogdian', 's1']] as const) expect(fits(id, talk), talk).toBe(true);
    for (const b of BOSS_IDS) s.flags['boss:' + b] = 1;
    for (const [id, talk] of [['spelunker', 'v2'], ['alpinist', 'a2'], ['chopon', 'h4'], ['baliqchi', 'f1'], ['kampir', 'k1'], ['sogdian', 's1']] as const) expect(fits(id, talk), talk).toBe(false);
  });
  it('в разговоре не больше трёх рядов текста на реплику: коротко и живо', () => {
    for (const d of Object.values(NPCS)) for (const t of d.talks) for (const [, text] of t.lines) expect(wrapText(text, 360).length, text).toBeLessThanOrEqual(3);
  });
  it('герои переезжают по сюжету — и встают на твёрдый пол', () => {
    const s = newSave();
    for (const who of MOVERS) expect(npcPlace(s, who), who).toBeNull();
    for (const b of BOSS_IDS) if (b !== 'shadow') s.flags['boss:' + b] = 1;
    expect(rafikRoom(s)).toBe('h_gate');
    const taken = new Map<string, number[]>();
    for (const who of MOVERS) {
      const at = npcPlace(s, who)!;
      expect(at, who).not.toBeNull();
      const room = allRooms().find((r) => r.id === at.room)!;
      expect(room, at.room).toBeDefined();
      const m = parseRoom(room).map;
      expect(m.get(at.x, at.y), who).toBe(T.EMPTY);
      expect([T.SOLID, T.ONEWAY]).toContain(m.get(at.x, at.y + 1));
      // не вплотную к другому персонажу или чайхане
      const others = [...(taken.get(at.room) ?? []), ...parseRoom(room).ents.filter((e) => e.type === 'npc' && !MOVERS.includes(String(e.id))).map((e) => e.x)];
      for (const x of others) expect(Math.abs(x - at.x), who).toBeGreaterThanOrEqual(3);
      taken.set(at.room, [...(taken.get(at.room) ?? []), at.x]);
    }
  });
  it('тайники: старые ключи сохранены, новые три находятся в Душанбе', () => {
    const list = ents.filter((e) => e.type === 'secret');
    expect(list.length).toBe(28);
    for (const room of ['c_metro', 'c_laundry_walkways', 'c_rating_ramp']) expect(list.some((e) => e.room === room)).toBe(true);
    expect(new Set(list.map((e) => e.room)).size).toBe(28);
    const s = newSave();
    expect(secretsFound(s)).toEqual([0, 28]);
    s.collected.push(`secret:${list[0]!.room}:${list[0]!.x},${list[0]!.y}`);
    expect(secretsFound(s)).toEqual([1, 28]);
  });
});
