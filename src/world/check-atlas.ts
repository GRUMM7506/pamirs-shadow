import { boundaries, CELL_H, CELL_W, checkRoomShape, ownsCell, type RoomDef } from './room';

/** Structural check for unfinished room layouts. Ignores keys and player movement. */
export function checkAtlas(rooms: readonly RoomDef[], start: string) {
  const errors: string[] = [];
  const cells = new Map<string, RoomDef>();
  const links = new Map<string, Set<string>>();
  const report = (reachableRooms: number) => ({
    errors, warnings: [] as string[], reachableRooms, totalRooms: rooms.length,
  });
  for (const r of rooms) {
    errors.push(...checkRoomShape(r));
    if (links.has(r.id)) errors.push('Повтор id ' + r.id);
    links.set(r.id, new Set());
    for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
      if (!ownsCell(r,i,j)) continue;
      const key = [r.x+i,r.y+j].join();
      if (cells.has(key)) errors.push('Наложение комнат ' + cells.get(key)!.id + ' и ' + r.id + ' в ' + key);
      cells.set(key,r);
    }
  }
  if (!links.has(start)) errors.push('Нет старта ' + start);
  if (errors.length) return report(0);
  const blocked = (c: string) => '#I^%'.includes(c);
  for (const r of rooms) for (const b of boundaries(r)) {
    const next = cells.get([r.x+b.i+b.dx,r.y+b.j+b.dy].join());
    for (let k=0;k<b.length;k++) {
      const x = b.x + (b.dx ? 0 : k), y = b.y + (b.dy ? 0 : k);
      if (blocked(r.rows[y][x])) continue;
      if (!next || blocked(next.rows[y+b.dy+(r.y-next.y)*CELL_H][x+b.dx+(r.x-next.x)*CELL_W])) {
        errors.push(r.id+' → '+(next?.id ?? 'пустота')+' — разрыв в '+x+','+y);
        break;
      }
      links.get(r.id)!.add(next.id);
    }
  }
  const seen = new Set([start]);
  for (const id of seen) for (const n of links.get(id)!) seen.add(n);
  for (const id of links.keys()) if (!seen.has(id)) errors.push('Нет связи со стартом у ' + id);
  return report(seen.size);
}
