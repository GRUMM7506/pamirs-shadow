import type { RoomDef } from './room';
import { build, cache } from './expedition-build';
import { CLIFF } from './varzob-cliff';

/** Three storeys of scree. The river, foot and camp collars remain in use;
 * the upper shortcut to Обрыв opens only after the deck is secured. All rises are three tiles and
 * have broad alternating landings: dash is enough, double/wall are not needed.
 */
export const gorge: RoomDef[] = [
  build(
    'v_gorge', 'Камнепад', 4, 0, ['1', '1', '1'],
    {
      piers: [[0, 9, 45], [19, 29, 45]],
      pits: [[10, 18, 45]],
      blocks: [[0, 11, 9, 11], [0, 17, 7, 28], [26, 34, 29, 39], [29, 28, 29, 28]],
      pockets: [[3, 26, 7, 27]],
      steps: [
        [7, 9, 42], [21, 25, 42],
        [15, 19, 39], [21, 25, 36], [15, 19, 33],
        [21, 25, 30], [13, 17, 27], [21, 25, 24],
        [15, 19, 21], [21, 25, 18], [15, 19, 15],
        [11, 15, 12], [8, 12, 9], [24, 28, 28],
      ],
      openings: [[0, 6, 0, 10], [0, 40, 0, 44], [29, 40, 29, 44], [29, 23, 29, 27]],
    },
    [
      { type: 'shrine', x: 8, y: 41, ability: 'pogo' },
      { type: 'sign', x: 3, y: 44,
        text: 'Дар над нишей: с полки прыгни к свету. Удар вниз — {down} + {attack}. На шипах можно отскочить. Сухие края осыпи безопасны.' },
      { type: 'hint', x: 7, y: 38, w: 16, h: 7, need: 'pogo',
        text: 'Удар вниз: {down} + {attack}. От шипов — отскок. По грузу справа тоже бей сверху.' },
      { type: 'enemy', kind: 'bat', x: 20, y: 6 },
      { type: 'rocks', x: 11, y: 34, w: 7, every: 110 },
      { type: 'riverBrake', x: 23, y: 44 },
      { type: 'gate', x: 27, y: 40, h: 5, flag: CLIFF.sluice, style: 'bars' },
      { type: 'sign', x: 25, y: 44,
        text: 'Груз держит заслонку. Удар сверху откроет путь к стоянке. К реке — по широким уступам вверх; спускаться можно тем же путём.' },
      { type: 'gate', x: 29, y: 23, h: 5, flag: CLIFF.shortcut, style: 'bars' },
      ...cache('v_gorge:scree', 3, 27, 5, 30),
      { type: 'coins', x: 17, y: 38, amount: 5 },
      { type: 'sign', x: 4, y: 10,
        text: 'Внизу стоянка. Держись широких уступов: под осыпью шипы, по краям сухой камень.' },
    ],
    { zone: 'varzob', sceneryDensity: 0.45, platformRating: 3, puzzleRating: 1,
      note: 'Дар отскока, заслонка под каменным грузом и сухая лестница к реке.' },
  ),
  build(
    'v_camp', 'Стоянка у реки', 5, 2, ['1', '1'],
    {
      piers: [[0, 8, 11], [22, 29, 11], [0, 29, 30]],
      steps: [[12, 17, 3], [18, 22, 6], [10, 15, 9], [10, 14, 12], [16, 20, 15], [10, 14, 18], [16, 20, 21], [10, 14, 24], [16, 20, 27]],
      openings: [[0, 6, 0, 10], [12, 0, 17, 0], [29, 6, 29, 10]],
    },
    [
      { type: 'sign', x: 5, y: 10,
        text: 'Самовар под каменным навесом. Спускайся по сухим уступам; обратно — той же лесенкой. Обрыв — по настилам вверх.' },
      { type: 'gate', x: 29, y: 6, h: 5, flag: CLIFF.crossing, style: 'bars' },
      { type: 'sign', x: 27, y: 10, dir: 'right', unlessFlag: CLIFF.crossing,
        text: 'К Давлату — по восточной тропе. Откроется, когда закрепишь настил на Обрыве.',
        textTg: 'Пайроҳаи шарқӣ ба назди Давлат мебарад. Тахтаҳои лаби ҷарро маҳкам кун, то роҳ кушояд.',
        textEn: 'The eastern trail leads to Davlat. Secure the boards at the Cliff to open it.' },
      { type: 'sign', x: 27, y: 10, dir: 'right', afterFlag: CLIFF.crossing,
        text: 'Тропа сухая. Самовар Давлата в Мургабе, направо.',
        textTg: 'Пайроҳа хушк аст. Самовори Давлат дар Мурғоб, аз рост.',
        textEn: 'The trail is dry. Davlat’s samovar is east, in Murghab.' },
      { type: 'save', id: 'v_camp', x: 17, y: 29 },
      { type: 'npc', id: 'baliqchi', x: 20, y: 29 },
      { type: 'sign', x: 11, y: 29, dir: 'up',
        text: 'Вода холодная, берег скользкий. Здесь можно согреться и поговорить с рыбаком. К Камнепаду — по настилам наверх.' },
    ],
    { zone: 'varzob', sceneryDensity: 0.65, platformRating: 2,
      note: 'Тихий привал под береговым навесом. Самовар и рыбак.' },
  ),
];
