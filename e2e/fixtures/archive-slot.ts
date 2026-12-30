import { expect, type Page } from '@playwright/test';
import type { DevApi } from '../../src/dev';
import type { Loop } from '../../src/engine/loop';
import { continueClassic } from './classic-continue';

type Runtime = { __dev: DevApi; __loop: Loop };
const protectedEntries = Object.fromEntries([
  ...['', 'expedition4:', 'atlas4:'].flatMap((prefix, n) => [
    ...[0, 1, 2].flatMap(i => [
      [prefix + 'pamir_shadow_slot_' + i, JSON.stringify({ version: 3, room: 'c_roof', coins: 700 + n * 3 + i })],
      [prefix + 'pamir_shadow_trail_' + i, JSON.stringify({ marker: 800 + n * 3 + i })],
    ]),
    [prefix + 'pamir_shadow_last', '1'],
    [prefix + 'pamir_shadow_settings', JSON.stringify({ quality: 1, marker: 900 + n })],
    [prefix + 'pamir_shadow_ach', '["allstars"]'],
  ]),
  ...[1, 2].flatMap(i => [
    ['archive169:pamir_shadow_slot_' + i, JSON.stringify({ version: 3, room: 'c_roof', coins: 1000 + i })],
    ['archive169:pamir_shadow_trail_' + i, JSON.stringify({ marker: 1100 + i })],
  ]),
]) as Record<string, string>;

/** A room query creates a *disposable* preview. For persistence tests, resume a
 * real, isolated archive save through the title. The test chooses only the same
 * initial position and skills as its former room link; gameplay earns all receipts. */
export async function beginArchiveSlot(page: Page, fixtureURL: string): Promise<void> {
  const url = new URL(fixtureURL, 'http://localhost');
  const q = url.searchParams;
  expect(url.origin).toBe('http://localhost');
  expect(q.get('world')).toBe('archive169');
  expect([...q.keys()].every(k => ['world', 'room', 'tx', 'ty', 'ab', 'hd'].includes(k))).toBe(true);
  const room = q.get('room');
  if (!room) throw new Error('A playback fixture requires its exact starting room');
  const abilities = (q.get('ab') ?? '').split(',').filter(Boolean);
  const x = q.get('tx'), y = q.get('ty');
  expect((x === null) === (y === null)).toBe(true);
  await page.addInitScript(({ abilities, protectedEntries }) => {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
    // Do not re-seed on navigation or reload: a later assertion must see the bytes
    // the game actually wrote. A fresh Playwright context is required.
    if (sessionStorage.getItem('archive169:qa-seeded')) return;
    const key = 'archive169:pamir_shadow_slot_0';
    if (localStorage.getItem(key) !== null) throw new Error('Expected fresh test storage');
    for (const [k, value] of Object.entries(protectedEntries)) {
      if (localStorage.getItem(k) !== null) throw new Error('Expected fresh test storage: ' + k);
      localStorage.setItem(k, value);
    }
    localStorage.setItem(key, JSON.stringify({ version: 3, room: 'c_roof', saveId: 'c_roof', abilities }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    sessionStorage.setItem('archive169:qa-seeded', 'true');
  }, { abilities, protectedEntries });
  await continueClassic(page, 'archive169');
  const started = await page.evaluate(({ room, x, y }) => {
    const { __dev: d, __loop: loop } = window as unknown as Runtime;
    const p = d.play()!;
    d.tp(room, x === null ? undefined : Number(x), y === null ? undefined : Number(y));
    const result = { room: p.def.id, abilities: [...p.save.abilities], slot: p.slot, preview: p.disposablePreview, count: d.rooms().length };
    loop.start();
    return result;
  }, { room, x, y });
  expect(started).toEqual({ room, abilities, slot: 0, preview: false, count: 169 });
}

export async function expectArchiveIsolation(page: Page): Promise<void> {
  const received = await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(protectedEntries));
  expect(received).toEqual(protectedEntries);
}
