import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import {
  BRONZE_ROOM, RUIN_DROP_GATE, RUIN_DROP_ROOM, ruinDropCheckpoint,
} from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('a historical drop checkpoint retreats only as far as necessary and cannot forge access', () => {
  expect(RUIN_DROP_GATE).toBe('all:boss:bronze');
  const victory = 'boss:bronze';
  const opened = { [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 };
  expect(ruinDropCheckpoint({ [CRYPT.open]: 1, [victory]: 1 }, [])).toBe(CRYPT.room);
  expect(ruinDropCheckpoint({ [SOGD_SHUTTERS]: 1 }, ['bronze'])).toBe(CRYPT.room);
  expect(ruinDropCheckpoint(opened, [])).toBe(BRONZE_ROOM);
  expect(ruinDropCheckpoint({ ...opened, [victory]: 0 }, [])).toBe(BRONZE_ROOM);
  expect(ruinDropCheckpoint({ ...opened, [victory]: 1 }, [])).toBe(RUIN_DROP_ROOM);
  expect(ruinDropCheckpoint(opened, ['bronze'])).toBe(RUIN_DROP_ROOM);
});

test.each(['ru', 'tg', 'en'] as const)('the new descent is announced only after victory and only when built in %s', lang => {
  setLang(lang);
  const s = newSave();
  const cue = (id: string, built: boolean) =>
    expeditionThresholdGoal(s, id, true, true, true, true, true, true, true, true, true, true, built);
  s.abilities.push('light');
  expect(cue(BRONZE_ROOM, true)?.room).toBe(BRONZE_ROOM);
  expect(cue(RUIN_DROP_ROOM, false)).toBeNull();
  s.bosses.push('bronze');
  expect(cue(BRONZE_ROOM, false)?.room).toBe(CRYPT.room);
  const open = cue(BRONZE_ROOM, true)!;
  expect(open.room).toBe(RUIN_DROP_ROOM);
  const returnWay = cue(RUIN_DROP_ROOM, true)!;
  expect(returnWay.room).toBe(BRONZE_ROOM);
  for (const goal of [open, returnWay])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
});
