import { build } from './expedition-build';
import type { RoomDef } from './room';
import { UPPER_BEACON } from './varzob-cliff';

export const PASS_WALL_GATE = 'ab:wall';

// The roof collar from the Fissure joins the lower eastern cell. The left
// jamb matches the Shore, but only the upper beacon can release either grille.
export const pass: RoomDef[] = [
  build('v_pass', 'Перевал', -1, -9, ['111', '001'], {
    piers: [[0,18,11], [19,34,13], [35,68,11], [82,89,11]],
    shafts: [[82,12,89,32]],
    blocks: [
      [4,1,12,4], [21,1,30,3], [50,1,58,4], [86,1,89,5],
      [19,12,20,12], [31,12,34,12],
      [60,23,66,26], [60,28,67,32], [84,24,89,32],
      // Two ends are bedrock, not another whole hanging bridge. Keep the
      // passage directly above the return hatch one-way at every tier.
      [60,21,70,22], [77,18,89,20],
    ],
    steps: [
      [71,78,30], [67,75,27], [72,79,24], [71,75,21], [72,76,18],
      [68,75,15], [72,81,12], [79,83,28],
      // Mill scaffold: ordinary jumps in the same clear vertical line.
      [39,46,8], [43,49,5], [41,46,2],
    ],
    pools: [[21,30,12]],
    pockets: [[84,26,87,27]],
    openings: [[0,6,0,10], [72,33,77,33], [89,6,89,10], [43,0,46,0]],
  }, [
    { type: 'gate', x: 72, y: 33, w: 6, h: 1, flag: PASS_WALL_GATE, style: 'shutter' },
    { type: 'gate', x: 0, y: 6, h: 5, flag: UPPER_BEACON, style: 'bars' },
    { type: 'sign', x: 73, y: 29, dir: 'down',
      text: 'Под средними досками — Расщелина. Держи вниз, чтобы спуститься.',
      textTg: 'Зери тахтаҳои миёна Шикоф аст. Барои фуромадан поёнро нигоҳ дор.',
      textEn: 'The Fissure is below the middle boards. Hold Down to drop.' },
    { type: 'sign', x: 5, y: 10, unlessFlag: UPPER_BEACON,
      text: 'Искандеркуль слева, но решётка ждёт сигнала. Сначала к Горячему ключу на восток.',
      textTg: 'Искандаркӯл дар чап, вале панҷара мунтазири ишора аст. Аввал ба чашмаи гарми шарқ рав.',
      textEn: 'Iskanderkul is left, but the grille needs a signal. Start east, toward the Hot Spring.' },
    { type: 'sign', x: 5, y: 10, dir: 'left', afterFlag: UPPER_BEACON,
      text: 'Верхний фонарь горит. К Берегу — через решётку слева.',
      textTg: 'Чароғи боло фурӯзон аст. Ба Соҳил аз панҷараи чап рав.',
      textEn: 'The upper beacon is lit. The left grille leads to the Shore.' },
    { type: 'sign', x: 85, y: 10, dir: 'right',
      text: 'К Горячему ключу — через пролом справа.',
      textTg: 'Аз шикофи рост ба Чашмаи гарм рав.',
      textEn: 'Take the opening on the right to the Hot Spring.' },
    { type: 'sign', x: 39, y: 10, dir: 'up',
      text: 'К Халиму на Мельничный склад: встань под досками и поднимайся обычными прыжками. Обратно спуск здесь же.',
      textTg: 'Ба анбори осиёб, назди Ҳалим: зери тахтаҳо ист ва бо ҷаҳишҳои одӣ боло рав. Аз ҳамин ҷо бармегардӣ.',
      textEn: 'Halim’s mill store is above the boards. Use ordinary jumps to climb; take the same route back.' },
    { type: 'enemy', kind: 'hopper', x: 49, y: 10, patrol: 5 },
    { type: 'secret', key: 'secret:v_pass:21,13', x: 84, y: 26, w: 4, h: 2 },
    { type: 'qitem', id: 'let_baliqchi', x: 86, y: 27, concealed: true },
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 5,
    decorations: [
      { kind: 'rock', x: 12, y: 11 }, { kind: 'cairn', x: 44, y: 11 },
      { kind: 'rock', x: 85, y: 11 }, { kind: 'stalactite', x: 63, y: 0 },
    ],
    note: 'Верхний фонарь ещё погашен. Вниз через настил к Расщелине; дорога к источнику восточнее.',
  }),
];
