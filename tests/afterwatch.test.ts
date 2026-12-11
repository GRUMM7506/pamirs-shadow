import { describe, expect, it } from 'vitest';
import { AFTERWATCH, afterwatchGoal, canSeeAfterwatch } from '../src/game/afterwatch';
import { PRICE_ENDINGS } from '../src/game/price-ending';
import { newSave } from '../src/game/save';

describe('Игровой эпилог Хисора', () => {
  it.each(PRICE_ENDINGS)('после %s цель меняется только по двум действиям эпилога', (ending) => {
    const s = newSave();
    s.ending = ending;
    expect(canSeeAfterwatch(s)).toBe(false);
    s.flags['boss:shadow'] = 1;
    expect(afterwatchGoal(s)).toContain('столу');
    s.flags[AFTERWATCH.cloth] = 1;
    expect(afterwatchGoal(s)).toContain('раме');
    s.flags[AFTERWATCH.done] = 1;
    expect(afterwatchGoal(s)).toBeNull();
    expect(s.ending).toBe(ending);
  });
  it.each([null, 'plain', 'true'] as const)('не появляется для исхода %s', (ending) => {
    const s = newSave();
    s.ending = ending;
    s.flags['boss:shadow'] = 1;
    expect(canSeeAfterwatch(s)).toBe(false);
    expect(afterwatchGoal(s)).toBeNull();
  });
});
