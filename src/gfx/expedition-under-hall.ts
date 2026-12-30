import { TILE } from '../config';
import { line } from './bossfx';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredUnderHall } from '../world/under-hall-route';

type Paint = (ctx: CanvasRenderingContext2D) => void;
const noFutureLip = 106;
const chalk = '#9b8985';
const rust = '#97675e';
const slate = '#433940';

function open(room: RoomDef, x: number, y: number): boolean {
  return room.rows[y]?.[x] === '.';
}
function foot(room: RoomDef, x: number, f: number): boolean {
  return room.rows[f]?.[x] === '#' && open(room, x, f - 1) && open(room, x, f - 2);
}
function limbs(room: RoomDef, x: number, f: number): boolean {
  return foot(room, x, f) && foot(room, x - 1, f) && foot(room, x + 1, f);
}

/** Unfinished contour on a real stone base. No baseline crosses a gap:
 * the player reads the stone edge, never a decorative stroke as a platform. */
function incisedSlate(c: CanvasRenderingContext2D, room: RoomDef, x: number, f: number, variant: number): void {
  if (x >= noFutureLip || !limbs(room, x, f)) return;
  const ax = x * TILE + TILE / 2, base = f * TILE, height = 26 + variant % 3;
  for (let v = 0; v < height; v++) {
    const bias = Math.floor(v / 8) * (variant % 2 ? 1 : -1);
    const w = 13 - Math.floor(v / 4);
    c.fillStyle = slate;
    c.fillRect(ax + bias - w, base - 1 - v, 2 * w, 1);
    if (v > 3 && v < height - 3) {
      c.fillStyle = '#574951';
      c.fillRect(ax + bias - Math.floor(w / 2), base - 1 - v, w + 1, 1);
    }
  }
  c.fillStyle = rust;
  line(c, ax - 6, base - 7, ax - 2, base - 13, 2);
  line(c, ax + 1, base - 18, ax + 5, base - 22, 1);
  c.fillStyle = chalk;
  c.fillRect(ax - 3, base - 11, 2, 1);
  c.fillRect(ax + 1, base - 18, 2, 1);
}

function samovarRecess(c: CanvasRenderingContext2D, room: RoomDef): void {
  const tea = room.ents?.find(e => e.type === 'save');
  if (!tea || !limbs(room, tea.x, tea.y + 1)) return;
  const base = (tea.y + 1) * TILE, cx = tea.x * TILE + TILE / 2;
  const lt = tea.x - 2, rt = tea.x + 2;
  if (!foot(room, lt, tea.y + 1) || !foot(room, rt, tea.y + 1)) return;
  // Shallow arch in the back face, anchored both sides; the active samovar
  // remains the one existing entity, clean and readable in front of it.
  for (let v = 0; v < 55; v++) {
    if (v >= TILE * 2 && !open(room, tea.x, tea.y - Math.floor(v / TILE) + 1)) break;
    const half = v < 30 ? 36 : v < 48 ? 36 - Math.floor((v - 30) * .46) : 27 - (v - 48);
    c.fillStyle = '#2f2933';
    c.fillRect(cx - half, base - 1 - v, 2 * half, 1);
    c.fillStyle = '#564852';
    c.fillRect(cx - half, base - 1 - v, 3, 1);
    c.fillRect(cx + half - 3, base - 1 - v, 3, 1);
  }
  for (const u of [-37, 32]) {
    c.fillStyle = '#6c5960';
    c.fillRect(cx + u, base - 4, 7, 4);
  }
}

/** Two low raised tracing benches, fastened to the slate below, and
 * unpainted brackets in the maintenance descent. No secret-colored trim. */
function braceTreads(c: CanvasRenderingContext2D, room: RoomDef): void {
  for (const x of [47,50,58,62]) {
    const high = 11, base = 14;
    if (room.rows[high]?.[x] !== '=' || !foot(room,x,base)) continue;
    const toe = x*TILE+TILE/2, py = high*TILE+4, fy = base*TILE;
    c.fillStyle = '#51454e'; c.fillRect(toe-3,py,6,fy-py);
    c.fillStyle = '#726068'; c.fillRect(toe-2,py+1,2,fy-py-3);
    c.fillStyle = '#65555c'; c.fillRect(toe-5,fy-4,10,4);
  }
  for (const [x,y,wall] of [[17,14,19],[12,17,10],[16,20,19]] as const) {
    if (room.rows[y]?.[x] !== '=' || room.rows[y]?.[wall] !== '#' || room.rows[y+1]?.[wall] !== '#') continue;
    const toe = x*TILE+TILE/2, heel = (wall + (wall<x?1:0))*TILE, py = y*TILE+5;
    c.fillStyle = '#4d414a';
    line(c,toe,py,heel,py+12,4);
    c.fillStyle = '#655762';
    line(c,toe,py,heel,py+12,1);
    c.fillRect(toe-3,py-1,6,3);
    c.fillRect(heel-2,py+9,4,6);
  }
}

export function expeditionUnderHallArchitecture(room: RoomDef): Paint | undefined {
  if (!isAuthoredUnderHall(room) || room.zone !== 'under' || !room.secret) return undefined;
  return ctx => {
    ctx.save(); ctx.beginPath();
    for (let j = 0; j < room.h; j++) for (let i = 0; i < room.w; i++)
      if (room.footprint?.[j]?.[i] === '1')
        ctx.rect(i * CELL_W * TILE, j * CELL_H * TILE, CELL_W * TILE, CELL_H * TILE);
    ctx.clip();
    // Scattered remnants are set on the public dry route, not near the
    // optional cache or the stone future walls.
    for (const [x, f, style] of [[5,11,0],[22,11,1],[34,11,2],[39,11,3],[45,14,4],[75,11,5],[90,13,6],[103,11,7]] as const)
      incisedSlate(ctx,room,x,f,style);
    braceTreads(ctx,room);
    samovarRecess(ctx,room);
    ctx.restore();
  };
}
