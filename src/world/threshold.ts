import { TILE } from '../config';
import { isSolid, T, type Tilemap } from '../engine/tilemap';
import { boundaries, CELL_H, CELL_W, type RoomDef } from './room';
import { roomAtCell } from './world';

/** A thin collar lets the centre cross a matched seam. The rest of the hole stays rock. */
export function openSeams(r: RoomDef, map: Tilemap, lookup: typeof roomAtCell = roomAtCell): void {
  if (!r.footprint) return;
  for (const b of boundaries(r)) {
    const i = b.i + b.dx,
      j = b.j + b.dy;
    if (i < 0 || j < 0 || i >= r.w || j >= r.h) continue;
    const next = lookup(r.x + i, r.y + j);
    if (!next) continue;
    for (let t = 0; t < b.length; t++) {
      const x = b.x + (b.dx ? 0 : t),
        y = b.y + (b.dy ? 0 : t);
      const u = x + b.dx + (r.x - next.x) * CELL_W,
        v = y + b.dy + (r.y - next.y) * CELL_H;
      if (isSolid(map.get(x, y)) || map.get(x, y) === T.SPIKE || /[#I^%]/.test(next.rows[v]?.[u] ?? '#')) continue;
      map.set(x + b.dx, y + b.dy, map.get(x,y) === T.WATER && next.rows[v][u] === '~' ? T.WATER : T.EMPTY);
    }
  }
}

export const GRID_X = CELL_W * TILE,
  GRID_Y = CELL_H * TILE;
export function crossing(r: RoomDef, px: number, py: number, x: number, y: number) {
  if (!r.footprint) return null;
  const i = Math.floor(x / GRID_X),
    j = Math.floor(y / GRID_Y);
  if (r.footprint[j]?.[i] !== '0') return null;
  const a = Math.floor(px / GRID_X),
    b = Math.floor(py / GRID_Y);
  if (Math.abs(i - a) + Math.abs(j - b) !== 1) return null;
  const side = i > a ? 'r' : i < a ? 'l' : j > b ? 'd' : 'u';
  return { side, cx: r.x + i, cy: r.y + j } as const;
}
