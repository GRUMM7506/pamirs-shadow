import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { deep } from '../src/world/expedition-deep';
import { stair, STAIR_CACHE } from '../src/world/expedition-stair';
import { NAHANG_ROUTE } from '../src/world/expedition-nahang';
import { boundaries, parseRoom } from '../src/world/room';

const t = deep.find(r => r.id === 'l_tunnel')!;

test('Panjakent lake shutters both use a saved win and join over five wet tiles', () => {
  for (const [room, x, y] of [[t, 0, 40], [stair, 59, 23]] as const) {
    const { map, ents } = parseRoom(room);
    expect(ents.filter(e => e.type === 'gate' && e.flag === NAHANG_ROUTE)).toEqual([
      { type: 'gate', x, y, h: 5, flag: 'all:boss:nahang', style: 'bars' },
    ]);
    expect(map.get(x, y - 1)).toBe(T.SOLID);
    expect(map.get(x, y + 5)).toBe(T.SOLID);
    for (let i = 0; i < 5; i++) expect(map.get(x, y + i)).toBe(T.WATER);
  }
  expect(t.rows[39]!.slice(2, 11)).toBe('.........');
  expect(t.rows[40]!.slice(6, 10)).toBe('~~~~'); // breathable over the genuine return collar
});

test('future exits are physically solid; the optional blind cache has its own support and stable key', () => {
  const { ents, map } = parseRoom(stair);
  expect(ents).toEqual(expect.arrayContaining([
    { type: 'enemy', kind: 'crawler', x: 7, y: 10, patrol: 2.5 },
    { type: 'secret', key: 'secret:' + STAIR_CACHE, x: 55, y: 20, w: 4, h: 2 },
    { type: 'coins', key: 'coins:' + STAIR_CACHE, purse: true, x: 57, y: 21, amount: 28 },
  ]));
  for (const b of boundaries(stair)) for (let i = 0; i < b.length; i++) {
    const x = b.x + (b.dy ? i : 0), y = b.y + (b.dx ? i : 0);
    if ((x === 59 && y >= 23 && y <= 27)||(y===67&&x>=43&&x<=46)) continue; // the lake seam is checked above
    if (x === 0 && y >= 6 && y <= 10) {
      expect(map.get(x, y), 'the exact dry Watchtower opening').toBe(T.EMPTY);
      continue;
    }
    expect(map.get(x, y), `${b.side} ${x},${y}`).toBe(T.SOLID);
  }
  expect([map.get(57, 20), map.get(57, 21)]).toEqual([T.FAKE, T.FAKE]);
  expect(map.get(57, 22)).toBe(T.SOLID);
});

test('bevel beside Saodat’s cabin increases the submerged inside corner but preserves the dry berth', () => {
  const wreck = deep.find(r => r.id === 'l_wreck')!;
  const { map } = parseRoom(wreck);
  expect([map.get(6, 18), map.get(6, 19), map.get(7, 19)]).toEqual([T.WATER, T.WATER, T.WATER]);
  expect([map.get(7, 11), map.get(8, 12), map.get(22, 12)]).toEqual([T.SOLID, T.SOLID, T.SOLID]);
});
