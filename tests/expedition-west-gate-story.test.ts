import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { BRONZE_ROOM, CLOTH_ROOM, EDICT_ROOM, postBronzeCheckpoint, WEST_GATE_ROOM } from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_EDICT } from '../src/world/sogd-edict';
import { SOGD_CLOTH } from '../src/world/sogd-cloth';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('public history survives an old incompatible gate checkpoint without unlocking an approach', () => {
  const recorded = { [SOGD_PUBLIC]:1, [SOGD_EDICT.flag]:1 };
  const ready = { ...recorded, [CRYPT.open]:1, [SOGD_SHUTTERS]:1 };
  expect(postBronzeCheckpoint(WEST_GATE_ROOM, recorded, ['bronze'])).toBe(CRYPT.room);
  expect(postBronzeCheckpoint(WEST_GATE_ROOM, ready, [])).toBe(BRONZE_ROOM);
  expect(postBronzeCheckpoint(WEST_GATE_ROOM, ready, ['bronze'])).toBe(WEST_GATE_ROOM);
  expect(ready).toEqual({ ...recorded, [CRYPT.open]:1, [SOGD_SHUTTERS]:1 });
});

test.each(['ru', 'tg', 'en'] as const)('guide points to the actual exterior and no unbuilt door in %s', lang => {
  setLang(lang);
  const s = newSave();
  const cue = (id: string, built = true) =>
    expeditionThresholdGoal(s,id,true,true,true,true,true,true,true,true,true,true,true,true,true,built);
  s.flags[SOGD_CLOTH.flag]=1;
  expect(cue(CLOTH_ROOM)?.room).toBe(EDICT_ROOM);
  s.flags[SOGD_EDICT.flag]=1;
  expect(cue(CLOTH_ROOM,false)?.room).toBe(EDICT_ROOM);
  expect(cue(WEST_GATE_ROOM,false)).toBeNull();
  const approach=cue(CLOTH_ROOM)!;
  expect(approach.room).toBe(WEST_GATE_ROOM);
  const outward=cue(WEST_GATE_ROOM)!;
  expect(outward.room).toBe(WEST_GATE_ROOM);
  s.flags[SOGD_PUBLIC]=1;
  const restored=cue(WEST_GATE_ROOM)!;
  expect(restored.room).toBe(WEST_GATE_ROOM);
  expect(outward.text).not.toBe(restored.text);
  for(const goal of [approach,outward,restored])
    expect(wrapText(goal.text,180).length,goal.text).toBeLessThanOrEqual(4);
});
