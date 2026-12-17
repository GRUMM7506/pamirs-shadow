import { afterEach, expect, test, vi } from 'vitest';
import { selectExpedition } from '../src/world/expedition-mode';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

test.each([
  ['pamirs-shadow-test.pages.dev', true],
  ['branch.pamirs-shadow-test.pages.dev', true],
  ['a1b2c3.pamirs-shadow-test.pages.dev', true],
  ['PAMIRS-SHADOW-TEST.PAGES.DEV', true],
  ['pamirs-shadow.pages.dev', false],
  ['branch.pamirs-shadow.pages.dev', false],
  ['localhost', false],
  ['127.0.0.1', false],
  ['evilpamirs-shadow-test.pages.dev', false],
  ['pamirs-shadow-test.pages.dev.example.org', false],
])('host defaults and explicit overrides: %s', (hostname, expected) => {
  for (const search of ['', '?room=c_roof', '?world=', '?world=unknown']) {
    expect(selectExpedition({ hostname, search })).toBe(expected);
  }
  expect(selectExpedition({ hostname, search: '?world=classic&room=c_roof' }, 'expedition')).toBe(false);
  expect(selectExpedition({ hostname, search: '?world=expedition' }, 'classic')).toBe(true);
});

test('Node selection remains explicit and browser defaults ignore the Node environment', () => {
  for (const world of [undefined, '', 'classic', 'unknown', 'expedition']) {
    expect(selectExpedition(undefined, world)).toBe(world === 'expedition');
  }
  expect(selectExpedition({ hostname: 'localhost', search: '' }, 'expedition')).toBe(false);
});

test.each([
  ['pamirs-shadow-test.pages.dev', '', true],
  ['preview.pamirs-shadow-test.pages.dev', '', true],
  ['pamirs-shadow-test.pages.dev', '?world=classic', false],
  ['pamirs-shadow.pages.dev', '', false],
  ['localhost', '?world=expedition', true],
])('initial module imports select matching rooms and draft keys: %s%s', async (hostname, search, modern) => {
  vi.stubGlobal('location', { hostname, search });
  vi.resetModules();
  const { expedition } = await import('../src/world/expedition-mode');
  const { getRoom } = await import('../src/world/world');
  const { DRAFT_KEY } = await import('../src/mod/keys');
  expect(expedition).toBe(modern);
  expect(getRoom('c_roof')!.w).toBe(modern ? 3 : 2);
  expect(DRAFT_KEY).toBe((modern ? 'expedition4:' : '') + 'pamir_shadow_draft');
});
