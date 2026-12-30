import { fallsLayout } from './falls-layout';
import { build } from './expedition-build';
import type { RoomDef } from './room';

// River (east row 11) meets falls row 45; spray row 28 meets falls row 11.
// The bridge ceiling stays sealed; the dry shelf meets Обрыв at row 45.
export const falls: RoomDef[] = [
  build('v_falls', 'Водопад', 4, -3, ['11', '01', '11', '01'], {
    piers: [[30, 59, 65]],
    blocks: [[0, 11, 29, 16], [0, 45, 29, 50], [52, 45, 59, 46]],
    steps: [
      [22, 29, 45], [35, 40, 42], [48, 53, 39],
      [37, 41, 36], [50, 53, 33], [37, 41, 30],
      [46, 49, 27], [33, 37, 24], [46, 51, 21],
      [35, 40, 18], [48, 53, 15], [35, 40, 12],
      // Recovery from the plunge basin uses the same jump rhythm.
      [35, 40, 62], [48, 53, 59], [37, 42, 56],
      [48, 53, 53], [35, 40, 50], [48, 53, 47], [34, 39, 44], [46, 50, 44],
    ],
    openings: [[0, 40, 0, 44], [0, 6, 0, 10], [59, 40, 59, 44]],
  }, [
    { type: 'heart', key: 'heart:v_falls:15,5', x: 8, y: 10 },
    // The dry basin bank is optional; keep the climbing treads unoccupied.
    { type: 'enemy', kind: 'eagle', x: 23, y: 3 },
    { type: 'enemy', kind: 'crab', x: 54, y: 64 },
    { type: 'enemy', kind: 'bat', x: 12, y: 38 },
    { type: 'sign', x: 7, y: 44, text: 'Верхняя мерка — над струёй. Скальные чаши держат вес; брызги — нет.' },
    { type: 'hint', x: 22, y: 39, w: 7, h: 5, text: 'Держи {jump}, на вершине прыжка — {dash}. На каждой полке рывок восстановится.' },
    { type: 'sign', x: 56, y: 44, dir: 'right', text: 'Обрыв — по сухой полке направо. Нижняя тропа ведёт к стоянке.' },
    { type: 'sign', x: 20, y: 10, text: 'Сухая мерка. Луковица водопада — налево. Обратно спускайся по тем же полкам.' },
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 7,
    decorations: [
      { kind: 'vines', x: 13, y: 0 }, { kind: 'vines', x: 52, y: 0 },
      { kind: 'rock', x: 18, y: 11 }, { kind: 'cairn', x: 4, y: 45 },
      { kind: 'rock', x: 36, y: 65 }, { kind: 'stalactite', x: 38, y: 0 },
    ],
    note: 'Река — слева внизу. Луковица — слева вверху. Осколок у верхней мерки; Обрыв — справа с нижней сухой полки.',
  }),
  build('v_spray', 'Луковица водопада', 2, -4, ['01', '11'], {
    piers: [[0, 59, 31]],
    blocks: [[53, 28, 59, 30], [0,28,14,30]],
    steps: [[15,20,28], [31,35,28], [42, 47, 25], [32, 37, 22], [43, 48, 19],
      [32, 37, 16], [43, 48, 13], [32, 37, 10], [42, 49, 7]],
    openings: [[59, 23, 59, 27]],
  }, [
    { type:'lever', flag:'v_float_line', x:45,y:6 },
    { type: 'enemy', kind: 'crab', x: 40, y: 30 },
    { type: 'sign', x: 47, y: 6, text: 'На шпуле тонкая леска. Внизу среди камней блестит синий поплавок.' },
    { type: 'sign', x: 56, y: 27, dir: 'right', text: 'Водопад — направо. На верхнюю сухую полку — между двумя струями.' },
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 7,
    decorations: [{ kind: 'vines', x: 35, y: 0 }, { kind: 'vines', x: 55, y: 0 },
      { kind: 'rock', x: 8, y: 28 }, { kind: 'cairn', x: 54, y: 28 }],
    note: 'Две струи и сухие скальные чаши. Мост закрыт; обратный путь через Водопад.',
  }),
];

for (const room of falls) {
  const { surface, pools } = fallsLayout[room.id];
  // Recess the water into the bedrock. Leave a shelf on each bank.
  const bed = [...room.rows[surface + 1]], water = [...room.rows[surface]];
  for (const [left, right] of pools) {
    water.fill('~', left, right + 1);
    bed.fill('~', left + 2, right - 1);
  }
  room.rows[surface] = water.join('');
  room.rows[surface + 1] = bed.join('');
}
