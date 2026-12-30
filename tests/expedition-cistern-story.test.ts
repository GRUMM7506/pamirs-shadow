import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { BRONZE_ROOM, CISTERN_ROOM, CLOTH_ROOM, GATE_INSIDE_ROOM, postBronzeCheckpoint } from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_EDICT } from '../src/world/sogd-edict';
import { SOGD_CLOTH } from '../src/world/sogd-cloth';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('the court checkpoint takes the old open gate prerequisites, not testimony or public opening', () => {
  const prereqs = { [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 };
  const archived = { [SOGD_PUBLIC]: 1, [SOGD_EDICT.flag]: 1, [SOGD_CLOTH.flag]: 1 };
  expect(postBronzeCheckpoint(CISTERN_ROOM, archived, ['bronze'])).toBe(CRYPT.room);
  expect(postBronzeCheckpoint(CISTERN_ROOM, { ...prereqs, ...archived }, [])).toBe(BRONZE_ROOM);
  expect(postBronzeCheckpoint(CISTERN_ROOM, prereqs, ['bronze'])).toBe(CISTERN_ROOM);
  expect(postBronzeCheckpoint(CISTERN_ROOM, { ...prereqs, 'boss:bronze': 1 }, [])).toBe(CISTERN_ROOM);
  expect(prereqs).toEqual({ [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 });
});

test.each(['ru', 'tg', 'en'] as const)('the court points to the open way in %s, never the bricked arch', lang => {
  setLang(lang);
  const s = newSave();
  const cue = (room: string, built = true) =>
    expeditionThresholdGoal(s, room, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, built);
  expect(cue(CISTERN_ROOM, false)).toBeNull();
  const into = cue(GATE_INSIDE_ROOM)!;
  const back = cue(CISTERN_ROOM)!;
  expect(into.room).toBe(CISTERN_ROOM);
  expect(back.room).toBe(GATE_INSIDE_ROOM);
  s.flags[SOGD_EDICT.flag] = s.flags[SOGD_CLOTH.flag] = 1;
  expect(cue(CISTERN_ROOM)).toEqual(back);
  s.flags[SOGD_PUBLIC] = 1;
  const short = cue(CISTERN_ROOM)!;
  expect(short.room).toBe(CLOTH_ROOM);
  for (const goal of [into, back, short]) expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
});
