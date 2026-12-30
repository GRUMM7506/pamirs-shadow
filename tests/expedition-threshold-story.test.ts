import { afterEach, expect, test } from 'vitest';
import { UI_W } from '../src/config';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal, THRESHOLD_KEEPER, thresholdWitnessLines, thresholdWords } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { THRESHOLD } from '../src/world/panjakent-threshold';

afterEach(() => setLang('ru'));

test.each(['ru', 'tg', 'en'] as const)('threshold lines and two separate journal actions fit in %s', lang => {
  setLang(lang);
  const s = newSave();
  const read = (room = 'r_threshold_yard') => expeditionThresholdGoal(s, room, true, false)!;
  expect(expeditionThresholdGoal(s, 'r_watch', false, false)).toBeNull();
  expect(read('r_watch').room).toBe('r_threshold_yard');
  const untilWin = read();
  expect(untilWin.room).toBe('r_watch');
  s.flags.l_hold_drained = 1;
  s.flags.l_boat_log = 1;
  expect(read()).toEqual(untilWin);
  s.bosses.push('nahang');
  const pedal = read();
  expect(pedal.room).toBe('r_threshold_yard');
  s.flags[THRESHOLD.lifted] = 1;
  const witness = read();
  expect(witness.room).toBe('r_threshold_yard');
  expect(witness.text).not.toBe(pedal.text);
  expect(expeditionThresholdGoal(s, 'r_threshold_yard', true, true)).toEqual(witness);
  expect(s.flags[THRESHOLD.witnessed]).toBeUndefined();
  s.flags[THRESHOLD.witnessed] = 1;
  const open = read();
  expect(open.room).toBe('r_watch');
  expect(expeditionThresholdGoal(s, 'r_hall1', true, false)).toBeNull();
  for (const room of ['r_threshold_yard', 'r_watch', 'r_stair', 'r_hall1']) {
    const intoHall = expeditionThresholdGoal(s, room, true, true)!;
    expect(intoHall).toMatchObject({ zone: 'ruins', room: 'r_hall1' });
    expect(wrapText(intoHall.text, 180).length, room + '/' + intoHall.text).toBeLessThanOrEqual(4);
  }
  for (const goal of [untilWin, pedal, witness, open])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
  const scene = thresholdWitnessLines(lang);
  expect(scene.map(line => line.who)).toEqual([THRESHOLD_KEEPER, THRESHOLD_KEEPER, 'hero', THRESHOLD_KEEPER, 'hero']);
  expect(scene[0]?.speakerName).toBe(thresholdWords[lang].keeper);
  expect(scene[2]?.speakerName).toBe(thresholdWords[lang].courier);
  for (const line of scene) expect(wrapText(line.text, UI_W - 120).length, line.text).toBeLessThanOrEqual(3);
  expect(thresholdWords[lang].before).not.toBe(thresholdWords[lang].lift);
  expect(thresholdWords[lang].lift).not.toBe(thresholdWords[lang].finish);
  expect(thresholdWords[lang].hallFinish).not.toBe(thresholdWords[lang].finish);
  expect(wrapText(thresholdWords[lang].hallFinish, 180).length).toBeLessThanOrEqual(4);
});
