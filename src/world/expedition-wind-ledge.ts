import { TILE } from '../config';
import { build } from './expedition-build';
import { ICE_GULLY_ROOM, iceGullyCheckpoint } from './expedition-ice-gully';
import { darkWon } from './fann-dark';
import { WATCH_ROUTE as W } from './pamir-watch-route';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const WIND_LEDGE_ROOM = 'p_wind';
export const WIND_LEDGE_MASK = ['110', '010', '111', '100'] as const;
export const WIND_LEDGE_SHRINE_GATE = 'all:' + W.ready + ',boss:dark';
export const WIND_LEDGE_SECRET = 'secret:p_wind:24,6';
export const WIND_LEDGE_PURSE = 'coins:p_wind:27,7';
export const WIND_LEDGE_LAYOUT = {
  start: [85, 44],
  gully: [89, 40, 44],
  shrine: [13, 16, 0],
  ice: [0, 57, 61],
  highRest: [16, 13],
  highBanner: [18, 9],
  lowerBanner: [76, 41],
  eagle: [55, 32],
  secretWall: [24, 44, 27, 47],
  secretVault: [13, 62, 21, 63],
  purse: [17, 63],
} as const;

export function isAuthoredWindLedge(d: Pick<RoomDef, 'id' | 'footprint'>): boolean {
  return d.id === WIND_LEDGE_ROOM && d.footprint?.join('/') === WIND_LEDGE_MASK.join('/');
}

export function windLedgeCheckpoint(save: Parameters<typeof iceGullyCheckpoint>[0]): string {
  const upstream = iceGullyCheckpoint(save);
  return upstream === ICE_GULLY_ROOM ? WIND_LEDGE_ROOM : upstream;
}

export function windLedgeShrineReady(save: { flags: Record<string, number>; bosses: readonly string[] }): boolean {
  return (save.flags[W.ready] ?? 0) > 0 && darkWon(save.flags, save.bosses);
}

/** Gusts climb from the eastern wall; the inlet, brackets, dry pocket and
 * sheltered lookout are quiet. No room-global player drift. */
export function windLedgeWind(px: number, py: number, time: number): number {
  const x = px / TILE, y = py / TILE;
  if (x <= 49 || x >= 66 || y <= 31.5 || y >= 35.25) return 0;
  const edge = Math.min(1, (x - 49) / 2, (66 - x) / 2, (y - 31.5) / 1.2, (35.25 - y) / 1.2);
  return .36 * edge * Math.max(0, Math.sin((time % 192) * Math.PI / 96));
}

type Box = [number, number, number, number];
type Span = [number, number, number];
const a = WIND_LEDGE_LAYOUT;
const chambers: readonly Box[] = [
  [63, 36, 85, 44], [47, 30, 65, 47], [31, 14, 52, 47],
  [31, 8, 49, 15], [7, 5, 44, 12],
  [24, 43, 44, 47], [16, 43, 27, 61], [12, 58, 23, 63],
];
export const WIND_LEDGE_TREADS: readonly Span[] = [
  [59, 66, 42], [54, 60, 39], [49, 55, 36], [43, 51, 32],
  [34, 40, 28], [41, 48, 24], [34, 40, 20], [40, 47, 16], [33, 40, 13],
];
export const WIND_LEDGE_VAULT_TREADS: Span[] = [[17, 23, 51], [17, 23, 55], [17, 23, 59]];
const roofTreads: Span[] = [[12, 17, 7], [13, 16, 3]];

function stone(gully: boolean, shrine: boolean): Box[] {
  const air = [...chambers, ...(gully ? [[84, 38, 88, 44] as Box] : []), ...(shrine ? [[10, 1, 20, 5] as Box] : [])];
  const rows = WIND_LEDGE_MASK.length * CELL_H, cols = WIND_LEDGE_MASK[0].length * CELL_W;
  const blocks: Box[] = [];
  for (let y = 1; y < rows - 1; y++) {
    const solid = (x: number) => WIND_LEDGE_MASK[Math.floor(y / CELL_H)]![Math.floor(x / CELL_W)] === '1'
      && !air.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b);
    for (let x = 1; x < cols - 1;) {
      if (!solid(x)) { x++; continue; }
      const l = x++;
      while (x < cols - 1 && solid(x)) x++;
      blocks.push([l, y, x - 1, y]);
    }
  }
  return blocks;
}

export function makeWindLedge(gullyLink = false, shrineLink = false): RoomDef {
  const openings: Box[] = [];
  const ents: EntDef[] = [
    { type: 'start', x: a.start[0], y: a.start[1] },
    { type: 'enemy', x: a.eagle[0], y: a.eagle[1], kind: 'eagle' },
    { type: 'cloth', kind: 'wind-ledge', x: a.lowerBanner[0], y: a.lowerBanner[1], w: 4 },
    { type: 'cloth', kind: 'wind-ledge', x: a.highBanner[0], y: a.highBanner[1], w: 4 },
    { type: 'sign', x: 75, y: 44, wall: true,
      text: 'Порыв несёт вправо. Когда ленты опадут, прыгни с левой кромки. Если услышишь крик, укройся под камнем.',
      textTg: 'Тундбод ба рост мебарад. Вақте тасмаҳо фуроянд, аз лаби чап ҷаҳ. Агар фарёд шунавӣ, зери санг паноҳ бибар.',
      textEn: 'Gusts push right. Jump at the left lip when the ribbons slacken. If you hear a cry, shelter under the rock.' },
    { type: 'sign', x: 15, y: 12, wall: true,
      text: shrineLink ? 'Шахта к святилищу над площадкой. Правые скобы ведут обратно в Желоб.' : 'Здесь камень гасит ветер. Обратный путь — по правым скобам в Желоб.',
      textTg: shrineLink ? 'Нақби зиёратгоҳ болои майдонча аст. Чангаҳои рост ба нова бармегардонанд.' : 'Дар ин ҷо санг бодро бозмедорад. Бо чангаҳои рост ба нова баргард.',
      textEn: shrineLink ? 'The shrine shaft is above the terrace. The right braces return to the Gully.' : 'The stone breaks the wind here. Use the right braces to return to the Gully.' },
    { type: 'secret', key: WIND_LEDGE_SECRET, x: a.secretVault[0], y: a.secretVault[1], w: 9, h: 2 },
    { type: 'coins', key: WIND_LEDGE_PURSE, purse: true, x: a.purse[0], y: a.purse[1], amount: 25 },
    { type: 'sign', x: 20, y: 63, wall: true,
      text: 'Выступ Зухры. Служебная тропа наверху, над последней зарубкой.',
      textTg: 'Барҷастагии Зуҳро. Пайроҳаи хизматӣ болотар аз аломати охирин аст.',
      textEn: 'Zuhra’s ledge. The service path is up above the last notch.' },
  ];
  if (gullyLink) {
    const [x, t, b] = a.gully;
    openings.push([x, t, x, b]);
  }
  if (shrineLink) {
    const [l, r, y] = a.shrine;
    openings.push([l, y, r, y]);
    ents.push({ type: 'gate', x: l, y, w: r - l + 1, h: 1, flag: WIND_LEDGE_SHRINE_GATE, style: 'shutter' });
  }
  return build(WIND_LEDGE_ROOM, 'Ветреный уступ', 12, -2, [...WIND_LEDGE_MASK], {
    piers: [], sealBoundaries: true, openings,
    blocks: [...stone(gullyLink, shrineLink), [7, 13, 33, 13], [63, 45, 65, 45], [35, 48, 65, 48], [24, 48, 34, 48]],
    steps: [...WIND_LEDGE_TREADS.map(s => [...s] as Span), ...WIND_LEDGE_VAULT_TREADS, ...(shrineLink ? roofTreads : [])],
    pockets: [[...a.secretWall], [...a.secretVault]],
  }, ents, {
    zone: 'pamir', indoor: false, sceneryDensity: .014, platformRating: 6, puzzleRating: 2,
    note: 'По скобам над ветреной расщелиной можно подняться и спуститься тем же сухим путём.',
  });
}
