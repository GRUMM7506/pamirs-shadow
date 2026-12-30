import './helpers/archive169';
import { describe, expect, it } from 'vitest';
import { allRooms } from '../src/world/world';
import { parseRoom } from '../src/world/room';
import { newSave } from '../src/game/save';
import { BOSS_IDS, completion, HIDDEN_ZONES, secretsFound } from '../src/game/completion';
import { ABILITIES } from '../src/game/player';
import { AMULETS } from '../src/game/amulets';
import { FRESCO_IDS } from '../src/game/lore';
import { QUESTS, questsDone } from '../src/game/quests';

const ents = allRooms().flatMap((r) => parseRoom(r).ents.map((e) => ({ ...e, room: r.id }) as { type: string; x: number; y: number; room: string; id?: unknown }));

describe('Исторический мир · 169 комнат', () => {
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
