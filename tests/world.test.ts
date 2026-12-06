import { describe, expect, it } from 'vitest';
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
