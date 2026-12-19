import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { BRONZE_ROOM, GATE_INSIDE_ROOM, postBronzeCheckpoint, WEST_GATE_ROOM } from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_EDICT } from '../src/world/sogd-edict';
import { SOGD_CLOTH } from '../src/world/sogd-cloth';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

afterEach(() => setLang('ru'));

test('reading the inside face is not an imported gate, evidence, or traversal unlock', () => {
  const recorded = { [SOGD_PUBLIC]:1, [SOGD_EDICT.flag]:1, [SOGD_CLOTH.flag]:1 };
  const open = { [CRYPT.open]:1, [SOGD_SHUTTERS]:1 };
  const snapshot = {...recorded, ...open};
  expect(postBronzeCheckpoint(GATE_INSIDE_ROOM, recorded, ['bronze'])).toBe(CRYPT.room);
  expect(postBronzeCheckpoint(GATE_INSIDE_ROOM, snapshot, [])).toBe(BRONZE_ROOM);
  expect(postBronzeCheckpoint(GATE_INSIDE_ROOM, open, ['bronze'])).toBe(GATE_INSIDE_ROOM);
  expect(postBronzeCheckpoint(GATE_INSIDE_ROOM, {...snapshot,'boss:bronze':1}, [])).toBe(GATE_INSIDE_ROOM);
  expect(snapshot).toEqual({...recorded, ...open});
});

test.each(['ru','tg','en'] as const)('guide connects the real hatch in %s and not the unbuilt exits', lang => {
  setLang(lang);
  const s=newSave();
  const cue=(id:string,built:boolean) =>
    expeditionThresholdGoal(s,id,true,true,true,true,true,true,true,true,true,true,true,true,true,true,built);
  expect(cue(GATE_INSIDE_ROOM,false)).toBeNull();
  const outside=cue(WEST_GATE_ROOM,false)!;
  expect(outside.room).toBe(WEST_GATE_ROOM);
  const into=cue(WEST_GATE_ROOM,true)!;
  expect(into.room).toBe(GATE_INSIDE_ROOM);
  const back=cue(GATE_INSIDE_ROOM,true)!;
  expect(back.room).toBe(WEST_GATE_ROOM);
  s.flags[SOGD_PUBLIC]=1;
  expect(cue(WEST_GATE_ROOM,true)).toEqual(into);
  expect(cue(GATE_INSIDE_ROOM,true)).toEqual(back);
  for(const goal of [outside,into,back])
    expect(wrapText(goal.text,180).length,goal.text).toBeLessThanOrEqual(4);
});
