import { build, sign } from './expedition-build';
import type { RoomDef } from './room';
import { MINE_YARD_RULE } from './mine-hatch';
import { FIFTH_LAYOUT as FIFTH } from './fifth-rating';

// All side thresholds share floor 11. Three-tile stair rises allow a held
// ordinary jump; one-way treads also give a safe down+jump return route.
export const lanterns: RoomDef[] = [
  build(
    'c_lantern_stair',
    'Лестница фонарщиков',
    2,
    7,
    ['1'],
    {
      piers: [],
      steps: [
        [13, 16, 3],
        [17, 20, 6],
        [13, 16, 9],
        [17, 20, 12],
        [13, 16, 15],
      ],
      openings: [
        [13, 0, 16, 0],
        [13, 16, 16, 16],
      ],
    },
    [
      { type: 'enemy', kind: 'crawler', x: 6, y: 15, patrol: 4 },
      sign(2, 4, 8, 'ЛИНИЯ 04', '#ffc56a'),
      sign(21, 10, 6, 'ДВОР ↓', '#72e6cd'),
      {
        type: 'sign',
        x: 18,
        y: 11,
        text: 'Четвёртая линия. Фонари зажигают по одному: чтобы последнему было видно первого.',
      },
      {
        type: 'hint',
        x: 12,
        y: 6,
        w: 8,
        h: 3,
        text: 'Вниз сквозь ступень: {down} + {jump}. Наверх — держи {jump}.',
      },
      { type: 'coins', key: 'coins:c_lantern_stair:23,7', x: 19, y: 11, amount: 25 },
    ],
    { sceneryDensity: 0.35, note: 'Лестница четвёртой линии. Внизу светится двор фонарщиков.' },
  ),

  build(
    'c_lamplighters_yard',
    'Двор фонарщиков',
    2,
    8,
    ['1', '1'],
    {
      piers: [
        [0, 12, 11],
        [17, 29, 11],
      ],
      steps: [
        [13, 16, 3],
        [17, 20, 6],
        [13, 16, 9],
        [13, 16, 12],
        [13, 16, 15],
        [13, 16, 18],
        [13, 16, 21],
        [13, 16, 24],
        [13, 16, 27],
        [13, 16, 30],
      ],
      openings: [
        [13, 0, 16, 0],
        [13, 33, 16, 33],
        [29, 6, 29, 10],
        [0, 6, 0, 10],
      ],
    },
    [
      { type: 'gate', x: 0, y: 6, h: 5, flag: MINE_YARD_RULE, style: 'bars' },
      sign(2, 4, 8, 'ЧАРОҒ', '#ffc56a'),
      { ...sign(21, 4, 7, 'МАСТЕР', '#ffa0b7', 250), steadyFlag: 'c_house_lit' },
      { type: 'save', id: 'c_lamplighters_yard', x: 7, y: 10 },
      {
        type: 'sign',
        x: 9,
        y: 10,
        text: 'Мастер вывесок оставил свет для ночной смены. На столе сохнет краска. На каждой крышке — название улицы.',
      },
      {
        type: 'sign',
        x: 19,
        y: 10,
        dir: 'down',
        text: 'Склад табличек — под двором. Старые адреса не выбрасывать: за ними ещё приходят.',
      },
      { type: 'sign', x: 26, y: 10, dir: 'right', text: 'Бельевые мостки. Не наступать на мокрые полотна.' },
    ],
    { sceneryDensity: 0.5, note: 'Тёплый двор со скамьёй отдыха. Вниз — склад, направо — бельевые мостки.' },
  ),

  build(
    'c_laundry_walkways',
    'Бельевые мостки',
    3,
    8,
    ['1', '1'],
    {
      // The exposed crossing saves a round trip through the washhouse.
      piers: [
        [0, 8, 11],
        [19, 29, 11],
      ],
      pits: [[9, 18, 15]],
      steps: [3, 23].flatMap(x =>
        Array.from({ length: 7 }, (_, n): [number, number, number] => [x, x + 3, 11 + n * 3])),

      blocks: [[10, 24, 15, 28]],
      pockets: [[10, 26, 15, 27]],
      openings: [
        [0, 6, 0, 10],
        [29, 6, 29, 10],
      ],
      shafts: [
        [3, 11, 6, 30],
        [23, 11, 26, 30],
        [3, 21, 26, 30],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 15, y: 4 },
      sign(10, 2, 9, 'БЕЛЬЁ · 04', '#bceaf4'),
      sign(21, 4, 6, 'ТИШЕ', '#f8b6cf', 310),
      {
        type: 'sign',
        x: 5,
        y: 10,
        text: 'На фартуках вышиты номера домов. Кто-то распорол все четвёрки.',
      },
      {
        type: 'hint',
        x: 7,
        y: 6,
        w: 5,
        h: 3,
        text: 'На край камня: {jump}, затем {dash}. Приземлись на каменную опору.',
      },
      { type: 'secret', key: 'secret:c_laundry_walkways:1,1', x: 10, y: 26, w: 6, h: 2 },
      { type: 'heart', key: 'heart:c_laundry_walkways:2,2', x: 11, y: 27 },
      { type: 'coins', key: 'coins:c_laundry_walkways:1,1', purse: true, x: 14, y: 27, amount: 15 },
    ],
    { sceneryDensity: 0.2, note: 'Десять плиток между каменными устоями. Обратный рывок с дальней кромки.' },
  ),

  build(
    'c_night_yard',
    'Ночной двор',
    4,
    8,
    ['1', '1'],
    {
      piers: [
        [0, 8, 11],
        [19, 29, 11],
      ],
      pits: [[9, 18, 15]],
      steps: [
        [20, 23, 11],
        [20, 23, 14],
        [20, 23, 17],
        [20, 23, 20],
        [20, 23, 23],
        [20, 23, 26],
        [17, 20, 29],
        [13, 16, 32],
      ],
      blocks: [[24, 4, 28, 8]],
      pockets: [[24, 6, 28, 7]],
      openings: [
        [0, 6, 0, 10],
        [29, 6, 29, 10],
      ],
      shafts: [
        [20, 11, 23, 28],
        [13, 27, 23, 31],
        [13, 30, 16, 33],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 16, y: 28 },
      sign(2, 3, 7, 'ДВОР 04', '#8398dd'),
      { ...sign(20, 3, 8, 'ДОМ 04', '#f6cc8e', 166), steadyFlag: 'c_house_lit' },
      { type: 'hint', x: 22, y: 9, w: 6, h: 2, unlessFlag: 'c_rating_start', text: 'Экран терминала 04 мигает. Сбей заевший рычажок {attack}.' },
      {
        type: 'sign',
        x: 5,
        y: 10,
        text: 'Если несёшь письмо, стучи тихо. Здесь ещё помнят улицу по имени, хотя табличку сняли весной.',
      },
      { type: 'lever', x: 26, y: 10, flag: 'c_rating_start' },
      { type: 'gate', x: 13, y: 32, w: 4, h: 1, flag: 'c_rating_start', style: 'bars' },
      { type: 'sign', x: 27, y: 10, dir: 'right', text: 'Служебный мост. Под двором — ночной приём писем.' },
      { type: 'fifthRating', part: 'phone', x: FIFTH.phone[0], y: FIFTH.phone[1] },
      { type: 'fifthRating', part: 'board', x: FIFTH.board[0], y: FIFTH.board[1] },
      { type: 'secret', key: 'secret:c_night_yard:masonry', x: 24, y: 6, w: 5, h: 2 },
      { type: 'coins', key: 'coins:c_night_yard:masonry', purse: true, x: 27, y: 7, amount: 15 },
      { type: 'vessel', key: 'vessel:c_night_yard:15,2', x: 25, y: 7 },
    ],
    {
      sceneryDensity: 0.3,
      dark: 0.15,
      note: 'Переговорник у восточного устоя. Под ним лестница ночного приёма.',
    },
  ),
];
