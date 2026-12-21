import { afterEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { MarketMeasure, type MeasurePart } from '../src/game/entities/market-measure';
import type { Play } from '../src/game/play';
import { questState, questsForJournal } from '../src/game/quests';
import { deserialize, newSave, serialize } from '../src/game/save';
import { DialogModal } from '../src/ui/dialog';
import { setLang } from '../src/ui/i18n';
import { MEASURE as M, measurePivotLinked, measureWorkshopLinked } from '../src/world/market-measure';
import { CELL_H, CELL_W, type RoomDef } from '../src/world/room';
import { mask } from './helpers';

const lookup = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../src/world/world', async importOriginal => ({
  ...await importOriginal<typeof import('../src/world/world')>(),
  getRoom: (id: string) => lookup.get(id),
}));
vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
  (globalThis as { document?: unknown }).document ??= sink;
});
afterEach(() => { setLang('ru'); lookup.clear(); });

function room(id: string, x: number, y: number, footprint: string[], cuts: [x: number, low: number, high: number][] = []): RoomDef {
  const w = footprint[0]!.length, h = footprint.length;
  const rows = Array.from({ length: h * CELL_H }, (_, i) => {
    const r = '#'.repeat(w * CELL_W).split('');
    for (const [x, low, high] of cuts) if (i >= low && i <= high) r[x] = '.';
    return r.join('');
  });
  return { id, name: id, zone: 'ruins', x, y, w, h, footprint, rows };
}
const market = room('r_market', -26, 2, ['01000', '11111', '10111']);
function installRooms(passage: 'closed' | 'paired' | 'one-sided' = 'closed') {
  const workshop = room('r_measure_workshop', -30, 1, ['11', '10'],
    [[59, 6, 9], ...(passage === 'closed' ? [] : [[0, 6, 9] as [number, number, number]])]);
  const daylight = room('r_sogd_daylight', -28, 1, ['11', '01', '01', '11'], [[0, 6, 9]]);
  const pivot = room('r_measure_pivot', -32, 0, ['10', '11', '10'],
    passage === 'paired' ? [[59, CELL_H + 6, CELL_H + 9]] : []);
  for (const r of [workshop, daylight, pivot]) lookup.set(r.id, r);
  return { workshop, daylight, pivot };
}

function fixture(part: MeasurePart, def: RoomDef, save = newSave()) {
  const x = part === 'left' ? 7 : part === 'right' ? 21 : part === 'pin' ? 13 : 126;
  const y = part === 'zarrina' ? 36 : part === 'pin' ? 43 : 25;
  const ent = new MarketMeasure(x, y, part);
  const input = new Input(), recorded: string[] = [], toastMsg = vi.fn();
  const ctx = {
    input, modal: null as DialogModal | null, def, save, toastMsg, time: 0, ring: vi.fn(),
    has: (ability: 'pogo') => save.abilities.includes(ability),
    player: { cx: ent.cx, cy: ent.cy, onGround: true, inWater: false },
    autosave: () => recorded.push(serialize(save)),
  };
  const p = ctx as unknown as Play;
  const press = () => { input.feed(0); input.feed(mask('up')); ent.update(p); };
  const advance = () => {
    const m = ctx.modal!;
    m.shown = Infinity;
    input.feed(0); m.update(p);
    input.feed(mask('confirm')); m.update(p);
    if (m.done) ctx.modal = null;
  };
  expect(ent.cx).toBe(x * TILE + (part === 'pin' ? 12 : 8));
  return { save, ctx, ent, p, toastMsg, recorded, press, advance };
}

test.each(['left', 'right'] as const)('independent pans: %s first, duplicate, then other', first => {
  setLang('en');
  const { workshop, daylight } = installRooms();
  expect(measureWorkshopLinked(workshop, daylight)).toBe(true);
  const save = newSave();
  const one = fixture(first, workshop, save), other = first === 'left' ? 'right' : 'left';
  const two = fixture(other, workshop, save);
  one.press();
  expect(save.flags[M[first]]).toBeUndefined();
  save.flags[M.quest] = 1;
  one.ctx.player.onGround = false;
  one.press();
  expect(save.flags[M[first]]).toBeUndefined();
  one.ctx.player.onGround = true;
  one.press();
  expect(save.flags[M[first]]).toBe(1);
  expect(save.flags[M[other]]).toBeUndefined();
  expect(one.toastMsg).toHaveBeenLastCalledWith('First weighing: the needle leaned right.', expect.anything());
  one.press();
  expect(save.flags[M[other]]).toBeUndefined();
  expect(one.recorded).toHaveLength(1);
  expect(one.toastMsg).toHaveBeenLastCalledWith('This pan gives the same reading.', expect.anything());
  two.press();
  expect([save.flags[M.left], save.flags[M.right], save.flags[M.sample]]).toEqual([1, 1, other === 'left' ? 1 : 2]);
  expect(two.recorded).toHaveLength(1);
  expect(two.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('return through the Daylight Shaft'), expect.anything());
  expect([save.flags[M.pin], save.flags[M.verified], save.coins]).toEqual([undefined, undefined, 0]);
});

test.each([
  ['ru', /западе.*камень/i, /клин/i],
  ['tg', /ғарб.*санг/i, /фонак/i],
  ['en', /west.*stone/i, /wedge/i],
] as const)('active Market + optional journal are honest in %s even with old pan and pin flags', (lang, wall, wedge) => {
  setLang(lang);
  const { workshop, pivot } = installRooms('one-sided');
  expect(measurePivotLinked(workshop, pivot)).toBe(false);
  const s = newSave();
  const entry = questsForJournal().find(q => q.id === 'market_measure')!;
  expect(questState(s, entry)).toBe('unknown');
  s.flags = { [M.quest]: 1, [M.left]: 1, [M.right]: 1, [M.pin]: 1 };
  s.routeGuidance = 'help';
  const marketNpc = fixture('zarrina', market, s);
  marketNpc.press();
  expect(marketNpc.toastMsg.mock.lastCall?.[0]).toMatch(wall);
  expect(marketNpc.toastMsg.mock.lastCall?.[0]).not.toMatch(wedge);
  expect(entry.hint(s)).toMatch(wall);
  const side = fixture('right', workshop, s);
  side.press();
  expect(s.flags[M.verified]).toBeUndefined();
  expect(side.recorded).toEqual([]);
  s.routeGuidance = 'explore';
  expect(entry.hint(s)).toMatch(/кладка|девор|masonry/i);
  expect(entry.hint(s)).not.toMatch(/обратно|баргард|return/i);
  const linked = installRooms('paired');
  expect(measurePivotLinked(linked.workshop, linked.pivot)).toBe(true);
  s.flags[M.pin] = 0;
  s.routeGuidance = 'help';
  marketNpc.press();
  expect(marketNpc.toastMsg.mock.lastCall?.[0]).toMatch(wedge);
  s.routeGuidance = 'explore';
  marketNpc.press();
  expect(marketNpc.toastMsg.mock.lastCall?.[0]).not.toMatch(wedge);
});

test('in authored Market only real Light plus final line grants the standard; old verified saves retain turn-in', () => {
  setLang('en');
  installRooms();
  const s = newSave();
  s.flags.r_sogd_shutters = 1;
  const j = fixture('zarrina', market, s);
  j.press();
  expect(j.ctx.modal?.script).toHaveLength(1);
  j.advance();
  expect(s.flags[M.quest]).toBeUndefined();
  s.abilities.push('light');
  j.press();
  expect(j.ctx.modal?.script).toHaveLength(3);
  j.advance(); j.advance();
  expect(s.flags[M.quest]).toBeUndefined();
  j.ctx.modal = null;
  j.press();
  j.advance(); j.advance(); j.advance();
  expect(s.flags[M.quest]).toBe(1);
  expect(j.recorded).toHaveLength(1);

  const old = newSave();
  old.flags[M.verified] = 1;
  const reloaded = fixture('zarrina', market, deserialize(serialize(old)));
  reloaded.press();
  reloaded.advance(); reloaded.advance();
  expect(reloaded.save.coins).toBe(0);
  expect(reloaded.save.flags[M.quest]).toBeUndefined();
  reloaded.advance();
  expect([reloaded.save.flags[M.quest], reloaded.save.coins]).toEqual([2, 48]);
  reloaded.press(); reloaded.advance();
  expect(reloaded.save.coins).toBe(48);
  expect(reloaded.recorded).toHaveLength(1);
});

test('authored Counterweight only records the ordered genuine Pogo, then an actual grounded reweigh records proof', () => {
  setLang('en');
  const rooms = installRooms('paired');
  const s = newSave();
  const pin = fixture('pin', rooms.pivot, s);
  s.abilities.push('pogo');
  expect(pin.ent.onHit(pin.p, 1, 1, 'pogo')).toBe(false); // no order or samples
  s.flags[M.quest] = 1;
  s.flags[M.left] = 1;
  expect(pin.ent.onHit(pin.p, 1, 1, 'pogo')).toBe(false); // single sample
  s.flags[M.right] = 1;
  expect(pin.ent.onHit(pin.p, 1, 1, 'melee')).toBe(false);
  expect(pin.toastMsg.mock.lastCall?.[0]).toBe('The wedge won’t move from the side.');
  s.abilities.length = 0;
  expect(pin.ent.onHit(pin.p, 1, 1, 'pogo')).toBe(false); // kind alone is not the ability
  s.abilities.push('pogo');
  const decoy = new MarketMeasure(14, 43, 'pin');
  expect(decoy.onHit(pin.p, 1, 1, 'pogo')).toBe(false);
  expect(s.flags[M.pin]).toBeUndefined();
  expect(pin.recorded).toEqual([]);
  const sealed = installRooms('one-sided');
  pin.ctx.def = sealed.pivot;
  expect(pin.ent.onHit(pin.p, 1, 1, 'pogo')).toBe(false);
  pin.ctx.def = installRooms('paired').pivot;
  expect(pin.ent.onHit(pin.p, 1, 1, 'pogo')).toBe(true);
  expect(pin.ent.onHit(pin.p, 1, 1, 'pogo')).toBe(false);
  expect([s.flags[M.pin], s.flags[M.verified], s.coins, pin.ent.hittable, pin.ent.solidHit]).toEqual([1, undefined, 0, false, false]);
  expect(pin.recorded.map(deserialize).map(r => r.flags[M.pin])).toEqual([1]);
  expect(pin.toastMsg.mock.lastCall?.[0]).toBe('The axle is free. Return to the Workshop and weigh either pan again.');
  expect(s.flags['sogd_public:open']).toBeUndefined();
  expect(s.flags['design:lift']).toBeUndefined();

  const loaded = deserialize(pin.recorded[0]!);
  const pan = fixture('left', rooms.workshop, loaded);
  pan.ctx.player.onGround = false;
  pan.press();
  expect(loaded.flags[M.verified]).toBeUndefined();
  pan.ctx.player.onGround = true;
  pan.press();
  expect(loaded.flags[M.verified]).toBe(1);
  expect([loaded.flags[M.sample], loaded.coins]).toEqual([1, 0]);
  pan.press();
  expect(pan.recorded).toHaveLength(1);
});

test('repair-only import needs a reweigh, then interrupted final delivery replays and opens a repeatable counter comparison', () => {
  setLang('tg');
  const { workshop } = installRooms('paired');
  const s = newSave();
  s.coins = 19;
  s.flags = { [M.quest]: 1, [M.left]: 1, [M.right]: 1, [M.pin]: 1 };
  const early = fixture('zarrina', market, s);
  early.press();
  expect(early.ctx.modal).toBeNull();
  expect(early.toastMsg.mock.lastCall?.[0]).toContain('таъмир');
  const pan = fixture('right', workshop, deserialize(serialize(s)));
  pan.press();
  expect(pan.save.flags[M.verified]).toBe(1);
  const first = fixture('zarrina', market, pan.save);
  first.press();
  expect(first.ctx.modal?.script).toHaveLength(3);
  first.advance(); first.advance();
  expect([first.save.coins, first.save.flags[M.quest], first.recorded.length]).toEqual([19, 1, 0]);
  first.ctx.modal = null;
  first.press();
  expect(first.ctx.modal).toHaveProperty('i', 0);
  const fromDisk = fixture('zarrina', market, deserialize(serialize(first.save)));
  fromDisk.press();
  fromDisk.advance(); fromDisk.advance(); fromDisk.advance();
  expect([fromDisk.save.coins, fromDisk.save.flags[M.quest], fromDisk.recorded.length]).toEqual([67, 2, 1]);

  const done = fixture('zarrina', market, deserialize(fromDisk.recorded[0]!));
  const draw = { fillStyle: '', fillRect: vi.fn(), save() {}, translate() {}, drawImage() {}, restore() {} };
  function weightAt(time: number, position: number) {
    done.ctx.player.cx += 40; // draw only the local prop, not the contextual UI label
    draw.fillRect.mockClear();
    done.ctx.time = time;
    done.ent.render(draw as unknown as CanvasRenderingContext2D, done.p, 0, 0);
    expect(draw.fillRect).toHaveBeenCalledWith(position, -6, 3, 2);
    done.ctx.player.cx -= 40;
  }
  weightAt(0, 21); // new public stand exists on reload, resting on the left
  done.press(); done.advance(); // ask to compare; no persistent state changes
  weightAt(42, 34);
  weightAt(90, 21);
  expect(done.save.coins).toBe(67);
  expect(done.recorded).toEqual([]);
});
