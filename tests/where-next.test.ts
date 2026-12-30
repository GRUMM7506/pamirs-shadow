import { describe, expect, it } from 'vitest';
import { wrapText } from '../src/gfx/font';
import { newSave, restoreGuardianFlags, type SaveData } from '../src/game/save';
import { whereNext } from '../src/ui/wherenext';

const fan = (): SaveData => {
  const s = newSave();
  s.abilities = ['dash', 'pogo', 'wall', 'swim', 'light', 'double'];
  s.visited.push('k_entry');
  for (const boss of ['serpent', 'dev', 'nahang', 'bronze']) s.flags['boss:' + boss] = 1;
  return s;
};
const pamir = (): SaveData => {
  const s = fan();
  s.flags['boss:dark'] = 1;
  s.abilities.push('hook');
  return s;
};

function shows(s: SaveData, room: string, localText?: string): void {
  const goal = whereNext(s);
  expect(goal.room).toBe(room);
  if (localText) {
    expect(goal.text).toContain(localText);
    expect(wrapText(goal.text, 180).length).toBeLessThanOrEqual(2);
  }
}

describe('журнал и карта ведут к текущему действию', () => {
  it('после Барса обещает настоящий Тронный зал Classic, а не архивную смену', () => {
    const s = pamir();
    shows(s, 'p_peak');
    s.bosses.push('leopard');
    shows(s, 'h_throne', 'Тень ждёт на троне');
    s.visited.push('h_gate');
    shows(s, 'h_throne');
  });
});

it('восстанавливает известные победы для печатей, но не меняет исход и посторонние флаги', () => {
  const s = pamir();
  s.bosses = ['dev', 'leopard', 'shadow', 'tigran', 'unknown'];
  s.flags['boss:dev'] = 2;
  s.flags['song:wind'] = 1;
  restoreGuardianFlags(s);
  restoreGuardianFlags(s); // повторная загрузка идемпотентна
  expect(s.flags['boss:dev']).toBe(2);
  expect(s.flags['boss:leopard']).toBe(1);
  expect(s.flags['song:wind']).toBe(1);
  for (const id of ['shadow', 'tigran', 'unknown']) expect(s.flags['boss:' + id]).toBeUndefined();
  expect(s.ending).toBeNull();
});
