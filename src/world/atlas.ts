import plan from './atlas-plan.json';
import { neonEndLinked } from '../story/expedition-neon-end-route';
import { RIM_NEON_END_ROOM, RIM_NEON_END_GATE, RIM_NEON_END_LAYOUT } from './neon-rim-end-route';
import { RIM_NEON_ROAD_ROOM } from './neon-rim-road-route';
import { boundaries, CELL_H as H, CELL_W as W, ownsCell, type RoomDef } from './room';

type Grid = string[][];
type Side = 'l' | 'r' | 'u' | 'd';
const opposite = { l: 'r', r: 'l', u: 'd', d: 'u' } as const;

// One-way treads make the prototype traversable with the starting jump.
// A continuous lower deck connects horizontal cells. Each vertical shaft
// has a landing on both sides of the seam, including internal cutouts.
function scaffold(r: RoomDef): Grid {
  const grid = Array.from({ length: r.h * H }, () => Array<string>(r.w * W).fill('#'));
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
    if (!ownsCell(r, i, j)) continue;
    const x = i * W, y = j * H;
    for (let v = 0; v < H; v++) grid[y + v].fill('.', x, x + W);
    grid[y + 11].fill('=', x, x + W);
    const shift = (i + j + r.id.length) % 2 ? 3 : -3;
    grid[y + 14].fill('=', x + 12 + shift, x + 18 + shift);
    if (ownsCell(r, i, j - 1)) {
      for (const [height, offset] of [[1, 0], [3, 0], [6, shift], [9, 0]]) {
        grid[y + height].fill('=', x + 12 + offset, x + 18 + offset);
      }
    }
    if (ownsCell(r, i, j + 1)) grid[y + 16].fill('=', x, x + W);
  }
  for (const b of boundaries(r)) for (let i = 0; i < b.length; i++) {
    grid[b.y + (b.dx ? i : 0)][b.x + (b.dy ? i : 0)] = '#';
  }
  return grid;
}

// Only cut links between authored rooms and provisional rooms in the atlas.
// Use the existing floor at each end, never archived coordinates inside a wall.
function cut(r: RoomDef, g: Grid, side: Side, x: number, y: number, city: string) {
  if (side === 'l' || side === 'r') {
    const floor = Math.floor(y) * H + (city === 'c_alley' ? 13 : city === 'c_underpass' ? 12 : 11);
    const a = x * W + (side === 'r' ? -1 : 0);
    const dir = side === 'r' ? -1 : 1;
    const depth = r.id === 'c_last_call' || r.id === 'c_underpass' ? 7 : 1;
    const clearance = city === 'c_tower' || city === 'c_underpass' ? 2 : 4;
    for (let i = 0; i < depth; i++) {
      for (let v = floor - clearance; v < floor; v++)
        g[v][a + dir * i] = '.';
    }
    if (!r.id.startsWith('c_') && r.id !== city) {
      for (let i = 1; i <= 7; i++) {
        for (let v = floor - 3; v < floor; v++) g[v][a + dir * i] = '.';
        g[floor][a + dir * i] = '=';
      }
    }
    if (r.id === 'v_falls' || r.id === 'v_gorge') {
      g[floor].fill('=', a - 7, a);
    }
    if (r.id === 'c_last_call') {
      for (let v = 10; v <= 19; v += 3) g[v].fill('=', 48, 53);
      g[11].fill('#', 53, 60);
    }
    return;
  }
  const mid = Math.round(x * W);
  const a = y * H + (side === 'd' ? -1 : 0);
  const start = r.id === 'c_depot' ? 11 : r.id === 'c_dispatch_switch' ? 29 : a;
  for (let row = start; row <= a; row++) g[row].fill(row < a && (row - start) % 3 === 0 ? '=' : '.', mid - 2, mid + 2);
  if (r.id === 'c_antenna') {
    for (const v of [3, 6, 9, 12]) g[v].fill('=', 12, 18);
  } else if (r.id === 'v_camp' || r.id === 'v_spray') {
    for (const v of r.id === 'v_camp' ? [3, 6, 9] : [3, 5]) g[v].fill('=', mid - 3, mid + 3);
  } else if (!r.id.startsWith('c_') && r.id !== city) {
    if (side === 'u') {
      g[a + 2].fill('=', mid - 3, mid + 3);
      g[a + 5].fill('=', mid - 3, mid + 3);
      g[a + 8].fill('=', mid - 3, mid + 3);
    } else {
      g[a - 2].fill('=', mid - 3, mid + 3);
      g[a - 1].fill('=', mid - 2, mid + 2);
    }
  }
}

export function buildAtlas(authored: RoomDef[]): RoomDef[] {
  const originals = new Map(authored.map(r => [r.id, r]));
  const grids = new Map<string, Grid>();
  const rooms = plan.map(({ id, name, zone, x, y, shape }) => {
    const existing = originals.get(id);
    const r: RoomDef = existing ? { ...existing } : {
      id, name, zone: zone as RoomDef['zone'], x, y, w: shape[0].length, h: shape.length,
      footprint: shape, rows: [], ents: [], note: 'Макет маршрута. Задания и награды ещё не размещены.',
    };
    // The Atlas is a walk-through model. The Expedition-only bridge trial cannot
    // issue its story receipt here. Drop only its bar on the copied, verified seam.
    // Other gates (including the cache), the registry and both saves are untouched.
    if (id === RIM_NEON_ROAD_ROOM && neonEndLinked(originals.get(RIM_NEON_END_ROOM), existing)) {
      const [x, top, bottom] = RIM_NEON_END_LAYOUT.road;
      r.ents = r.ents?.filter(e => !(e.type === 'gate' && e.flag === RIM_NEON_END_GATE &&
        e.x === x && e.y === top && e.w === 1 && e.h === bottom - top + 1));
    }
    // Optional eight-letter restoration belongs only to the playable Expedition.
    if(r.ents?.some(e=>e.expeditionLetterPlacement===true))r.ents=r.ents.filter(e=>e.expeditionLetterPlacement!==true);
    if (id === 'c_tower') r.ents = r.ents?.map(e => e.type === 'sign' && e.x === 51 ? { ...e, text: 'Макет. На восток ведёт Памирский тракт.' } : e);
    grids.set(id, existing ? existing.rows.map(row => [...row]) : scaffold(r));
    return r;
  });
  const lookup = new Map(rooms.map(r => [r.id, r]));
  for (const item of plan) for (const door of item.doors) {
    const [side, x, y, to] = door as [Side, number, number, string];
    const a = lookup.get(item.id)!, b = lookup.get(to)!;
    if (originals.has(a.id) && originals.has(b.id)) continue;
    const city = originals.has(a.id) ? a.id : originals.has(b.id) ? b.id : '';
    cut(a, grids.get(a.id)!, side, x, y, city);
    cut(b, grids.get(b.id)!, opposite[side], a.x + x - b.x, a.y + y - b.y, city);
  }
  for (const r of rooms) r.rows = grids.get(r.id)!.map(row => row.join(''));
  return rooms;
}
