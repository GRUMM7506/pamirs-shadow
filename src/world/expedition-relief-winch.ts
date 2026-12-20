import { build } from './expedition-build';
import { RELIEF_LEDGE_ROOM, RELIEF_ROPE_FLAG, reliefLedgeCheckpoint } from './expedition-relief-ledge';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const RELIEF_WINCH_ROOM = 'p_relief_winch';
export const RELIEF_WINCH_MASK = ['11', '11'] as const;
export const RELIEF_DONE_FLAG = 'pamir_relief_done';
export const RELIEF_OBSERVATORY_GATE = 'all:boss:leopard,ab:hook,p_observatory_shutter';
export const RELIEF_PULL_FRAMES = 84;
export const RELIEF_WINCH_LAYOUT = {
  hatch: [13, 16, 33],
  hatchCatch: [13, 16, 32],
  start: [18, 30],
  crank: [27, 30],
  arrival: [33, 44, 25],
  vane: [59, 23, 27],
  shelter: [0, 6, 10],
  observatory: [13, 16, 0],
} as const;

export function isAuthoredReliefWinch(r: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return r.id === RELIEF_WINCH_ROOM && r.w === 2 && r.h === 2 &&
    r.footprint?.join('/') === RELIEF_WINCH_MASK.join('/');
}

export function reliefWinchCheckpoint(save: Parameters<typeof reliefLedgeCheckpoint>[0]): string {
  const upstream = reliefLedgeCheckpoint(save);
  return upstream === RELIEF_LEDGE_ROOM && (save.flags[RELIEF_ROPE_FLAG] ?? 0) > 0 ? RELIEF_WINCH_ROOM : upstream;
}

export function reliefSledRise(travel: number, exactDock = true): number {
  const k = Math.max(0, Math.min(1, travel / RELIEF_PULL_FRAMES));
  return Math.min(exactDock && k < 1 ? 88 : 89, Math.round(k * k * (3 - 2 * k) * 89));
}

type Box = [number, number, number, number];
type Span = [number, number, number];
const a = RELIEF_WINCH_LAYOUT;
const cuts: readonly Box[] = [
  [9, 25, 23, 30], [16, 21, 32, 30], [24, 16, 37, 30], [31, 13, 49, 26],
  [41, 20, 53, 27],
];
const shelterCuts: Box[] = [[1, 4, 23, 10], [18, 6, 30, 22], [25, 12, 31, 24]];
const roofCuts: Box[] = [[10, 1, 20, 8], [11, 5, 23, 10], [18, 6, 26, 22]];
const roofSteps: Span[] = [[13, 16, 3], [12, 20, 7]];
const branchSteps: Span[] = [[18, 24, 11],[24, 29, 14],[20, 25, 17],[24, 30, 20],[24, 30, 23],[24, 30, 26],[24, 30, 29]];

function rock(air: readonly Box[]): Box[] {
  const out: Box[] = [];
  for (let y = 1; y < 2 * CELL_H - 1; y++) {
    const solid = (x: number) => !air.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b);
    for (let x = 1; x < 2 * CELL_W - 1;) {
      if (!solid(x)) { x++; continue; }
      const left = x++;
      while (x < 2 * CELL_W - 1 && solid(x)) x++;
      out.push([left, y, x - 1, y]);
    }
  }
  return out;
}

export function makeReliefWinch(ledgeLink = false, vaneLink = false, shelterLink = false, observatoryLink = false): RoomDef {
  const air = [
    ...cuts, ...(ledgeLink ? [[13, 31, 16, 32] as Box] : []),
    ...(vaneLink ? [[45, 21, 58, 27] as Box, [37, 26, 44, 27] as Box] : []),
    ...(shelterLink ? shelterCuts : []), ...(observatoryLink ? roofCuts : []),
  ];
  const openings: Box[] = [];
  const ents: EntDef[] = [
    { type: 'start', x: a.start[0], y: a.start[1] },
    { type: 'rescueWinch', x: a.crank[0], y: a.crank[1] },
    { type: 'sign', x: 21, y: 30, wall: true,
      text: 'Дозорный на салазках. Нажми у ворота и дождись, пока салазки коснутся верхней площадки. С карниза тебя страхует натянутый канат.',
      textTg: 'Посбон дар чана аст. Назди ғарғара онро ба кор андоз ва то ба майдончаи боло расидани чана мунтазир шав.',
      textEn: 'The guard is in the sled. Start the drum and wait for the sled to reach the upper deck. The rope below secures the station.' },
  ];
  if (ledgeLink) {
    const [left,right,y] = a.hatch;
    openings.push([left,y,right,y]);
    ents.push({ type: 'gate', x: left, y, w: right-left+1, h: 1, flag: RELIEF_ROPE_FLAG, style: 'shutter' });
  }
  if (vaneLink) {
    const [x,t,b] = a.vane;
    openings.push([x,t,x,b]);
    ents.push({ type: 'gate', x, y: t, w: 1, h: b-t+1, flag: RELIEF_DONE_FLAG, style: 'shutter' });
  }
  if (shelterLink) {
    ents.push({type:'sign',x:26,y:30,wall:true,
      text:'К Укрытию — по скобам над воротом и влево. Верхний проход открывается, когда дозорный на настиле.',
      textTg:'Ба паноҳгоҳ аз чангаҳои болои ғарғара баро ва ба чап гард. Пас аз наҷоти дидбон роҳ кушода мешавад.',
      textEn:'Climb the braces over the drum and go left for the shelter. The upper passage opens once the watchman is on the deck.'});
    const [x,t,b] = a.shelter;
    openings.push([x,t,x,b]);
    ents.push({ type: 'gate', x, y: t, w: 1, h: b-t+1, flag: RELIEF_DONE_FLAG, style: 'shutter' });
  }
  if (observatoryLink) {
    const [left,right,y] = a.observatory;
    openings.push([left,y,right,y]);
    ents.push({ type: 'gate', x: left, y, w: right-left+1, h: 1, flag: RELIEF_OBSERVATORY_GATE, style: 'shutter' });
  }
  return build(RELIEF_WINCH_ROOM, 'Канатная станция', 17, -8, [...RELIEF_WINCH_MASK], {
    piers: [], sealBoundaries: true, openings,
    blocks: [...rock(air), [32, 31, 37, 32], [34, 25, 40, 25], [44, 25, 47, 25]],
    steps: [
      [37, 42, 28], [33, 33, 25], [41, 43, 25],
      ...(ledgeLink ? [[...a.hatchCatch] as Span] : []),
      ...(shelterLink || observatoryLink ? branchSteps : []),
      ...(observatoryLink ? roofSteps : []),
    ],
  }, ents, {
    zone: 'pamir', wind: 0, indoor: false, sceneryDensity: .012, platformRating: 3, puzzleRating: 2,
    note: 'Страховочный канат держит станцию. Дозорный поднимается на салазках от ворота к верхнему настилу.',
  });
}
