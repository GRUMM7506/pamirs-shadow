import { defineConfig } from 'vitest/config';
import project from '../vitest.config';

// Isolate the intentionally red audit from the normal tests/**/*.test.ts run.
// npm test -- --config tests/narrative-causality.config.ts
export default defineConfig({
  ...project,
  test: { ...project.test, include: ['tests/narrative-causality.audit.ts'] },
});
