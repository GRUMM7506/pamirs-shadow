import type { EntDef, RoomDef } from './room';

/**
 * Second pass over the existing Iskanderkul rooms: blind wells, long level
 * runs and unmarked caverns get a purpose without touching any old door,
 * gate, save point, secret key or the required swimming lane.
 *
 * Rules shared by every entry
 *  - no new flags, levers or secret receipts, so old slots stay complete;
 *  - no tile that could be stood on becomes rock, so a dropped lamp stays reachable;
 *  - a missed attempt is carried back by the water or lands on dry stone;
 *  - a jet stronger than JET_HOLDS stops a stroke, never a Dash.
 */
type Box = readonly [left: number, top: number, right: number, bottom: number];
type Paint = readonly [...Box, tile: '#' | '.' | ':' | '~' | '=' | '^' | '?'];
interface Refit {
  paint: readonly Paint[];
  ents: readonly EntDef[];
}

/** Swim speed is 1.7 and the lake carries 0.55 of a flow: 3.2 holds a stroke in place. */
export const JET_HOLDS = 3.2;
/** Half a breath of a reversing vent, in ticks. */
export const VENT_PHASE = 80;

/** Diving bell: masonry ring, dry chamber, four-tile mouth in its floor. ':' walls the back of a bell sunk in an open-air room. */
const bell = (l: number, t: number, r: number, b: number, mouth: number, air: '.' | ':' = '.'): Paint[] => [
  [l - 1, t - 1, r + 1, b + 1, '#'],
  [l, t, r, b, air],
  [mouth, b + 1, mouth + 3, b + 1, '~'],
];
const jet = ([l, t, r, b]: Box, flow: number, period?: number): EntDef => ({
  type: 'current', x: l, y: t, w: r - l + 1, h: b - t + 1, flow, readable: true, ...(period ? { period } : {}),
});
const purse = (key: string, x: number, y: number, amount: number): EntDef => ({
  type: 'coins', key: 'coins:' + key, purse: true, x, y, amount,
});
const plaque = (x: number, y: number, text: string, textTg: string, textEn: string): EntDef => ({
  type: 'sign', x, y, wall: true, text, textTg, textEn,
});

export const LAKE_REFIT = {
  // The dry survey line above the crab and both pits. The old sign on the
  // floor already says that the watch path goes up; now it really does.
  l_cliffs: {
    paint: [
      [51, 19, 58, 22, '.'], [82, 23, 87, 25, '.'],
      [83, 42, 88, 42, '='], [77, 39, 82, 39, '='], [83, 36, 88, 36, '='],
      [77, 33, 82, 33, '='], [83, 30, 88, 30, '='], [75, 27, 82, 27, '='],
      [66, 26, 69, 26, '='],
      [43, 25, 50, 25, '='], [43, 35, 50, 35, '='], [39, 27, 41, 27, '='], [25, 28, 27, 28, '='],
    ],
    ents: [
      { type: 'platform', x: 70, y: 24, w: 4, dx: -9, period: 240 },
    ],
  },

  // The blind well becomes a one-way sluice down to the bell passage.
  // The basin under the cable keeps the old spikes and hides a second niche.
  l_guide_current: {
    paint: [
      [17, 20, 23, 22, '~'],
      [20, 17, 25, 18, '?'],
      [17, 46, 19, 47, '~'], // level lane above the old spikes, not a forced scrape
      [20, 48, 24, 49, '?'],
    ],
    ents: [
      jet([26, 17, 28, 18], JET_HOLDS),
      jet([17, 20, 23, 22], -JET_HOLDS),
      jet([13, 46, 19, 48], 2.4, VENT_PHASE),
      plaque(34, 13,
        'В колодце из камня бьёт струя. Гребок она держит, рывок — нет.',
        'Дар чоҳ аз санг ҷараён мезанад. Шиноро нигоҳ медорад, ҷаҳиши тезро не.',
        'A jet beats out of the rock in the well. It stops a stroke, not a dash.'),
      purse('l_guide_current:well', 21, 18, 35),
      purse('l_guide_current:cable', 22, 49, 20),
    ],
  },

  // The upper shaft is now a dry locker beside the last bell, entered against
  // a jet and left through its thin wall. The two lower sumps form a flume.
  l_tunnel: {
    paint: [
      [61, 1, 69, 5, '.'],
      [61, 6, 63, 6, '~'], [64, 6, 69, 6, '#'],
      [61, 7, 69, 8, '~'],
      [70, 2, 70, 5, '?'],
      [57, 30, 67, 31, '~'],
      [60, 27, 64, 28, '.'], [60, 29, 61, 29, '~'],
    ],
    ents: [
      jet([62, 7, 69, 8], JET_HOLDS),
      jet([55, 30, 67, 31], JET_HOLDS),
      plaque(73, 6,
        'За стеной слева пусто: слышно, как капает. Снаружи туда ведёт только струя.',
        'Паси девори чап холист: чакидани об шунида мешавад. Аз берун танҳо ҷараён меравад.',
        'It is hollow behind the left wall: you can hear dripping. From outside only a jet leads in.'),
      purse('l_tunnel:locker', 68, 5, 45),
      purse('l_tunnel:flume', 64, 28, 15),
    ],
  },

  // Three blind wells under the pump gallery are one breathing lower run.
  l_deep: {
    paint: [
      ...bell(75, 18, 85, 21, 77),
      [79, 31, 86, 32, '~'],
      [81, 28, 86, 29, '?'],
      [98, 29, 101, 30, '~'],
      [90, 32, 96, 32, '^'],
    ],
    ents: [
      jet([79, 31, 86, 32], JET_HOLDS, VENT_PHASE),
      jet([98, 29, 101, 30], -JET_HOLDS),
      { type: 'enemy', kind: 'jelly', x: 93, y: 27 },
      { type: 'enemy', kind: 'fish', x: 109, y: 20 }, // was circling the empty hall where the bell hangs now
      plaque(84, 21,
        'Нижний ход дышит: то вдох, то выдох. Плыви, когда вода с тобой. Против дальней струи нужен рывок.',
        'Роҳи поён нафас мекашад: гоҳ дарун, гоҳ берун. Вақте об бо туст, шино кун. Ба муқобили ҷараёни дур ҷаҳиши тез лозим.',
        'The lower run breathes in and out. Swim when the water goes your way. The far jet takes a dash.'),
      purse('l_deep:engine', 82, 29, 60),
    ],
  },

  // The bubbles in the sunk pool used to promise air under solid rock.
  // The pit in the dry quay now leads west below the whole reed climb.
  l_reeds: {
    paint: [
      [86, 35, 88, 36, '#'],
      ...bell(77, 38, 84, 41, 79, ':'),
      [72, 46, 75, 46, '='], [82, 46, 85, 46, '='],
      [114, 29, 127, 30, '~'],
      [118, 26, 120, 28, '~'],
      [115, 26, 117, 27, '?'],
    ],
    ents: [
      { type: 'bubbles', x: 79, y: 43, w: 4 },
      jet([71, 43, 88, 44], 2.2, VENT_PHASE),
      jet([114, 29, 127, 30], -JET_HOLDS),
      purse('l_reeds:barge', 84, 41, 10),
      purse('l_reeds:quay', 115, 27, 30),
    ],
  },

  // The shaft beyond the middle bell is the pantry of the drowned kitchen.
  l_home_kitchen: {
    paint: [
      ...bell(71, 17, 75, 18, 71),
      [61, 23, 64, 23, '#'], [64, 26, 67, 26, '#'],
      [61, 29, 67, 30, '~'], [68, 28, 76, 30, '~'],
      ...bell(70, 23, 76, 26, 71),
      [77, 25, 81, 26, '?'],
    ],
    ents: [
      { type: 'bubbles', x: 71, y: 20, w: 4 },
      { type: 'bubbles', x: 71, y: 28, w: 4 },
      jet([65, 28, 70, 30], 2.6, VENT_PHASE),
      { type: 'enemy', kind: 'jelly', x: 65, y: 20 },
      plaque(75, 26,
        'Кладовая. Полки целы. За правой стена отвечает пусто.',
        'Анбор. Рафҳо бутунанд. Девори паси рафи рост холӣ садо медиҳад.',
        'The pantry. The shelves are whole. Behind the right one the wall sounds hollow.'),
      purse('l_home_kitchen:pantry', 80, 26, 45),
    ],
  },

  // The level walk to the pier stays dry and quiet. Under its three grates
  // lies the net hold: air above the water, two bulkheads and a far niche.
  l_threads: {
    paint: [
      [116, 29, 169, 29, '.'], [116, 30, 169, 32, '~'],
      [118, 28, 123, 28, '='], [137, 28, 142, 28, '='], [156, 28, 161, 28, '='],
      [119, 30, 122, 30, '='], [138, 30, 141, 30, '='], [157, 30, 160, 30, '='],
      [130, 29, 131, 30, '#'], [149, 29, 150, 30, '#'],
      [170, 30, 174, 31, '?'],
    ],
    ents: [
      jet([128, 31, 133, 32], 3, VENT_PHASE),
      jet([146, 31, 153, 32], -JET_HOLDS),
      { type: 'enemy', kind: 'fish', x: 143, y: 31 },
      plaque(126, 27,
        'Под решёткой трюм для сетей. Воздух у самых досок. Дальняя струя держит гребок, рывок проходит.',
        'Зери панҷара анбори тӯрҳост. Ҳаво дар зери худи тахтаҳост. Ҷараёни дур шиноро нигоҳ медорад, ҷаҳиши тез мегузарад.',
        'The net hold lies under the grate. There is air right below the boards. The far jet stops a stroke, a dash gets through.'),
      purse('l_threads:hold', 173, 31, 50),
    ],
  },
} as const satisfies Record<string, Refit>;

export type RefitRoom = keyof typeof LAKE_REFIT;
export const LAKE_REFIT_ROOMS = Object.keys(LAKE_REFIT) as RefitRoom[];

/** Entities whose old meaning moved with the masonry. */
const RETIRED: Partial<Record<RefitRoom, (e: EntDef) => boolean>> = {
  l_deep: e => e.type === 'enemy' && e.kind === 'fish' && e.x === 67 && e.y === 18,
  l_reeds: e => e.type === 'bubbles' && e.x === 84 && e.y === 36,
};

export function refitLake(room: RoomDef): RoomDef {
  if (!(room.id in LAKE_REFIT)) return room;
  const id = room.id as RefitRoom, spec: Refit = LAKE_REFIT[id];
  const grid = room.rows.map(row => [...row]);
  for (const [l, t, r, b, tile] of spec.paint)
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) grid[y]![x] = tile;
  // The way in stays masked, but the chest itself shows through a one-tile
  // crack: a reason to test the wall instead of an unannounced stash.
  for (const e of spec.ents) if (e.type === 'coins' && grid[e.y]![e.x] === '?') grid[e.y - 1]![e.x] = grid[e.y]![e.x] = '.';
  return {
    ...room,
    rows: grid.map(row => row.join('')),
    ents: [...(room.ents ?? []).filter(e => !RETIRED[id]?.(e)), ...spec.ents.map(e => ({ ...e }))],
  };
}
