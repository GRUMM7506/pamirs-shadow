import { TILE } from '../config';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredUnderDrop, UNDER_DROP_LAYOUT } from '../world/under-drop-route';
import { line } from './bossfx';

type Paint = (ctx: CanvasRenderingContext2D) => void;
type Site = Readonly<{ x: number; floor: number; lean: -1 | 1; height: number }>;
const rowClear = (room: RoomDef, x: number, y: number): boolean =>
  room.rows[y]?.[x] === '.';

/** An exposed face on the dry landing, never the projected shape of the concealed roof. */
function returnFace(room: RoomDef): Site | undefined {
  const floor = UNDER_DROP_LAYOUT.apron[2];
  for (const [x, lean, height] of [[44, 1, 27], [46, -1, 23]] as const) {
    if (room.rows[floor]?.[x] !== '#' || room.rows[floor]?.[x + lean] !== '#') continue;
    if (![x, x + lean].every(i => rowClear(room, i, floor - 1) && rowClear(room, i, floor - 2))) continue;
    return { x, floor, lean, height };
  }
  return undefined;
}

/** Each short knee seats into the nearest actual shaft wall, not into empty air. */
function backTheTreads(ctx: CanvasRenderingContext2D, room: RoomDef): void {
  for (let y = 5; y <= 20; y++) {
    const row = room.rows[y]!;
    for (let x = 35; x <= 55;) {
      if (row[x] !== '=') { x++; continue; }
      const left = x;
      while (row[x] === '=') x++;
      const right = x - 1;
      let nearest: { wall: number; edge: number; dir: -1 | 1 } | undefined;
      const reach = y === 5 || y === 11 ? 6 : 4;
      for (let gap = 1; gap <= reach && !nearest; gap++) {
        for (const [edge, dir] of [[left, -1], [right, 1]] as const) {
          const wall = edge + gap * dir;
          if (row[wall] !== '#' || room.rows[y + 1]?.[wall] !== '#' || room.rows[y + 2]?.[wall] !== '#') continue;
          nearest = { wall, edge, dir };
          break;
        }
      }
      if (!nearest) continue;
      const heel = (nearest.wall + (nearest.dir === -1 ? 1 : 0)) * TILE;
      const toe = (nearest.edge + .5) * TILE, top = y * TILE + 4;
      const mid = Math.round((toe + heel) / 2);
      ctx.fillStyle = '#343039';
      line(ctx, toe, top, mid, top + 8, 4);
      line(ctx, mid, top + 8, heel, top + 20, 4);
      ctx.fillStyle = '#514752';
      line(ctx, toe, top, mid, top + 8, 1);
      line(ctx, mid, top + 8, heel, top + 20, 1);
      ctx.fillStyle = '#5b5058';
      ctx.fillRect(toe - 3, top - 1, 6, 3);
      ctx.fillRect(heel - 2, top + 17, 4, 6);
    }
  }
}

/** The dry catch is hung from the two real stone cheeks of the roof.
 * These stays start below the ceiling and are absent from the Roots side. */
function hangUpperCatch(ctx: CanvasRenderingContext2D, room: RoomDef): void {
  const [left, right, roof] = UNDER_DROP_LAYOUT.roof, catchFloor = roof + 2;
  for (const [wall, edge] of [[left - 1, left], [right + 1, right]] as const) {
    if (room.rows[roof]?.[wall] !== '#' || !rowClear(room, wall, roof + 1) ||
        room.rows[catchFloor]?.[edge] !== '=') continue;
    const sx = (wall + .5) * TILE, ex = (edge + .5) * TILE;
    const sy = (roof + 1) * TILE, ey = catchFloor * TILE + 5;
    ctx.fillStyle = '#453944'; line(ctx, sx, sy, ex, ey, 4);
    ctx.fillStyle = '#6a5966'; line(ctx, sx, sy, ex, ey, 1);
    ctx.fillStyle = '#706068';
    ctx.fillRect(sx - 3, sy, 8, 3);
    ctx.fillRect(ex - 3, ey - 2, 8, 4);
  }
}

/** The middle walkway is too far from either cheek. Its rear stringers
 * pass through the lower rung and sit on the dry stone apron. */
function landMiddleTread(ctx: CanvasRenderingContext2D, room: RoomDef): void {
  const top = 17, rung = 20, base = UNDER_DROP_LAYOUT.apron[2];
  for (const x of [46, 49]) {
    if (room.rows[top]?.[x] !== '=' || room.rows[rung]?.[x] !== '=' ||
        room.rows[base]?.[x] !== '#') continue;
    const px = x * TILE + TILE / 2, floor = base * TILE;
    const y = top * TILE + 5;
    ctx.fillStyle = '#403640'; ctx.fillRect(px - 3, y, 6, floor - y);
    ctx.fillStyle = '#645460'; ctx.fillRect(px - 2, y + 3, 2, floor - y - 6);
    ctx.fillStyle = '#564650';
    ctx.fillRect(px - 5, y, 10, 4);
    ctx.fillRect(px - 5, rung * TILE + 4, 10, 4);
    ctx.fillStyle = '#78666a'; ctx.fillRect(px - 5, floor - 4, 10, 4);
  }
}

/** The far wall shows a root cut off by a fault: a small payoff beyond the
 * lookout, not a straight slit, door outline, or second cue for return. */
function fossilEnd(ctx: CanvasRenderingContext2D, room: RoomDef): void {
  const [, end, floor] = UNDER_DROP_LAYOUT.secondFloor;
  const wall = end + 1, toe = end - 2;
  for (let y = 22; y < floor; y++) {
    if (room.rows[y]?.[wall] !== '#' || !rowClear(room, wall - 1, y)) return;
  }
  if (room.rows[floor]?.slice(toe, wall) !== '###') return;
  const base = floor * TILE, edge = wall * TILE;
  for (let v = 0; v <= 66; v++) {
    const span = Math.max(3, Math.round(37 * Math.sin(Math.PI * v / 112) * (1 - v / 125)));
    const x = edge - span;
    ctx.fillStyle = '#363139'; ctx.fillRect(x, base - 1 - v, span, 1);
    const fold = v % 13;
    if (fold < 7) {
      ctx.fillStyle = fold === 1 ? '#645257' : '#4d4149';
      ctx.fillRect(x + Math.min(4, span - 2), base - 1 - v, Math.max(1, span - 8 - fold), 1);
    }
  }
}

/** Once the real east cut is live, the old fault survives as a cross-section
 * at its roof, not as a painted stone plug across the new walkway. */
function fossilAcrossOpenCut(ctx: CanvasRenderingContext2D, room: RoomDef): void {
  const [edge, top, bottom] = UNDER_DROP_LAYOUT.hall;
  if (!Array.from({length:bottom - top + 1},(_,i)=>rowClear(room,edge,top+i)).every(Boolean)) return;
  for (const x of [79,80,81]) {
    if (room.rows[top - 1]?.[x] !== '#' || !rowClear(room,x,top) || !rowClear(room,x,top + 1)) return;
  }
  const ax = 80 * TILE + TILE / 2, start = top * TILE;
  for (let v = 0; v < 24; v++) {
    const bend = Math.floor(v * v / 48), width = 15 - Math.floor(v / 2);
    ctx.fillStyle = '#3e363f';
    ctx.fillRect(ax - Math.floor(width / 2) + bend, start+v, width, 1);
    if (v % 4 < 2) {
      ctx.fillStyle = '#66545a';
      ctx.fillRect(ax + bend - 2, start+v, 3, 1);
    }
  }
}

export function expeditionUnderDropArchitecture(room: RoomDef): Paint | undefined {
  const [left, right, y] = UNDER_DROP_LAYOUT.roof;
  if (!isAuthoredUnderDrop(room) || room.zone !== 'under' || !room.secret ||
      room.rows[y]?.slice(left, right + 1) !== '?'.repeat(right - left + 1)) return undefined;
  const site = returnFace(room);
  if (!site) return undefined;
  // Rendered only on this room's interior background layer. No lamp, glow,
  // exit icon, repeated stripe on the secret, or change to neighboring room art.
  return ctx => {
    ctx.save();
    ctx.beginPath();
    // Constrain painting to the tile cells that physically exist.
    for (let j = 0; j < room.h; j++) for (let i = 0; i < room.w; i++)
      if (room.footprint?.[j]?.[i] === '1') ctx.rect(i * CELL_W * TILE, j * CELL_H * TILE, CELL_W * TILE, CELL_H * TILE);
    ctx.clip();
    hangUpperCatch(ctx, room);
    backTheTreads(ctx, room);
    landMiddleTread(ctx, room);
    fossilEnd(ctx, room);
    fossilAcrossOpenCut(ctx, room);
    const originX = site.x * TILE + TILE / 2, baseY = site.floor * TILE;
    const chip = (u: number, v: number, w: number, h: number, ink: string) => {
      ctx.fillStyle = ink;
      ctx.fillRect(originX + (site.lean === 1 ? u : -u - w), baseY - v - h, w, h);
    };
    // A fossil root plated in iron-red mineral. The seam inherits the curve of
    // a root above, but grows out of the landing instead of hanging overhead.
    for (let v = 0; v < site.height; v++) {
      const u = Math.floor(v * v / (site.height * 2.6));
      const w = Math.max(2, 16 - Math.floor(v * .48));
      chip(u - Math.floor(w / 2), v, w, 1, '#383139');
      chip(u - 2, v, v < 16 ? 3 : 2, 1, v % 7 < 2 ? '#795653' : '#5e4549');
      if (v > 5 && v % 5 === 1) chip(u - 2, v, 2, 1, '#a67768');
      if (v > 6 && v < 18) chip(-1 - Math.floor(v / 3), v, 2, 1, '#513b43');
    }
    chip(-11, 0, 5, 3, '#554249');
    chip(7, 0, 8, 2, '#4d4047');
    chip(8, 2, 3, 1, '#69535a');
    ctx.restore();
  };
}
