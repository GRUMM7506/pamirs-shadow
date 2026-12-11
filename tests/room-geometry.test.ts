import { describe, expect, it } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { measureRoomGeometry } from '../src/gfx/room-geometry';
import { parseRoom } from '../src/world/room';
import { getRoom } from '../src/world/world';

describe('видимая геометрия атмосферы', () => {
  it.each([T.FAKE, T.BREAK, T.ICE])('закрытая порода типа %i имеет тот же пол и потолок, что SOLID', (tile) => {
    const map = new Tilemap(8, 8);
    map.data.fill(tile, 0, map.w);
    map.data.fill(tile, 5 * map.w);
    expect(measureRoomGeometry(map)).toEqual({ hasCeil: true, floorY: 5 * TILE });
  });

  it('скрытая ниша в l_cliffs не опускает туман ниже видимой скалы', () => {
    const { map } = parseRoom(getRoom('l_cliffs')!);
    const closedRock = new Tilemap(map.w, map.h, map.data.map((t) => t === T.FAKE ? T.SOLID : t));
    expect(measureRoomGeometry(map).floorY).toBe(11 * TILE);
    expect(measureRoomGeometry(map)).toEqual(measureRoomGeometry(closedRock));
  });

  it('после разрушения закрытого пола опорой становится открытая нижняя поверхность', () => {
    const map = new Tilemap(8, 8);
    map.data.fill(T.BREAK, 5 * map.w, 7 * map.w);
    map.data.fill(T.SOLID, 7 * map.w);
    expect(measureRoomGeometry(map).floorY).toBe(5 * TILE);
    map.data.fill(T.EMPTY, 5 * map.w, 7 * map.w);
    expect(measureRoomGeometry(map).floorY).toBe(7 * TILE);
  });

  it('подвесной настил и фоновая стена не превращаются в сплошной пол', () => {
    const map = new Tilemap(8, 8);
    map.data.fill(T.BACKWALL);
    map.data.fill(T.ONEWAY, 5 * map.w, 6 * map.w);
    expect(measureRoomGeometry(map)).toEqual({ hasCeil: false, floorY: 0 });
  });
});
