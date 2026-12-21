import { PAMIR_ROAD_SIGNS } from '../story/expedition-pamir-road';
import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import { CLIFF } from './varzob-cliff';
import { PAMIR_ROAD_DOOR_RULE as tractRule,PAMIR_ROAD_SEAMS as tract } from './expedition-pamir-road';

// Board coordinates also anchor the authored, non-colliding trestles.
export const KISHLAK_TREADS: [number, number, number][] = [
  [24, 27, 8], // supported merchant’s porch: rise from below or descend beside it
  [24, 28, 11], [21, 25, 14], [23, 27, 17], [20, 24, 20], [23, 27, 23], [19, 24, 26],
];

// e641/e642 share the upper lintel. The lower doorway is only for the
// Tract threshold; it does not alter the original approach to the samovar.
export const kishlak: RoomDef[] = [
  build('p_kishlak', 'Кишлак Мургаб', 6, 2, ['1', '1'], {
    piers: [[0, 9, 11], [0, 29, 28]],
    blocks: [
      [9, 10, 11, 14], [12, 8, 23, 11],
      [10, 15, 20, 16], [10, 17, 17, 20], [10, 21, 14, 24],
      [10, 12, 19, 14],
    ],
    steps: KISHLAK_TREADS,
    pockets: [[10, 25, 14, 27]],
    openings: [[0, 6, 0, 10],[tract.kishlak[0],tract.kishlak[1],tract.kishlak[0],tract.kishlak[2]]],
  }, [
    {type:'gate',x:tract.kishlak[0],y:tract.kishlak[1],h:5,flag:tractRule,style:'bars'},
    { type: 'gate', x: 0, y: 6, h: 5, flag: CLIFF.crossing, style: 'bars' },
    { type: 'sign', x: 2, y: 10, dir: 'left',
      text: 'Стоянка слева. Самовар у Давлата, на каменной террасе справа.',
      textTg: 'Истгоҳ дар чап. Самовори Давлат дар суфаи сангии рост.',
      textEn: 'Camp is to the left. Davlat keeps the samovar on the stone terrace to the right.' },
    { type: 'cloth', x: 4, y: 7, w: 4, kind: 'kishlak' },
    { type: 'save', id: 'p_kishlak', x: 17, y: 7 },
    { type: 'npc', id: 'chopon', x: 21, y: 7 },
    { type: 'merchant', x: 25, y: 7, shop: 'pamir' },
    { type: 'sign', x: 26, y: 27,
      ...PAMIR_ROAD_SIGNS.kishlak },
    ...cache('p_kishlak:stone-sill', 10, 27, 3, 22),
  ], {
    zone: 'pamir', sceneryDensity: 0, platformRating: 2,
    decorations: [
      { kind: 'kishlak_shelter', x: 19, y: 8 },
      { kind: 'hut', x: 24, y: 8, far: true },
      { kind: 'cairn', x: 27, y: 28 },
    ],
    note: 'Каменная терраса и самовар Давлата. К Стоянке — по верхнему шву на запад.',
  }),
];
