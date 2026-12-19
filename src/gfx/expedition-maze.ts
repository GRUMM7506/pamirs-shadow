import { TILE } from '../config';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredFannMaze } from '../world/fann-maze';

type Context = CanvasRenderingContext2D;
type Point = readonly [number, number];
const iron = '#605466', amber = '#b78c6a', stone = '#423649', deep = '#2d2639';
const t = TILE;

function patch(c: Context, color: string, points: readonly Point[]): void {
  c.fillStyle = color;
  const heights = points.map(p => p[1]);
  for (let y = Math.floor(Math.min(...heights)); y < Math.ceil(Math.max(...heights)); y++) {
    const line = y + .5, xs: number[] = [];
    for (let j = 0; j < points.length; j++) {
      const a = points[j]!, b = points[(j + 1) % points.length]!;
      if ((a[1] <= line) === (b[1] <= line)) continue;
      xs.push(a[0] + (b[0] - a[0]) * (line - a[1]) / (b[1] - a[1]));
    }
    xs.sort((a, b) => a - b);
    for (let j = 1; j < xs.length; j += 2) {
      const x = Math.round(xs[j - 1]!), w = Math.round(xs[j]!) - x;
      if (w > 0) c.fillRect(x, y, w, 1);
    }
  }
}

function streak(c: Context, l: number, r: number, roof: number, bottom: number, seed: number): void {
  const w = r - l;
  const top: Point[] = [[l, roof + 19], [l + w * .18, roof + 11], [l + w * .43, roof + 23],
    [l + w * .74, roof + 8], [r, roof + 18]];
  patch(c, deep, [...top, [r, bottom], [l, bottom]]);
  patch(c, stone, [[l, roof + 39], [l + w * .27, roof + 22], [l + w * .55, roof + 29],
    [l + w * .82, roof + 19], [r, roof + 30], [r, bottom - 7], [l, bottom - 12]]);
  for (let x = l + 12, i = 0; x < r - 12; x += 34, i++) {
    const y = roof + 29 + ((i * 19 + seed * 7) % Math.max(12, Math.min(bottom - roof - 30, 145)));
    if (y + 8 > bottom) continue;
    patch(c, i % 3 === 1 ? '#55455c' : '#382e47',
      [[x, y + 4], [x + 9, y - 2], [x + 16, y + 2], [x + 8, y + 6], [x + 2, y + 7]]);
  }
}

function wingMark(c: Context, x: number, base: number): void {
  // The feather is etched into a pier-like radial slab backed by the dry threshold.
  const y = base - 30;
  patch(c, '#2b2436', [[x - 17, base], [x - 19, y - 10], [x - 10, y - 23], [x + 14, y - 19],
    [x + 17, y + 8], [x + 14, base]]);
  patch(c, '#6d5460', [[x - 13, base], [x - 14, y - 10], [x - 7, y - 19], [x + 11, y - 16],
    [x + 13, y + 10], [x + 10, base]]);
  patch(c, amber, [[x - 11, y + 10], [x - 7, y + 1], [x + 5, y - 12], [x + 12, y - 10],
    [x + 8, y - 7], [x + 2, y - 4], [x + 6, y - 3], [x + 1, y + 1], [x - 5, y + 3]]);
  patch(c, '#e1af83', [[x - 5, y + 2], [x + 1, y - 7], [x + 10, y - 12], [x + 1, y - 4]]);
  c.fillStyle = '#51414b';
  c.fillRect(x - 18, base - 5, 36, 5);
  c.fillStyle = iron;
  c.fillRect(x - 13, base - 4, 26, 1);
}

function braces(c: Context, room: RoomDef): void {
  // Draw fasteners only below actual authored treads; decorative pixels are
  // set well away from jump silhouettes and never suggest an extra surface.
  for (let y = 1; y < room.rows.length - 1; y++) {
    const line = room.rows[y]!;
    for (let x = 1; x < line.length - 1;) {
      if (line[x] !== '=') { x++; continue; }
      const first = x++;
      while (line[x] === '=') x++;
      for (const bx of [(first + .65) * t, (x - .65) * t]) {
        const v = y * t, col = Math.floor(bx / t);
        const leftStone = line[first - 1] === '#', rightStone = line[x] === '#';
        if (!leftStone && !rightStone) {
          // Hang a free span from the nearest real rock above. A muted
          // two-pixel cable does not read as a grabbable wall.
          let roof = y;
          while (roof > 0 && room.rows[roof - 1]?.[col] !== '#') roof--;
          const high = roof * t;
          if (roof > 0 && high < v - 8) {
            c.fillStyle = '#605468';
            c.fillRect(Math.round(bx), high, 3, v - high + 2);
            c.fillStyle = iron;
            c.fillRect(Math.round(bx) - 3, high + 1, 8, 2);
            c.fillStyle = '#8f7b85';
            c.fillRect(Math.round(bx) - 1, high + 2, 4, 1);
          }
        }
        patch(c, '#3c3041', [[bx - 6, v + 2], [bx + 6, v + 2], [bx + 3, v + 13], [bx - 1, v + 16]]);
        c.fillStyle = iron;
        c.fillRect(Math.round(bx) - 3, v + 3, 6, 5);
        c.fillStyle = amber;
        c.fillRect(Math.round(bx) - 1, v + 4, 2, 1);
      }
    }
  }
}

export function fannMazeArchitecture(room: RoomDef) {
  if (!isAuthoredFannMaze(room) || !room.ents?.some(e => e.type === 'enemy' && e.kind === 'lurker')) return undefined;
  const span = CELL_W * t, rise = CELL_H * t;
  return (c: Context): void => {
    c.save();
    c.beginPath();
    for (let j = 0; j < room.h; j++) for (let i = 0; i < room.w; i++)
      if (room.footprint?.[j]?.[i] === '1') c.rect(i * span, j * rise, span, rise);
    c.clip();
    streak(c, 0, 4 * span, t, rise, 1);
    streak(c, 3 * span, 4 * span, rise - 16, 2 * rise, 2);
    streak(c, 2 * span, 4 * span, 2 * rise + t, 3 * rise, 3);
    for (const [x, height] of [[37, 39], [52, 59], [67, 28]] as const) {
      const u = x * t, roof = 1.05 * t;
      patch(c, '#46516a', [[u - 10, roof], [u + 7, roof], [u + 10, roof + 14], [u + 1, roof + height],
        [u - 7, roof + 19]]);
      patch(c, '#5d7082', [[u, roof], [u + 5, roof + 3], [u + 1, roof + height], [u - 2, roof + 17]]);
    }
    const f = room.rows.findIndex((row, i) => i >= CELL_H && i < 2 * CELL_H && row.at(-1) === '#' &&
      room.rows[i - 1]?.at(-1) === '.' && row.at(-3) === '#');
    if (f >= 0) wingMark(c, (room.w * CELL_W - 2.7) * t, f * t);
    braces(c, room);
    c.restore();
  };
}
