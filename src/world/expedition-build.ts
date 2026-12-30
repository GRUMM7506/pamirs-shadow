import { boundaries, CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

// Inclusive tile intervals. A pier extends down to the foundation.
// A hole is cut last, so a planned exit cannot open by accident.
type Span = [left: number, right: number, row: number];
type Section = {
  piers: Span[];
  shafts?: [number, number, number, number][];
  pockets?: [number, number, number, number][];
  pits?: Span[];
  pools?: Span[];
  // Dry interior of an inverted diving bell and the x of its open keel.
  bells?: [number,number,number,number,number][];
  water?: [number, number, number, number][];
  steps?: Span[];
  blocks?: [number, number, number, number][];
  openings: [number, number, number, number][];
  sealBoundaries?: boolean;
};
export function build(
  id: string,
  name: string,
  x: number,
  y: number,
  footprint: string[],
  section: Section,
  ents: EntDef[],
  details: Partial<RoomDef> = {},
): RoomDef {
  const w = footprint[0].length,
    h = footprint.length,
    cols = w * CELL_W,
    rows = h * CELL_H;
  const grid = Array.from({ length: rows }, (_, j) =>
    Array.from({ length: cols }, (_, i): string =>
      !i ||
      !j ||
      i === cols - 1 ||
      j === rows - 1 ||
      footprint[Math.floor(j / CELL_H)][Math.floor(i / CELL_W)] === '0'
        ? '#'
        : '.',
    ),
  );
  function fill(l: number, t: number, r: number, b: number, ch: string) {
    for (let j = t; j <= b; j++) grid[j].fill(ch, l, r + 1);
  }
  for (const [l, r, t] of section.piers) fill(l, t, r, rows - 1, '#');
  for (const [l, r, t] of section.pits ?? []) {
    fill(l, t + 1, r, rows - 1, '#');
    fill(l, t, r, t, '^');
  }
  for (const [l,r,t] of section.pools ?? []) fill(l,t,r,t,'~');
  // Internal cuts precede treads, unlike open doorways on the room boundary.
  for (const box of section.shafts ?? []) fill(...box, '.');
  for (const [l, r, t] of section.steps ?? []) fill(l, t, r, t, '=');
  for (const box of section.blocks ?? []) fill(...box, '#');
  for (const box of section.pockets ?? []) fill(...box, '?');
  if (section.sealBoundaries || details.zone === 'varzob' || details.zone === 'lake') {
    const shell: RoomDef = { id, name, x, y, w, h, zone: details.zone ?? 'city', rows: [], footprint };
    for (const b of boundaries(shell)) for (let i = 0; i < b.length; i++) {
      grid[b.y + (b.dx ? i : 0)][b.x + (b.dy ? i : 0)] = '#';
    }
  }
  for (const box of section.openings) fill(...box, '.');
  for (const [l,t,r,b] of section.water ?? []) {
    for (let y=t; y<=b; y++) for (let x=l; x<=r; x++)
      if (grid[y][x] === '.') grid[y][x]='~';
  }
  for (const [l,t,r,b,mouth] of section.bells ?? []) {
    fill(l-1,t-1,r+1,b+1,'#');
    fill(l,t,r,b,'.');
    fill(mouth,b+1,mouth+3,b+1,'~');
  }
  return {
    id,
    name,
    zone: 'city',
    x,
    y,
    w,
    h,
    footprint,
    rows: grid.map((row) => row.join('')),
    ents,
    foreground: false,
    ...details,
  };
}

export function sign(x: number, y: number, w: number, word: string, color: string, period = 0): EntDef {
  return { type: 'neon', x, y, w, word, color, always: !period, period: period || 240 };
}
export function cache(id: string, x: number, y: number, w: number, amount: number): EntDef[] {
  return [
    { type: 'secret', key: 'secret:' + id, x, y: y - 1, w, h: 2 },
    { type: 'coins', key: 'coins:' + id, purse: true, x: x + Math.floor(w / 2), y, amount },
  ];
}
