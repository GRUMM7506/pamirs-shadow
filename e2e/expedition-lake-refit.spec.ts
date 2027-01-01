import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { BIT } from '../src/engine/input';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { auditTouches, type FannWindow } from './fann-input';
import { LAKE_JOURNEYS, got, type Journey, type Key, type LakeDriver, type LakeState } from './fixtures/lake-refit-plan';
quietPassages();

test.use({ serviceWorkers: 'block' });
type ReceiptTick = { keys: string[]; before: number; after: number; ordinary: number[]; storedCoins: number; storedKeys: string[] };
type W = Window & { __game: Game; __loop: Loop; __lakeReceipts: ReceiptTick[] };
const slot = 'expedition4:pamir_shadow_slot_0';
const KEYS: Record<Key, string> = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jump: 'Space', dash: 'KeyC', attack: 'KeyX', heal: 'KeyR' };

/** The only setup is an ordinary slot at a real checkpoint, resumed from the title. */
async function boot(page: Page, save: Journey['save'], extra: Record<string, unknown> = {}) {
  await page.addInitScript(({ slot, save, extra }) => {
    let loop: Loop;
    (window as unknown as W).__lakeReceipts = [];
    Object.defineProperty(window, '__loop', { configurable: true, get: () => loop, set(v: Loop) { loop = v; v.stop(); } });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    localStorage.setItem('expedition4:pamir_shadow_settings', JSON.stringify({ lang: 'ru', music: 0, sfx: 0, shake: false, keysAsked: true }));
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({ version: 3, room: save.room, saveId: save.room, difficulty: 'normal',
      coins: 41, abilities: save.abilities, visited: [...save.visited, save.room], bosses: save.bosses ?? [], flags: save.flags, collected: ['preserved:old'], ...extra }));
  }, { slot, save, extra });
}
// Observe real, individual game ticks. No instrumentation of reward methods or save writes.
const ticks = (page: Page, n: number) => page.evaluate(({ n, slot }) => {
  const w = window as unknown as W, g = w.__game;
  for (let i = 0; i < n; i++) {
    const play = g.scene as Play, before = play.save, count = before?.collected.length, balance = before?.coins;
    // Coin is 6×6 and has value/life/back. Keep real live references: a Coin can only die by
    // paying on touch, and newly spawned Coins cannot pay until their twelfth tick.
    // Avoid constructor.name here (class names are minified in production).
    const coins = (play.ents ?? []).filter((e): e is import('../src/game/entities/items').Coin =>
      !e.dead && e.w === 6 && e.h === 6 && 'value' in e && 'life' in e && 'back' in e && typeof e.value === 'number');
    g.update();
    const after = (g.scene as Play).save;
    if (!before || before !== after || count === undefined || balance === undefined || after.collected.length <= count) continue;
    const stored = JSON.parse(localStorage.getItem(slot) ?? '{}') as { coins?: number; collected?: string[] };
    w.__lakeReceipts.push({ keys: after.collected.slice(count), before: balance, after: after.coins,
      ordinary: coins.filter(e => e.dead).map(e => e.value), storedCoins: stored.coins ?? -1, storedKeys: stored.collected ?? [] });
  }
}, { n, slot });
async function resume(page: Page, press: (key: 'Enter' | 'Escape') => Promise<void>) {
  await page.goto('/?world=expedition');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await ticks(page, 15);
  expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
  await press('Enter');
  if (await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page) === 'news') await press('Escape');
  await press('Enter');
  await ticks(page, 70);
  await page.waitForFunction(() => { const g = (window as unknown as W).__game; g.update(); return !!(g.scene as Play).def; });
  await ticks(page, 20);
}
const read = (page: Page): Promise<LakeState> => page.evaluate(() => {
  const p = (window as unknown as W).__game.scene as Play, v = p.player;
  let foe: { dx: number; dy: number } | null = null;
  for (const e of p.ents) if (e.enemy && !e.dead) {
    const dx = (e.cx - v.cx) / 16, dy = (e.cy - v.cy) / 16;
    if (Math.abs(dx) < 14 && Math.abs(dy) < 8 && (!foe || Math.hypot(dx, dy) < Math.hypot(foe.dx, foe.dy))) foe = { dx, dy };
  }
  const deck = p.def.ents?.some(e => e.type === 'platform') ? p.ents.find(e => 'dxT' in e) : undefined;
  return { room: p.def.id, x: v.cx / 16, y: v.cy / 16, feet: v.bottom / 16, air: v.air, hp: p.hp, light: p.light, deaths: p.save.deaths,
    wet: v.inWater, ground: v.onGround, coins: p.save.coins, collected: [...p.save.collected], flags: { ...p.save.flags },
    cradle: deck ? { x: deck.x / 16, y: deck.y / 16 } : null, foe };
});
function shooter(page: Page, info: TestInfo, tag: string) {
  return async (name: string) => {
    if (process.env.NO_SHOTS) return;
    await page.evaluate(() => { const g = (window as unknown as W).__game; (g.scene as Play).banner = null; g.render(1); });
    await page.screenshot({ path: info.outputPath(`${tag}-${name}.png`) });
  };
}
function keyboard(page: Page, info: TestInfo): LakeDriver {
  const down = new Set<Key>();
  return {
    read: () => read(page),
    flowAt: (x, y) => page.evaluate(([x, y]) => ((window as unknown as W).__game.scene as Play).current(x! * 16, y! * 16), [x, y]),
    hold: async (keys, n) => {
      for (const k of [...down]) if (!keys.includes(k)) { await page.keyboard.up(KEYS[k]); down.delete(k); }
      for (const k of keys) if (!down.has(k)) { await page.keyboard.down(KEYS[k]); down.add(k); }
      await ticks(page, n);
    },
    shot: shooter(page, info, 'keys'),
  };
}
/** Trusted CDP fingers: one on the stick, one per action button. */
async function fingers(page: Page, info: TestInfo): Promise<LakeDriver> {
  const cdp = await page.context().newCDPSession(page);
  const points = new Map<number, { id: number; x: number; y: number }>();
  const held = new Map<Key, number>();
  const send0 = (type: 'touchEnd') => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [] });
  const send = (type: 'touchStart' | 'touchMove') => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...points.values()] });
  const place = (key: Key | 'stick', dx = 0, dy = 0) => page.evaluate(({ key, dx, dy }) => {
    const w = window as unknown as FannWindow, v = w.__view(), box = document.getElementById('game')!.getBoundingClientRect();
    const at = key === 'stick' ? { x: 64 + dx, y: v.h - v.it - v.ib - 55 + dy } : w.__touch.buttons().find(b => b.id === key);
    if (!at) throw new Error('No touch control ' + key);
    const u = (at.x + v.il) / v.w, t = (at.y + v.it) / v.h;
    return v.rot ? { x: box.right - t * box.width, y: box.top + u * box.height } : { x: box.left + u * box.width, y: box.top + t * box.height };
  }, { key, dx, dy });
  let vector = '';
  return {
    read: () => read(page),
    flowAt: (x, y) => page.evaluate(([x, y]) => ((window as unknown as W).__game.scene as Play).current(x! * 16, y! * 16), [x, y]),
    hold: async (keys, n) => {
      const dx = (keys.includes('right') ? 1 : 0) - (keys.includes('left') ? 1 : 0), dy = (keys.includes('down') ? 1 : 0) - (keys.includes('up') ? 1 : 0);
      const next = dx || dy ? `${dx},${dy}` : '';
      // CDP cannot lift one finger of several, so a change of grip lifts the hand
      // and sets the kept fingers down again before the next fixed tick.
      const gone = [...held].filter(([k]) => !keys.includes(k));
      if (gone.length || next !== vector) {
        for (const [k, id] of gone) { points.delete(id); held.delete(k); }
        points.delete(1);
        if (vector || gone.length || held.size) await send0('touchEnd');
        const kept = [...points.values()];
        points.clear();
        for (const p of kept) { points.set(p.id, p); await send('touchStart'); }
        if (next) {
          points.set(1, { id: 1, ...await place('stick') }); await send('touchStart');
          const r = dx && dy ? 22 : 30;
          points.set(1, { id: 1, ...await place('stick', dx * r, dy * r) }); await send('touchMove');
        }
        vector = next;
      }
      for (const k of keys) if (!['left', 'right', 'up', 'down'].includes(k) && !held.has(k)) {
        const id = 2 + ['jump', 'dash', 'attack', 'heal'].indexOf(k);
        points.set(id, { id, ...await place(k) }); held.set(k, id); await send('touchStart');
      }
      const want = keys.reduce((m, k) => m | BIT[k], 0);
      await page.waitForFunction(([m, all]) => ((window as unknown as W).__game.input.touchMask & all!) === m, [want, Object.values(BIT).reduce((a, b) => a | b, 0) & ~BIT.confirm], { timeout: 4000 }).catch(async () => { throw new Error(`touch mask for [${keys.join()}] wanted ${want}, got ${await page.evaluate(() => (window as unknown as W).__game.input.touchMask)}, points ${JSON.stringify([...points.values()])}`); });
      await ticks(page, n);
    },
    shot: shooter(page, info, 'touch'),
  };
}
const PURSES: Record<string, readonly [string, number][]> = {
  l_guide_current: [['well', 35], ['cable', 20]], l_tunnel: [['locker', 45], ['flume', 15]], l_deep: [['engine', 60]],
  l_reeds: [['barge', 10], ['quay', 30]], l_home_kitchen: [['pantry', 45]], l_threads: [['hold', 50]], l_cliffs: [],
};

async function assertRewardsAndReload(page: Page, journey: Journey, press: (key: 'Enter' | 'Escape') => Promise<void>) {
  const end = await read(page);
  const observations = await page.evaluate(() => (window as unknown as W).__lakeReceipts);
  const stored = await page.evaluate(k => JSON.parse(localStorage.getItem(k) ?? '{}') as { coins: number; collected: string[] }, slot);
  expect(stored.collected).toContain('preserved:old');
  for (const [name, amount] of PURSES[journey.room]!) {
    const key = `coins:${journey.room}:${name}`;
    const payments = observations.filter(tick => tick.keys.includes(key));
    expect(payments, key).toHaveLength(1);
    const paid = payments[0]!;
    expect(paid.keys.filter(k => k === key), key).toHaveLength(1);
    const other = paid.ordinary.reduce((sum, value) => sum + value, 0);
    expect(paid.after - paid.before - other, key + ': exact purse delta, excluding observed ordinary coins').toBe(amount);
    // A normal coin may be picked before or after the purse's autosave in this same tick.
    // The observed ordinary values bound the exact persisted balance; without such a pickup
    // the expected balance is exactly the post-tick balance, as before.
    const possible = new Set([0]);
    for (const value of paid.ordinary) for (const n of [...possible]) possible.add(n + value);
    expect([...possible].map(n => paid.before + amount + n), key + ': balance written immediately').toContain(paid.storedCoins);
    expect(paid.storedKeys.filter(k => k === key), key + ': receipt written immediately').toHaveLength(1);
    expect(end.collected.filter(k => k === key), key).toHaveLength(1);
    expect(stored.collected.filter(k => k === key), key).toHaveLength(1);
  }
  // Resume via the real title from the slot that the journey wrote; do not recreate it.
  await resume(page, press);
  const resumed = await read(page);
  expect(resumed.coins).toBe(stored.coins);
  expect(resumed.collected).toEqual(stored.collected);
  const reloadedReceipts = await page.evaluate(() => (window as unknown as W).__lakeReceipts.flatMap(tick => tick.keys));
  for (const [name] of PURSES[journey.room]!) expect(reloadedReceipts).not.toContain(`coins:${journey.room}:${name}`);
}

for (const journey of LAKE_JOURNEYS) {
  test(`Искандеркуль • ${journey.room}: обе двери, испытания и возврат с клавиатуры`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await boot(page, journey.save);
    const press = async (key: 'Enter' | 'Escape') => { await page.keyboard.down(key); await ticks(page, 3); await page.keyboard.up(key); await ticks(page, 2); };
    await resume(page, press);
    expect(await read(page)).toMatchObject({ room: journey.save.room, coins: 41, hp: 5 });
    const d = keyboard(page, info);
    await journey.run(d);
    await d.hold([], 4);
    const end = await read(page);
    expect(end.deaths, JSON.stringify(end)).toBe(0);
    for (const [name] of PURSES[journey.room]!) expect(got(end, `${journey.room}:${name}`)).toBe(true);
    await assertRewardsAndReload(page, journey, press);
  });
}

test.describe('trusted touch', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  for (const journey of LAKE_JOURNEYS) {
    test(`Искандеркуль • ${journey.room}: тот же путь сенсорным стиком и кнопками`, async ({ page }, info) => {
      test.setTimeout(240_000);
      await auditTouches(page);
      await boot(page, journey.save);
      const press = async () => { await page.touchscreen.tap(422, 195); await ticks(page, 4); };
      await resume(page, press);
      const d = await fingers(page, info);
      const start = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit.keyboard);
      await journey.run(d);
      await d.hold([], 4);
      const end = await read(page);
      expect(end.deaths, JSON.stringify(end)).toBe(0);
      for (const [name] of PURSES[journey.room]!) expect(got(end, `${journey.room}:${name}`)).toBe(true);
      const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
      expect(audit).toMatchObject({ synthetic: 0, keyboard: start });
      expect(audit.trusted.pointerdown).toBeGreaterThan(20);
      await assertRewardsAndReload(page, journey, press);
    });
  }
});
