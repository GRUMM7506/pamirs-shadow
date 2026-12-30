import './helpers/archive169';
import { describe, expect, it } from 'vitest';
import { newSave } from '../src/game/save';
import { whereNext } from '../src/ui/wherenext';
import { UPPER_BEACON } from '../src/world/varzob-cliff';

function afterDev() {
  const s = newSave();
  s.abilities.push('dash', 'pogo', 'wall');
  s.flags['boss:serpent'] = 1;
  s.flags['boss:dev'] = 1;
  return s;
}

describe('Куда идти после Дева', () => {
  it('отмечает Горячий ключ и фонарь, а не святилище за закрытой решёткой', () => {
    const s = afterDev();
    expect(whereNext(s)).toMatchObject({ zone: 'varzob', room: 'v_spring', text: expect.stringContaining('взберись по стене') });
    s.visited.push('v_upper_channel');
    expect(whereNext(s)).toMatchObject({ room: 'v_upper_beacon', text: expect.stringContaining('Зажги фонарь') });
    s.flags[UPPER_BEACON] = 1;
    expect(whereNext(s)).toMatchObject({ zone: 'lake', room: 'l_cave' });
  });

  it('сохраняет поздние пути, если старый слот уже умеет плавать', () => {
    const s = afterDev();
    s.abilities.push('swim');
    expect(whereNext(s)).toMatchObject({ zone: 'lake', room: 'l_guide_inlet' });
  });

  it.each(['flag', 'list'])('победа над Наҳангом обходит требование фонаря (%s)', (source) => {
    const s = afterDev();
    if (source === 'flag') s.flags['boss:nahang'] = 1;
    else s.bosses.push('nahang');
    expect(whereNext(s)).toMatchObject({ zone: 'lake', room: 'l_cave' });
  });
});
