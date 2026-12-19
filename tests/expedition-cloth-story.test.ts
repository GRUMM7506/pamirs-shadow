import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { BRONZE_ROOM, CLOTH_ROOM, EDICT_ROOM, postBronzeCheckpoint } from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_EDICT } from '../src/world/sogd-edict';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));
const cloth = 'sogd_cloth:open';

test('an old record does not forge a reachable approach or alter either piece of evidence', () => {
  const archived = { [cloth]: 1, [SOGD_EDICT.flag]: 1 };
  const ready = { ...archived, [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 };
  expect(postBronzeCheckpoint(CLOTH_ROOM, archived, ['bronze'])).toBe(CRYPT.room);
  expect(postBronzeCheckpoint(CLOTH_ROOM, ready, [])).toBe(BRONZE_ROOM);
  expect(postBronzeCheckpoint(CLOTH_ROOM, ready, ['bronze'])).toBe(CLOTH_ROOM);
  expect(postBronzeCheckpoint(CLOTH_ROOM, { ...ready, 'boss:bronze': 1 }, [])).toBe(CLOTH_ROOM);
  expect(ready).toEqual({ ...archived, [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 });
});

test.each(['ru', 'tg', 'en'] as const)('journal honors the two independent records and does not advertise sealed rooms in %s', lang => {
  setLang(lang);
  const s = newSave();
  const cue = (id: string, built = true) =>
    expeditionThresholdGoal(s, id, true,true,true,true,true,true,true,true,true,true,true,true,built);
  expect(cue(CLOTH_ROOM, false)).toBeNull();
  expect(cue(CLOTH_ROOM)?.room).toBe('r_shrine');
  s.abilities.push('light');
  const firstCloth = cue(CLOTH_ROOM)!;
  expect(firstCloth.room).toBe(CLOTH_ROOM);
  s.flags[cloth] = 1;
  const noEdict = cue(CLOTH_ROOM)!;
  expect(noEdict.room).toBe(EDICT_ROOM);
  expect(cue(EDICT_ROOM)?.room).toBe(EDICT_ROOM);
  s.flags[SOGD_EDICT.flag] = 1;
  const completed = cue(CLOTH_ROOM)!;
  expect(completed.room).toBe(EDICT_ROOM);
  const fromEdict = cue(EDICT_ROOM)!;
  expect(fromEdict.room).toBe(CLOTH_ROOM);
  for (const goal of [firstCloth, noEdict, completed, fromEdict])
    expect(wrapText(goal.text,180).length,goal.text).toBeLessThanOrEqual(4);
});
