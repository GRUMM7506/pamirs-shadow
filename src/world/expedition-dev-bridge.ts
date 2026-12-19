import { TILE } from '../config';
import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import { DEV_WALL_GATE } from './expedition-wall';
import { CLIFF as C } from './varzob-cliff';

export const DEV_BRIDGE = { deck: 11, westGrille: 73, eastGrille: 114, wakeLeft: 77, wakeRight: 110 } as const;

export function onDevBridgeDeck(p: { cx: number; bottom: number; onGround: boolean }): boolean {
  const g = DEV_BRIDGE;
  return p.onGround && Math.abs(p.bottom - g.deck * TILE) <= 1 &&
    p.cx >= g.wakeLeft * TILE && p.cx <= g.wakeRight * TILE;
}

export function canWakeOnDevBridge(
  p: Parameters<typeof onDevBridgeDeck>[0], crossing: number | undefined, authorPreview = false,
): boolean {
  return (authorPreview || (crossing ?? 0) > 0) && onDevBridgeDeck(p);
}

// d090/d095 meet on the dry eastern collar. d094 goes west after Dev;
// e689/e690 stay stone until the separate discovery from Spray is authored.
export const devBridge: RoomDef[] = [
  build('v_bridge', 'Мост Дева', 2, -5, ['11111', '00001'], {
    piers: [],
    blocks: [
      [0,11,127,11], [135,11,149,11],
      [0,12,35,16], [50,12,63,16], [72,12,75,16], [90,12,93,16],
      [113,12,116,16], [146,12,149,28],
      [73,1,73,5], [114,1,114,5],
      [120,12,123,28], [120,29,149,33], [141,20,149,28],
    ],
    steps: [
      [128,134,11], [127,134,14], [130,137,17],
      [126,133,20], [129,137,23], [128,134,26],
    ],
    pockets: [[141,27,145,28]],
    openings: [[0,6,0,10], [149,6,149,10]],
  }, [
    { type: 'boss', boss: 'dev', x: 99, y: 10 },
    // These two are fight shutters, not durable boss-completion locks.
    { type: 'gate', x: DEV_BRIDGE.westGrille, y: 6, h: 5, flag: 'boss:dev', style: 'bars' },
    { type: 'gate', x: DEV_BRIDGE.eastGrille, y: 6, h: 5, flag: 'boss:dev', style: 'bars' },
    { type: 'gate', x: 149, y: 6, h: 5, flag: C.crossing, style: 'bars' },
    { type: 'gate', x: 0, y: 6, h: 5, flag: DEV_WALL_GATE, style: 'bars' },
    { type: 'sign', x: 119, y: 10, unlessBoss: 'dev',
      text: 'За решёткой бой. До метки можно вернуться на Карниз.',
      textTg: 'Паси панҷара ҷанг аст. То нишона метавонӣ ба Карниз баргардӣ.',
      textEn: 'The fight is past the grille. You can return before the deck mark.' },
    { type: 'sign', x: 119, y: 10, afterBoss: 'dev',
      text: 'Дев пал. Решётки подняты. Карниз — направо.',
      textTg: 'Дев мағлуб шуд. Панҷараҳо болоанд. Карниз дар рост.',
      textEn: 'Dev has fallen. The grilles are raised. The Cornice is right.' },
    { type: 'sign', x: 5, y: 10, afterFlag: 'boss:dev',
      text: 'Западная решётка поднята. За ней Расщелина.',
      textTg: 'Панҷараи ғарбӣ боло рафт. Паси он Шикоф аст.',
      textEn: 'The western grate is raised. The Fissure lies beyond it.' },
    ...cache('v_bridge:abutment', 141, 28, 5, 18),
  ], {
    zone: 'varzob', music: 'boss2', boss: 'dev', sceneryDensity: 0, platformRating: 3, puzzleRating: 0,
    decorations: [
      { kind: 'rock', x: 4, y: 11 }, { kind: 'cairn', x: 56, y: 11 },
      { kind: 'rock', x: 138, y: 11 }, { kind: 'stalactite', x: 136, y: 0 },
    ],
    note: 'Бой начинается на железной метке внутри моста. До метки можно вернуться на Карниз; западный проход в Расщелину открывается после победы, обход к Луковице пока закрыт.',
  }),
];
