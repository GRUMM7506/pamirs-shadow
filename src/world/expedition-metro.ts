import { build, sign, cache } from './expedition-build';
import { MINE_HATCH_FLAG } from './mine-hatch';

// Live rails prevent walking around the gap. Both lips are safe retry points.
export const metro = build(
  'c_metro',
  'Заброшенное метро',
  2,
  6,
  ['11'],
  {
    piers: [
      [0, 12, 11], [17, 18, 11],
      [28, 42, 11],
      [47, 59, 11],
    ],
    pits: [[19, 27, 15]],
    steps: [
      [13, 16, 11],
      [43, 46, 12],
      [40, 44, 9],
      [43, 47, 6],
      [42, 46, 3],
    ],
    // Concealed service alcove has a floor, not a blind shaft.
    blocks: [[53, 1, 58, 10]],
    pockets: [[53, 6, 58, 7]],
    openings: [
      [0, 6, 0, 10],
      [43, 0, 46, 0],
      [43, 13, 46, 16],
      [13, 12, 16, 16],
    ],
  },
  [
    { type: 'enemy', kind: 'drone', x: 33, y: 2 },
    { type: 'enemy', kind: 'crawler', x: 8, y: 10, patrol: 2 },
    { type: 'gate', x: 13, y: 12, w: 4, h: 1, flag: 'all:boss:serpent' },
    sign(11, 4, 7, 'ФОНАРИ ↓', '#f9b94e'),
    sign(3, 5, 7, 'ДЕПО ←', '#55efdb'),
    sign(33, 4, 7, 'МЕТРО', '#55efdb'),
    sign(47, 4, 6, 'ПУТЬ 02', '#ffbf69', 270),
    {
      type: 'gate',
      x: 43,
      y: 13,
      w: 4,
      h: 1,
      flag: 'all:boss:serpent,c_depot_gate,c_dispatch_done,c_caller_met',
      style: 'bars',
    },
    {
      type: 'sign',
      x: 40,
      y: 10,
      text: 'Наверх — синий выход базара. Вниз — Площадь. К депо держись бирюзовых стрелок.',
    },
    { type: 'hint', x: 28, y: 6, w: 6, h: 4, text: 'Рельсы под током. С края {jump}, в воздухе {dash}.' },
    {
      type: 'sign',
      x: 16,
      y: 10,
      text: 'Под путями живут фонарщики. Дверь заклинило, пока на Площади бьётся Аждаҳо.',
    },
    { type: 'coins', key: 'coins:c_metro:33,8', x: 33, y: 10, amount: 5 },
    { type: 'secret', key: 'secret:c_metro:56,7', x: 53, y: 6, w: 6, h: 2 },
    { type: 'vessel', key: 'vessel:c_metro:57,9', x: 57, y: 7 },
  ],
  { indoor: true, sceneryDensity: 0.55, note: 'Обрыв старой платформы. Синий выход наверх, депо налево.' },
);

export const depot = build(
  'c_depot',
  'Депо',
  1,
  6,
  ['1'],
  {
    piers: [[0, 29, 11]],
    shafts: [[13, 11, 16, 15]],
    steps: [[18, 20, 8], [13, 16, 11]],
    blocks: [[1, 1, 7, 8], [24, 1, 28, 6]],
    pockets: [
      [24, 4, 28, 5],
      [3, 6, 7, 7],
    ],
    openings: [[0, 6, 0, 10], [29, 6, 29, 10], [13, 16, 16, 16]],
  },
  [
    { type: 'enemy', kind: 'drone', x: 12, y: 4 },
    sign(9, 4, 8, 'ДЕПО · 01', '#e2aa67'),
    { type: 'gate', x: 13, y: 13, w: 4, h: 1, flag: MINE_HATCH_FLAG, style: 'bars' },
    sign(18, 3, 5, 'ПОЧТА', '#55efdb', 300),
    {
      type: 'sign',
      x: 10,
      y: 10,
      text: 'Последний поезд ушёл без почты. Ключи сданы дежурному.',
    },
    {
      type: 'sign',
      x: 17,
      y: 10,
      text: 'Невостребованные письма. Верхний ряд, от «Р» до «Т».',
    },
    { type: 'secret', key: 'secret:c_depot:25,4', x: 24, y: 4, w: 5, h: 2 },
    { type: 'qitem', key: 'qitem:c_depot:let_bobo', x: 20, y: 7, id: 'let_bobo' },
    ...cache('c_depot:service_locker', 3, 7, 5, 15),
    { type: 'coins', key: 'coins:c_depot:18,6', purse: true, x: 27, y: 5, amount: 20 },
  ],
  { indoor: true, sceneryDensity: 0.5, note: 'Письмо Бобо на почтовой полке. Возвращение через метро.' },
);
