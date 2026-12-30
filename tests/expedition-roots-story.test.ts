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


// The production rollback retained these exact 25 authored cache identities.
// The old 169-room interim map shares every one of them and has only three more.
const classicCaches = [
  'secret:a_trail:23,9', 'secret:c_depot:25,4',
  'secret:c_roof:38,12', 'secret:c_sewer:1,13',
  'secret:c_tower:18,13', 'secret:h_tower:24,9',
  'secret:k_exit:18,13', 'secret:k_root:31,13',
  'secret:l_aqueduct:4,3', 'secret:l_cliffs:26,13',
  'secret:l_reeds:13,13', 'secret:l_ruinsub:2,13',
  'secret:p_road:1,13', 'secret:p_star:21,13',
  'secret:p_wind:24,6', 'secret:r_court:6,13',
  'secret:r_deep:3,12', 'secret:r_temple:3,8',
  'secret:r_watch:1,4', 'secret:r_well:28,13',
  'secret:t_oxbow:37,13', 'secret:v_eagle:21,13',
  'secret:v_gorge:4,13', 'secret:v_ledge:28,13',
  'secret:v_pass:21,13',
];
const retiredCaches = ['secret:c_laundry_walkways:1,1', 'secret:c_rating_ramp:1,1'];
const historicMetro = 'secret:c_metro:56,7';

test.each([
  { mode: 'classic', world: 'classic95', rooms: 95, total: 25, archive: false },
  { mode: 'archive169', world: 'archive169', rooms: 169, total: 28, archive: true },
])('$world counts exactly its own original $total cache zones', async ({mode, world, rooms, total, archive}) => {
  vi.stubEnv('PAMIR_WORLD',mode);
  vi.resetModules();
  try {
    const { expedition, atlas } = await import('../src/world/expedition-mode');
    const { worldProfile } = await import('../src/world/world-selection');
    const { allRooms, getRoom } = await import('../src/world/world');
    const { parseRoom } = await import('../src/world/room');
    const { roomInfos } = await import('../src/ui/worldmap');
    const { secretsFound } = await import('../src/game/completion');
    const { newSave: fresh, serialize, deserialize } = await import('../src/game/save');
    expect(worldProfile).toBe(world);
    expect([expedition,atlas]).toEqual([false,false]);
    expect(allRooms()).toHaveLength(rooms);
    const expected = [...classicCaches, ...(archive ? [...retiredCaches,historicMetro] : [])].sort();
    const mapped = [...roomInfos().values()].flatMap(info => info.secrets).sort();
    const authored = allRooms().flatMap(room => parseRoom(room).ents.filter(e => e.type === 'secret')
      .map(e => typeof e.key === 'string' && e.key ? e.key : `secret:${room.id}:${e.x},${e.y}`)).sort();
    expect(expected).toHaveLength(total);
    expect(new Set(mapped).size).toBe(total);
    expect(mapped).toEqual(expected);
    expect(authored).toEqual(expected);
    expect(secretsFound(fresh())).toEqual([0,total]);

    // Stable Classic ignores rewards from removed rooms, not historic coordinates
    // inside rooms that survived the rollback. Preserve the previously earned Metro
    // cache and the complete imported inventory, but never grant a new cache from flags.
    expect(getRoom('c_metro')).toBeDefined();
    for (const room of ['c_laundry_walkways','c_rating_ramp']) expect(!!getRoom(room)).toBe(archive);
    const old = fresh();
    old.flags = {'boss:serpent':1};
    old.coins = 43;
    expect(secretsFound(old)).toEqual([0,total]);
    old.collected = [...retiredCaches];
    const restored = deserialize(serialize(old));
    expect(secretsFound(restored)).toEqual([archive ? 2 : 0,total]);
    restored.collected.push(historicMetro);
    expect(secretsFound(restored)).toEqual([archive ? 3 : 1,total]);
    restored.collected.push(ROOTS_SECRET);
    const restoredAgain = deserialize(serialize(restored));
    expect(secretsFound(restoredAgain)).toEqual([archive ? 4 : 2,total]);
    expect(restoredAgain.collected).toEqual([...retiredCaches,historicMetro,ROOTS_SECRET]);
    expect(restoredAgain.flags).toEqual(old.flags);
    expect(restoredAgain.coins).toBe(43);
    expect(secretsFound({...fresh(), collected:expected})).toEqual([total,total]);
  } finally { vi.unstubAllEnvs();vi.resetModules(); }
});
