import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { CAVE_MOUTH_ROOM, caveMouthCheckpoint } from '../src/world/cave-mouth';
import { NAMES_ROOM, RUIN_DROP_ROOM, postBronzeCheckpoint } from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { SOGD_NAMES } from '../src/world/sogd-names';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('old route markers and past wins do not strand an imported slot behind two sealed gates', () => {
  const [edict, cloth] = SOGD_NAMES.needs;
  const old = { [edict]: 1, [cloth]: 1, [SOGD_NAMES.lampKey]: 1, [SOGD_NAMES.lamp]: 1, 'boss:dark': 1 };
  const entry = caveMouthCheckpoint(old);
  expect(entry).toBe(NAMES_ROOM);
  expect(postBronzeCheckpoint(entry, old, [])).toBe(CRYPT.room);
  expect(postBronzeCheckpoint(entry, { ...old, [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 }, ['bronze'])).toBe(NAMES_ROOM);
  expect(caveMouthCheckpoint({ [SOGD_PUBLIC]: 1 })).toBe(CAVE_MOUTH_ROOM);
  expect(old).not.toHaveProperty(SOGD_PUBLIC);
});

test.each(['ru', 'tg', 'en'] as const)('the cave journal finds the real entrances and only an existing samovar in %s', lang => {
  setLang(lang);
  const s = newSave();
  const goal = (room: string, built = true) =>
    expeditionThresholdGoal(s, room, true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,built)!;
  expect(goal(NAMES_ROOM).room).not.toBe(CAVE_MOUTH_ROOM);
  expect(goal(RUIN_DROP_ROOM).room).not.toBe(CAVE_MOUTH_ROOM);
  s.flags[SOGD_PUBLIC] = 1;
  const fromNames = goal(NAMES_ROOM), fromDrop = goal(RUIN_DROP_ROOM), rest = goal(CAVE_MOUTH_ROOM);
  expect(fromNames).toMatchObject({ zone: 'caves', room: CAVE_MOUTH_ROOM });
  expect(fromDrop).toMatchObject({ zone: 'caves', room: CAVE_MOUTH_ROOM });
  expect(rest).toMatchObject({ zone: 'caves', room: CAVE_MOUTH_ROOM });
  expect(goal(NAMES_ROOM, false).room).not.toBe(CAVE_MOUTH_ROOM);
  s.saveId = CAVE_MOUTH_ROOM;
  const back = goal(CAVE_MOUTH_ROOM);
  expect(back).toMatchObject({ zone: 'ruins', room: NAMES_ROOM });
  for (const g of [fromNames, fromDrop, rest, back]) expect(wrapText(g.text,180).length,g.text).toBeLessThanOrEqual(4);
});
