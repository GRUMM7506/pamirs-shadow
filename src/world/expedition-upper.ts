import { PAMIR_ROAD_SIGNS } from '../story/expedition-pamir-road';
import type { RoomDef } from './room';
import { HISOR_GATE_ALLEY_RULE } from './expedition-hisor-gate';
import { build, sign } from './expedition-build';
import { PAMIR_ROAD_DOOR_RULE as tractRule,PAMIR_ROAD_SEAMS as tract } from './expedition-pamir-road';

export const upper: RoomDef[] = [
  build(
    'c_antenna',
    'Телебашня',
    2,
    4,
    ['1'],
    {
      piers: [[0, 29, 14]],
      blocks: [[26, 11, 29, 13]],
      steps: [
        [1, 10, 6],
        [20, 28, 6],
        [24, 27, 9],
        [13, 16, 3],
      ],
      openings: [[29, 6, 29, 10], [13, 0, 16, 0]],
    },
    [
      { type: 'gate', x: 13, y: 1, w: 4, h: 1, flag: 'all:boss:serpent' },
      { type: 'cityName', x: 5, y: 5, part: 'press' },
      { type: 'cityName', x: 25, y: 5, part: 'wall' },
      { type: 'flagspot', x: 19, y: 13, id: 'antenna' },
      // Patrol below the printing ledge; the upper traversal stays clear.
      { type: 'enemy', kind: 'crawler', x: 8, y: 13, patrol: 4 },
      { type: 'coins', key: 'coins:c_antenna:7,5', x: 7, y: 5, amount: 5 },
      { type: 'coins', key: 'coins:c_antenna:2,2', x: 2, y: 5, amount: 10 },
      {
        type: 'hint',
        x: 20,
        y: 3,
        w: 8,
        h: 3,
        afterBoss: 'serpent',
        unlessFlag: 'c_manizha_printed',
        text: 'На другом конце карниза — станок. С края {jump}, затем {dash} влево. Обратно — тем же прыжком.',
      },
      {
        type: 'sign',
        x: 23,
        y: 13,
        text: 'Четвёртая линия. Рафик проверял провод снизу: на старой изоляции остался мел.',
      },
      sign(3, 2, 6, 'ЭФИР', '#66d9ed'),
    ],
    { indoor: true, platformRating: 7, puzzleRating: 1, dark: 0.2 },
  ),

  // Equal-height ledges: a live neon landing between stone lips.
  // Masonry conceals a high side recess beyond the last dash landing.
  build(
    'c_tower',
    'Старая башня',
    4,
    4,
    ['11'],
    {
      piers: [
        [0, 10, 11],
        [33, 35, 11],
        [46, 59, 11],
      ],
      pits: [
        [11, 19, 15], [20, 22, 14],
        [23, 32, 15],
        [36, 45, 15],
      ],
      blocks: [[53, 1, 59, 8]],
      pockets: [[53, 6, 57, 7]],
      openings: [[0, 6, 0, 10], [53,2,58,4], [58,5,58,6], [tract.tower[0],tract.tower[1],tract.tower[0],tract.tower[2]]],
    },
    [
      {type:'gate',x:tract.tower[0],y:tract.tower[1],h:tract.tower[2]-tract.tower[1]+1,flag:tractRule,style:'bars'},
      { type: 'enemy', kind: 'drone', x: 31, y: 4 },
      sign(20, 11, 3, 'ТОК', '#ff5577', 167),
      { type: 'heart', key: 'heart:c_tower:24,6', x: 48, y: 10 },
      { type: 'secret', key: 'secret:c_tower:18,13', x: 53, y: 6, w: 5, h: 2 },
      { type: 'coins', key: 'coins:c_tower:18,13', x: 55, y: 7, amount: 20, purse: true },
      {
        type: 'sign',
        x: 6,
        y: 10,
        text: 'Мастер вывесок: «Смотри на красные буквы. Замигали — поздно. Дождись, пока вспыхнут опять».',
      },
      {
        type: 'sign',
        x: 51,
        y: 10,
        ...PAMIR_ROAD_SIGNS.tower,
      },
      sign(47, 4, 8, 'СМЕНА', '#eac06b'),
    ],
    { platformRating: 8, puzzleRating: 1, dark: 0.15 },
  ),

  build(
    'c_alley',
    'Переулок',
    0,
    5,
    ['1'],
    {
      piers: [
        [0, 12, 13],
        [17, 29, 11],
      ],
      steps: [[13, 16, 13]],
      openings: [
        [29, 6, 29, 10],
        [13, 14, 16, 16],
        [0, 8, 0, 12],
      ],
    },
    [
      { type: 'enemy', kind: 'crawler', x: 6, y: 12 },
      { type:'gate',x:0,y:8,w:1,h:5,flag:HISOR_GATE_ALLEY_RULE,style:'light' },
      {
        type: 'sign',
        x: 21,
        y: 10,
        text: 'Коллектор под решёткой. Рафик оставил сухую лестницу для тех, кто возвращается поздно.',
      },
      { type:'sign',x:4,y:12,wall:true,
        text:'Слева ворота Хисора. Пока не побеждены все шестеро стражей, проход держит печать.',
        textTg:'Дарвозаи Ҳисор аз чап аст. То шикасти ҳамаи шаш посбон муҳр роҳро баста медорад.',
        textEn:'Hisor Gate is left. The seal holds until all six Guardians are defeated.' },
      sign(19, 4, 6, 'ЛИНИЯ 4', '#76d7c9'),
    ],
    { platformRating: 3, puzzleRating: 0, dark: 0.35 },
  ),

  build(
    'c_sewer',
    'Коллектор',
    -2,
    6,
    ['111', '001', '001'],
    {
      piers: [
        [0, 8, 11],
        [18, 20, 11],
        [31, 33, 11],
        [44, 46, 11],
        [57, 64, 11],
        [86, 89, 11],
      ],
      // Seal the footprint's inner edges: no accidental exit into the missing cells.
      blocks: [
        [1, 1, 5, 8],
        [74, 11, 77, 11],
        [0, 16, 59, 16],
        [60, 17, 60, 50],
        [61, 50, 89, 50],
      ],
      pits: [
        [9, 17, 15],
        [21, 30, 15],
        [34, 43, 15],
        [47, 56, 15],
      ],
      // Only the alley and depot seams are open.
      openings: [
        [73, 0, 76, 0],
        [89, 6, 89, 10],
      ],
      steps: [
        [73, 76, 3],
        [78, 81, 6],
        [73, 76, 9],
        [80, 83, 14],
        [80, 83, 17],
        [76, 79, 20],
        [72, 75, 23],
        [68, 71, 26],
        [72, 75, 29],
        [76, 79, 32],
        [80, 83, 35],
        [76, 79, 38],
        [72, 75, 41],
        [68, 71, 44],
        [72, 75, 47],
      ],
      pockets: [[1, 6, 5, 7]],
    },
    [
      { type: 'enemy', kind: 'crawler', x: 60, y: 10 },
      { type: 'secret', key: 'secret:c_sewer:1,13', x: 1, y: 6, w: 5, h: 2 },
      { type: 'coins', key: 'coins:c_sewer:1,13', x: 4, y: 7, amount: 15, purse: true },
      { type: 'qitem', key: 'qitem:let_kampir', x: 3, y: 7, id: 'let_kampir' },
      { type: 'enemy', kind: 'bat', x: 39, y: 5 },
      { type: 'save', id: 'c_sewer', x: 81, y: 49 },
      {
        type: 'sign',
        x: 84,
        y: 49,
        text: 'Сухая сменная площадка. На жестянке рукой Рафика: «Вернулся. Фонарь оставил следующему».',
      },
      {
        type: 'sign',
        x: 61,
        y: 10,
        text: 'Четвёртая линия идёт над коллектором. Мастер вывесок менял здесь буквы, не дожидаясь рассвета.',
      },
      sign(79, 45, 6, 'СУХО', '#ddb16d'),
    ],
    { indoor: true, platformRating: 8, puzzleRating: 2, dark: 0.55 },
  ),
];
