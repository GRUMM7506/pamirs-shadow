import { describe, expect, it } from 'vitest';
import { T } from '../src/engine/tilemap';
import { parseRoom } from '../src/world/room';
import { allRooms } from '../src/world/world';
import { validateWorld } from '../src/world/validator';

describe('Мир', () => {
  const rep = validateWorld(allRooms(), { start: 'c_roof', final: 'h_throne' });
  it('валидатор проходимости: без ошибок', () => {
    expect(rep.errors).toEqual([]);
  });
  it('все комнаты достижимы, их 70+', () => {
    expect(rep.totalRooms).toBeGreaterThanOrEqual(70);
    expect(rep.reachableRooms).toBe(rep.totalRooms);
  });
  it('способности выдаются в задуманном порядке', () => {
    const ab = rep.order.filter((o) => o.startsWith('ab:')).map((o) => o.split(' ')[0]);
    expect(ab).toEqual(['ab:dash', 'ab:pogo', 'ab:wall', 'ab:swim', 'ab:light', 'ab:double', 'ab:hook']);
  });
  it('все шесть стражей побеждаются до финала', () => {
    for (const b of ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow']) expect(rep.order.some((o) => o.startsWith('flag:boss:' + b))).toBe(true);
  });
});

describe('Вода в комнатах', () => {
  it('вся вода лежит в берегах: ни сбоку, ни снизу у неё нет воздуха', () => {
    const bad: string[] = [];
    for (const def of allRooms()) {
      const m = parseRoom(def).map;
      const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= m.w || y >= m.h ? -1 : m.data[y * m.w + x]!);
      const holds = (t: number): boolean => t === -1 || t === T.SOLID || t === T.ICE || t === T.WATER || t === T.BREAK || t === T.FAKE;
      for (let y = 0; y < m.h; y++)
        for (let x = 0; x < m.w; x++) {
          if (at(x, y) !== T.WATER) continue;
          if (!holds(at(x - 1, y)) || !holds(at(x + 1, y)) || !holds(at(x, y + 1))) bad.push(`${def.id}:${x},${y}`);
        }
    }
    expect(bad).toEqual([]);
  });
  it('враг, поставленный в воду, не оставляет в ней дыру', () => {
    const rows = Array.from({ length: 17 }, (_, y) => (y === 14 ? '#~~~~f~~~~j~~~~~~~~~~~~~~~~~~#' : y > 14 ? '#'.repeat(30) : '#' + '.'.repeat(28) + '#'));
    const pr = parseRoom({ id: 't', zone: 'lake', x: 0, y: 0, w: 1, h: 1, rows });
    expect(pr.map.data[14 * 30 + 5]).toBe(T.WATER);
    expect(pr.map.data[14 * 30 + 10]).toBe(T.WATER);
    expect(pr.ents.map((e) => e.kind)).toEqual(['fish', 'jelly']);
  });
});
