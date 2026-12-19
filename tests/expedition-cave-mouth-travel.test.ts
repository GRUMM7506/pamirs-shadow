import { afterEach, expect, test, vi } from 'vitest';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

test('an archived visit does not list the authored cave checkpoint until the public decision', async () => {
  vi.stubEnv('PAMIR_WORLD', 'expedition');
  const { travelStops } = await import('../src/ui/worldmap');
  const ids = (visited: string[], flags?: Record<string, number>) => travelStops(visited, flags).map(d => d.id);
  const old = ['k_entry', 'c_teahouse'];
  expect(ids(old, { 'sogd_edict:open': 1, 'sogd_cloth:open': 1, 'boss:dark': 1 })).not.toContain('k_entry');
  expect(ids(old)).toContain('c_teahouse');
  expect(ids(['c_teahouse'], { [SOGD_PUBLIC]: 1 })).not.toContain('k_entry');
  expect(ids(old, { [SOGD_PUBLIC]: 1 })).toContain('k_entry');
});

test('Classic keeps the archive samovar and existing travel contract', async () => {
  vi.stubEnv('PAMIR_WORLD', 'classic');
  const { travelStops } = await import('../src/ui/worldmap');
  expect(travelStops(['k_entry']).map(d => d.id)).toEqual(['k_entry']);
});
