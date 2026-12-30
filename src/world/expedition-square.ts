import { build, sign } from './expedition-build';

// Serpent uses the whole map width for its flight, not the camera viewport.
// Its flight bounds must exclude the western service stair and lever recess (x <= 31).
export const square = build(
  'c_boss',
  'Площадь вывесок',
  3,
  7,
  ['11111'],
  {
    piers: [[0, 72, 15], [77, 149, 15]],
    blocks: [
      // The western stair is reached horizontally after the fight and lever.
      [23, 0, 23, 10],
      // The lever is visible through bars, but cannot be reached from above.
      [31, 0, 31, 10],
    ],
    steps: [
      [73, 76, 15],
      // Three-tile rises work with the ordinary held jump (about 57 px).
      [13, 16, 3],
      [17, 20, 6],
      [13, 16, 9],
      [17, 20, 12],
      [43, 46, 3],
      [47, 50, 6],
      [43, 46, 9],
      [47, 50, 12],
      // Broad, low awnings: all can be left by dropping onto a continuous floor.
      [59, 65, 12],
      [70, 76, 9],
      [81, 87, 12],
      [95, 101, 12],
      [106, 112, 9],
      [117, 123, 12],
    ],
    openings: [
      [73, 16, 76, 16],
      [13, 0, 16, 0],
      [43, 0, 46, 0],
    ],
  },
  [
    { type: 'gate', x: 73, y: 15, w: 4, h: 1, flag: 'all:c_service_bridge_hatch,boss:serpent,c_dispatch_done,c_caller_met' },
    { type: 'boss', x: 75, y: 14, boss: 'serpent' },
    // all: is deliberate: a plain boss: gate opens whenever doors are unlocked,
    // including before the boss wakes. These two barriers require actual victory.
    { type: 'gate', x: 23, y: 11, h: 4, flag: 'all:boss:serpent,c_depot_gate', style: 'bars' },
    { type: 'gate', x: 31, y: 11, h: 4, flag: 'all:boss:serpent', style: 'bars' },
    { type: 'lever', x: 27, y: 14, flag: 'c_depot_gate' },
    { type: 'cityName', x: 31, y: 14, part: 'square' },
    { type: 'cityName', x: 132, y: 14, part: 'square' },
    {
      type: 'hint',
      x: 26,
      y: 11,
      w: 10,
      h: 4,
      afterBoss: 'serpent',
      text: 'Вывеска гаснет. На стекле проступает имя: Манижа.',
    },
    {
      type: 'hint',
      x: 127,
      y: 11,
      w: 10,
      h: 4,
      afterBoss: 'serpent',
      text: 'Вывеска гаснет. На стекле проступает имя: Манижа.',
    },
    { type: 'sign', x: 34, y: 14, text: 'Метро — по лестнице слева. За решёткой — рычаг западного выхода.' },
    {
      type: 'hint',
      x: 48,
      y: 10,
      w: 7,
      h: 4,
      text: 'Перед броском вывески замирают. Отойди: после удара о камень бей в голову.',
    },
    sign(30, 4, 7, 'МАЙДОН', '#55efdb'),
    sign(56, 3, 9, 'ДОРУХОНА', '#ff538e', 240),
    sign(93, 3, 6, 'КИНО', '#55efdb', 210),
    sign(124, 4, 7, 'ШАҲР', '#ff538e'),
    sign(141, 6, 6, 'ДУШАНБЕ', '#55efdb'),
  ],
  {
    music: 'boss1',
    boss: 'serpent',
    dark: 0.4,
    decorations: [
      { kind: 'flags', x: 62, y: 15, far: true },
      { kind: 'flags', x: 99, y: 15, far: true },
    ],
  },
);
