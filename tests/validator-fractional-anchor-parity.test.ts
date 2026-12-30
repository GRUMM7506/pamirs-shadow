import { describe, expect, it } from 'vitest';
import { validateWorld } from '../src/world/validator';
import { fractionalAnchorSample, fullRunProblem } from '../tools/validator-ab';

describe('imported half-tile ring next to a flat-key alias', () => {
  for (const memo of [false, true]) it('preserves the independent landings; memo=' + memo, () => {
    let stages = 0;
    const r = validateWorld([fractionalAnchorSample], { start: 'sample', final: 'sample', gust: 1, memo, onReach: (_keys, stands) => {
      ++stages;
      if (stages === 2) {
        expect(stands.get('sample')?.has('4,15.5')).toBe(true);
        expect(stands.get('sample')?.has('10,15.5')).toBe(true);
      }
    } });
    expect(stages).toBe(2);
    // Explicit 9cb3c194 oracle, not a new-vs-new expectation.
    expect(r).toEqual({ errors: [], warnings: [], order: ['ab:hook (sample)'], reachableRooms: 1, totalRooms: 1, stats: { nodes: 44 } });
  });
});
describe('full-run acceptance is not merely agreement', () => {
  const stage = { keys: [], stand: 'a'.repeat(64), graph: '0'.repeat(64) };
  const report = { errors: [], warnings: [], order: ['key'], reachableRooms: 2, totalRooms: 2, stats: { nodes: 10 } };
  it('rejects a common exception and a common empty observation', () => {
    expect(fullRunProblem({ stages: [], report: 'both threw' }, 2)).toBeTruthy();
    expect(fullRunProblem({ stages: [], report }, 2)).toBeTruthy();
    expect(fullRunProblem({ stages: [{ ...stage, graph: '' }], report }, 2)).toBeTruthy();
  });
  it('requires reachable/clean and optional golden counts', () => {
    expect(fullRunProblem({ stages: [stage], report }, 2, [2, 1, 1])).toBeUndefined();
    expect(fullRunProblem({ stages: [stage], report }, 2, [2, 2, 1])).toBeTruthy();
    expect(fullRunProblem({ stages: [stage], report: { ...report, reachableRooms: 1 } }, 2)).toBeTruthy();
    expect(fullRunProblem({ stages: [stage], report: { ...report, warnings: ['x'] } }, 2)).toBeTruthy();
  });
});
