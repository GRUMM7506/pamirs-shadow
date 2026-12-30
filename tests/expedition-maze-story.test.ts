import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { CRYSTAL_ROOM } from '../src/world/crystal-route';
import { FANN_MAZE_ROOM as MAZE, mazeCheckpoint } from '../src/world/fann-maze';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { WING_SHRINE_ROOM as WINGS } from '../src/world/wing-shrine';

const built = Array.from({ length: 20 }, () => true);
afterEach(() => setLang('ru'));

test('Fork recovery trusts the public reading rather than old names evidence or visit marks', () => {
  expect(mazeCheckpoint({ 'sogd_edict:open': 1, 'sogd_cloth:open': 1, 'lamp:r_sogd_names:23,14': 1 })).toBe(NAMES_ROOM);
  expect(mazeCheckpoint({ [SOGD_PUBLIC]: 0 })).toBe(NAMES_ROOM);
  expect(mazeCheckpoint({ [SOGD_PUBLIC]: 1 })).toBe(MAZE);
});

test.each(['ru', 'tg', 'en'] as const)('Fork directions leave the old route intact until the room is playable (%s)', lang => {
  setLang(lang);
  const save = newSave();
  const directions = (room: string, maze = true) => expeditionThresholdGoal(save, room, true, true, ...built.slice(0, 17), true, maze);
  // Authored world preflight must not expose the Fork before its room exists.
  expect(directions(MAZE, false)?.room).not.toBe(MAZE);
  expect(directions(MAZE)?.room).toBe(NAMES_ROOM);
  save.flags[SOGD_PUBLIC] = 1;
  expect(directions(MAZE)?.room).toBe(WINGS);
  expect(directions(WINGS)?.room).toBe(WINGS);
  expect(directions(CRYSTAL_ROOM)?.room).toBe(WINGS);
  save.abilities.push('double');
  expect(directions(WINGS, false)?.room).toBe(CRYSTAL_ROOM);
  expect(directions(WINGS)?.room).toBe(MAZE);
  expect(directions(MAZE)?.room).toBe(CRYSTAL_ROOM);
  for (const id of [WINGS, MAZE, CRYSTAL_ROOM]) {
    const goal = directions(id)!;
    expect(wrapText(goal.text, 180).length).toBeLessThanOrEqual(5);
  }
});
