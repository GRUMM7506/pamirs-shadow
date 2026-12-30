import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import { UPPER_BEACON } from '../src/world/varzob-cliff';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test.each(['classic','atlas','expedition'])('Pass guidance follows the current story room only: %s', async mode => {
  vi.stubEnv('PAMIR_WORLD', mode);
  vi.resetModules();
  const { whereNext } = await import('../src/ui/wherenext');
  const s = newSave();
  s.room = 'v_camp';
  s.bosses.push('dev');
  if (mode !== 'expedition') {
    expect(whereNext(s,'v_pass')).toEqual(whereNext(s));
    expect(whereNext(s,'v_wall')).toEqual(whereNext(s));
    return;
  }
  expect(whereNext(s,'v_wall')).toMatchObject({ room: 'v_wall', text: expect.stringContaining('знак скоб') });
  s.abilities.push('wall');
  expect(whereNext(s,'v_wall')).toMatchObject({ room: 'v_pass', text: expect.stringContaining('верхнему люку') });
  expect(whereNext(s,'v_pass')).toMatchObject({ room: 'v_spring', text: expect.stringContaining('Справа') });
  expect(whereNext(s,'v_spring')).toMatchObject({ room: 'v_spring', text: expect.stringContaining('Чашма ждёт') });
  s.flags['song:water'] = 1;
  expect(whereNext(s,'v_spring')).toMatchObject({ room: 'v_upper_channel', text: expect.stringContaining('ещё раз в проём') });
  expect(whereNext(s,'v_upper_channel')).toMatchObject({ room: 'v_upper_beacon', text: expect.stringContaining('правому выходу') });
  expect(whereNext(s,'v_upper_beacon')).toMatchObject({ room: 'v_upper_beacon', text: expect.stringContaining('«Зажечь фонарь»') });
  s.visited.push('v_upper_channel');
  expect(whereNext(s,'v_spring')).toMatchObject({ room: 'v_pass', text: expect.stringContaining('сухой тропе') });
  s.flags[UPPER_BEACON] = 1;
  expect(whereNext(s,'v_spring')).toMatchObject({ room: 'v_pass' });
  expect(whereNext(s,'v_upper_channel')).toMatchObject({ room: 'v_spring' });
  expect(whereNext(s,'v_upper_beacon')).toMatchObject({ room: 'v_top' });
  expect(whereNext(s,'v_top')).toMatchObject({ room: 'v_spring' });
  expect(whereNext(s,'v_pass')).toMatchObject({ zone: 'lake', room: 'l_shore' });
  s.flags.l_supply_live = s.flags.l_lantern_lit = 1;
  expect(whereNext(s,'l_cave')).toMatchObject({ zone: 'lake', room: 'l_cave' });
});
