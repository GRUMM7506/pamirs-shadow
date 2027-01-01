import './helpers/quiet-passages';
import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { CoinCache } from '../src/game/entities/items';
import { Current } from '../src/game/entities/mech';
import { secretsFound } from '../src/game/completion';
import { deserialize, newSave, serialize } from '../src/game/save';
import { hasGlyph } from '../src/gfx/font';
import { EXPEDITION } from '../src/world/expedition';
import { JET_HOLDS, LAKE_REFIT, LAKE_REFIT_ROOMS, refitLake } from '../src/world/expedition-lake-refit';
import { ownsTile, parseRoom, type EntDef } from '../src/world/room';
import { LAKE_JOURNEYS, currentJourney, dashAlong, deepJourney, got, reedsJourney, swim, threadsJourney } from '../e2e/fixtures/lake-refit-plan';
import { nativeLake } from './lake-refit-native';

vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn(), checkAchievements: vi.fn() }));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, { get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object });
  const g = globalThis as { OffscreenCanvas?: unknown; document?: unknown; ImageData?: unknown };
  g.OffscreenCanvas ??= sink;
  g.document ??= sink;
  g.ImageData ??= class { readonly data: Uint8ClampedArray; constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4); } };
});
const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
const specs = LAKE_REFIT_ROOMS.map(id => ({ id, ents: LAKE_REFIT[id].ents as readonly EntDef[], paint: LAKE_REFIT[id].paint }));

test('the refit adds no door, flag, lever, checkpoint or secret receipt and never touches a room face', () => {
  for (const { id, ents, paint } of specs) {
    const r = room(id), W = r.rows[0]!.length;
    for (const e of ents) {
      expect(['current', 'enemy', 'bubbles', 'platform', 'sign', 'coins'], `${id} ${e.type}`).toContain(e.type);
      expect([e.flag, e.need, e.stopFlag, e.reverseFlag], id).toEqual([undefined, undefined, undefined, undefined]);
      expect(ownsTile(r, e.x, e.y), id).toBe(true);
    }
    for (const [l, t, rr, b] of paint) for (let y = t; y <= b; y++) for (let x = l; x <= rr; x++) {
      expect(ownsTile(r, x, y), `${id} ${x},${y}`).toBe(true);
      const face = x === 0 || y === 0 || x === W - 1 || y === r.rows.length - 1 ||
        !ownsTile(r, x - 1, y) || !ownsTile(r, x + 1, y) || !ownsTile(r, x, y - 1) || !ownsTile(r, x, y + 1);
      expect(face, `${id} face ${x},${y}`).toBe(false);
    }
  }
  expect(refitLake(room('l_cave'))).toBe(room('l_cave'));
});

test('new purses use unique one-time keys and stay outside the secret total of older slots', () => {
  const keys = specs.flatMap(s => s.ents.filter(e => e.type === 'coins').map(e => String(e.key)));
  expect(new Set(keys).size).toBe(keys.length);
  const all = EXPEDITION.flatMap(r => (r.ents ?? []).filter(e => e.type === 'coins').map(e => String(e.key)));
  for (const key of keys) expect(all.filter(k => k === key)).toHaveLength(1);
  const old = newSave();
  old.collected = EXPEDITION.flatMap(r => (r.ents ?? []).filter(e => e.type === 'secret').map(e => String(e.key)));
  const before = secretsFound(old);
  old.collected.push(...keys);
  expect(secretsFound(old)).toEqual(before);
  expect(deserialize(serialize(old)).collected).toEqual(old.collected);
});

test('masked niches show only the chest through a one-tile crack, with the walkable cover around it', () => {
  for (const [id, x, y] of [['l_guide_current', 21, 18], ['l_guide_current', 22, 49], ['l_deep', 82, 29], ['l_reeds', 115, 27], ['l_home_kitchen', 80, 26], ['l_threads', 173, 31]] as const) {
    const { map } = parseRoom(room(id));
    expect([map.get(x, y - 1), map.get(x, y), map.get(x, y + 1)], id).toEqual([T.EMPTY, T.EMPTY, T.SOLID]);
    expect([map.get(x - 1, y), map.get(x + 1, y)], id).toContain(T.FAKE);
  }
});

test('every jet lies in water or rock and no required lane needs a Dash', () => {
  for (const { id, ents } of specs) {
    const { map } = parseRoom(room(id));
    for (const e of ents.filter(q => q.type === 'current')) {
      expect(e.readable).toBe(true);
      expect(Math.abs(Number(e.flow))).toBeLessThanOrEqual(JET_HOLDS);
      for (let y = e.y; y < e.y + Number(e.h); y++) for (let x = e.x; x < e.x + Number(e.w); x++)
        expect([T.WATER, T.SOLID, T.SPIKE, T.FAKE], `${id} ${x},${y}`).toContain(map.get(x, y));
    }
  }
});

test('all new plaques have their own Tajik and English text with drawable glyphs', () => {
  const signs = specs.flatMap(s => s.ents.filter(e => e.type === 'sign'));
  expect(signs).toHaveLength(5);
  for (const e of signs) for (const text of [e.text, e.textTg, e.textEn]) {
    expect(String(text).length).toBeGreaterThan(20);
    for (const ch of String(text)) if (ch !== ' ') expect(hasGlyph(ch), ch).toBe(true);
  }
});

for (const journey of LAKE_JOURNEYS) test(`real play: ${journey.room} from both doors with first-visit abilities`, async () => {
  const j = nativeLake(journey.save);
  await journey.run(j.driver);
  const end = await j.driver.read();
  expect(end.deaths, j.trace.join('\n')).toBe(0);
  for (const e of LAKE_REFIT[journey.room as keyof typeof LAKE_REFIT].ents as readonly EntDef[])
    if (e.type === 'coins') expect(end.collected.filter(k => k === e.key), String(e.key)).toHaveLength(1);
  expect(end.collected).toContain('preserved:old');
}, 60_000);

test('an older complete slot keeps its receipts, and a spent niche never pays twice', async () => {
  const j = nativeLake(deepJourney.save, s => { s.collected.push('coins:l_deep:engine', 'secret:l_deep:sealed-log', 'coins:l_deep:sealed-log'); });
  j.p.loadRoom('l_deep', { x: 88 * TILE, y: 29 * TILE });
  const start = await j.driver.read();
  for (let i = 0; i < 40; i++) await j.driver.hold(['left', ...(i % 3 ? [] : ['down'] as const)], 3);
  const end = await j.driver.read();
  expect(end.x).toBeLessThan(83);
  expect(end.coins).toBe(start.coins);
  expect(end.collected).toEqual(start.collected);
});

test('Every claimed refit purse stays absent on a real room mount from a serialized slot', () => {
  for (const journey of LAKE_JOURNEYS) {
    const purses = (LAKE_REFIT[journey.room as keyof typeof LAKE_REFIT].ents as readonly EntDef[]).filter(e => e.type === 'coins');
    if (!purses.length) continue;
    const j = nativeLake(journey.save, s => {
      s.collected.push(...purses.map(e => String(e.key)));
      Object.assign(s, deserialize(serialize(s)));
    });
    j.p.loadRoom(journey.room, 'start');
    const before = j.p.save.coins;
    for (const e of purses) {
      expect(j.p.ents.some(q => q instanceof CoinCache && q.key === e.key && !q.dead), String(e.key)).toBe(false);
      expect(j.p.save.collected.filter(key => key === e.key), String(e.key)).toHaveLength(1);
    }
    expect(j.p.save.coins).toBe(before);
  }
});

test('without Dash the jets hold in both optional necks, while the old lanes stay open', async () => {
  for (const [save, id, x, y, edge] of [[deepJourney.save, 'l_deep', 97, 30, 101], [reedsJourney.save, 'l_reeds', 112.8, 29.8, 116], [threadsJourney.save, 'l_threads', 144.8, 32, 149]] as const) {
    const j = nativeLake({ ...save, abilities: ['swim'] });
    // Negative fixture only: a missing ability cannot be reached by playing the slot above.
    j.p.loadRoom(id, { x: x * TILE - 5, y: y * TILE - 10 });
    for (let i = 0; i < 60; i++) {
      const s = await j.driver.read();
      await j.driver.hold(['right', 'dash', ...(s.y > y + .1 ? ['up'] as const : s.y < y - .1 ? ['down'] as const : [])], 4);
    }
    const s = await j.driver.read();
    expect([s.room, s.deaths], id).toEqual([id, 0]);
    expect(s.x, id).toBeLessThan(edge);
  }
  const j = nativeLake({ ...currentJourney.save, abilities: ['swim'] });
  expect(j.p.ents.filter(e => e instanceof Current)).toHaveLength(1);
});

test('a miss in the far neck is only a drift back: the next Dash attempt starts within three seconds', async () => {
  const j = nativeLake(deepJourney.save);
  j.p.loadRoom('l_deep', { x: 96.6 * TILE - 5, y: 30 * TILE - 10 });
  await dashAlong(j.driver, 'right', 30, s => s.x > 99.5, 'one dash into the neck');
  const from = j.p.time;
  await swim(j.driver, [96.6, 30, .6, .3]);
  expect(j.p.time - from).toBeLessThan(180);
  const s = await dashAlong(j.driver, 'right', 30, q => q.x > 102.6, 'second attempt');
  expect(s.hp).toBe(5);
  expect(got(s, 'l_deep:engine')).toBe(false);
});
