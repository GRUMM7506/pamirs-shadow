import { build } from './expedition-build';
import type { RoomDef } from './room';

export const SPILLWAY_ROOM = 'l_pier_spillway';
export const SPILLWAY_LATCH = 'lake_spillway_latch';

export const pierSpillway = build(SPILLWAY_ROOM, 'Галерея водосброса', -15, -2, ['111', '001'], {
  piers: [],
  blocks: [
    // Broad headwall holds the old wheel room on the west.
    [1, 1, 12, 16], [13, 1, 88, 1], [13, 1, 17, 9], [13, 15, 29, 16],
    [28, 1, 37, 4], [37, 1, 48, 3], [57, 1, 75, 3], [76, 1, 88, 2],
    // Fixed sheet piles separate the jets. The three clear wells allow level changes.
    [30, 11, 44, 11], [50, 11, 59, 11], [65, 11, 76, 11],
    [15, 14, 16, 14], [17, 14, 19, 14],
    // The east return basin drains through its central stone collar.
    [60, 17, 67, 32], [68, 19, 73, 32], [74, 21, 88, 32], [82, 19, 88, 20],
    [87, 13, 88, 16],
  ],
  water: [[0, 0, 89, 33]],
  openings: [
    [89, 6, 89, 10],
    [73, 18, 76, 33],
    [76, 28, 82, 30], // air bypass beside the neck, not another entrance
  ],
  bells: [
    [18, 3, 27, 7, 21],
    [49, 3, 56, 7, 52],
    [78, 3, 85, 7, 80],
    [78, 22, 85, 26, 79],
  ],
}, [
  // A transferred checkpoint with Swim returns to a real dry shelf, not the closed lower face.
  { type: 'start', x: 84, y: 7 },
  { type: 'lever', x: 25, y: 7, flag: SPILLWAY_LATCH },
  { type: 'floodMachinery', x: 25, y: 11, flag: SPILLWAY_LATCH },
  { type: 'current', x: 28, y: 8, w: 51, h: 3, flow: -3, readable: true, stopFlag: SPILLWAY_LATCH },
  { type: 'current', x: 28, y: 12, w: 51, h: 4, flow: 3, readable: true },
  { type: 'bubbles', x: 21, y: 10, w: 4 },
  { type: 'bubbles', x: 52, y: 10, w: 4 },
  { type: 'bubbles', x: 80, y: 10, w: 4 },
  { type: 'bubbles', x: 79, y: 29, w: 4 },
  { type: 'sign', x: 84, y: 7,
    text: 'Верхняя струя тянет к колесу. Нижняя несёт обратно, к Кессонам. Под колпаком есть воздух.',
    textTg: 'Ҷараёни боло ба чарх мекашад. Ҷараёни поён ба Кессонҳо бармегардонад. Зери тоқ ҳаво ҳаст.',
    textEn: 'The upper current pulls toward the wheel. The lower one leads back to the caissons. There is air under the hood.' },
  { type: 'sign', x: 19, y: 7,
    text: 'Стопор держит верхнее колесо. Нижний отвод работает самотёком.',
    textTg: 'Боздор чархи болоро нигоҳ медорад. Об аз ҷӯйи поён худ ҷорӣ мешавад.',
    textEn: 'The catch holds the upper wheel. The lower outflow runs under its own weight.' },
], {
  zone: 'lake', indoor: true, dark: 0.34, sceneryDensity: 0.13, platformRating: 7, puzzleRating: 2,
  note: 'Противоположные струи разделены каменными шпунтами. На рабочей полке можно ослабить напор.',
});

export const isAuthoredPierSpillway = (room: RoomDef): boolean =>
  room.id === SPILLWAY_ROOM && room.footprint?.join('/') === '111/001';
