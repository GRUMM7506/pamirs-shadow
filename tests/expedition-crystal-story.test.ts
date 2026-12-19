import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM, postBronzeCheckpoint } from '../src/world/bronze-route';
import { CAVE_MOUTH_ROOM } from '../src/world/cave-mouth';
import { CRYSTAL_ROOM, crystalCheckpoint } from '../src/world/crystal-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('old Crystal slots restore upstream before Public rather than stranding past the two shutters', () => {
  const flags = { 'sogd_edict:open': 1, 'sogd_cloth:open': 1, 'fann_echo_addressed': 1, 'boss:dark': 1 };
  expect(crystalCheckpoint(flags)).toBe(NAMES_ROOM);
  expect(postBronzeCheckpoint(NAMES_ROOM, flags, ['bronze'])).toBe(CRYPT.room);
  expect(postBronzeCheckpoint(NAMES_ROOM, { ...flags, [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 }, ['bronze'])).toBe(NAMES_ROOM);
  expect(crystalCheckpoint({ [SOGD_PUBLIC]: 1 })).toBe(CRYSTAL_ROOM);
  expect(flags).not.toHaveProperty(SOGD_PUBLIC);
});

test.each(['ru', 'tg', 'en'] as const)('the journal finds only authored paths and stays readable in %s', lang => {
  setLang(lang);
  const s = newSave();
  const goal = (room: string, crystal = true) =>
    expeditionThresholdGoal(s, room, true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,crystal)!;
  expect(goal(CAVE_MOUTH_ROOM).room).toBe(CAVE_MOUTH_ROOM);
  s.saveId = CAVE_MOUTH_ROOM;
  expect(goal(CAVE_MOUTH_ROOM, false).room).toBe(NAMES_ROOM);
  const enter = goal(CAVE_MOUTH_ROOM), back = goal(CRYSTAL_ROOM);
  expect(enter).toMatchObject({ zone: 'caves', room: CRYSTAL_ROOM });
  expect(back).toMatchObject({ zone: 'caves', room: CAVE_MOUTH_ROOM });
  for (const guide of [enter, back]) expect(wrapText(guide.text,180).length, guide.text).toBeLessThanOrEqual(4);
});
