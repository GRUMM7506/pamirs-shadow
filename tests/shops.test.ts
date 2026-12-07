import { describe, expect, it } from 'vitest';
import { AMULETS, SHOPS } from '../src/game/amulets';
import { NPCS } from '../src/game/lore';
import { parseRoom } from '../src/world/room';
import { allRooms } from '../src/world/world';

describe('Лавки', () => {
  const stalls = allRooms().flatMap((r) =>
    parseRoom(r)
      .ents.filter((e) => e.type === 'merchant')
      .map((e) => ({ room: r, shop: typeof e.shop === 'string' ? e.shop : 'city' })),
  );
  it('лавок четыре, каждая в своей зоне', () => {
    expect(stalls.map((s) => s.shop).sort()).toEqual(Object.keys(SHOPS).sort());
    expect(new Set(stalls.map((s) => s.room.zone)).size).toBe(4);
  });
  it('каждый амулет и оба шнурка продаются ровно в одной лавке', () => {
    const all = Object.values(SHOPS).flatMap((s) => s.stock);
    expect([...all].sort()).toEqual([...AMULETS.map((a) => a.id), 'slot0', 'slot1'].sort());
  });
  it('у каждой лавки есть продавец с лицом и что сказать', () => {
    for (const s of Object.values(SHOPS)) {
      expect(NPCS[s.keeper]).toBeDefined();
      expect(s.greet.length).toBeGreaterThan(1);
    }
  });
});
