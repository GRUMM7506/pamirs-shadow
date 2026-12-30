import { build } from './expedition-build';
import { CAISSON_LATCH } from './expedition-pier-caissons';
import { SPILLWAY_LATCH } from './expedition-pier-spillway';
import type { RoomDef } from './room';

export const BASIN_ROOM = 'l_pier_settling_basin';
export const BASIN_RECORD = 'qi:flood_record';
export const BASIN_LATCHES = [CAISSON_LATCH, SPILLWAY_LATCH] as const;
export const BASIN_GATE = 'all:' + BASIN_LATCHES.join(',');

export const settlingBasin = build(BASIN_ROOM, 'Затопленный отстойник', -14, 0, ['11', '01', '01', '01'], {
  piers: [],
  blocks: [
    // The shallow forebay supports the amber keeper's station and twin sluices.
    [1, 1, 18, 16], [19, 1, 42, 2], [47, 1, 58, 3],
    [19, 11, 22, 16], [23, 13, 28, 13], [34, 13, 39, 13],
    [50, 8, 58, 14], [52, 15, 58, 21], [31, 17, 33, 29], [48, 22, 58, 30],
    // The bent column stays wide enough to pass and to steer under every hood.
    [31, 30, 36, 39], [53, 30, 58, 36], [31, 40, 36, 46],
    [56, 37, 58, 48], [46, 48, 58, 52],
    [31, 66, 58, 66], [46, 63, 58, 65], [56, 53, 58, 62],
    // The vault's ceiling and floor carry the actual full-height double-latch bar.
  ],
  water: [[0, 0, 59, 67]],
  openings: [[43, 0, 46, 0]],
  bells: [
    [24, 4, 36, 8, 30],
    [34, 23, 41, 28, 37],
    [48, 38, 55, 43, 50],
    [37, 54, 55, 61, 38],
  ],
}, [
  { type: 'start', x: 27, y: 8 },
  { type: 'sign', x: 27, y: 8,
    text: 'К верхнему люку ведёт светлая струя. Под медными колпаками можно отдышаться.',
    textTg: 'Ҷараёни равшан ба даричаи боло мебарад. Зери тоқҳои мисин нафас гир.',
    textEn: 'The pale current leads to the upper hatch. The copper hoods hold air.' },
  { type: 'current', x: 23, y: 10, w: 19, h: 3, flow: 2.6, readable: true },
  { type: 'current', x: 23, y: 14, w: 19, h: 3, flow: -2.6, readable: true },
  { type: 'bubbles', x: 30, y: 11, w: 4 },
  { type: 'bubbles', x: 37, y: 31, w: 4 },
  { type: 'bubbles', x: 50, y: 46, w: 4 },
  { type: 'bubbles', x: 38, y: 65, w: 4 },
  { type: 'gate', x: 49, y: 54, w: 1, h: 8, flag: BASIN_GATE, style: 'bars' },
  { type: 'floodRecord', x: 53, y: 61 },
], {
  zone: 'lake', indoor: true, dark: 0.38, sceneryDensity: 0.09, platformRating: 7, puzzleRating: 2,
  note: 'Два затвора держат решётку над аварийной полкой. В шахте под медными колпаками остался воздух.',
});

export const isAuthoredSettlingBasin = (room: RoomDef): boolean =>
  room.id === BASIN_ROOM && room.footprint?.join('/') === '11/01/01/01';

export function basinRecordReachable(flags: Readonly<Record<string, number>>): boolean {
  return BASIN_LATCHES.every(flag => (flags[flag] ?? 0) > 0) &&
    !(flags[BASIN_RECORD] || (flags['q:flood_record'] ?? 0) >= 2 || flags.lake_names_restored);
}
