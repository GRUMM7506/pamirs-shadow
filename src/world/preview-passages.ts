import { surveyCampRule } from './survey-camp-seam';
import { pamirScreeDropOnly } from './expedition-pamir-scree';
import { watchGullyRule } from './watch-gully-seam';
import { boundaries, CELL_W, CELL_H, type RoomDef } from './room';
import { ladderDropOnly } from './expedition-ordinary-ladder';

export interface PreviewOpening {
  gates: string[];
  verticalTravel: boolean;
  /** Two adjacent clear tiles, on the seam, in the current room's tile coordinates. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export function openingInView(opening: PreviewOpening, x: number, y: number, w: number, h: number, px: number, py: number): boolean {
  // A neighbouring floor can graze the viewport from behind a solid side wall.
  // Only the cell facing the doorway can look through it.
  const span = opening.verticalTravel ? CELL_W : CELL_H;
  const along = opening.verticalTravel ? opening.x : opening.y;
  if (Math.floor((opening.verticalTravel ? px : py)/span) !== Math.floor(along/span)) return false;
  return opening.x < x+w && opening.x+opening.w > x &&
    opening.y < y+h && opening.y+opening.h > y;
}

// A cutout may touch several different sides of a room. Match both faces
// at the same world coordinates, never a doorway elsewhere in the room.
export function previewOpenings(room: RoomDef, next: RoomDef, i: number, j: number): PreviewOpening[] {
  if (next.secret) return [];
  const routes: PreviewOpening[] = [];
  const clear = (ch?: string) => ch !== undefined && !'#I^%?L'.includes(ch);
  for (const b of boundaries(room)) {
    if (b.i+b.dx !== i || b.j+b.dy !== j) continue;
    let previous: string[] | undefined;
    for (let t=0; t<b.length; t++) {
      const x = b.x + (b.dx ? 0 : t), y = b.y + (b.dy ? 0 : t);
      const u = x + b.dx + (room.x-next.x)*CELL_W;
      const v = y + b.dy + (room.y-next.y)*CELL_H;
      if ((b.dy===-1&&(ladderDropOnly(room,x)||pamirScreeDropOnly(room,x))) || !clear(room.rows[y]?.[x]) || !clear(next.rows[v]?.[u])) {
        previous = undefined;
        continue;
      }
      const gates: string[] = [];
      const watchRule=watchGullyRule(room,next,b.side,y);
      if(watchRule)gates.push(watchRule);
      const campRule=surveyCampRule(room,next,b.side,y);
      if(campRule)gates.push(campRule);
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
      if (previous) routes.push({
        verticalTravel: !!b.dy,
        gates: [...new Set([...previous,...gates])],
        // Include both faces of the seam so the preview is ready before
        // the last source tile leaves the viewport.
        x: x - (b.dx ? 0 : 1) + Math.min(0,b.dx),
        y: y - (b.dy ? 0 : 1) + Math.min(0,b.dy),
        w: 2,
        h: 2,
      });
      previous = gates;
    }
  }
  return routes;
}

export function previewPassages(room: RoomDef, next: RoomDef, i: number, j: number): string[][] {
  return previewOpenings(room,next,i,j).map(opening => opening.gates);
}
