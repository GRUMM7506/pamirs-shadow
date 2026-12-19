import { afterEach, expect, test } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { FANN_ASCENT_ROOM as ASCENT, ascentCheckpoint } from '../src/world/fann-ascent';
import { FANN_MAZE_ROOM as MAZE } from '../src/world/fann-maze';
import { FANN_ROOTS_ROOM as ROOTS } from '../src/world/fann-roots';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

afterEach(() => setLang('ru'));
const built = [true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true] as const;

test('archived echo evidence does not open an authored shaft checkpoint behind the public reading', () => {
  expect(ascentCheckpoint({fann_echo_addressed:1,'boss:dark':1,'sogd_edict:open':1})).toBe(NAMES_ROOM);
  expect(ascentCheckpoint({[SOGD_PUBLIC]:1})).toBe(ASCENT);
});

test.each(['ru','tg','en'] as const)('correct return without Wings, delayed exercise with Wings, and no future promises (%s)', lang => {
  setLang(lang);
  const s=newSave(), goal=(id:string, enabled=true)=>expeditionThresholdGoal(s,id,...built,enabled);
  expect(goal(ASCENT)?.room).toBe(NAMES_ROOM);
  s.flags[SOGD_PUBLIC]=1;
  s.saveId=ROOTS;
  expect(goal(ROOTS,false)?.room).toBe(MAZE);
  expect(goal(ROOTS)?.room).toBe(MAZE);
  expect(goal(ASCENT)?.room).toBe(ROOTS);
  s.abilities.push('double');
  expect(goal(ROOTS)?.room).toBe(ASCENT);
  expect(goal(ASCENT)?.room).toBe(ASCENT);
  for (const id of [ROOTS, ASCENT]) {
    const body=goal(id)!.text;
    expect(wrapText(body,180).length,body).toBeLessThanOrEqual(4);
  }
});
