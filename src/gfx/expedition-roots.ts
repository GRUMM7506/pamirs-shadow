import { TILE } from '../config';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredFannRoots } from '../world/fann-roots';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];
const t = TILE, floor = 28 * t;
const chalk = '#887681', iron = '#5c526a', soot = '#252235';

function facet(c: C, color: string, points: readonly P[]) {
  c.fillStyle = color;
  const yv = points.map(p => p[1]);
  for (let y = Math.floor(Math.min(...yv)); y < Math.ceil(Math.max(...yv)); y++) {
    const h = y + .5, xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!, b = points[(i + 1) % points.length]!;
      if ((a[1] <= h) === (b[1] <= h)) continue;
      xs.push(a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1]));
    }
    xs.sort((a,b) => a-b);
    for (let i = 1; i < xs.length; i += 2) {
      const l = Math.round(xs[i - 1]!), r = Math.round(xs[i]!);
      if (r > l) c.fillRect(l, y, r - l, 1);
    }
  }
}

function vein(c: C, col: string, points: readonly P[]) {
  facet(c, col, points.map(([x,y]) => [x*t,y*t]));
}

function treeRoot(c: C, offset: number, mirror = 1) {
  const root = (col: string, ps: readonly P[]) => vein(c, col, ps.map(([x,y]) => [offset + x*mirror,y]));
  // Roots are fossil brown near the dry edges, purple in the mineral face.
  root('#322637', [[-4,16], [2,16], [4,19], [8,21], [11,26], [9,28], [7,28],
    [7,25], [4,23], [2,22], [-.3,21], [-1.8,18]]);
  root('#56404d', [[-3.3,16], [.5,16], [2.4,19.15], [7,21], [9.7,25.1], [9,27.1],
    [8,27.7], [8.1,25.2], [5.6,23.1], [2.4,21.8], [0,20.2]]);
  root('#6c5157', [[-2.8,16.1], [-.4,16.1], [1.2,19.1], [5.15,21.45], [7,23.15],
    [8.9,25.05], [8.2,24.75], [4.7,22.4], [1.4,20.45]]);
  root('#493b50', [[5.8,21.45], [7.8,20.1], [11.2,20.2], [14.1,22.1], [16,24.2],
    [14.5,23.5], [11,21.45], [8,21.25], [7.5,22.05]]);
  root('#413247', [[1.7,20], [1.9,21.4], [-1.5,23.7], [-2,25.75], [-1,28], [-2.1,27.95],
    [-3,25.7], [-2.1,23.2]]);
}

function backedTreads(c: C, room: RoomDef) {
  for (let y = 1; y < room.rows.length; y++) {
    const row = room.rows[y]!;
    for (let x = 1; x < row.length - 1;) {
      if (row[x] !== '=') { x++; continue; }
      const l = x++;
      while (row[x] === '=') x++;
      // Each member is fixed to a real ceiling or enclosed by the shaft wall.
      if (row[l - 1] === '#' || row[x] === '#') continue;
      for (const u of [l, x - 1]) {
        let above = y;
        while (above > 0 && room.rows[above - 1]?.[u] !== '#') above--;
        if (above === 0) continue;
        const cx = u*t + (u === l ? 7 : 9), top = above*t, base = y*t;
        if (top + 3 >= base) continue;
        c.fillStyle = '#463d54'; c.fillRect(cx - 1, top, 3, base - top + 2);
        c.fillStyle = iron; c.fillRect(cx, top + 4, 1, base - top - 2);
        c.fillRect(cx - 4, top + 1, 9, 3);
        c.fillRect(cx - 3, base + 2, 7, 5);
        c.fillStyle = chalk; c.fillRect(cx - 1, top + 2, 3, 1);
      }
    }
  }
}

function rootSlate(c:C,x:number) {
  vein(c, '#3a3048', [[x-1,17],[x+2,17],[x+6,21],[x+5.9,27.7],[x-1,28],[x-2.1,25.5]]);
  vein(c, '#51415b', [[x-.5,17.3],[x+2,17.45],[x+5.45,21.4],[x+5.3,26.75],[x+.9,27.7],[x-1.45,25.3]]);
  vein(c, '#61526b', [[x+.3,21.3],[x+1.4,20.35],[x+3.1,20.95],[x+3.9,22.8],[x+2.2,22.65],[x+1.3,22.1]]);
}

export function fannRootsArchitecture(room: RoomDef) {
  if (!isAuthoredFannRoots(room) || !room.ents?.some(e => e.type === 'songEcho')) return undefined;
  return (c: C): void => {
    c.save();
    c.beginPath();
    for (let j = 0; j < room.h; j++) for (let i = 0; i < room.w; i++) {
      if (room.footprint?.[j]?.[i] === '1') c.rect(i*CELL_W*t,j*CELL_H*t,CELL_W*t,CELL_H*t);
    }
    c.clip();
    for (const u of [11, 32, 52, 76, 113, 139]) rootSlate(c, u);
    for (const [x, d] of [[22, 1], [56, -1], [88, -1], [119, 1]] as const) treeRoot(c,x,d);
    // An anchored recess behind the actual samovar, not a doorway.
    vein(c, soot, [[83.4,28],[83.7,22.9],[86.9,20.7],[95.7,20.9],
      [98.4,23.4],[99.1,28]]);
    vein(c, '#544353', [[84.4,28],[84.65,23.55],[87.45,21.45],[95.3,21.85],
      [97.4,23.6],[98.1,28]]);
    for (const x of [84.5, 97.9]) {
      c.fillStyle = '#706174'; c.fillRect(x*t, floor-36, 2, 35);
      c.fillStyle = '#453746'; c.fillRect(x*t-3, floor-4, 8, 4);
    }
    // Future arena reads as weathered rock, with no lit door or key graphic.
    vein(c, '#383042', [[141,24],[142.25,19.5],[146.6,18.5],[149,18.2],
      [149,28],[142,28]]);
    vein(c, '#514256', [[144,25],[144.9,21],[148.6,19.75],[149,20.15],
      [149,27.6],[144.4,27.5]]);
    backedTreads(c,room);
    c.restore();
  };
}
