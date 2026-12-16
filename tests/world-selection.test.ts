import { expect, test, vi } from 'vitest';

test('isolated Node world modules select matching atlas and draft keys', async () => {
  try {
    for (const world of ['classic', 'expedition', 'classic']) {
      vi.stubEnv('PAMIR_WORLD', world);
      vi.resetModules();
      const { getRoom } = await import('../src/world/world');
      const { DRAFT_KEY } = await import('../src/mod/keys');
      const modern = world === 'expedition';
      expect(getRoom('c_roof')!.w).toBe(modern ? 3 : 2);
      expect(DRAFT_KEY).toBe((modern ? 'expedition4:' : '') + 'pamir_shadow_draft');
    }
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
