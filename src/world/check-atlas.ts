import { CAMP_LEDGE_SEAL, CAMP_LEDGE_SEAL_FLAG, isAuthoredPamirCamp, isPamirCampLedge, LEDGE_CAMP_FACE } from './pamir-camp-route';
import { boundaries, CELL_H, CELL_W, checkRoomShape, ownsCell, type RoomDef } from './room';

/** Atlas uses raw authored rows, not the physics validator's VRoom.
 * Match that validator's whole-height concealed Camp seal exactly. A generic
 * BREAK tile is still a wall, and a partially/mis-mounted seal is an error. */
function matchesCampSeal(ledge: RoomDef, camp: RoomDef): boolean {
  const [x,top,bottom] = LEDGE_CAMP_FACE;
  const s = CAMP_LEDGE_SEAL;
  const gates = ledge.ents?.filter(e=>e.type==='gate'&&e.flag===CAMP_LEDGE_SEAL_FLAG) ?? [];
  const seals = camp.ents?.filter(e=>e.type==='seal'&&e.x===s.x&&e.y===s.y) ?? [];
  if(gates.length!==1 || seals.length!==1) return false;
  const g=gates[0]!, a=seals[0]!;
  if(g.x!==x || g.y!==top || Number(g.w??1)!==1 || Number(g.h)!==s.h ||
    g.concealedCampSeal!==true || g.style!=='stone' || g.need!==undefined ||
    Number(a.w??1)!==1 || Number(a.h)!==s.h || a.side!=='right' || a.need!=='ab:double' ||
    `seal:${camp.id}:${a.x},${a.y}`!==CAMP_LEDGE_SEAL_FLAG ||
    bottom-top+1!==s.h || camp.x*CELL_W+s.x!==ledge.x*CELL_W+x+1 ||
    camp.y*CELL_H+s.y!==ledge.y*CELL_H+top) return false;
  for(let i=0;i<s.h;i++){
    if(ledge.rows[top+i]![x]!=='?' || camp.rows[s.y+i]![s.x]!=='%') return false;
  }
  return ledge.rows[top-1]![x]==='#' && ledge.rows[bottom+1]![x]==='#' &&
    camp.rows[s.y-1]![s.x]==='#' && camp.rows[s.floor]![s.x]==='#';
}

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
  const ledge = rooms.find(isPamirCampLedge), camp = rooms.find(isAuthoredPamirCamp);
  const pairedSeal = !!ledge && !!camp && matchesCampSeal(ledge,camp);
  if(ledge && camp && !pairedSeal) errors.push('v_ledge → p_camp: не совпадают обе стороны скрытой печати');
  const blocked = (c: string) => '#I^%'.includes(c);
  for (const r of rooms) for (const b of boundaries(r)) {
    const next = cells.get([r.x+b.i+b.dx,r.y+b.j+b.dy].join());
    for (let k=0;k<b.length;k++) {
      const x = b.x + (b.dx ? 0 : k), y = b.y + (b.dy ? 0 : k);
      if (pairedSeal && next && ((r===ledge && next===camp && b.side==='r' &&
          x===LEDGE_CAMP_FACE[0] && y>=LEDGE_CAMP_FACE[1] && y<=LEDGE_CAMP_FACE[2]) ||
          (r===camp && next===ledge && b.side==='l' && x===CAMP_LEDGE_SEAL.x &&
          y>=CAMP_LEDGE_SEAL.y && y<CAMP_LEDGE_SEAL.y+CAMP_LEDGE_SEAL.h))) {
        links.get(r.id)!.add(next.id);
        continue;
      }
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
