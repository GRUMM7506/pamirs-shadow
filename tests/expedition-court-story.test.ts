import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { courtLetterResolved, courtLetterToast, ZUHRA_LETTER } from '../src/story/expedition-court';
import { expeditionThresholdGoal, thresholdWords } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { THRESHOLD } from '../src/world/panjakent-threshold';

afterEach(() => setLang('ru'));

test('Zuhra’s letter accepts historical possession or delivery without creating either flag', () => {
  const save = newSave();
  const key = 'qi:' + ZUHRA_LETTER;
  expect(courtLetterResolved(save)).toBe(false);
  save.flags[key] = 1;
  expect(courtLetterResolved(save)).toBe(true);
  const delivered = newSave();
  delivered.flags['talk:q_let_bolo'] = 1;
  expect(courtLetterResolved(delivered)).toBe(true);
  expect(delivered.flags).toEqual({ 'talk:q_let_bolo': 1 });
});

test.each(['ru', 'tg', 'en'] as const)('Court routes and letter copy fit the journal in %s', lang => {
  setLang(lang);
  const save = newSave();
  save.bosses.push('nahang');
  save.flags[THRESHOLD.lifted] = 1;
  save.flags[THRESHOLD.witnessed] = 1;
  const point = (room: string, courtBuilt = true) => expeditionThresholdGoal(save, room, true, true, true, courtBuilt);
  expect(point('r_court', false)).toBeNull();
  expect(point('r_hall1')?.room).toBe('r_shrine');
  save.abilities.push('light');
  const hall = point('r_hall1')!;
  expect(hall.room).toBe('r_court');
  const yard = point('r_threshold_yard')!;
  expect(yard.text).not.toBe(point('r_threshold_yard', false)?.text);
  const court = point('r_court')!;
  expect(court.room).toBe('r_court');
  save.flags['qi:' + ZUHRA_LETTER] = 1;
  const back = point('r_court')!;
  expect(back.room).toBe('r_hall1');
  for (const goal of [hall, yard, court, back]) expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
  expect(wrapText(courtLetterToast(), 260).length).toBeLessThanOrEqual(3);
  expect(wrapText(thresholdWords[lang].courtFinish, 260).length).toBeLessThanOrEqual(3);
});
