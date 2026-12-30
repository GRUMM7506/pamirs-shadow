import { build } from './expedition-build';
import type { RoomDef } from './room';

export const CAISSON_ROOM = 'l_pier_caissons';
export const CAISSON_LATCH = 'lake_caisson_latch';
export const CAISSON_CACHE = 'coins:l_pier_caissons:54,12';
export const CAISSON_SECRET = 'secret:l_pier_caissons:54,12';

const built = build(CAISSON_ROOM, 'Кессоны пристани', -12, -2, ['111', '101', '100'], {
  piers: [],
  blocks: [
    // The inlet drops past the work bell, above the drowned elbow to Spillway.
    [1, 1, 12, 3], [17, 1, 27, 4], [1, 11, 6, 16], [1, 17, 8, 28], [1, 29, 10, 45],
    // Silt bank and a jacketed intake make a broad turning pool, not a straight 50-tile shaft.
    [16, 16, 28, 21], [19, 22, 28, 27], [24, 28, 28, 36],
    [1, 40, 28, 49], [11, 36, 15, 39], [24, 36, 28, 39],
    // Crossbeams separate the streams. Four-tile gaps let a swimmer change levels.
    [21, 13, 33, 13], [38, 13, 53, 13], [59, 13, 73, 13],
    [29, 1, 58, 3], [59, 1, 79, 4], [80, 1, 88, 6],
    // The last pier bends down behind the upper wall. Its service landing is well below the main stream.
    [60, 17, 68, 32], [69, 30, 74, 32], [86, 16, 88, 22], [75, 30, 88, 32],
    [85, 26, 88, 29], [82, 22, 88, 25],
  ],
  openings: [
    [13, 0, 16, 0],
    [0, 6, 2, 10],  // body-clear west mouth to the gallery
    [1, 10, 7, 14], // turn under the supported air bell, not through it
  ],
  water: [[0, 0, 89, 50]],
  bells: [
    [4, 5, 11, 8, 8],
    [18, 30, 23, 34, 18],
    [33, 5, 40, 8, 35],
    [56, 5, 63, 8, 58],
    [75, 22, 86, 25, 77],
  ],
}, [
  { type: 'start', x: 6, y: 8 },
  { type: 'sign', x: 6, y: 8,
    text: 'Под кессонами гудит тяга. Воздух здесь. Вернуться к Катеру можно через верхний люк.',
    textTg: 'Зери кессонҳо фишанг садо медиҳад. Ин ҷо ҳаво ҳаст. Аз даричаи боло ба Қаиқ баргард.',
    textEn: 'The linkage hums beneath the caissons. Air here; the upper hatch returns to the wreck.' },
  { type: 'lever', x: 22, y: 34, flag: CAISSON_LATCH },
  { type: 'floodMachinery', x: 20, y: 36, flag: CAISSON_LATCH },
  { type: 'sign', x: 23, y: 34,
    text: 'Стопор держит верхнюю струю. Нижняя идёт своим руслом.',
    textTg: 'Боздор ҷараёни болоро нигоҳ медорад. Ҷараёни поён маҷрои худро дорад.',
    textEn: 'The catch brakes the upper stream. The lower stream has its own channel.' },
  { type: 'current', x: 18, y: 10, w: 56, h: 3, flow: 0.95, stopFlag: CAISSON_LATCH, readable: true },
  { type: 'current', x: 18, y: 14, w: 56, h: 3, flow: -1.15, readable: true },
  { type: 'bubbles', x: 8, y: 11, w: 3 },
  { type: 'bubbles', x: 19, y: 37, w: 4 },
  { type: 'bubbles', x: 35, y: 11, w: 4 },
  { type: 'bubbles', x: 58, y: 12, w: 4 },
  { type: 'bubbles', x: 77, y: 29, w: 4 },
  { type: 'sign', x: 75, y: 25,
    text: 'Зарубка на брусе выше дверей. В год разлива здесь стояли на крыше.',
    textTg: 'Нишонаи чӯб аз дарҳо болотар аст. Соли обхезӣ мардум ин ҷо болои бом меистоданд.',
    textEn: 'The notch on the timber is higher than the doors. People stood on the roof in the flood year.' },
  { type: 'secret', key: CAISSON_SECRET, x: 84, y: 24, w: 3, h: 2, concealSense: true },
  { type: 'coins', x: 85, y: 25, amount: 40, key: CAISSON_CACHE, purse: true },
], {
  zone: 'lake', indoor: true, dark: 0.32, sceneryDensity: 0.11, platformRating: 7, puzzleRating: 2,
  note: 'Верхняя и нижняя струи идут в разные стороны. Под крышей кессонов стоят воздушные колокола.',
});

// The last bell's blank timber is traversable only at shoulder height, like
// the wreck's bilge wall; the older coin key still applies to the relocated purse.
export const pierCaissons: RoomDef = {
  ...built,
  rows: built.rows.map((row, y) => y === 24 || y === 25
    ? row.slice(0, 82) + '?????' + row.slice(87)
    : y === 22 || y === 23 ? row.slice(0, 82) + '#####' + row.slice(87) : row),
};

export const isAuthoredPierCaissons = (room: RoomDef): boolean =>
  room.id === CAISSON_ROOM && room.footprint?.join('/') === '111/101/100';
