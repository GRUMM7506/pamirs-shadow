import type { RoomDef } from './room';
import { build, cache, sign } from './expedition-build';
import { FIFTH_LAYOUT as FIFTH } from './fifth-rating';

// Coordinates remain in the expedition plan. Inset boundaries are deliberately
// sealed: only the four-tile collars below may join another room.
export const bridge: RoomDef[] = [
  build(
    'c_address_storehouse',
    'Склад табличек',
    2,
    10,
    ['1', '1'],
    {
      piers: [
        [0, 8, 30],
        [18, 29, 30],
      ],
      pits: [[9, 17, 32]],
      blocks: [
        [1, 1, 7, 8],
        [0, 11, 21, 11],
        [26, 11, 29, 11],
        [1, 23, 7, 23],
      ],
      pockets: [[2, 6, 7, 7]],
      steps: [
        [13, 16, 3],
        [17, 20, 6],
        [13, 16, 9],
        [22, 25, 14],
        [18, 21, 17],
        [22, 25, 20],
        [18, 21, 23],
        [22, 25, 26],
        [18, 21, 29],
      ],
      openings: [
        [13, 0, 16, 0],
        [29, 6, 29, 10],
      ],
    },
    [
      { type: 'enemy', kind: 'crawler', x: 6, y: 10, patrol: 3 },
      { type: 'save', id: 'c_address_storehouse', x: 25, y: 29 },
      { type: 'lever', x: 4, y: 29, flag: 'c_address_return' },
      { type: 'gate', x: 29, y: 6, h: 5, flag: 'all:c_rating_wheel,c_service_bridge_hatch', style: 'bars' },
      {
        type: 'sign',
        x: 20,
        y: 10,
        text: 'Мастер вывесок складывал сюда таблички без домов. У каждого адреса остался чей-то голос.',
      },
      {
        type: 'sign',
        x: 10,
        y: 10,
        text: 'Возврат адресной карточки — под нижней полкой. Мастер ставил штамп только после обхода стеллажей.',
      },
      ...cache('c_address_storehouse:paint', 2, 7, 6, 25),
      sign(18, 2, 8, 'БЕЗ АДРЕСА', '#e2aa67'),
    ],
    {
      indoor: true,
      dark: 0.35,
      sceneryDensity: 0.45,
      note: 'Таблички без домов. Резервный проход открывается с моста.',
    },
  ),

  build(
    'c_rating_scan',
    'Старый турникет',
    3,
    10,
    ['11'],
    {
      piers: [
        [0, 15, 11],
        [25, 59, 11],
      ],
      pits: [[16, 24, 15]],
      steps: [
        [43, 46, 3],
        [47, 50, 6],
        [43, 46, 9], [43, 46, 11], [43, 46, 14],
      ],
      openings: [
        [0, 6, 0, 10],
        [43, 0, 46, 0],
        [43, 16, 46, 16],
      ],
      shafts: [
        [43, 11, 46, 15],
      ],
    },
    [
      { type: 'gate', x: 0, y: 6, h: 5, flag: 'all:c_rating_wheel,c_service_bridge_hatch', style: 'bars' },
      { type: 'gate', x: 43, y: 12, w: 4, h: 1, flag: 'c_rating_report', style: 'bars' },
      { type: 'lever', x: 31, y: 10, flag: 'c_rating_report' },
      // The broad inspection floor leaves room to approach after the gap.
      { type: 'enemy', kind: 'crawler', x: 37, y: 10, patrol: 2 },
      {
        type: 'sign',
        x: 32,
        y: 10,
        text: 'Номер дома совпал. Имя стёрто. В графе «время обхода» стоит завтрашнее число.',
      },
      {
        type: 'hint',
        x: 26,
        y: 6,
        w: 6,
        h: 4,
        text: 'За провалом — склад. Печать на решётке погаснет, когда заработают колесо и люк.',
      },
      { type: 'fifthRating', part: 'lift', x: FIFTH.lift[0], y: FIFTH.lift[1] },
      { type: 'fifthRating', part: 'tape', x: FIFTH.tape[0], y: FIFTH.tape[1] },
      { type: 'fifthRating', part: 'wheel', x: FIFTH.wheel[0], y: FIFTH.wheel[1] },
      sign(3, 3, 9, 'СВЕРКА / 04', '#55efdb', 240),
      sign(34, 2, 7, 'ИМЯ: …', '#ffd23f'),
    ],
    { indoor: true, sceneryDensity: 0.4, platformRating: 8, puzzleRating: 1 },
  ),

  build(
    'c_rating_ramp',
    'Нижний пандус',
    4,
    10,
    ['010', '111'],
    {
      piers: [
        [0, 25, 28],
        [35, 51, 28],
        [61, 89, 28],
      ],
      pits: [
        [26, 34, 32],
        [52, 60, 32],
      ],
      // The upper left cutout belongs to the scan room, not to this ramp.
      blocks: [
        [30, 0, 30, 16],
        [59, 0, 59, 16],
        [0, 17, 12, 17],
        [17, 17, 29, 17],
        [60, 17, 89, 17],
        [81, 18, 88, 27],
      ],
      pockets: [[81, 24, 88, 25]],
      steps: [
        [13, 16, 20],
        [17, 20, 23],
        [13, 16, 26],
        [43, 46, 3],
        [47, 50, 6],
        [43, 46, 9],
        [47, 50, 12],
        [43, 46, 15],
        [47, 50, 18],
        [43, 46, 21],
        [47, 50, 24],
        [43, 46, 27],
      ],
      openings: [
        [13, 17, 16, 17],
        [43, 0, 46, 0],
      ],
    },
    [
      { type: 'gate', x: 43, y: 1, w: 4, h: 1, flag: 'c_rating_wheel' },
      { type: 'lever', x: 40, y: 27, flag: 'c_rating_gate' },
      { type: 'gate', x: 66, y: 18, h: 10, flag: 'c_rating_gate', style: 'bars' },
      { type: 'lever', x: 71, y: 27, flag: 'c_rating_wheel' },
      // A grounded duel beneath the shelves, away from the wheel's stair shaft.
      { type: 'enemy', kind: 'shield', x: 6, y: 27 },
      {
        type: 'sign',
        x: 21,
        y: 27,
        text: 'Четвёртая строка ушла по кабелю. Если услышишь слова — запиши имя того, кто их помнит.',
      },
      {
        type: 'sign',
        x: 69,
        y: 27,
        text: 'Колесо питания. Мастер провёл отдельный кабель к служебному мосту. Не отключать до возвращения смены.',
      },
      ...cache('c_rating_ramp:old_plate', 81, 25, 8, 35),
      sign(32, 18, 8, 'ЛИНИЯ ЧЕТЫРЕ', '#ff538e', 280),
      {
        type: 'hint',
        x: 36,
        y: 23,
        w: 6,
        h: 4,
        text: 'Рычаг отпускает засов справа. До колеса ещё один прыжок с рывком.',
      },
    ],
    { indoor: true, dark: 0.3, sceneryDensity: 0.4, platformRating: 9, puzzleRating: 1 },
  ),

  build(
    'c_service_bridge',
    'Служебный мост',
    5,
    8,
    ['111', '100'],
    {
      piers: [
        [0, 12, 11],
        [21, 24, 11],
        [35, 47, 11],
        [57, 89, 11],
      ],
      pits: [
        [25, 34, 15],
        [48, 56, 15],
      ],
      blocks: [
        [30, 16, 89, 16],
        [29, 17, 29, 33],
      ],
      steps: [
        [13, 16, 3],
        [17, 20, 6],
        [13, 16, 9],
        [13, 16, 11],
        [17, 20, 11],
        [13, 16, 14],
        [17, 20, 17],
        [13, 16, 20],
        [17, 20, 23],
        [13, 16, 26],
        [17, 20, 29],
        [13, 16, 32],
      ],
      // Solid side foundations leave only the eight-tile stair shaft open below.
      // Alternating landings catch a missed jump before the next three-tile rise.
      openings: [
        [0, 6, 0, 10],
        [13, 0, 16, 0],
        [13, 33, 16, 33],
      ],
    },
    [
      { type: 'enemy', kind: 'drone', x: 40, y: 2 },
      { type: 'gate', x: 13, y: 33, w: 4, h: 1, flag: 'c_rating_wheel', style: 'bars' },
      {
        type: 'gate',
        x: 13,
        y: 1,
        w: 4,
        h: 1,
        flag: 'all:c_service_bridge_hatch,boss:serpent,c_dispatch_done,c_caller_met',
        style: 'bars',
      },
      { type: 'lever', x: 81, y: 10, flag: 'c_service_bridge_hatch' },
      {
        type: 'sign',
        x: 20,
        y: 10,
        text: 'На перилах выцарапано: «Не заменяй имя номером». Подпись мастера смыта дождём.',
      },
      {
        type: 'sign',
        x: 77,
        y: 10,
        text: 'Люк на Площадь открывается с моста. Защёлка под жёлтым фонарём.',
      },
      { type: 'save', id: 'c_service_bridge', x: 64, y: 10 },
      sign(36, 3, 10, 'МОСТ ИМЁН', '#55efdb'),
      { ...sign(65, 4, 9, 'АДРЕС ЕСТЬ', '#ffbf69', 310), steadyFlag: 'c_house_lit' },
    ],
    {
      dark: 0.25,
      sceneryDensity: 0.6,
      platformRating: 9,
      puzzleRating: 1,
      note: 'Рычаг за двумя пролётами открывает адресный круг.',
    },
  ),
];
