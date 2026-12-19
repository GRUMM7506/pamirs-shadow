import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { marketMeasureRoute, marketMeasureScene, marketMeasureStage, SOGD_MARKET } from '../src/story/expedition-market';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { MEASURE, MEASURE_REWARD } from '../src/world/market-measure';
import { SOGD_DAYLIGHT, SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('the standards start needs Light, but an earned or historical result is never blocked by it', () => {
  const s = newSave();
  expect(marketMeasureStage(s)).toBe('no-light');
  s.flags[SOGD_SHUTTERS] = 1;
  expect(marketMeasureStage(s)).toBe('no-light');
  s.abilities.push('light');
  expect(marketMeasureStage(s)).toBe('offer');
  s.abilities = [];
  s.flags[MEASURE.quest] = 1;
  expect(marketMeasureStage(s)).toBe('active');
  s.flags[MEASURE.verified] = 1;
  expect(marketMeasureStage(s)).toBe('return');
  s.flags[MEASURE.quest] = 2;
  expect(marketMeasureStage(s)).toBe('done');
});

test.each(['ru', 'tg', 'en'] as const)('Zarrina’s transcript and truthful route fit in %s', lang => {
  setLang(lang);
  for (const stage of ['offer', 'no-light', 'return', 'done'] as const) {
    for (const l of marketMeasureScene(stage)) {
      expect(wrapText(l.text, 360).length, l.text).toBeLessThanOrEqual(4);
      expect(l.speakerName).toBeTruthy();
    }
  }
  const ordinary = marketMeasureScene('offer', false);
  expect(ordinary.map(l => l.who)).toEqual(['zarrina', 'hero', 'zarrina']);
  expect(ordinary.at(-1)?.text).not.toBe(marketMeasureScene('offer', true).at(-1)?.text);
  expect(marketMeasureRoute.returned()).toContain(String(MEASURE_REWARD));
  const s = newSave();
  const hint = (room: string, built = true) => expeditionThresholdGoal(s, room, true, true, true, true, true, true, true, built);
  expect(hint(SOGD_MARKET, false)).toBeNull();
  const missing = hint(SOGD_MARKET)!;
  expect(missing.room).toBe('r_shrine');
  s.abilities.push('light');
  const offer = hint(SOGD_MARKET)!;
  expect(offer.room).toBe(SOGD_MARKET);
  s.flags[MEASURE.quest] = 1;
  const noShutters = hint(SOGD_MARKET)!;
  expect(noShutters.room).toBe('r_court');
  s.flags[SOGD_SHUTTERS] = 1;
  const marketReturn = hint(SOGD_MARKET)!;
  expect(marketReturn.room).toBe(SOGD_DAYLIGHT);
  const daylight = hint(SOGD_DAYLIGHT)!;
  expect(daylight.room).toBe(SOGD_MARKET);
  for (const goal of [missing, offer, noShutters, marketReturn, daylight])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
});
