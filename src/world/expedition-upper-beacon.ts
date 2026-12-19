import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import { UPPER_BEACON } from './varzob-cliff';

// d123/d125 share a dry elevation with the Channel. The future y=67
// collar is all masonry: a lit lens must not open a nonexistent descent.
export const beacon: RoomDef[] = [
  build('v_upper_beacon', 'Фонарь над ущельем', 4, -13, ['010', '011', '110', '010'], {
    piers: [[0,12,45], [13,20,43], [21,27,41], [28,33,39], [34,59,37], [60,89,28]],
    blocks: [
      [1,34,10,38], [17,34,22,35],
      [30,1,37,21], [38,1,58,13], [47,14,58,17],
      [54,28,59,30], [73,18,77,20], [72,21,72,23], [73,23,77,23], [88,19,89,23],
    ],
    steps: [[40,48,34], [47,55,31], [79,84,25]],
    pockets: [[73,21,77,22]],
    openings: [[0,40,0,44]],
  }, [
    { type: 'sign', x: 4, y: 44, dir: 'right',
      text: 'К фонарю — по каменной тропе вверх и вправо.',
      textTg: 'Ба чароғ аз пайроҳаи сангин боло ва ба рост рав.',
      textEn: 'Follow the stone path up and right to the beacon.' },
    { type: 'sign', x: 34, y: 36, dir: 'right',
      text: 'Поднимись на два настила, затем на площадку с линзой.',
      textTg: 'Ба ду тахта баро, баъд ба майдончаи линза.',
      textEn: 'Climb the two platforms and step onto the lens terrace.' },
    { type: 'riverSignal', x: 67, y: 27, part: 'beacon' },
    { type: 'sign', x: 61, y: 27, dir: 'left', afterFlag: UPPER_BEACON,
      text: 'Фонарь горит. Назад через Канал и Ключ, затем налево с Перевала к Берегу.',
      textTg: 'Чароғ фурӯзон аст. Аз Нова ва Чашма баргард, аз Ағба ба чап ба Соҳил рав.',
      textEn: 'The beacon is lit. Return through the Channel and Spring, then go left from the Pass to Shore.' },
    ...cache('v_upper_beacon:spare_wick',73,22,5,26),
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 5,
    decorations: [{kind:'cairn',x:17,y:43}, {kind:'rock',x:35,y:37},{kind:'cairn',x:85,y:28}],
    note: 'Верхний фонарь светит через ущелье. Западный проход обратно ведёт в Канал.',
  }),
];
