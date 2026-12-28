import { build } from './expedition-build';
import { HOME } from './flooded-home';
import type { RoomDef } from './room';
import { refitLake } from './expedition-lake-refit';

export const KITCHEN_ROOM = 'l_home_kitchen';
export const KITCHEN_GUIDE_ROOM = 'l_guide_bell';
export const KITCHEN_GATE = HOME.quest;

export const homeKitchen = refitLake(build(KITCHEN_ROOM, 'Кухня под водой', -25, -7, ['111', '101'], {
  piers: [],
  blocks: [
    // The domestic retaining wall now has a real passage to the stair house.
    [1, 1, 9, 16], [10, 1, 20, 4], [21, 1, 40, 3],
    [41, 1, 58, 2], [59, 1, 88, 2],
    // The east wall turns below a collapsed lintel, not through a slit.
    [73, 3, 77, 11], [76, 16, 88, 18], [78, 19, 88, 32],
    [68, 22, 77, 32], [60, 29, 67, 32],
    // A detached beam separates the upper hall from the submerged pantry.
    [64, 14, 68, 14], [65, 15, 67, 15], [32, 12, 38, 12],
    [1, 17, 7, 32], [8, 17, 15, 19], [16, 17, 21, 18],
    [1, 32, 28, 32], [8, 30, 13, 31], [24, 31, 28, 31],
  ],
  openings: [[89, 6, 89, 10], [0, 6, 10, 10]],
  water: [[0, 0, 89, 33]],
  bells: [
    [78, 3, 85, 7, 80],
    [43, 3, 55, 7, 46],
    [12, 3, 20, 7, 14],
    [8, 22, 22, 27, 15],
  ],
}, [
  { type: 'start', x: 84, y: 7 },
  { type: 'gate', x: 89, y: 6, w: 1, h: 5, flag: KITCHEN_GATE, style: 'bars' },
  { type: 'gate', x: 0, y: 6, w: 1, h: 5, flag: HOME.kitchen, style: 'bars' },
  { type: 'bubbles', x: 14, y: 10, w: 4 },
  { type: 'bubbles', x: 80, y: 10, w: 4 },
  { type: 'bubbles', x: 46, y: 10, w: 4 },
  { type: 'bubbles', x: 15, y: 30, w: 4 },
  { type: 'floodedHome', part: 'kitchen', x: 21, y: 27 },
], {
  zone: 'lake', indoor: true, dark: 0.37, sceneryDensity: 0.12, platformRating: 7,
  note: 'Дом перекосило. Под уцелевшими перекрытиями ещё есть воздух; старая кухня ниже настила.',
}));

export const isAuthoredKitchen = (room: RoomDef): boolean =>
  room.id === KITCHEN_ROOM && room.footprint?.join('/') === '111/101';

export const hasFloodedHome = (flags: Readonly<Record<string, number>>): boolean =>
  (flags[KITCHEN_GATE] ?? 0) > 0;
