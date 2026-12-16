import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

// Inclusive tile intervals. A pier extends down to the foundation.
// A hole is cut last, so a planned exit cannot open by accident.
type Span = [left: number, right: number, row: number];
type Section = {
  piers: Span[];
  pockets?: [number, number, number, number][];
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
  for (const box of section.pockets ?? []) fill(...box, '?');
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

function sign(x: number, y: number, w: number, word: string, color: string, period = 0): EntDef {
  return { type: 'neon', x, y, w, word, color, always: !period, period: period || 240 };
}
function cache(id: string, x: number, y: number, w: number, amount: number): EntDef[] {
  return [
    { type: 'secret', key: 'secret:' + id, x, y: y - 1, w, h: 2 },
    { type: 'coins', key: 'coins:' + id, purse: true, x: x + Math.floor(w / 2), y, amount },
  ];
}
const hot = '#ff538e',
  cold = '#55efdb';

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
        // The first miss lands on a two-step service roof. Both exits are jumpable.
        [44, 45, 26],
        [46, 47, 25],
        [48, 53, 22],
        [58, 62, 24],
        [67, 69, 26],
        [70, 89, 29],
      ],
      pits: [
        [18, 21, 27],
        [25, 33, 28],
        [54, 57, 27],
        [63, 66, 29],
      ],
      blocks: [
        [30, 0, 30, 16],
        [59, 0, 59, 16],
        [0, 17, 29, 17],
        [60, 17, 89, 17],
        [0, 18, 10, 22],
        [11, 18, 15, 19],
        [30, 1, 34, 9],
        [30, 10, 31, 12],
        [30, 12, 35, 13],
        [57, 1, 59, 10],
      ],
      pockets: [
        [11, 20, 15, 21],
        [32, 10, 34, 11],
      ],
      // Turn back above the ridge. Each awning is reachable before learning dash.
      steps: [
        [54, 56, 19],
        [50, 53, 16],
        [44, 47, 13],
        [39, 41, 11],
      ],
      openings: [[73, 29, 76, 33]],
    },
    [
      { type: 'start', x: 35, y: 23 },
      { type: 'save', id: 'c_roof', x: 39, y: 23 },
      { type: 'hint', x: 40, y: 21, w: 4, h: 3, text: '{left} {right} — идти, {jump} — прыжок' },
      { type: 'coins', key: 'coins:c_roof:ridge', x: 51, y: 21, amount: 5 },
      { type: 'secret', key: 'secret:c_roof:letter', x: 11, y: 20, w: 5, h: 2 },
      { type: 'hint', x: 44, y: 24, w: 4, h: 2, text: 'Удерживай {jump}, чтобы прыгнуть выше' },
      sign(48, 18, 4, 'БОМ', cold),
      sign(40, 14, 3, 'МОҲ', hot, 210),
      ...cache('c_roof:moon', 32, 11, 3, 15),
      { type: 'coins', key: 'coins:c_roof:letter', purse: true, x: 12, y: 21, amount: 25 },
      { type: 'cloth', x: 16, y: 19, w: 9, kind: 'letter' },
      { type: 'cloth', x: 72, y: 22, w: 8, kind: 'market' },
    ],
    { platformRating: 3, dark: 0.32 },
  ),
  build(
    'c_market',
    'Ночной рынок',
    1,
    5,
    ['11'],
    {
      piers: [
        [0, 12, 12],
        [13, 17, 13],
        [18, 22, 12],
        [23, 29, 12],
        [42, 48, 10],
        [52, 59, 11],
      ],
      pits: [
        [30, 41, 15],
        [49, 51, 14],
      ],
      steps: [
        [9, 11, 7],
        [12, 17, 3],
        [17, 20, 6],
        [20, 24, 9],
      ],
      blocks: [
        [0, 1, 8, 8],
        [9, 1, 10, 4],
        [30, 1, 34, 4],
        [47, 1, 51, 3],
        [1, 9, 7, 11],
        [55, 1, 59, 5],
      ],
      pockets: [[5, 5, 8, 6]],
      openings: [
        [13, 0, 16, 0],
        [59, 6, 59, 10],
      ],
    },
    [
      ...cache('c_market:spice', 5, 6, 4, 10),
      { type: 'hint', x: 9, y: 6, w: 3, h: 2, text: 'Между тюками тянет корицей…' },
      sign(24, 6, 4, 'МЕВА', hot, 190),
      { type: 'lever', x: 28, y: 11, flag: 'market_awning' },
      { type: 'hint', x: 25, y: 9, w: 5, h: 3, text: '{attack} по рычагу', unlessFlag: 'market_awning' },
      { type: 'marketLift', x: 34, y: 11, w: 4, flag: 'market_awning' },
      { type: 'coins', key: 'coins:c_market:bread', amount: 5, x: 45, y: 9 },
      { type: 'cloth', x: 18, y: 2, w: 8, kind: 'osh' },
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
        [11, 13, 5],
        [13, 16, 3],
      ],
      blocks: [
        [0, 1, 5, 5],
        [17, 1, 19, 4],
        [20, 1, 23, 3],
        [24, 1, 29, 5],
        [17, 1, 17, 5],
      ],
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
        [29, 6, 29, 10],
      ],
    },
    [
      { type: 'hint', x: 10, y: 4, w: 5, h: 2, text: 'Ветер тянет вверх, к знаку над рынком.' },
      { type: 'merchant', x: 4, y: 10 },
      { type: 'npc', x: 8, y: 10, id: 'rafik' },
      { type: 'gate', flag: 'ab:dash', need: 'ab:dash', x: 28, y: 6, h: 5 },
      { type: 'hint', x: 12, y: 9, w: 5, h: 2, need: 'dash', text: 'Над шипами: {jump}, потом {dash}' },
      { type: 'cloth', x: 17, y: 6, w: 8, kind: 'dash' },
    ],
    { indoor: true, dark: 0.36, platformRating: 4 },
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
        [3, 8, 10],
        [13, 16, 13],
      ],
      blocks: [
        [1, 1, 3, 6],
        [4, 1, 8, 3],
        [15, 1, 16, 4],
        [25, 1, 28, 4],
      ],
      openings: [[13, 14, 16, 16]],
    },
    [
      { type: 'hint', x: 13, y: 11, w: 4, h: 2, need: 'dash', text: 'Держи {down}, чтобы спуститься.' },
      sign(8, 10, 4, 'БОД', cold),
      { type: 'shrine', x: 23, y: 12, ability: 'dash' },
      { type: 'hint', x: 20, y: 7, w: 8, h: 3, need: 'dash', text: 'На вершине прыжка влево нажми {dash}.' },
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
        [41, 44, 11],
        [45, 50, 9],
        [51, 54, 10],
        [55, 59, 11],
      ],
      blocks: [
        [0, 1, 6, 5],
        [28, 1, 32, 4],
        [52, 1, 59, 5],
        [34, 1, 37, 5],
        [42, 1, 47, 3],
      ],
      openings: [
        [0, 6, 0, 10],
        [59, 6, 59, 10],
      ],
    },
    [
      { type: 'save', id: 'c_teahouse', x: 19, y: 12 },
      { type: 'hint', x: 17, y: 11, w: 5, h: 2, text: '{up} у самовара — отдых и сохранение' },
      { type: 'npc', id: 'bobo', x: 25, y: 12 },
      { type: 'cloth', x: 15, y: 6, w: 12, kind: 'tea' },
      { type: 'sign', x: 33, y: 12, dir: 'right', text: 'Дежурная курьеров. Седа ждёт у табло.' },
      { type: 'cloth', x: 43, y: 4, w: 9, kind: 'relay' },
    ],
    { indoor: true, music: 'chay', dark: 0.26, platformRating: 2 },
  ),
  // The roofline drops at Seda's desk. A double span follows the conversation.
  build(
    'c_dispatch_room',
    'Дежурная курьеров',
    6,
    5,
    ['11'],
    {
      piers: [
        [0, 6, 11],
        [7, 16, 12],
        [17, 21, 11],
        [30, 34, 10],
        [43, 47, 12],
        [48, 51, 11],
        [52, 59, 11],
      ],
      pits: [
        [22, 29, 15],
        [35, 42, 15],
      ],
      blocks: [
        [0, 1, 6, 5],
        [16, 1, 19, 4],
        [32, 1, 35, 4],
        [52, 1, 59, 5],
      ],
      openings: [
        [0, 6, 0, 10],
        [59, 6, 59, 10],
      ],
    },
    [
      { type: 'dispatchBoard', part: 'start', x: 11, y: 11 },
      { type: 'cloth', kind: 'post', x: 7, y: 4, w: 9 },
      { type: 'cloth', kind: 'dash', x: 22, y: 5, w: 7 },
      { ...sign(36, 8, 3, 'БАРҚ', hot, 204), steadyFlag: 'c_dispatch_done' },
      { type: 'coins', x: 32, y: 9, amount: 5, key: 'coins:c_dispatch_room:insulator' },
    ],
    { dark: 0.31, platformRating: 6 },
  ),
  build(
    'c_dispatch_practice',
    'Заслонка курьерской',
    8,
    5,
    ['1'],
    {
      piers: [
        [0, 7, 11],
        [8, 22, 12],
        [23, 29, 11],
      ],
      blocks: [
        [0, 1, 5, 5],
        [11, 1, 16, 8],
        [11, 9, 16, 9],
        [21, 1, 29, 5],
      ],
      pockets: [[11, 7, 14, 8]],
      steps: [[7, 10, 9]],
      openings: [
        [0, 6, 0, 10],
        [29, 6, 29, 10],
      ],
    },
    [
      ...cache('c_dispatch_practice:splice', 11, 8, 4, 12),
      { type: 'dispatchPad', x: 13, y: 11 },
      { type: 'gate', flag: 'c_dispatch_dash', x: 22, y: 6, h: 6 },
      {
        type: 'hint',
        x: 6,
        y: 8,
        w: 6,
        h: 4,
        text: '{dash} через синюю рамку',
        unlessFlag: 'c_dispatch_dash',
      },
    ],
    { indoor: true, dark: 0.38, platformRating: 5, puzzleRating: 1 },
  ),
  // The relay is crossed twice. The second crossing leads back to the now live hatch.
  build(
    'c_dispatch_yard',
    'Двор сигнального реле',
    9,
    5,
    ['11'],
    {
      piers: [
        [0, 8, 11],
        [16, 18, 13],
        [19, 23, 12],
        [32, 38, 12],
        [39, 42, 11],
        [53, 59, 10],
      ],
      pits: [
        [9, 15, 15],
        [24, 31, 15],
        [43, 52, 15],
      ],
      steps: [
        [48, 52, 10],
        [19, 22, 9],
        [16, 19, 6],
        [12, 17, 3],
      ],
      blocks: [
        [0, 1, 5, 5],
        [26, 1, 30, 4],
        [48, 1, 59, 7],
        [57, 8, 59, 9],
      ],
      pockets: [[53, 8, 56, 9]],
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
      ],
    },
    [
      { type: 'dispatchSprint', x: 21, y: 11, returnHatch: true },
      { type: 'gate', x: 13, y: 1, w: 4, h: 1, flag: 'c_dispatch_signal' },
      { type: 'hint', x: 32, y: 9, w: 6, h: 3, text: '{up} у приёмника', unlessFlag: 'c_dispatch_signal' },
      { ...sign(45, 10, 3, 'ШАБ', hot, 174), steadyFlag: 'c_dispatch_done' },
      ...cache('c_dispatch_yard:night', 53, 9, 4, 30),
      { type: 'cloth', x: 36, y: 4, w: 7, kind: 'night' },
    ],
    { platformRating: 7, puzzleRating: 2 },
  ),
  build(
    'c_dispatch_shaft',
    'Шахта депеш',
    9,
    4,
    ['11'],
    {
      piers: [
        [0, 12, 14],
        [17, 18, 13],
        [27, 31, 11],
        [40, 49, 12],
        [50, 59, 14],
      ],
      pits: [
        [19, 26, 15],
        [32, 39, 15],
      ],
      blocks: [
        [0, 1, 6, 9],
        [7, 1, 11, 6],
        [20, 1, 24, 4],
        [29, 1, 32, 5],
        [50, 1, 59, 7],
      ],
      steps: [
        [12, 18, 13],
        [41, 43, 9],
        [45, 48, 6],
        [43, 47, 3],
      ],
      openings: [
        [13, 14, 16, 16],
        [43, 0, 46, 0],
      ],
    },
    [
      { type: 'cloth', x: 19, y: 6, w: 8, kind: 'dash' },
      { type: 'cloth', x: 34, y: 5, w: 6, kind: 'wire' },
      { type: 'coins', x: 29, y: 10, key: 'coins:c_dispatch_shaft:cable', amount: 5 },
      { type: 'save', x: 53, y: 13, id: 'c_dispatch_shaft' },
    ],
    { indoor: true, dark: 0.33, platformRating: 7 },
  ),
  build(
    'c_dispatch_switch',
    'Коммутатор',
    10,
    3,
    ['11', '01'],
    {
      piers: [
        [0, 12, 13],
        [17, 25, 13],
        [26, 29, 15],
        [30, 40, 28],
        [41, 49, 29],
        [50, 59, 28],
      ],
      blocks: [
        [0, 1, 6, 7],
        [0, 16, 29, 16],
        [30, 17, 30, 33],
        [26, 1, 32, 5],
        [34, 11, 41, 13],
        [50, 11, 59, 13],
        [54, 1, 59, 5],
        [55, 14, 59, 22],
      ],
      steps: [
        [12, 18, 13],
        [42, 45, 13],
        [40, 43, 16],
        [44, 48, 19],
        [40, 43, 22],
        [36, 40, 25],
      ],
      openings: [
        [13, 14, 16, 16],
        [59, 6, 59, 10],
        [59, 23, 59, 27],
      ],
    },
    [
      { type: 'dispatchBoard', part: 'switch', paired: true, x: 22, y: 12 },
      { type: 'gate', flag: 'c_dispatch_called', x: 56, y: 23, h: 5 },
      { type: 'gate', flag: 'c_dispatch_done', x: 56, y: 6, h: 5 },
      { type: 'cloth', kind: 'line', x: 18, y: 5, w: 8 },
      { type: 'cloth', kind: 'down', x: 42, y: 6, w: 8 },
      { type: 'cloth', kind: 'window', x: 47, y: 22, w: 8 },
    ],
    { indoor: true, dark: 0.35, platformRating: 7, puzzleRating: 3 },
  ),
  build(
    'c_dispatch_window',
    'Окно диспетчерской',
    12,
    4,
    ['11'],
    {
      piers: [
        [0, 8, 11],
        [9, 20, 12],
        [44, 47, 10],
        [48, 59, 11],
      ],
      pits: [[21, 43, 15]],
      blocks: [
        [0, 1, 5, 5],
        [27, 1, 31, 4],
        [38, 1, 41, 4],
        [54, 1, 59, 6],
      ],
      steps: [
        [17, 20, 9],
        [14, 17, 6],
        [12, 16, 3],
      ],
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
      ],
    },
    [
      { type: 'gate', x: 13, y: 1, w: 4, h: 1, flag: 'c_dispatch_done' },
      { type: 'platform', x: 30, y: 11, w: 5, dx: -3, period: 156, suspended: true },
      { type: 'dispatchBoard', part: 'end', x: 52, y: 10 },
      { type: 'cloth', kind: 'window', x: 46, y: 3, w: 7 },
      { type: 'cloth', kind: 'call', x: 31, y: 6, w: 6 },
    ],
    { dark: 0.28, platformRating: 9 },
  ),
  build(
    'c_last_call',
    'Будка вывесок',
    12,
    2,
    ['11', '11'],
    {
      piers: [
        [0, 12, 28],
        [17, 24, 30],
        [25, 30, 28],
        [41, 59, 28],
      ],
      pits: [[31, 40, 32]],
      blocks: [
        [0, 1, 6, 22],
        [0, 18, 12, 22],
        [16, 1, 21, 18],
        [26, 10, 31, 19],
        [41, 22, 47, 22],
        [48, 22, 59, 27],
        [54, 1, 59, 19],
        [58, 20, 59, 21],
      ],
      steps: [
        [12, 17, 30],
        [40, 40, 25],
        [37, 40, 22],
        [49, 52, 19],
        [44, 47, 16],
        [40, 42, 13],
      ],
      pockets: [[54, 20, 57, 21]],
      openings: [
        [0, 23, 0, 27],
        [13, 31, 16, 33],
      ],
    },
    [
      { type: 'gate', flag: 'c_caller_shutter', x: 41, y: 23, h: 5 },
      { type: 'lastCall', crank: true, x: 46, y: 21 },
      { type: 'lastCall', x: 43, y: 27 },
      { type: 'cloth', kind: 'maker', x: 38, y: 15, w: 6 },
      { type: 'cloth', kind: 'dash', x: 31, y: 22, w: 7 },
      ...cache('c_last_call:glass', 54, 21, 4, 15),
      { ...sign(34, 11, 3, 'НУР', hot, 176), steadyFlag: 'c_dispatch_done' },
      { type: 'coins', purse: true, x: 28, y: 9, key: 'coins:c_last_call:star', amount: 20 },
    ],
    { dark: 0.36, platformRating: 10, puzzleRating: 2 },
  ),
];
