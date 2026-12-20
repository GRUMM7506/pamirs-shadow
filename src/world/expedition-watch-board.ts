import { WATCH_ROUTE } from './pamir-watch-route';
import { build } from './expedition-build';
import { rearPlatformReady, TURN_PLATFORM_ROOM, TURN_REAR_FLAG as WATCH_BOARD_GATE, turnPlatformCheckpoint } from './expedition-turn-platform';
import type { EntDef, RoomDef } from './room';

export const WATCH_BOARD_ROOM = 'p_watch_board';
export { WATCH_BOARD_GATE };
export const WATCH_BOARD_MASK = ['11', '11', '01', '11', '01'] as const;
export const WATCH_BOARD_LAYOUT = {
  start: [55, 27],
  turn: [59, 23, 27],
  futureGully: [0, 23, 27],
  futureMailbag: [59, 40, 44],
  rest: [10, 28],
  ledger: [16, 27],
  handle: [38, 21],
  upper: [33, 43, 22],
  westStair: [27, 32, 25],
  eastStair: [44, 50, 25],
} as const;

export function isAuthoredWatchBoard(d: Pick<RoomDef, 'id' | 'footprint'>): boolean {
  return d.id === WATCH_BOARD_ROOM && d.footprint?.join('/') === WATCH_BOARD_MASK.join('/');
}

export function watchBoardCheckpoint(save: Parameters<typeof turnPlatformCheckpoint>[0]): string {
  const upstream = turnPlatformCheckpoint(save);
  if(upstream!==TURN_PLATFORM_ROOM||!rearPlatformReady(save))return upstream;
  // The original route already taught Pogo before Pamir. An incomplete
  // imported checkpoint must not endlessly re-enter the one-way Gully branch.
  return (save.flags[WATCH_ROUTE.clear]??0)>0||save.abilities.includes('pogo') ? WATCH_BOARD_ROOM : 'v_foot';
}

export function makeWatchBoard(turnLink = false, gullyLink = false): RoomDef {
  const a = WATCH_BOARD_LAYOUT;
  const [x, t, b] = a.turn;
  const ents: EntDef[] = [
    { type: 'start', x: a.start[0], y: a.start[1] },
    { type: 'pamirWatchRoute', x: a.ledger[0], y: a.ledger[1], part: 'ledger' },
    { type: 'pamirWatchRoute', x: a.handle[0], y: a.handle[1], part: 'handle' },
    { type: 'sign', x: 53, y: 27, wall: true,
      text: 'Труба и журнал слева, под навесом. Рукоять на верхней площадке.',
      textTg: 'Қубур ва дафтар дар чап, зери соябонанд. Даста дар майдончаи боло аст.',
      textEn: 'The tube and ledger are left, under the eaves. The handle is on the upper deck.' },
  ];
  if (turnLink) ents.push({ type: 'gate', x, y: t, w: 1, h: b - t + 1, flag: WATCH_BOARD_GATE, style: 'shutter' });
  return build(WATCH_BOARD_ROOM, 'Пост дежурных', 19, -4, [...WATCH_BOARD_MASK], {
    piers: [[1, 58, 28]],
    blocks: [
      [1, 1, 58, 15],
      [1, 16, 5, gullyLink ? 22 : 27], [6, 16, 11, 20], [12, 16, 23, 19],
      [24, 16, 29, 20], [30, 16, 45, 16], [51, 16, 58, 22],
      ...(!turnLink ? [[57, 23, 58, 27] as [number, number, number, number]] : []),
    ],
    steps: [[...a.westStair], [...a.upper], [...a.eastStair]],
    openings: [
      ...(turnLink ? [[x,t,x,b] as [number,number,number,number]] : []),
      ...(gullyLink ? [[0,23,0,27] as [number,number,number,number]] : []),
    ],
    sealBoundaries: true,
  }, ents, {
    zone: 'pamir',
    indoor: true,
    dark: .25,
    sceneryDensity: 0,
    platformRating: 2,
    puzzleRating: 2,
    note: 'Под навесом — журнал и труба. По двум ступеням можно подняться к рукояти, не обходя пост за крюком.',
  });
}
