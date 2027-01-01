import { build, cache } from './expedition-build';
import type { RoomDef } from './room';

// Atlas thresholds: canopies (0, 2), transfer (-1, 1). The transfer's
// east doorway is on its LOWER cell, not on the east edge of its bounding box.
export const road: RoomDef[] = [
  build(
    'v_road_canopies', 'Навесы старой дороги', 0, 2, ['11', '01'],
    {
      piers: [[0, 6, 11], [14, 19, 11], [27, 32, 11], [40, 45, 11], [53, 59, 11]],
      pits: [[7, 13, 15], [20, 26, 15], [33, 39, 30], [46, 52, 30]],
      // A missed jump on the eastern half has a short recovery route.
      steps: [[34, 38, 26], [47, 51, 26], [34, 38, 23], [47, 51, 23],
        [34, 38, 20], [47, 51, 20], [34, 38, 17], [47, 51, 17],
        [34, 38, 14], [47, 51, 14]],
      // Enter the sealed side pocket from below the road, beside the eastern shaft.
      pockets: [[41, 18, 45, 19]],
      openings: [[0, 6, 0, 10], [59, 6, 59, 10]],
    },
    [
      { type: 'enemy', kind: 'eagle', x: 24, y: 3 },
      { type: 'sign', x: 56, y: 10, dir: 'left', text: 'Старая дорога. Подножие — справа, канатная площадка — за навесами слева.' },
      { type: 'hint', x: 46, y: 6, w: 7, h: 4, text: 'Держи {jump}, затем {dash} к следующему навесу. Второй прыжок не нужен.' },
      { type: 'coins', key: 'coins:v_road_canopies:canopies', x: 29, y: 10, amount: 12 },
      ...cache('v_road_canopies:awning',41,19,5,45),
    ],
    { zone: 'varzob', sceneryDensity: 0.55, note: 'Рывки между узкими навесами старой дороги. Канатная площадка — слева, Подножие — справа.' },
  ),
  build(
    'v_road_transfer', 'Канатная площадка', -1, 1, ['11', '10'],
    {
      piers: [[18, 29, 28]],
      blocks: [[30,16,59,16], [29,17,29,22]],
      pits: [[1, 17, 31]],
      shafts: [[18, 12, 28, 27]],
      steps: [[31,35,13],[45,49,13],[18, 25, 9], [33, 38, 9], [46, 55, 9]],
      // Keep the lift shaft clear across the horizontal cell seam.
      openings: [[29, 23, 29, 27]],
    },
    [
      { type: 'platform', x: 10, y: 25, w: 4, dx: 0, dy: -15, period: 320, suspended: true },
      { type: 'sign', x: 25, y: 27, dir: 'right', text: 'Навесы старой дороги — направо. Каретка поднимает к сигнальному рычагу.' },
      { type: 'hint', x: 16, y: 23, w: 6, h: 4, text: 'Жди каретку внизу. {jump} влево, на вершине прыжка {dash}. Наверху прыгни вправо.',
        textTg:'Мунтазир шав, то аробача поён ояд. {jump} ба чап, дар авҷи ҷаҳиш {dash}. Дар боло ба рост ҷаҳ.',
        textEn:'Wait near the lower stop. {jump} left, then {dash} at the apex. At the top, jump right.' },
      { type: 'hint', x: 19, y: 5, w: 6, h: 4, text: 'Рывок через просветы. Обратно можно тем же путём — или спуститься на каретке.' },
      { type:'roadToVarzob', part:'post', x:54,y:8 },
      { type: 'lever', x: 51, y: 8, flag: 'v_road_signal' },
      { type: 'coins', key: 'coins:v_road_transfer:signal', x: 49, y: 8, amount: 15 },
      // The upper treads bypass the patrol on the broad shelf below.
      { type: 'enemy', kind: 'crawler', x: 40, y: 15 },
    ],
    { zone: 'varzob', sceneryDensity: 0.45, note: 'Каретка старой канатной дороги. Сигнальный рычаг — на верхней площадке; выход справа в нижней ячейке.' },
  ),
];
