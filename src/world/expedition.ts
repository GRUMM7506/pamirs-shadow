import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

// Inclusive tile intervals. A pier extends down to the foundation.
// A hole is cut last, so a planned exit cannot open by accident.
type Span = [left: number, right: number, row: number];
type Section = {
  piers: Span[];
  pits?: Span[];
  steps?: Span[];
  blocks?: [number, number, number, number][];
  openings: [number, number, number, number][];
};
function build(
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
  for (const [l, r, t] of section.steps ?? []) fill(l, t, r, t, '=');
  for (const box of section.blocks ?? []) fill(...box, '#');
  for (const box of section.openings) fill(...box, '.');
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

export const EXPEDITION: RoomDef[] = [
  build(
    'c_roof',
    'Крыши',
    -1,
    3,
    ['010', '111'],
    {
      piers: [
        [0, 17, 22],
        [22, 24, 24],
        [34, 43, 24],
        [48, 53, 22],
        [58, 62, 24],
        [67, 69, 26],
        [70, 89, 29],
      ],
      pits: [
        [18, 21, 27],
        [25, 33, 28],
        [44, 47, 27],
        [54, 57, 27],
        [63, 66, 29],
      ],
      blocks: [
        [30, 0, 30, 16],
        [59, 0, 59, 16],
        [0, 17, 29, 17],
        [60, 17, 89, 17],
        [0, 18, 10, 22],
      ],
      openings: [[73, 29, 76, 33]],
    },
    [
      { type: 'start', x: 35, y: 23 },
      { type: 'save', id: 'c_roof', x: 39, y: 23 },
      { type: 'hint', x: 40, y: 21, w: 4, h: 3, text: '{left} {right} — идти, {jump} — прыжок' },
      { type: 'coins', key: 'coins:c_roof:ridge', x: 51, y: 21, amount: 5 },
      { type: 'secret', key: 'secret:c_roof:letter', x: 11, y: 19, w: 5, h: 3 },
      { type: 'coins', key: 'coins:c_roof:letter', purse: true, x: 12, y: 21, amount: 25 },
      { type: 'cloth', x: 24, y: 21, w: 10, kind: 'letter' },
      { type: 'cloth', x: 71, y: 25, w: 8, kind: 'market' },
    ],
    { platformRating: 4, dark: 0.32 },
  ),
  build(
    'c_market',
    'Ночной рынок',
    1,
    5,
    ['11'],
    {
      piers: [
        [0, 29, 12],
        [42, 47, 10],
        [52, 59, 11],
      ],
      pits: [
        [30, 41, 15],
        [48, 51, 14],
      ],
      steps: [
        [12, 17, 3],
        [17, 20, 6],
        [20, 24, 9],
      ],
      blocks: [
        [0, 1, 6, 8],
        [1, 9, 7, 11],
        [55, 1, 59, 5],
      ],
      openings: [
        [13, 0, 16, 0],
        [59, 6, 59, 10],
      ],
    },
    [
      { type: 'lever', x: 28, y: 11, flag: 'market_awning' },
      { type: 'hint', x: 25, y: 9, w: 5, h: 3, text: '{attack} по рычагу', unlessFlag: 'market_awning' },
      { type: 'marketLift', x: 34, y: 11, w: 4, flag: 'market_awning' },
      { type: 'coins', key: 'coins:c_market:bread', amount: 5, x: 45, y: 9 },
      { type: 'cloth', x: 19, y: 4, w: 8, kind: 'osh' },
      { type: 'cloth', x: 42, y: 5, w: 6, kind: 'bread' },
    ],
    { platformRating: 4, puzzleRating: 1 },
  ),
  build(
    'c_bazaar',
    'Подземный базар',
    3,
    5,
    ['1'],
    {
      piers: [
        [0, 16, 11],
        [25, 29, 11],
      ],
      pits: [[17, 24, 14]],
      steps: [
        [7, 10, 8],
        [10, 13, 5],
        [13, 16, 3],
      ],
      blocks: [
        [0, 1, 5, 5],
        [17, 1, 29, 5],
      ],
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
        [29, 6, 29, 10],
      ],
    },
    [
      { type: 'merchant', x: 4, y: 10 },
      { type: 'npc', x: 8, y: 10, id: 'rafik' },
      { type: 'gate', flag: 'ab:dash', need: 'ab:dash', x: 28, y: 6, h: 5 },
      { type: 'hint', x: 12, y: 9, w: 5, h: 2, need: 'dash', text: 'Над шипами: {jump}, потом {dash}' },
      { type: 'cloth', x: 17, y: 6, w: 8, kind: 'dash' },
    ],
    { indoor: true, dark: 0.36, platformRating: 5 },
  ),
  build(
    'c_shrine',
    'Святилище рывка',
    3,
    4,
    ['1'],
    {
      piers: [
        [0, 12, 14],
        [17, 28, 13],
      ],
      steps: [
        [20, 27, 10],
        [3, 11, 10],
        [13, 16, 13],
      ],
      blocks: [
        [1, 1, 4, 4],
        [25, 1, 28, 4],
      ],
      openings: [[13, 14, 16, 16]],
    },
    [
      { type: 'hint', x: 13, y: 11, w: 4, h: 2, need: 'dash', text: 'Держи {down}, чтобы спуститься.' },
      { type: 'shrine', x: 23, y: 12, ability: 'dash' },
      { type: 'hint', x: 20, y: 7, w: 8, h: 3, need: 'dash', text: 'Прыгни влево, затем {dash}.' },
      { type: 'coins', key: 'coins:c_shrine:wind', amount: 5, x: 6, y: 9 },
      { type: 'cloth', x: 12, y: 5, w: 8, kind: 'practice' },
    ],
    { indoor: true, dark: 0.42, platformRating: 3 },
  ),
  build(
    'c_teahouse',
    'Чайхана «Сомон»',
    4,
    5,
    ['11'],
    {
      piers: [
        [0, 10, 11],
        [11, 13, 12],
        [14, 36, 13],
        [37, 40, 12],
        [41, 59, 11],
      ],
      blocks: [
        [0, 1, 6, 5],
        [28, 1, 32, 4],
        [52, 1, 59, 5],
        [54, 6, 59, 10],
      ],
      openings: [[0, 6, 0, 10]],
    },
    [
      { type: 'save', id: 'c_teahouse', x: 19, y: 12 },
      { type: 'npc', id: 'bobo', x: 25, y: 12 },
      { type: 'cloth', x: 15, y: 6, w: 12, kind: 'tea' },
      { type: 'sign', x: 33, y: 12, dir: 'right', text: 'Дежурная курьеров. Закрыто до смены.' },
      { type: 'cloth', x: 42, y: 5, w: 9, kind: 'relay' },
    ],
    { indoor: true, music: 'chay', dark: 0.26 },
  ),
];
