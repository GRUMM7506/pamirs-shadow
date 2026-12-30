import './helpers/archive169';
import { describe, expect, it } from 'vitest';
import { wrapText } from '../src/gfx/font';
import { newSave } from '../src/game/save';
import { whereNext } from '../src/ui/wherenext';
import { LAKE_GUIDE as GUIDE } from '../src/world/lake-guide';

function lakeSave() {
  const s = newSave();
  s.abilities.push('dash', 'pogo', 'wall', 'swim');
  s.flags['boss:serpent'] = 1;
  s.flags['boss:dev'] = 1;
  return s;
}

describe('Маршрут проводника Искандеркуля на карте и в журнале', () => {
  it('не ведёт к запертой Глубине до возвращения к Зебо', () => {
    const s = lakeSave();
    expect(whereNext(s)).toMatchObject({ zone: 'lake', room: 'l_guide_inlet', text: expect.stringContaining('Зебо') });
    s.flags[GUIDE.line] = 1;
    expect(whereNext(s)).toMatchObject({ zone: 'lake', room: 'l_guide_bell', text: expect.stringContaining('Звонок') });
    s.flags[GUIDE.bell] = 1;
    expect(whereNext(s)).toMatchObject({ zone: 'lake', room: 'l_guide_inlet', text: expect.stringContaining('флажком') });
    s.flags[GUIDE.done] = 1;
    expect(whereNext(s)).toMatchObject({ zone: 'lake', room: 'l_deep' });
  });

  it.each(['флаг', 'список'] as const)('старый слот после Наҳанга (%s) не требует проводника', (source) => {
    const s = lakeSave();
    s.visited.push('r_hall1');
    if (source === 'флаг') s.flags['boss:nahang'] = 1;
    else s.bosses.push('nahang');
    expect(whereNext(s)).toMatchObject({ zone: 'ruins', room: 'r_shrine' });
  });
});

it('после Наҳанга ведёт к верхнему потоку, а со Ступеней к смотрителю', () => {
  const s = lakeSave();
  s.bosses.push('nahang');
  const outlet = whereNext(s);
  expect(outlet).toMatchObject({ zone: 'lake', room: 'l_tunnel', text: expect.stringContaining('Верхний поток') });
  expect(wrapText(outlet.text, 180)).toHaveLength(2);
  for (const room of ['r_stair', 'r_watch', 'r_threshold_yard']) {
    s.visited = [room];
    const ruins = whereNext(s);
    expect(ruins).toMatchObject({ zone: 'ruins', room: 'r_threshold_yard' });
    expect(wrapText(ruins.text, 180)).toHaveLength(2);
  }
});
