import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { BRONZE_ROOM, EDICT_ROOM, postBronzeCheckpoint, RUIN_DROP_ROOM } from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('old Edict evidence is not itself a substitute for a reachable room address', () => {
  const archived = { 'sogd_edict:open':1 };
  const ready = { ...archived, [CRYPT.open]: 1, [SOGD_SHUTTERS]: 1 };
  expect(postBronzeCheckpoint(EDICT_ROOM, archived, ['bronze'])).toBe(CRYPT.room);
  expect(postBronzeCheckpoint(EDICT_ROOM, ready, [])).toBe(BRONZE_ROOM);
  expect(postBronzeCheckpoint(EDICT_ROOM, ready, ['bronze'])).toBe(EDICT_ROOM);
  expect(postBronzeCheckpoint(EDICT_ROOM, { ...ready, 'boss:bronze':1 }, [])).toBe(EDICT_ROOM);
  expect(ready).toEqual({ ...archived, [CRYPT.open]:1, [SOGD_SHUTTERS]:1 });
});

test.each(['ru', 'tg', 'en'] as const)('the new order has a truthful room cue in %s without spoiling Cloth', lang => {
  setLang(lang);
  const s = newSave();
  const cue = (id: string, built: boolean) =>
    expeditionThresholdGoal(s, id, true, true, true, true, true, true, true, true, true, true, true, built);
  expect(cue(RUIN_DROP_ROOM, false)?.room).toBe(BRONZE_ROOM);
  expect(cue(EDICT_ROOM, false)).toBeNull();
  const approach = cue(RUIN_DROP_ROOM, true)!;
  expect(approach.room).toBe(EDICT_ROOM);
  const withoutGift = cue(EDICT_ROOM,true)!;
  expect(withoutGift.room).toBe('r_shrine');
  s.abilities.push('light');
  const reveal = cue(EDICT_ROOM, true)!;
  expect(reveal.room).toBe(EDICT_ROOM);
  s.flags['sogd_edict:open'] = 1;
  const reread = cue(EDICT_ROOM, true)!;
  expect(reread.room).toBe(RUIN_DROP_ROOM);
  for(const goal of [approach, withoutGift, reveal, reread])
    expect(wrapText(goal.text,180).length,goal.text).toBeLessThanOrEqual(4);
});
