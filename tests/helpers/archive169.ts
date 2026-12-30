/** Import FIRST in historical 169-room specs. Vitest isolates modules per file.
 * Preserve an externally set PAMIR_WORLD when the worker goes back to the pool. */
import { afterAll, beforeAll, expect, vi } from 'vitest';

vi.stubEnv('PAMIR_WORLD', 'archive169');
beforeAll(async () => {
  const { worldProfile } = await import('../../src/world/world-selection');
  expect(worldProfile).toBe('archive169');
});
afterAll(() => vi.unstubAllEnvs());
