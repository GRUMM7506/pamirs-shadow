import {ASHT_TRAIL_LAYOUT,veilAshtTrailFace} from './asht-trail-route';
import { build, cache } from './expedition-build';
import { UPPER_PIER_NET } from './expedition-upper-pier';
import type { RoomDef } from './room';

// The evacuation pier stays dry. The little basins below the broken deck
// are shallow enough to cross before finding the swimmer's shrine.
export const EXPEDITION_PIER_LEGACY_MASK=['0111','1110'] as const;
export const EXPEDITION_PIER_MASK=['0111','1100'] as const;
export function isAuthoredExpeditionPier(r: Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>): boolean {
  const mask=r.footprint?.join('/');
  return r.id==='l_pier'&&r.zone==='lake'&&r.x===-14&&r.y===-10&&r.w===4&&r.h===2&&
    (mask===EXPEDITION_PIER_MASK.join('/')||mask===EXPEDITION_PIER_LEGACY_MASK.join('/'));
}

const pier = build(
  'l_pier',
  'Пирс',
  -14,
  -10,
  [...EXPEDITION_PIER_MASK],
  {
    piers: [
      [30, 53, 11],
      [63, 68, 11],
      [78, 95, 11],
      [96, 119, 11],
      [0, 89, 30],
    ],
    shafts: [
      [36, 11, 51, 29],
      [30, 22, 35, 29],
      [103, 11, 106, 16],
    ],
    steps: [
      [36, 51, 11],
      [37, 42, 14],
      [46, 51, 17],
      [37, 42, 20],
      [46, 51, 23],
      [37, 42, 26],
      [43, 51, 30],
      [103, 106, 12],
      [12, 17, 27],
    ],
    blocks: [
      [30, 1, 36, 5],
      [79, 1, 86, 4],
      [1, 18, 10, 25],
      [54, 17, 89, 29],
      [33, 1, 40, 3],
      [37, 1, 45, 1],
      [75, 1, 90, 2],
      [31, 22, 32, 24],
      [28, 18, 29, 20],
      [25, 18, 27, 18],
      [54, 14, 62, 16],
      [69, 14, 77, 16],
    ],
    pockets: [[5, 23, 10, 24],[30,6,32,10]],
    water: [
      [54, 13, 62, 13],
      [69, 13, 77, 13],
    ],
    // The restored upper hatch is separate from the old deck, grotto and hidden mooring.
    openings: [
      [119, 6, 119, 10],
      [43, 0, 46, 4],
      [43, 31, 46, 33],
      [103, 13, 106, 16],
    ],
  },
  [
    { type: 'gate', x: 43, y: 0, w: 4, h: 1, flag: UPPER_PIER_NET, style: 'shutter' },
    { type: 'enemy', kind: 'crawler', x: 47, y: 10 },
    { type: 'enemy', kind: 'crab', x: 27, y: 29 },
    { type: 'npc', id: 'sitora', x: 90, y: 10 },
    { type: 'floodRecord', display: true, x: 99, y: 10 },
    { type: 'save', id: 'l_pier', x: 85, y: 10 },
    { type: 'gate', x: 103, y: 15, w: 4, h: 1, flag: 'ab:swim' },
    {
      type: 'sign',
      x: 96,
      y: 10,
      text: 'Манижа вывезла людей на лодке. Потом оставила верёвку и вернулась за пропавшей лодочницей Саодат.',
    },
    {
      type: 'sign',
      x: 48,
      y: 10,
      text: 'Красный фонарь открывает ворота деревни. К гроту — вниз по сухой кладке.',
    },
    { type: 'coins', key: 'coins:l_pier:deck', x: 66, y: 10, amount: 10 },
    { type: 'waterlineMark', part: 'post', x: 110, y: 10 },
    ...cache('l_pier:mooring', 5, 24, 6, 35),
  ],
  {
    zone: 'lake',
    platformRating: 6,
    sceneryDensity: 0.15,
    decorations: [
      { kind: 'fence', x: 82, y: 11 },
      { kind: 'lantern', x: 91, y: 11 },
      { kind: 'rock', x: 23, y: 30 },
    ],
    note: 'Причал эвакуации. Верёвка Манижи уходит в грот.',
  },
);

veilAshtTrailFace(pier.rows,ASHT_TRAIL_LAYOUT.pier);

for(const y of [8,5,2]){
  const row=pier.rows[y]!;
  pier.rows[y]=row.slice(0,43)+'===='+row.slice(47);
}

// The upper stair is a reversible dry route, with three-tile rises.
// A lower flooded bowl is optional; the causeway joins both side doors.
const grotto = build(
  'l_ruinsub',
  'Грот',
  -13,
  -8,
  ['110', '111', '010'],
  {
    piers: [
      [0, 29, 28],
      [30, 59, 47],
      [60, 89, 28],
    ],
    shafts: [
      [9, 1, 28, 27],
      [31, 28, 57, 46],
    ],
    steps: [
      [13, 16, 3],
      [20, 25, 6],
      [11, 16, 9],
      [20, 25, 12],
      [11, 16, 15],
      [20, 25, 18],
      [11, 16, 21],
      [20, 25, 24],
      [14, 18, 26],
      [10, 29, 28],
      [30, 35, 28],
      [43, 46, 28],
      [54, 60, 28],
      [32, 37, 31],
      [43, 48, 34],
      [51, 56, 37],
      [42, 47, 40],
      [33, 38, 43],
      [31, 35, 45],
      [54, 58, 45],
      [48, 53, 42],
    ],
    blocks: [
      [1, 1, 6, 8],
      [29, 1, 36, 7],
      [49, 1, 59, 12],
      [1, 8, 3, 19],
      [4, 9, 5, 12],
      [1, 16, 5, 22],
      [1, 18, 7, 22],
      [26, 1, 40, 3],
      [32, 8, 35, 10],
      [46, 1, 48, 8],
      [50, 13, 59, 15],
      [54, 16, 62, 18],
      [58, 19, 60, 20],
      [73, 18, 79, 19],
      [78, 20, 82, 21],
      [80, 18, 89, 22],
      [31, 35, 34, 39],
      [31, 44, 35, 46],
      [57, 44, 58, 46],
    ],
    water: [[36, 44, 56, 46]],
    openings: [
      [13, 0, 16, 0],
      [0, 23, 0, 27],
      [89, 23, 89, 27],
    ],
  },
  [
    { type: 'enemy', kind: 'crawler', x: 69, y: 27 },
    { type: 'enemy', kind: 'bat', x: 44, y: 36 },
    { type: 'gate', x: 88, y: 23, h: 5, flag: 'ab:swim' },
    { type: 'sign', x: 8, y: 27, text: 'На запад — сухой ход к чаше пловца. Под мостками глубоко.' },
    { type: 'sign', x: 72, y: 27, text: 'Верёвка Манижи уходит к камышам. Без дара пловца туда не пройти.' },
    { type: 'coins', key: 'coins:l_ruinsub:arch', x: 44, y: 27, amount: 15 },
    { type: 'heart', key: 'heart:l_ruinsub:bowl', x: 45, y: 46 },
  ],
  {
    zone: 'lake',
    indoor: true,
    dark: 0.24,
    platformRating: 6,
    sceneryDensity: 0.1,
    decorations: [
      { kind: 'broken_column', x: 7, y: 28 },
      { kind: 'rock', x: 73, y: 28 },
    ],
    note: 'Сухая лестница над затопленной чашей.',
  },
);

// Receive swimming on the dry central shelf, then return through the same
// measured jumps. The deep exit is beyond both the ability and guide gates.
const cave = build(
  'l_cave',
  'Пещера пловца',
  -16,
  -7,
  ['111', '100'],
  {
    piers: [
      [0, 20, 11],
      [30, 39, 11],
      [49, 54, 11],
      [64, 89, 11],
      [0, 29, 32],
    ],
    shafts: [[8, 11, 24, 31]],
    steps: [
      [8, 24, 11],
      [9, 14, 14],
      [19, 24, 17],
      [9, 14, 20],
      [19, 24, 23],
      [9, 14, 26],
      [19, 24, 29],
      [17, 19, 30],
      [12, 12, 31],
      [17, 17, 31],
    ],
    blocks: [
      [1, 1, 7, 5],
      [11, 31, 12, 31],
      [17, 31, 18, 31],
      [34, 1, 40, 5],
      [73, 1, 81, 4],
      [1, 18, 7, 25],
      [25, 11, 29, 31],
      [55, 17, 63, 32],
      [30, 1, 44, 2],
      [32, 3, 41, 3],
      [38, 4, 39, 6],
      [69, 1, 85, 2],
      [75, 5, 78, 5],
      [2, 1, 11, 2],
      [40, 14, 48, 16],
      [55, 14, 63, 16],
    ],
    pockets: [[2, 22, 7, 24]],
    water: [
      [40, 13, 48, 13],
      [55, 13, 63, 13],
      [8, 28, 29, 33],
    ],
    openings: [
      [0, 6, 0, 10],
      [89, 6, 89, 10],
      [13, 30, 16, 33],
    ],
  },
  [
    { type: 'enemy', kind: 'crawler', x: 34, y: 10 },
    { type: 'shrine', x: 72, y: 10, ability: 'swim' },
    { type: 'save', id: 'l_cave', x: 80, y: 10 },
    { type: 'gate', x: 1, y: 6, h: 5, flag: 'ab:swim' },
    { type: 'gate', x: 13, y: 31, w: 4, h: 1, flag: 'all:ab:swim,l_guide_done' },
    {
      type: 'sign',
      x: 66,
      y: 10,
      text: 'Коснись чаши. Пузырьки под монетами покажут запас воздуха. У парных жёлтых огней всплывай под свод, чтобы вдохнуть.',
    },
    {
      type: 'sign',
      x: 20,
      y: 10,
      text: 'Манижа привязала здесь конец верёвки. Сначала ударь в колокол за бухтой на западе. Он откроет нижний ход.',
    },
    ...cache('l_cave:stone', 2, 24, 5, 45),
  ],
  {
    zone: 'lake',
    indoor: true,
    dark: 0.28,
    platformRating: 7,
    sceneryDensity: 0.1,
    decorations: [
      { kind: 'stalagmite', x: 36, y: 11 },
      { kind: 'lantern', x: 82, y: 11 },
    ],
    note: 'Дар пловца и верёвка к нижнему ходу.',
  },
);

export const diver: RoomDef[] = [pier, grotto, cave];
