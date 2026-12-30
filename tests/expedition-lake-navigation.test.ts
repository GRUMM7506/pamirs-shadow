import { afterEach, expect, test, vi } from 'vitest';
import { wrapText } from '../src/gfx/font';
import { setLang } from '../src/ui/i18n';
import { newSave } from '../src/game/save';
import { expeditionLakeGoal } from '../src/story/expedition-lake-route';

afterEach(() => {
  setLang('ru');
  vi.unstubAllEnvs();
  vi.resetModules();
});

test('Lake goals follow an open approach instead of pointing across gates', () => {
  const s = newSave();
  // The journal must work between checkpoints, with only current progress.
  s.room = 'v_camp';
  const check = (here: string, next: string | null, cue: string) => {
    expect(expeditionLakeGoal(s, here)).toMatchObject({ zone: 'lake', room: next, text: expect.stringContaining(cue) });
  };
  check('l_aqueduct','l_shallows','рывок на вершине');
  check('l_shallows','l_shallows','руби');
  s.flags.l_supply_live = 1;
  check('l_shallows','l_shore','верхний люк справа');
  check('l_shore','l_cliffs','полок');
  check('l_cliffs','l_village','средней полке');
  check('l_village','l_village','стрелка на зелёном');
  s.flags.l_lantern_lit = 1;
  check('l_village','l_pier','левую решётку');
  check('l_pier','l_ruinsub','не в узкий люк');
  check('l_ruinsub','l_cave','сухим мосткам');
  check('l_cave','l_cave','коснись чаши');
  s.abilities.push('swim');
  check('l_cave','l_guide_inlet','только после звонка');
  check('l_guide_inlet','l_guide_current','влево');
  check('l_guide_current','l_guide_bell','боковой выход');
  check('l_guide_bell','l_guide_bell','язык колокола справа');
  check('l_reeds','l_ruinsub','Грот');
  check('l_reflect','l_reeds','подводный проём');
  s.flags.l_guide_done = 1;
  check('l_guide_bell','l_guide_current','правому боковому выходу');
  check('l_guide_current','l_guide_inlet','верхнему выходу справа');
  check('l_guide_inlet','l_cave','направо');
  check('l_cave','l_tunnel','Нижний люк уже открыт');
  check('l_tunnel','l_wreck','каменные');
  check('l_wreck','l_wreck','Саодат');
  s.flags['talk:expedition:trapped'] = 1;
  check('l_wreck','l_deep','Насос');
  check('l_deep','l_deep','колоколов');
  s.flags.l_hold_drained = 1;
  check('l_deep','l_wreck','Вернись');
  check('l_shallows','l_deep','под западным щитом');
  check('l_wreck','l_wreck','Поговори');
  s.flags.l_boat_log = 1;
  check('l_wreck',null,'Дальше путь пока закрыт');
  expect(expeditionLakeGoal(s,'v_camp')).toBeNull();
  expect(expeditionLakeGoal(s,'l_boss')).toBeNull();
});

test('the built Panjakent seam follows victory without swallowing Saodat’s objective', () => {
  const s = newSave();
  s.abilities.push('swim');
  Object.assign(s.flags, { l_supply_live: 1, l_lantern_lit: 1, l_guide_done: 1 });
  const step = (room: string) => expeditionLakeGoal(s, room, true);
  expect(step('l_tunnel')).toMatchObject({ room: 'l_wreck' });
  s.flags.l_hold_drained = 1;
  s.flags.l_boat_log = 1;
  expect(step('l_tunnel')).toMatchObject({ room: 'l_wreck', text: expect.stringContaining('закрыта') });
  expect(step('l_wreck')).toMatchObject({ room: 'l_deep', text: expect.stringContaining('Наҳанга') });
  expect(step('l_deep')).toMatchObject({ room: 'l_deep', text: expect.stringContaining('медным колоколом') });
  s.flags['boss:nahang'] = 1;
  expect(step('l_tunnel')).toMatchObject({ zone: 'ruins', room: 'r_stair', text: expect.stringContaining('слева внизу') });
  expect(step('l_wreck')).toMatchObject({ room: 'l_tunnel', text: expect.stringContaining('Саодат') });
  expect(step('l_deep')).toMatchObject({ room: 'l_wreck', text: expect.stringContaining('Насос') });
  delete s.flags.l_hold_drained;
  delete s.flags.l_boat_log;
  expect(step('l_tunnel')).toMatchObject({ zone: 'ruins', room: 'r_stair' });
  delete s.flags['boss:nahang'];
  s.bosses.push('nahang');
  expect(step('l_tunnel')).toMatchObject({ zone: 'ruins', room: 'r_stair' });
  expect(expeditionLakeGoal(s, 'l_tunnel', false)).toMatchObject({ room: 'l_wreck' });
  expect(step('r_stair')).toMatchObject({ zone: 'ruins', room: 'r_stair', text: expect.stringContaining('справа') });
});

test('a newly built Watchtower replaces the closed western approach, and its mural is optional', () => {
  const s = newSave();
  expect(expeditionLakeGoal(s, 'r_watch', true, false)).toBeNull();
  for (const lang of ['ru', 'tg', 'en'] as const) {
    setLang(lang);
    for (const room of ['r_stair', 'r_watch']) {
      const before = expeditionLakeGoal(s, room, true, true)!;
      expect(before).toMatchObject({ zone: 'ruins', room: 'r_watch' });
      expect(wrapText(before.text, 180).length, `${room}/${lang}`).toBeLessThanOrEqual(4);
    }
    s.frescoes.push('ruins_watch');
    const after = expeditionLakeGoal(s, 'r_watch', true, true)!;
    expect(after.room).toBe('r_watch');
    expect(wrapText(after.text, 180).length, lang).toBeLessThanOrEqual(4);
    if (lang === 'ru') expect(after.text).toContain('справа');
    s.frescoes.pop();
  }
});

test('the Current advertises the flooded Watchtower shortcut only after a real win', () => {
  const s = newSave();
  Object.assign(s.flags, { l_supply_live: 1, l_lantern_lit: 1, l_guide_done: 1, l_hold_drained: 1, l_boat_log: 1 });
  s.abilities.push('swim');
  expect(expeditionLakeGoal(s, 'l_guide_current', true, true)?.room).not.toBe('r_watch');
  s.bosses.push('nahang');
  expect(expeditionLakeGoal(s, 'l_guide_current', true, false)?.room).not.toBe('r_watch');
  for (const lang of ['ru', 'tg', 'en'] as const) {
    setLang(lang);
    const cue = expeditionLakeGoal(s, 'l_guide_current', true, true)!;
    expect(cue).toMatchObject({ zone: 'ruins', room: 'r_watch' });
    expect(wrapText(cue.text, 180).length, lang).toBeLessThanOrEqual(4);
  }
});

test('the longest Lake prompts fit the journal in Russian, Tajik and English', () => {
  const s = newSave();
  const rooms = ['l_aqueduct','l_shallows','l_cave','l_ruinsub','l_pier','l_village','l_cliffs','l_shore',
    'l_guide_inlet','l_guide_current','l_guide_bell','l_reflect','l_reeds','l_wreck','l_tunnel','l_deep','r_stair'];
  const advance = [() => {}, () => {s.flags.l_supply_live = 1;}, () => {s.flags.l_lantern_lit = 1;},
    () => {s.abilities.push('swim');}, () => {s.flags.l_guide_done = 1;},
    () => {s.flags['talk:expedition:trapped'] = 1;}, () => {s.flags.l_hold_drained = 1;},
    () => {s.flags.l_boat_log = 1;}, () => {s.flags['boss:nahang'] = 1;}];
  for (const step of advance) {
    step();
    for (const lang of ['ru','tg','en'] as const) {
      setLang(lang);
      for (const id of rooms) {
        for (const built of [false, true]) {
          const guidance = expeditionLakeGoal(s, id, built);
          if (id === 'r_stair' && !built) expect(guidance).toBeNull();
          else expect(wrapText(guidance!.text, 180).length, `${id}/${lang}: ${guidance!.text}`).toBeLessThanOrEqual(4);
        }
      }
    }
  }
});

test.each(['classic', 'atlas', 'expedition'])('live room reaches journal selector only in story mode %s', async mode => {
  vi.stubEnv('PAMIR_WORLD', mode);
  vi.resetModules();
  const { whereNext } = await import('../src/ui/wherenext');
  const s = newSave();
  s.room = 'v_camp';
  const previous = whereNext(s);
  expect(whereNext(s,'v_camp')).toEqual(previous);
  if (mode === 'expedition') expect(whereNext(s,'l_aqueduct')).toMatchObject({ zone: 'lake', room: 'l_shallows' });
  else expect(whereNext(s,'l_aqueduct')).toEqual(previous);
});
