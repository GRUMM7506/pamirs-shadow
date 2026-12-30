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

test('Only the expedition pack admits elongated atlas masks within the canvas budget', async () => {
  try {
    for (const world of ['expedition', 'classic']) {
      vi.stubEnv('PAMIR_WORLD', world);
      vi.resetModules();
      const { emptyPack, checkPack } = await import('../src/mod/pack');
      const pack = emptyPack();
      for (const [w, h, mask, valid] of [[3, 17, true, true], [6, 10, true, true],
        [8, 8, true, false], [3, 18, true, false], [7, 2, false, false]] as const) {
        pack.rooms.shell = {
          id: 'shell', name: 'Test', zone: 'city', x: 100, y: 100, w, h, ents: [],
          footprint: mask ? Array(h).fill('1'.repeat(w)) : undefined,
          rows: Array(h * 17).fill('#'.repeat(w * 30)),
        };
        const errors = checkPack(pack).filter(i => i.level === 'error');
        if (valid && world === 'expedition') expect(errors).toEqual([]);
        else expect(errors.some(e => e.text.includes('размер'))).toBe(true);
      }
    }
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
