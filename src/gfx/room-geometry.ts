import { TILE } from '../config';
import { isSolid, T, type Tilemap } from '../engine/tilemap';

/** Закрытая тайная стена выглядит той же породой, даже если через неё можно пройти. */
const wall = (tile: number): boolean => isSolid(tile) || tile === T.FAKE;

/** Опорные поверхности для тумана и переднего плана: геометрия видимой породы. */
export function measureRoomGeometry(map: Tilemap): { hasCeil: boolean; floorY: number } {
  let top = 0;
  const votes = new Map<number, number>();
  for (let x = 0; x < map.w; x++) {
    if (wall(map.data[x]!)) top++;
    for (let y = map.h - 1; y > 0; y--) {
      if (wall(map.data[y * map.w + x]!) && !wall(map.data[(y - 1) * map.w + x]!)) {
        votes.set(y, (votes.get(y) ?? 0) + 1);
        break;
      }
    }
  }
  let best = 0;
  let bestN = 0;
  for (const [y, n] of votes) if (n > bestN || (n === bestN && y > best)) [best, bestN] = [y, n];
  return { hasCeil: top > map.w * 0.5, floorY: bestN > map.w * 0.3 ? best * TILE : 0 };
}
