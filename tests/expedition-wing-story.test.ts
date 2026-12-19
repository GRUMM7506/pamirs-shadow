import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText, textWidth } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { expeditionWingLesson } from '../src/story/expedition-wings';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { CRYSTAL_ROOM } from '../src/world/crystal-route';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { canTakeWings, WING_SHRINE_ROOM, wingCheckpoint } from '../src/world/wing-shrine';

afterEach(() => setLang('ru'));

test('public testimony and grounded feet at the altar are both required for the new gift', () => {
  const altar = { bottom: 144, cx: 488 };
  const feet = { ...altar, onGround: true };
  const witnesses = { 'sogd_edict:open': 1, 'sogd_cloth:open': 1, 'lamp:r_sogd_names:23,14': 1, 'fann_echo_addressed': 1 };
  const genuine = { [SOGD_PUBLIC]: 1 };
  expect(wingCheckpoint(witnesses)).toBe(NAMES_ROOM);
  expect(wingCheckpoint(genuine)).toBe(WING_SHRINE_ROOM);
  expect(canTakeWings(witnesses, feet, altar)).toBe(false);
  expect(canTakeWings(genuine, { ...feet, onGround: false }, altar)).toBe(false);
  expect(canTakeWings(genuine, { ...feet, bottom: 176 }, altar)).toBe(false);
  expect(canTakeWings(genuine, { ...feet, cx: 507 }, altar)).toBe(false);
  expect(canTakeWings(genuine, feet, altar)).toBe(true);
});

test.each(['ru','tg','en'] as const)('the journal separates earning, practice and the real return in %s', lang => {
  setLang(lang);
  const s = newSave();
  const goal = (id: string, built = true) =>
    expeditionThresholdGoal(s,id,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,built)!;
  expect(goal(WING_SHRINE_ROOM).room).toBe(NAMES_ROOM);
  expect(goal(CRYSTAL_ROOM).room).not.toBe(WING_SHRINE_ROOM);
  s.flags[SOGD_PUBLIC] = 1;
  expect(goal(CRYSTAL_ROOM,false).room).not.toBe(WING_SHRINE_ROOM);
  expect(goal(CRYSTAL_ROOM).room).toBe(WING_SHRINE_ROOM);
  const learn = goal(WING_SHRINE_ROOM);
  expect(learn.room).toBe(WING_SHRINE_ROOM);
  s.abilities.push('double');
  const practice = goal(WING_SHRINE_ROOM);
  expect(practice.room).toBe(CRYSTAL_ROOM);
  expect(goal(CRYSTAL_ROOM).room).not.toBe(WING_SHRINE_ROOM);
  expect(learn.text).not.toEqual(practice.text);
  for (const g of [learn, practice]) expect(wrapText(g.text,180).length).toBeLessThanOrEqual(4);
  const lesson = expeditionWingLesson[lang];
  expect(textWidth(lesson.title,2)).toBeLessThan(264);
  expect(wrapText(lesson.hint,260).length).toBeLessThanOrEqual(4);
  expect(lesson.title).not.toMatch(/’/u);
});
