import { describe, it, expect } from 'vitest';
import { boundaries, checkRoomShape, mapAnchor, ownsCell, parseRoom, type RoomDef } from '../src/world/room';
import { crossing } from '../src/world/threshold';
import { toDef, toModel } from '../src/mod/roommodel';
import { T } from '../src/engine/tilemap';
import { allRooms } from '../src/world/world';

function sample(mask: string[]): RoomDef {
  const w = mask[0]!.length,
    h = mask.length;
  return { id: 'shape', zone: 'caves', w, h, x: -8, y: 10, footprint: mask, rows: Array(h * 17).fill('#'.repeat(w * 30)) };
}
describe('Маски комнат', () => {
  it('supports bends, shafts, rings and concave corners', () => {
    for (const mask of [
      ['10', '11'],
      ['111', '101'],
      ['111', '010'],
      ['011', '110'],
      ['111', '101', '111'],
      ['1', '1', '1', '1'],
    ]) {
      const r = sample(mask);
      expect(checkRoomShape(r)).toEqual([]);
      expect(toDef(toModel(r)).footprint).toEqual(mask);
      const [x, y] = mapAnchor(r);
      expect(ownsCell(r, Math.floor(x), Math.floor(y))).toBe(true);
    }
    expect([...boundaries(sample(['111', '101']))]).toHaveLength(12);
    expect([...boundaries(sample(['111', '101', '111']))]).toHaveLength(16);
  });
  it('blocks holes, diagonal islands, malformed masks and misplaced objects', () => {
    for (const m of [['01', '10'], ['00'], ['10', '1'], ['q']]) expect(checkRoomShape(sample(m)).length).toBeGreaterThan(0);
    const r = sample(['111', '101']);
    r.ents = [{ type: 'start', x: 32, y: 20 }];
    r.decorations = [{ kind: 'rope', x: 31, y: 20 }];
    expect(checkRoomShape(r)).toHaveLength(2);
    r.rows[17] = '.'.repeat(90);
    expect(parseRoom(r).map.get(30, 17)).toBe(T.SOLID);
    expect(crossing(r, 475, 490, 482, 490)).toEqual({ side: 'r', cx: -7, cy: 11 });
    expect(crossing(r, 964, 490, 956, 490)?.side).toBe('l');
    expect(crossing(r, 475, 150, 482, 150)).toBeNull();
    expect(crossing(r, 510, 270, 510, 275)?.side).toBe('d');
  });
  it('keeps legacy saves and editor rectangles sparse', () => {
    const cells = new Set<string>();
    for (const r of allRooms()) {
      expect(checkRoomShape(r)).toEqual([]);
      if (!r.footprint) expect(toDef(toModel(r))).not.toHaveProperty('footprint');
      for (let i = 0; i < r.w; i++)
        for (let j = 0; j < r.h; j++)
          if (ownsCell(r, i, j)) {
            const key = [r.x + i, r.y + j].join();
            expect(cells.has(key)).toBe(false);
            cells.add(key);
          }
    }
  });
});

it('keeps an explicit zero puzzle rating and rejects estimates outside the design scale', () => {
  const r = { ...sample(['11','10']), platformRating: 10, puzzleRating: 0 };
  expect(toDef(toModel(r))).toMatchObject({platformRating:10,puzzleRating:0});
  expect(checkRoomShape({...r,platformRating:0,puzzleRating:6})).toHaveLength(2);
});

it('places the travel marker on the actual western stop, clear of the nested shop', () => {
  const room = allRooms().find(r => r.id === 'k_sharif_arch')!;
  expect(mapAnchor(room)).toEqual([0.5, 1.5]);
});
