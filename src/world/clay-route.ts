import type { RoomDef } from './room';

export const CLAY_ROOM = 'r_clay';
export const CLAY_MASK = ['111', '001', '011'] as const;
export const CLAY_LIFT_GATE = 'all:sogd_public:open,boss:dark';
export const CLAY_WEST_GATE = 'sogd_public:open';

const clayWest = [36, 10] as const;
const clayNote = [23, 10] as const;
export const CLAY_LAYOUT = {
  lift: { lift: [163, 166, 0], clay: [13, 16, 16] },
  gate: { gate: [0, 23, 27], clay: [89, 23, 27] },
  ash: [43, 46, 0], dye: [43, 46, 50],
  start: clayWest, starts: { west: clayWest, east: [85, 27] },
  matrix: [34, 10], plug: [26, 9, 26, 10], note: clayNote, trace: clayNote,
  liftApproach: {
    west: [123, 127], westTreads: [15, 18, 21, 24, 27, 30, 33, 36, 39],
    east: [163, 166], eastTreads: [3, 6, 9, 12], bottom: 42, loft: 15,
  },
  receiving: {
    mouth: [13, 16], landing: [17, 20, 16],
    mouthTreads: [8, 11, 14], shoulderTreads: [10, 13],
    crown: [21, 25, 8], kiln: [26, 26, 7], eastStep: [28, 30, 9],
  },
  eastShaft: { span: [62, 65], treads: [11, 14, 17, 20, 23, 26], floor: 28 },
} as const;

export function isAuthoredClay(def: Pick<RoomDef, 'id' | 'x' | 'y' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === CLAY_ROOM && def.x === -31 && def.y === 7 && def.w === 3 && def.h === 3
    && def.footprint?.join('/') === CLAY_MASK.join('/');
}
