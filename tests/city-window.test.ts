import './helpers/archive169';
import { expect, test } from 'vitest';
import { validateWorld } from '../src/world/validator';
import { getRoom } from '../src/world/world';

test('у боковой ниши в Окне Дежурной есть обратный ход до получения стены и двойного прыжка', () => {
  const room = getRoom('c_dispatch_window')!;
  const rows = [...room.rows];
  for (const i of [11, 12, 13, 14]) rows[i] = rows[i]!.slice(0, -1) + '#';
  rows[15] = '#'.repeat(30);
  rows[16] = '#'.repeat(30);
  const report = validateWorld([{
    ...room, rows,
    ents: [...(room.ents ?? []).filter((e) => e.type !== 'dispatchBoard'), { type: 'start', x: 17, y: 14 }, { type: 'save', x: 27, y: 14 },
      { type: 'shrine', x: 22, y: 14, ability: 'dash' }],
  }]);
  expect(report.errors).toEqual([]);
  expect(report.warnings).toEqual([]);
});
