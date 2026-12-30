import { build, cache } from './expedition-build';
import { PASS_WALL_GATE } from './expedition-pass';
import type { RoomDef } from './room';

// The bridge bell is a durable clearance, not the arena's two fight shutters.
export const DEV_WALL_GATE = 'all:boss:dev';

export const wall: RoomDef[] = [
  build('v_wall', 'Расщелина', 1, -7, ['10', '10', '10', '11'], {
    piers: [
      [1, 20, 45], [25, 29, 45], [21, 46, 62], [47, 58, 56],
    ],
    // The lower inspection gallery is behind an ordinary drop-through grating.
    // Its short return stair uses regular jumps; no ability is assumed below.
    shafts: [[25, 46, 29, 61]],
    blocks: [
      [1, 1, 5, 44], [1, 26, 9, 27],
      [25, 1, 28, 34],
      [30, 51, 58, 53], [43, 54, 58, 61],
    ],
    steps: [
      [21, 24, 45], [24, 28, 48], [21, 24, 51], [25, 29, 54], [29, 34, 57], [34, 38, 60],
      // Landing trays hang from the stone ribs, not in the middle of the shaft.
      [9, 24, 39], [12, 24, 31], [18, 24, 24], [6, 17, 18], [6, 13, 11],
      [8, 16, 5], [12, 17, 2],
    ],
    pockets: [[40, 60, 42, 61]],
    openings: [[29, 40, 29, 44], [12, 0, 17, 0]],
  }, [
    { type: 'gate', x: 12, y: 0, w: 6, h: 1, flag: PASS_WALL_GATE, style: 'shutter' },
    { type: 'gate', x: 29, y: 40, h: 5, flag: DEV_WALL_GATE, style: 'bars' },
    { type: 'shrine', x: 12, y: 44, ability: 'wall' },
    { type: 'save', id: 'v_wall', x: 17, y: 44 },
    { type: 'sign', x: 25, y: 44, dir: 'left',
      text: 'Знак скоб — слева на нижней полке. Обратно на Мост — направо.',
      textTg: 'Нишони чангакҳо дар рафи поён, аз чап. Роҳи бозгашт ба Пул аз рост аст.',
      textEn: 'The bronze mark is on the lower shelf to the left. The Bridge is back to the right.' },
    { type: 'hint', x: 6, y: 38, w: 6, h: 7, need: 'wall',
      text: 'Держи к стене и нажимай {jump}. Для дальнего отскока направься от стены.',
      textTg: 'Ба девор такя куну {jump}-ро пахш кун. Барои ҷаҳиши дур аз девор дур шав.',
      textEn: 'Hold toward the wall and press {jump}. Aim away for a longer kick.' },
    { type: 'sign', x: 18, y: 38, dir: 'left', afterFlag: 'boss:dev',
      text: 'С верхней скобы — отскок вправо и рывок к дальнему настилу. Промах вернёт на нижнюю полку.',
      textTg: 'Аз чангаки боло ба рост ҷаҳ ва то тахтаи дур ҷаҳиши тез кун. Агар нарасӣ, ба рафи поён меафтӣ.',
      textEn: 'Kick right from the upper brace, then dash to the far deck. The lower shelf catches a miss.' },
    { type: 'sign', x: 11, y: 4,
      text: 'Со знаком скоб прыгни в верхний проём. Там начинается Перевал.',
      textTg: 'Бо нишони чангакҳо ба даричаи боло ҷаҳ. Ағба аз он ҷо сар мешавад.',
      textEn: 'With the bronze mark, jump through the upper hatch to the Pass.' },
    ...cache('v_wall:silt_shelf', 40, 61, 3, 24),
  ], {
    zone: 'varzob', indoor: true, dark: .19, sceneryDensity: .13, platformRating: 8, puzzleRating: 0,
    decorations: [
      { kind: 'stalactite', x: 10, y: 0 }, { kind: 'stalactite', x: 20, y: 0 },
      { kind: 'cairn', x: 9, y: 45 }, { kind: 'rock', x: 26, y: 45 },
      { kind: 'rock', x: 35, y: 62 },
    ],
    note: 'Нижний знак достижим с моста без отскока. Выше — безопасный пробный отскок и дальше перелёт между скобами.',
  }),
];
