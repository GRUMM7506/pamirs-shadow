import { build, sign, cache } from './expedition-build';

// Live rails prevent walking around the gap. Both lips are safe retry points.
export const metro = build(
  'c_metro',
  'Заброшенное метро',
  2,
  6,
  ['11'],
  {
    piers: [
      [0, 18, 11],
      [28, 42, 11],
      [47, 59, 11],
    ],
    pits: [[19, 27, 15]],
    steps: [
      [43, 46, 12],
      [40, 44, 9],
      [43, 47, 6],
      [42, 46, 3],
    ],
    // Concealed service alcove has a floor, not a blind shaft.
    pockets: [[53, 7, 58, 10]],
    openings: [
      [0, 6, 0, 10],
      [43, 0, 46, 0],
      [43, 13, 46, 16],
    ],
  },
  [
    sign(3, 5, 7, 'ДЕПО ←', '#55efdb'),
    sign(33, 4, 7, 'МЕТРО', '#55efdb'),
    sign(48, 5, 8, 'ПУТЬ 02', '#ffbf69', 270),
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
      text: 'На обратном пути тот же обрыв. Разбегись к кромке, прыгни и сделай рывок вправо.',
    },
    { type: 'coins', key: 'coins:c_metro:33,8', x: 33, y: 10, amount: 5 },
    {
      type: 'sign',
      x: 50,
      y: 10,
      text: 'За стенкой звенит стекло. На штукатурке видна щель, похожая на горлышко.',
    },
    { type: 'secret', key: 'secret:c_metro:56,7', x: 53, y: 7, w: 6, h: 4 },
    { type: 'vessel', key: 'vessel:c_metro:57,9', x: 57, y: 10 },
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
    steps: [
      [18, 22, 8],
      [24, 28, 6],
    ],
    pockets: [
      [25, 4, 28, 5],
      [8, 9, 10, 10],
    ],
    openings: [[29, 6, 29, 10]],
  },
  [
    sign(4, 4, 9, 'ДЕПО · 01', '#e2aa67'),
    sign(21, 3, 6, 'ПОЧТА', '#55efdb', 300),
    {
      type: 'sign',
      x: 5,
      y: 10,
      text: 'Коллектор и шахтный люк закрыты на ремонт. Обратно в метро — направо.',
    },
    {
      type: 'sign',
      x: 17,
      y: 10,
      text: 'На почтовой полке за краской осталась бумага. С ящика прыгни к верхнему настилу.',
    },
    { type: 'secret', key: 'secret:c_depot:25,4', x: 25, y: 4, w: 4, h: 2 },
    { type: 'qitem', key: 'qitem:c_depot:let_bobo', x: 27, y: 5, id: 'let_bobo' },
    ...cache('c_depot:service_locker', 8, 10, 3, 15),
    { type: 'coins', key: 'coins:c_depot:18,6', x: 20, y: 7, amount: 5 },
  ],
  { indoor: true, sceneryDensity: 0.5, note: 'Письмо Бобо на почтовой полке. Возвращение через метро.' },
);
