import { boundaries, CELL_W, CELL_H, type RoomDef } from './room';

// A cutout may touch several different sides of a room. Match both faces
// at the same world coordinates, never a doorway elsewhere in the room.
export function previewPassages(room: RoomDef, next: RoomDef, i: number, j: number): string[][] {
  if (next.secret) return [];
  const routes: string[][] = [];
  const clear = (ch?: string) => ch !== undefined && !'#I^%?L'.includes(ch);
  for (const b of boundaries(room)) {
    if (b.i+b.dx !== i || b.j+b.dy !== j) continue;
    let previous: string[] | undefined;
    for (let t=0; t<b.length; t++) {
      const x = b.x + (b.dx ? 0 : t), y = b.y + (b.dy ? 0 : t);
      const u = x + b.dx + (room.x-next.x)*CELL_W;
      const v = y + b.dy + (room.y-next.y)*CELL_H;
      if (!clear(room.rows[y]?.[x]) || !clear(next.rows[v]?.[u])) {
        previous = undefined;
        continue;
      }
      const gates: string[] = [];
      for (const def of [room,next]) {
        for (const e of def.ents ?? []) {
          if (e.type !== 'gate') continue;
          const a = def === room ? x : u, c = def === room ? y : v;
          // Shutters may be recessed by up to two tiles inside the opening.
          if (a >= e.x-2*Math.abs(b.dx) && a < e.x+Number(e.w ?? 1)+2*Math.abs(b.dx) &&
              c >= e.y-2*Math.abs(b.dy) && c < e.y+Number(e.h ?? 1)+2*Math.abs(b.dy))
            gates.push(String(e.flag));
        }
      }
      if (previous) routes.push([...new Set([...previous,...gates])]);
      previous = gates;
    }
  }
  return routes;
}
