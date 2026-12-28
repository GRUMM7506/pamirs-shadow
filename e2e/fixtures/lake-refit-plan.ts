/**
 * One set of journeys for the refitted Iskanderkul rooms. The native suite,
 * the keyboard and the trusted touch run execute exactly this file, so a plan
 * can only read the state a player sees and hold ordinary controls.
 * Nothing here places the courier, changes a flag or picks up a reward.
 */
export type Key = 'left' | 'right' | 'up' | 'down' | 'jump' | 'dash' | 'attack' | 'heal';
export interface LakeState {
  room: string; x: number; y: number; feet: number;
  air: number; hp: number; light: number; deaths: number; wet: boolean; ground: boolean;
  /** Nearest living enemy on screen, relative to the courier in tiles. */
  /** Left edge and deck height of the travelling cradle, when the room has one. */
  cradle: { x: number; y: number } | null;
  foe: { dx: number; dy: number } | null;
  coins: number; collected: string[]; flags: Record<string, number>;
}
export interface LakeDriver {
  read(): Promise<LakeState>;
  /** Visible direction of the water at a tile, as drawn by its ribbons. */
  flowAt(x: number, y: number): Promise<number>;
  /** Hold exactly these controls for n fixed ticks; keys kept between calls stay pressed. */
  hold(keys: readonly Key[], ticks: number): Promise<void>;
  /** Optional still of the present moment. */
  shot?(name: string): Promise<void>;
}
export interface Journey {
  room: string;
  /** Real checkpoint used through the ordinary Continue path. */
  save: { room: string; abilities: string[]; flags: Record<string, number>; bosses?: string[]; visited: string[] };
  run(d: LakeDriver): Promise<void>;
}

const say = (s: LakeState): string =>
  `${s.room} x=${s.x.toFixed(2)} y=${s.y.toFixed(2)} feet=${s.feet.toFixed(2)} air=${s.air} hp=${s.hp} wet=${s.wet} ground=${s.ground} coins=${s.coins}`;
export function must(ok: boolean, what: string, s: LakeState): void {
  if (!ok) throw new Error(`${what}: ${say(s)}`);
}
type Point = readonly [x: number, y: number, tolX?: number, tolY?: number];

/** A courier with a stick does not ignore a fish: turn and strike when it is within reach. */
async function fend(d: LakeDriver, s: LakeState): Promise<boolean> {
  if (!s.foe || Math.abs(s.foe.dx) > 2.3 || Math.abs(s.foe.dy) > 1.1) return false;
  await d.hold([s.foe.dx > 0 ? 'right' : 'left'], 1);
  await d.hold([s.foe.dx > 0 ? 'right' : 'left', 'attack'], 2);
  await d.hold([], 5);
  return true;
}
export async function swim(d: LakeDriver, ...points: readonly Point[]): Promise<LakeState> {
  let s = await d.read(), mouth = s.x;
  for (const [x, y, tx = .4, ty = .3] of points) {
    const room = s.room;
    let blows = 0;
    for (let spent = 0; ; ) {
      const dx = x - s.x, dy = y - s.y, ax = Math.abs(dx) >= tx, ay = Math.abs(dy) >= ty;
      if (!ax && !ay) break;
      must(spent < 900 && s.room === room && s.deaths === 0, `swim to ${x},${y}`, s);
      // Knocked up onto a bell shelf: step back into the opening that was just used.
      if (s.wet) mouth = s.x;
      else if (s.ground && dy > .5 && Math.abs(s.x - mouth) > .3) { await d.hold([s.x < mouth ? 'right' : 'left'], 4); spent += 4; s = await d.read(); continue; }
      if (blows < 9 && await fend(d, s)) { blows++; spent += 8; s = await d.read(); continue; }
      const far = Math.min(ax ? Math.abs(dx) : 99, ay ? Math.abs(dy) : 99);
      const n = Math.max(1, Math.min(14, Math.floor(far * 7)));
      await d.hold([...(ax ? [dx > 0 ? 'right' : 'left'] as const : []), ...(ay ? [dy > 0 ? 'down' : 'up'] as const : [])], n);
      spent += n;
      s = await d.read();
    }
  }
  return s;
}
export async function breathe(d: LakeDriver, x: number): Promise<LakeState> {
  let s = await d.read();
  for (let i = 0; s.air < 600; i++) {
    must(i < 60, `breathe at ${x}`, s);
    await d.hold(['up', ...(s.x < x - .35 ? ['right'] as const : s.x > x + .35 ? ['left'] as const : [])], 5);
    s = await d.read();
  }
  return s;
}
export async function until(d: LakeDriver, keys: readonly Key[], ok: (s: LakeState) => boolean, what: string, limit = 260, step = 2): Promise<LakeState> {
  let s = await d.read();
  for (let n = 0; !ok(s); n += step) {
    must(n < limit, what, s);
    await d.hold(keys, step);
    s = await d.read();
  }
  return s;
}
/** Repeated ordinary Dash, one press per cooldown, trimming depth as a swimmer would. */
export async function dashAlong(d: LakeDriver, dir: 'left' | 'right', depth: number, ok: (s: LakeState) => boolean, what: string): Promise<LakeState> {
  let s = await d.read();
  const trim = (): Key[] => s.y > depth + .12 ? [dir, 'up'] : s.y < depth - .12 ? [dir, 'down'] : [dir];
  for (let i = 0; !ok(s); i++) {
    must(i < 14 && s.deaths === 0, what, s);
    await d.hold([dir, 'dash'], 2);
    for (let n = 0; n < 17 && !ok(s); n += 3) { await d.hold(trim(), 3); s = await d.read(); }
  }
  return s;
}
export async function walk(d: LakeDriver, x: number, tol = .25): Promise<LakeState> {
  let s = await d.read();
  const room = s.room;
  for (let i = 0; i < 60; i++) {
    const dx = x - s.x;
    if (Math.abs(dx) <= tol) { await d.hold([], 6); s = await d.read(); if (Math.abs(x - s.x) <= tol + .1) return s; continue; }
    await d.hold([dx > 0 ? 'right' : 'left'], Math.max(1, Math.min(40, Math.floor((Math.abs(dx) - tol) * 5.5))));
    await d.hold([], 5);
    s = await d.read();
    must(s.room === room, `walk to ${x} left the room`, s);
  }
  must(false, `walk to ${x}`, s);
  return s;
}
export async function stand(d: LakeDriver, feet: number, what: string): Promise<LakeState> {
  const s = await until(d, [], q => q.ground && Math.abs(q.feet - feet) < .05, `stand ${what} at ${feet}`, 90, 3);
  must(!s.wet, `${what} is dry`, s);
  return s;
}
/** Run-up, held jump, optional air dash, then land on the named height. */
export async function leap(d: LakeDriver, dir: 'left' | 'right', from: number, feet: number, o: { hold?: number; coast?: number; dashAt?: number; run?: number; steer?: number } = {}): Promise<LakeState> {
  const { hold = 24, coast = 0, dashAt = 0, run = 3 } = o;
  await walk(d, from);
  if (run) await d.hold([dir], run);
  if (dashAt) {
    await d.hold([dir, 'jump'], dashAt);
    await d.hold([dir, 'dash'], 2);
    await d.hold([dir], Math.max(0, hold - dashAt));
  } else await d.hold([dir, 'jump'], hold);
  if (coast) await d.hold([dir], coast);
  return stand(d, feet, `after the leap from ${from}`);
}
/** Straight jump, then drift onto a ledge above. */
export async function hopUp(d: LakeDriver, dir: 'left' | 'right', from: number, feet: number, rise = 12, drift = 22): Promise<LakeState> {
  await walk(d, from);
  await d.hold(['jump'], rise);
  await d.hold([dir, 'jump'], drift);
  return stand(d, feet, `hop from ${from}`);
}
/** Push along one axis while trimming depth, until something is found. */
export async function seek(d: LakeDriver, dir: 'left' | 'right', depth: number, ok: (s: LakeState) => boolean, what: string, limit = 160): Promise<LakeState> {
  let s = await d.read();
  for (let n = 0; !ok(s); n += 3) {
    must(n < limit && s.deaths === 0, what, s);
    await d.hold(!s.wet ? [dir] : s.y > depth + .1 ? [dir, 'up'] : s.y < depth - .1 ? [dir, 'down'] : [dir], 3);
    s = await d.read();
  }
  return s;
}
/** Let the water do the travelling: only depth is trimmed, never left or right. */
export async function ride(d: LakeDriver, depth: number, ok: (s: LakeState) => boolean, what: string, limit = 200): Promise<LakeState> {
  let s = await d.read();
  for (let n = 0; !ok(s); n += 3) {
    must(n < limit && s.deaths === 0, what, s);
    await d.hold(s.y > depth + .12 ? ['up'] : s.y < depth - .12 ? ['down'] : [], 3);
    s = await d.read();
  }
  return s;
}
/** Breach beside a dry shelf and swing onto it; a short breach just falls back into the mouth. */
export async function climbOut(d: LakeDriver, dir: 'left' | 'right', x: number, feet: number): Promise<LakeState> {
  let s = await d.read();
  for (let i = 0; i < 6; i++) {
    for (let n = 0; n < 40 && (Math.abs(s.x - x) > .3 || Math.abs(s.feet - feet) > 1.1); n++) {
      await d.hold(['up', ...(s.x < x - .2 ? ['right'] as const : s.x > x + .2 ? ['left'] as const : [])], 3); s = await d.read();
    }
    await d.hold(['jump'], 7); await d.hold(['jump', dir], 24); await d.hold([], 12);
    s = await d.read();
    if (s.ground && !s.wet && Math.abs(s.feet - feet) < .05) return s;
  }
  must(false, `climb out at ${x}`, s);
  return s;
}
/** Standing dry, turn a full charge of the lamp into a heart, exactly as the player does. */
export async function mend(d: LakeDriver): Promise<void> {
  await d.hold([], 8);
  let s = await d.read();
  for (let i = 0; i < 4 && s.hp < 5 && s.light >= 1 && s.ground && !s.wet; i++) {
    const hp = s.hp;
    for (let n = 0; n < 150 && s.hp === hp; n += 6) { await d.hold(['heal'], 6); s = await d.read(); }
    await d.hold([], 6);
    s = await d.read();
  }
}
export async function through(d: LakeDriver, keys: readonly Key[], room: string, limit = 160): Promise<LakeState> {
  const s = await until(d, keys, q => q.room === room, `door to ${room}`, limit, 2);
  await d.hold([], 10);
  return s;
}
export async function favour(d: LakeDriver, x: number, y: number, sign: 1 | -1): Promise<void> {
  // Wait for a fresh phase, not the tail of the present one.
  for (let i = 0; i < 90 && Math.sign(await d.flowAt(x, y)) === sign; i++) await d.hold([], 2);
  for (let i = 0; i < 90; i++) {
    if (Math.sign(await d.flowAt(x, y)) === sign) return;
    await d.hold([], 2);
  }
  must(false, `the vent at ${x},${y} never turned`, await d.read());
}
export const got = (s: LakeState, key: string): boolean => s.collected.includes('coins:' + key);

const LAKE_OPEN = { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, v_float_delivered: 1, v_road_done: 1, v_river_sluice: 1, v_river_crossing: 1 };
const FIRST_DIVE = ['dash', 'pogo', 'swim'];

/** Both doors, the well, the sluice, the cable basin, then home against the jet. */
export const currentJourney: Journey = {
  room: 'l_guide_current',
  save: { room: 'l_guide_inlet', abilities: FIRST_DIVE, flags: LAKE_OPEN, visited: ['l_cave'] },
  async run(d) {
    await leap(d, 'left', 47, 26, { hold: 14 });
    await until(d, ['left', 'jump'], s => s.wet, 'over the lip into the Cove', 90);
    await swim(d, [34, 26], [28.4, 22.5], [20.5, 22.4]); await breathe(d, 20.5);
    await swim(d, [20.5, 21], [14, 25.2], [2.2, 25.2, .8]);
    await through(d, ['left'], 'l_guide_current');
    // Upper lane, breath under the first vault, then the calm side of the fork.
    await swim(d, [66, 7]); await breathe(d, 66);
    await swim(d, [63, 12], [60, 14.9], [50, 14.9], [48.5, 9], [38, 8.2], [34, 7.4], [30.5, 6.4]); await breathe(d, 30);
    await d.shot?.('fork-breath');
    // The well: a stroke is held by the jet, the same body with a Dash is not.
    await swim(d, [28.5, 12.6], [28.2, 17.8, .55, .25]);
    await d.hold(['left'], 40);
    let s = await d.read();
    must(!got(s, 'l_guide_current:well') && s.x > 26, 'a stroke cannot enter the jet', s);
    await d.shot?.('well-jet');
    await swim(d, [28.2, 17.8, .55, .25]);
    await dashAlong(d, 'left', 17.9, q => got(q, 'l_guide_current:well'), 'the Dash enters the hidden niche');
    await d.shot?.('well-niche');
    await until(d, ['right'], q => q.wet, 'leave the niche');
    // Sluice: one ride down, to the western shaft.
    await swim(d, [25.4, 21.2, .8]);
    await until(d, ['left'], q => q.x < 23.9, 'lean into the sluice', 40);
    const before = await d.read();
    s = await ride(d, 21.2, q => q.x < 16.3, 'the sluice carries a resting swimmer');
    must(s.x < before.x - 6, 'sluice ride', s);
    await swim(d, [8, 27.5], [19.4, 30], [19.6, 29.4]); await breathe(d, 19.8);
    // Cable basin over the old spikes.
    await swim(d, [19.4, 30], [15, 37], [13, 41], [11, 45.6]);
    // Touch down on the ledge beside the spikes: a miss returns exactly here.
    await until(d, ['down'], q => q.ground, 'ledge beside the spikes', 60);
    await swim(d, [18.5, 47.2, .5, .25]);
    await until(d, ['right', 'down'], q => got(q, 'l_guide_current:cable'), 'cable niche', 90);
    await d.shot?.('cable-niche');
    await until(d, ['left'], q => q.wet, 'leave the cable niche');
    await swim(d, [18.4, 47.2, .8, .3]);
    await swim(d, [11, 45.6], [13, 41], [15, 37], [19.4, 30]); await breathe(d, 19.8);
    await swim(d, [19.4, 30], [8, 28], [3, 25.2, .8]);
    await through(d, ['left'], 'l_guide_bell');
    await swim(d, [27.6, 42.5, .5, .8]);
    await through(d, ['right'], 'l_guide_current');
    // Return: the old upper way needs no Dash at all.
    await swim(d, [8, 28], [19.4, 30], [19.6, 29.4]); await breathe(d, 19.8);
    await swim(d, [19.4, 30], [8, 28], [9, 24], [9, 20], [9, 6]); await breathe(d, 12);
    await swim(d, [30.5, 6.4]); await breathe(d, 30);
    await swim(d, [31, 7.4], [40, 8.2], [48.5, 9], [50, 14.9], [60, 14.9], [63, 12], [67, 6]); await breathe(d, 66);
    await swim(d, [80, 8.4], [87.6, 8.5, .7]);
    await through(d, ['right'], 'l_guide_inlet');
  },
};

/** Cave hatch, lower flume, the locker from below, its thin wall, the Wreck and the ordinary way back. */
export const tunnelJourney: Journey = {
  room: 'l_tunnel',
  save: { room: 'l_cave', abilities: FIRST_DIVE, flags: { ...LAKE_OPEN, l_guide_done: 1 }, visited: ['l_guide_inlet', 'l_guide_bell'] },
  async run(d) {
    await caveToHatch(d);
    await until(d, ['down'], s => s.room === 'l_tunnel', 'the Cave hatch', 200);
    // Required way, bell by bell.
    await swim(d, [15.5, 11.7], [25.8, 13.1], [26.5, 16.4], [26.5, 25.35], [22, 25.35]); await breathe(d, 22);
    await swim(d, [22, 26.1], [27, 26.1], [27, 24.4], [47.5, 24.1], [53.7, 24.1]); await breathe(d, 53.7);
    // Optional flume between the two old sumps: rise into the dry niche in passing.
    await swim(d, [53.7, 25], [55.8, 29.8], [56, 30.9]);
    const start = await d.read();
    await ride(d, 30.9, q => q.x > 59.2, 'the flume carries a resting swimmer east');
    await until(d, ['up', 'left'], q => q.y < 29.4, 'catch the niche in passing', 40, 1);
    await climbOut(d, 'right', 61.2, 29);
    await until(d, ['right'], q => got(q, 'l_tunnel:flume'), 'flume niche', 60);
    await d.shot?.('flume-niche');
    await until(d, ['left'], q => q.wet, 'back into the flume', 60);
    await until(d, ['down'], q => q.y > 30.6, 'under the lip', 40);
    let s = await ride(d, 30.9, q => q.x > 67.5, 'the flume carries on east');
    must(s.x > start.x + 10, 'flume ride', s);
    await swim(d, [70.5, 27], [70.5, 13.4], [73.8, 9.4], [75.9, 8.7]); await breathe(d, 75.9);
    await d.shot?.('last-bell');
    // A stroke cannot enter the locker channel, a Dash can.
    await swim(d, [75.9, 8.9], [71.5, 9.1], [68.9, 8.1, .6, .25]);
    await d.hold(['left'], 45);
    s = await d.read();
    must(s.x > 66 && !got(s, 'l_tunnel:locker'), 'the jet holds a stroke', s);
    await d.shot?.('locker-jet');
    await dashAlong(d, 'left', 7.9, q => q.x < 62.8, 'two dashes through the channel');
    await climbOut(d, 'right', 62.7, 6);
    await until(d, ['right'], q => got(q, 'l_tunnel:locker'), 'locker purse', 90); await mend(d);
    await d.shot?.('locker');
    // The way out is the hollow wall into the neighbouring bell.
    await until(d, ['right', 'jump'], q => q.x > 71.4, 'through the hollow wall', 120);
    await stand(d, 7, 'last bell floor');
    // And the same wall works from the bell side.
    await walk(d, 72.2);
    await d.hold(['left', 'jump'], 26);
    await stand(d, 6, 'back in the locker from the dry side');
    await until(d, ['right', 'jump'], q => q.x > 71.4, 'to the bell again', 120);
    await until(d, ['right'], q => q.wet, 'mouth of the last bell', 90);
    await swim(d, [75.9, 9.1], [82, 8.8], [87.6, 8.6, .7]);
    await through(d, ['right'], 'l_wreck');
    await through(d, ['left'], 'l_tunnel');
    // Return by the old lane, without the flume or the locker.
    await swim(d, [82, 8.8], [75.9, 9]); await breathe(d, 75.9);
    await swim(d, [75.9, 9.1], [70.5, 9.6], [70.5, 20.7], [61.7, 20.8], [60.7, 22.9], [53.7, 23.3]); await breathe(d, 53.7);
    await swim(d, [53.7, 24.1], [27, 24.4], [27, 26.1], [22, 26.1]); await breathe(d, 22);
    await swim(d, [22, 26.1], [26.5, 25.35], [26.5, 16.4], [25.8, 13.1], [15.5, 11.7], [15, 2, .8]);
    await through(d, ['up'], 'l_cave');
  },
};

/** From the skiff through the pacified arena, the breathing lower run, the pump gallery and both far doors. */
export const deepJourney: Journey = {
  room: 'l_deep',
  save: { room: 'l_wreck', abilities: FIRST_DIVE, bosses: ['nahang'], visited: ['l_cave', 'l_tunnel', 'l_shallows'],
    flags: { ...LAKE_OPEN, l_guide_done: 1, 'boss:nahang': 1 } },
  async run(d) {
    await wreckToDeep(d);
    await swim(d, [13.5, 29.4], [26.5, 29.4]); await breathe(d, 26.5);
    await swim(d, [26.5, 29.7], [50.5, 29.7], [50.5, 23.9]); await breathe(d, 50.5);
    await swim(d, [50.5, 25.5], [63.6, 25], [63.6, 21.6], [63.4, 17.9], [72, 18], [72.6, 23.6], [78.5, 23.8]); await breathe(d, 78.8);
    await climbOut(d, 'right', 79.7, 22); await walk(d, 84.2, .5); await mend(d);
    await d.shot?.('engine-bell');
    await until(d, ['left'], q => q.wet, 'back into the mouth', 90);
    // West well, the breathing neck and the niche above it.
    await swim(d, [78.5, 24.4], [77.5, 26.5], [77.5, 31.6, .5]);
    let s = await d.read();
    for (let tries = 0; s.x < 87.3; tries++) {
      must(tries < 5, 'one favourable breath of the vent', s);
      s = await d.read();
      if (s.air < 330) { await swim(d, [77.5, 25.6], [78.5, 23.8]); await breathe(d, 78.8); }
      await swim(d, [77.5, 25.6], [77.6, 31.6, .5]);
      await favour(d, 82, 32, 1);
      await swim(d, [79.7, 31.8]);
      for (let n = 0; n < 60 && s.x < 87.3; n += 3) { await d.hold(s.y > 31.95 ? ['right', 'up'] : s.y < 31.7 ? ['right', 'down'] : ['right'], 3); s = await d.read(); }
    }
    await swim(d, [88, 29.4, .4, .3]);
    await seek(d, 'left', 29.3, q => got(q, 'l_deep:engine'), 'engine niche');
    await d.shot?.('engine-niche');
    await until(d, ['right'], q => q.wet, 'leave the engine niche');
    // Far neck: the jet stops a stroke, the Dash cuts through.
    await swim(d, [96.6, 30, .5, .25]);
    await d.hold(['right'], 60);
    s = await d.read();
    must(s.x < 101, 'the far jet holds a stroke', s);
    await d.shot?.('engine-far-jet');
    await swim(d, [96.6, 30, .6, .25]);
    await dashAlong(d, 'right', 30, q => q.x > 102.6, 'dash through the far neck');
    await swim(d, [105, 27], [108, 19], [108, 12], [112.4, 10.6]); await breathe(d, 112.4);
    await climbOut(d, 'left', 111.7, 9); await walk(d, 107, .6); await mend(d);
    await until(d, ['right'], q => q.wet, 'leave the gallery bell', 90);
    // Gallery to the pump, then the upper hatch into the Shallows and back.
    await swim(d, [112.8, 11.8], [122, 13.2], [130, 13.2], [140, 11.8], [145.8, 10.6]); await breathe(d, 145.8);
    await swim(d, [145.8, 11.8], [149, 14.6], [158, 14.6], [160.8, 12], [160.8, 10.4]);
    await climbOut(d, 'right', 162, 10); await mend(d);
    await walk(d, 172.2);
    await d.hold(['right', 'attack'], 2); await d.hold([], 40);
    s = await d.read();
    must(s.flags['l_hold_drained'] === 1, 'the old pump lever', s);
    await until(d, ['left'], q => q.wet, 'leave the pump room', 260);
    await breathe(d, 161);
    await swim(d, [161, 12], [158, 14.6], [149, 14.6], [145.8, 11.8]); await breathe(d, 145.8);
    await swim(d, [145.8, 11.8], [134, 10.5], [134.8, 3, .5]);
    await through(d, ['up'], 'l_shallows');
    await until(d, [], q => q.ground, 'the hatch plank in the Shallows', 120);
    await d.hold([], 12);
    await through(d, ['down'], 'l_deep', 200);
    // Home along the old upper gallery: no neck, no vent, no Dash.
    await swim(d, [134, 9], [136, 12], [145.8, 11.8]); await breathe(d, 145.8);
    await swim(d, [145.8, 11.8], [130, 13.2], [121, 13.2], [112.8, 11.8]); await breathe(d, 112.8);
    await until(d, ['right'], q => q.wet, 'leave the gallery bell', 160);
    await swim(d, [112.8, 11.8], [78.5, 11.8], [78.5, 10.4]); await breathe(d, 78.5);
    await swim(d, [78.5, 11.8], [64, 17.9], [63.6, 21.6], [63.6, 25], [50.5, 25.5], [50.5, 23.9]); await breathe(d, 50.5);
    await swim(d, [50.5, 29.7], [26.5, 29.7]); await breathe(d, 26.5);
    await swim(d, [26.5, 29.2], [7.5, 29.2], [2.5, 26.5, .8]);
    await through(d, ['left'], 'l_wreck');
  },
};

/** Cave → Grotto → Reeds from the west; the quay tunnel both ways through the real Shallows door. */
export const reedsJourney: Journey = {
  room: 'l_reeds',
  save: { room: 'l_cave', abilities: FIRST_DIVE, flags: LAKE_OPEN, visited: ['l_pier', 'l_ruinsub'] },
  async run(d) {
    await through(d, ['right'], 'l_ruinsub', 120);
    await grottoBridge(d);
    await through(d, ['right'], 'l_reeds', 420);
    await until(d, ['right'], s => s.wet, 'reed water', 120);
    await swim(d, [37.4, 31.5], [41, 33.2], [41, 26.4], [47, 26.4], [55, 25.8]); await breathe(d, 55);
    await swim(d, [62, 26.4], [69, 27], [69, 25.8]); await breathe(d, 69);
    await swim(d, [69, 27], [72, 29]);
    // Sunk pool: the bubbles now rise out of a real bell.
    await swim(d, [72.5, 34], [72, 38], [73, 44], [80.8, 44]); await breathe(d, 80.8);
    await d.shot?.('barge-bell');
    await climbOut(d, 'right', 82, 42);
    await until(d, ['right'], q => got(q, 'l_reeds:barge'), 'barge purse', 60); await mend(d);
    await until(d, ['left'], q => q.wet, 'mouth of the barge bell', 90); await breathe(d, 80.8);
    await swim(d, [80.8, 44], [73, 44], [71.5, 38], [71.5, 33], [71.5, 28.6], [74, 26.4]); await breathe(d, 74.5);
    await swim(d, [82, 26.2], [96, 26.6]);
    await until(d, ['up'], q => q.air === 600, 'surface under the reed platforms', 200);
    // Quay tunnel eastward: the jet holds a stroke, a lee niche breaks the run in two.
    await swim(d, [108, 28], [112.8, 29.7, .5, .25]);
    await d.hold(['right'], 60);
    const s = await d.read();
    must(s.x < 115.5, 'the quay jet holds a stroke', s);
    await d.shot?.('quay-jet');
    await dashAlong(d, 'right', 29.8, q => q.x > 118.3, 'first half of the quay tunnel');
    await until(d, ['up', 'right'], q => q.y < 28.2, 'into the lee niche', 60);
    await until(d, ['left', 'up'], q => got(q, 'l_reeds:quay'), 'quay niche', 160);
    await d.shot?.('quay-niche');
    await until(d, ['right'], q => q.wet, 'leave the quay niche');
    await swim(d, [119.5, 27.6], [119.8, 29.6, .6, .3]);
    await dashAlong(d, 'right', 29.8, q => q.x > 128.6, 'second half of the quay tunnel');
    await swim(d, [135.6, 28.4]);
    await climbOut(d, 'right', 136.2, 28);
    await through(d, ['right'], 'l_shallows', 260);
    // From the other side the same tunnel is one free ride home.
    await through(d, ['left'], 'l_reeds');
    await until(d, ['left'], q => q.wet, 'quay pit', 200);
    await until(d, ['up'], q => q.air === 600, 'breath in the pit', 120);
    await swim(d, [130, 29.8], [127.2, 29.8]);
    await ride(d, 29.8, q => q.x < 113.5, 'the quay jet carries a resting swimmer west', 260);
    await swim(d, [109, 28.4], [100, 28.4], [100, 26.2]);
    await until(d, ['up'], q => q.air === 600, 'open reed water again', 200);
  },
};

export const kitchenJourney: Journey = {
  room: 'l_home_kitchen',
  save: { room: 'l_guide_bell', abilities: FIRST_DIVE, flags: { ...LAKE_OPEN, l_guide_done: 1, 'q:flooded_home': 1 }, visited: ['l_cave', 'l_guide_inlet', 'l_guide_current'] },
  async run(d) {
    await until(d, ['left'], s => s.x < 37.55, 'bell deck');
    await d.hold(['left', 'jump'], 16);
    await until(d, ['left'], s => s.x < 32.25, 'off the bell deck');
    await swim(d, [13.65, 11.75], [13.65, 23.85], [5.8, 23.85]); await breathe(d, 5.8);
    await swim(d, [5.8, 25.25]);
    await through(d, ['left'], 'l_home_kitchen');
    await swim(d, [81.75, 9.72]); await breathe(d, 81.75);
    // The pantry shaft, with one breath under its beam.
    await swim(d, [81.75, 12.9], [72.5, 13], [69, 15], [68.5, 17], [67, 20.4], [72.8, 20.6]); await breathe(d, 72.8);
    await d.shot?.('beam-breath');
    await swim(d, [72.8, 20.8], [66.4, 21.5], [66.4, 24.4], [62.4, 25], [62.4, 29.3]);
    await favour(d, 67, 29.5, 1);
    await swim(d, [72.5, 29.4, .5, .5]); await breathe(d, 72.5);
    await climbOut(d, 'right', 73.6, 27);
    await d.shot?.('pantry');
    await until(d, ['right'], q => got(q, 'l_home_kitchen:pantry'), 'pantry niche', 120);
    // Home by the same doorway: the vent only delays a stroke.
    await until(d, ['left'], q => q.wet, 'back over the pantry mouth', 160);
    await breathe(d, 72.5);
    await swim(d, [72.5, 29.4]);
    await favour(d, 67, 29.5, -1);
    await swim(d, [62.4, 29.2], [62.4, 28.4], [62.4, 25], [66.4, 24.4], [66.4, 21.5], [72.8, 20.6]); await breathe(d, 72.8);
    await swim(d, [72.8, 20.8], [67, 20.4], [62.5, 16], [62.5, 12], [47.75, 10.35]); const s = await breathe(d, 47.75);
    must(s.hp > 0, 'middle kitchen bell', s);
    await swim(d, [47.75, 10.35], [71.25, 10.35], [72.15, 12.9], [81.75, 12.9]); await breathe(d, 81.75);
    await swim(d, [81.75, 9.7], [87.3, 9.65, .7]);
    await through(d, ['right'], 'l_guide_bell');
  },
};

const WEST_DONE = { ...LAKE_OPEN, l_guide_done: 1, l_hold_drained: 1, l_boat_log: 1, 'boss:nahang': 1, 'boss:bronze': 1, 'boss:dark': 1,
  'sogd_public:open': 1, fann_echo_addressed: 1, 'design:lift': 1, 'design:west': 1 };

/** Floats, rungs, the quiet deck, the hold under its grates, and the real door to the Upper Pier. */
export const threadsJourney: Journey = {
  room: 'l_threads',
  save: { room: 'l_threads', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double'], flags: WEST_DONE, bosses: ['nahang', 'bronze', 'dark'],
    visited: ['l_cave', 'r_sogd_names', 'l_weight', 'l_rock', 'l_spur'] },
  async run(d) {
    await walk(d, 21);
    await d.hold(['right', 'jump'], 25); await stand(d, 10, 'first float');
    for (const [from, to, feet] of [[28.1, 36, 10], [42, 51, 11], [54.1, 60, 10], [63.1, 70, 10], [74.1, 82, 10], [84.1, 93, 11]] as const) {
      await walk(d, from);
      await d.hold(['right'], 5); await d.hold(['right', 'jump'], 34); await d.hold([], 16);
      await walk(d, to, .4); await stand(d, feet, 'float or mooring');
    }
    await walk(d, 108.4);
    for (const feet of [13, 16, 19, 22, 25, 28]) {
      if ((await d.read()).feet >= feet) continue;
      await d.hold(['down', 'jump'], 2); await stand(d, feet, 'rung');
    }
    // The dry line is still an ordinary walk: no grate gives way by itself.
    const before = await d.read();
    await walk(d, 176.4);
    let s = await stand(d, 28, 'far end of the quiet deck');
    must(s.coins === before.coins && s.hp === before.hp, 'the quiet deck stays quiet', s);
    await through(d, ['right'], 'l_crown');
    await through(d, ['left'], 'l_threads');
    // Back from the pier side: down through the last grate, against the far jet.
    await walk(d, 162);
    await dropGrate(d, 158.7);
    await until(d, ['right'], q => got(q, 'l_threads:hold') || q.x > 169.4, 'to the far wall of the hold', 260);
    await until(d, ['right', 'down'], q => got(q, 'l_threads:hold'), 'net niche', 160);
    await d.shot?.('net-niche');
    // The far jet runs home, the middle bulkhead waits for its vent.
    await until(d, ['left'], q => q.wet, 'leave the net niche', 120);
    await swim(d, [165, 31], [153, 32, .6, .3]); 
    await ride(d, 32, q => q.x < 145.4, 'the far jet carries a resting swimmer west');
    await d.shot?.('hold-middle');
    await swim(d, [135, 31.4, .5]);
    await favour(d, 131, 32, -1);
    await swim(d, [126, 31.6]);
    await grateUp(d, 120.5);
    // And from the shore side the same jet needs a Dash.
    await dropGrate(d, 120.5);
    await swim(d, [127, 32, .5, .25]);
    await favour(d, 131, 32, 1);
    await swim(d, [135, 31.6]);
    await swim(d, [144.8, 32, .5, .25]);
    await d.hold(['right'], 60);
    s = await d.read();
    must(s.x < 150, 'the far jet holds a stroke', s);
    await dashAlong(d, 'right', 32, q => q.x > 154.2, 'dash below the far bulkhead');
    await grateUp(d, 158.7);
    await walk(d, 108.5);
    await stand(d, 28, 'rungs again');
  },
};

const WEST_STAIR: readonly Tread[] = [[45, 8.6, 'right'], [42, 14.6, 'right'], [39, 19, 'left'], [36, 11.8, 'left'], [33, 8.6, 'right'], [30, 14.8, 'right'],
  [27, 22.8, 'right'], [28, 27, 'right'], [29, 37.6, 'right'], [27, 41, 'right'], [25, 47.8, 'right']];
const EAST_STAIR: readonly Tread[] = [[45, 86.5, 'left', 0], [42, 83.6, 'left'], [39, 82, 'right'], [36, 83.6, 'left'], [33, 82, 'right'], [30, 83.6, 'left']];

/** Both doors of the rock shore on the survey line above the crab and the pits. */
export const cliffsJourney: Journey = {
  room: 'l_cliffs',
  save: { room: 'l_village', abilities: ['dash', 'pogo'], flags: LAKE_OPEN, visited: ['l_aqueduct', 'l_shallows', 'l_shore', 'l_cliffs'] },
  async run(d) {
    await villageToCliffs(d);
    // West stair, survey shelf, hollow cut, travelling cradle, east stair.
    await climb(d, WEST_STAIR, 23);
    await d.shot?.('survey-cut');
    await cradle(d, 'right');
    await d.shot?.('survey-east');
    for (const [dir, x, feet] of [['right', 84.5, 30], ['left', 81, 33], ['right', 84.5, 36], ['left', 81, 39], ['right', 84.5, 42]] as const) await stepDown(d, dir, x, feet);
    await until(d, ['right'], s => s.room === 'l_shore', 'east door', 200);
    await d.hold([], 12);
    await through(d, ['left'], 'l_cliffs');
    // The same line from the other door.
    await climb(d, EAST_STAIR, 27);
    await cradle(d, 'left');
    for (const [dir, x, feet] of [['left', 47, 25], ['left', 40, 27], ['left', 36, 29]] as const) await stepDown(d, dir, x, feet);
    await climb(d, [[29, 31, 'left'], [28, 25.8, 'left']], 27);
    await until(d, ['left'], s => s.room === 'l_village', 'down the west stair and home', 700);
  },
};

export const LAKE_JOURNEYS: Journey[] = [currentJourney, tunnelJourney, deepJourney, reedsJourney, kitchenJourney, threadsJourney, cliffsJourney];

async function dropGrate(d: LakeDriver, x: number): Promise<void> {
  await walk(d, x);
  for (let i = 0; i < 4; i++) {
    const s = await d.read();
    if (s.wet) return;
    await d.hold(['down', 'jump'], 2); await d.hold([], 26);
  }
  await until(d, ['left'], s => s.wet, 'off the float', 120);
}
/** Climb the float under a grate and jump up through the boards. */
async function grateUp(d: LakeDriver, x: number): Promise<void> {
  for (let i = 0; i < 6; i++) {
    let s = await d.read();
    if (s.ground && s.feet === 28) return;
    if (s.wet) { await swim(d, [x, 31.6, .5, .5]); await until(d, ['up'], q => q.y < 30.9, 'under the float', 60); }
    await d.hold(['jump'], 26); await d.hold([], 14);
    s = await d.read();
    if (s.ground && s.feet === 28) return;
  }
  must(false, 'up through the grate', await d.read());
}
type Tread = readonly [stand: number, from: number, dir: 'left' | 'right', run?: number];
/** Climb a ledge line. A slip or a bat resumes from whichever tread caught the courier. */
async function climb(d: LakeDriver, treads: readonly Tread[], goal: number): Promise<void> {
  let blows = 0;
  for (let i = 0; i < 90; i++) {
    await until(d, [], s => s.ground, 'land on a tread', 160);
    const s = await d.read();
    if (Math.abs(s.feet - goal) < .05) return;
    if (blows < 14 && s.foe && Math.abs(s.foe.dx) < 2.4 && Math.abs(s.foe.dy) < 1.6) {
      blows++;
      await d.hold([s.foe.dx > 0 ? 'right' : 'left'], 1); await d.hold(['attack'], 2); await d.hold([], 8);
      continue;
    }
    const tread = treads.filter(t => Math.abs(t[0] - s.feet) < .05).sort((p, q) => Math.abs(p[1] - s.x) - Math.abs(q[1] - s.x))[0];
    must(!!tread, `an unknown ledge on the way to ${goal}`, s);
    const [, from, dir, run = 2] = tread!;
    // Short, correctable approach: a bat may push the courier off at any moment.
    const dx = from - s.x;
    if (Math.abs(dx) > .35) { await d.hold([dx > 0 ? 'right' : 'left'], Math.max(3, Math.min(24, Math.floor((Math.abs(dx) - .2) * 6.5)))); await d.hold([], 5); continue; }
    if (run) await d.hold([dir], run);
    await d.hold([dir, 'jump'], 25); await d.hold([], 10);
  }
  must(false, `climb to ${goal}`, await d.read());
}
async function stepDown(d: LakeDriver, dir: 'left' | 'right', x: number, feet: number): Promise<void> {
  await until(d, [dir], s => dir === 'left' ? s.x < x : s.x > x, `towards ${x}`, 200);
  await stand(d, feet, 'one step down');
}
async function cradle(d: LakeDriver, dir: 'left' | 'right'): Promise<void> {
  const deck = (s: LakeState): number => s.cradle?.x ?? -99;
  for (let i = 0; i < 5; i++) {
    // Wait for the cradle to come close, hop on, ride, step off. A miss lands on the dry vault below.
    if (dir === 'right') {
      await walk(d, 58.3);
      await until(d, [], s => deck(s) > 63, 'cradle leaves', 300); await until(d, [], s => deck(s) < 61.6, 'cradle returns', 300);
      await d.hold(['right', 'jump'], 15); await d.hold(['right'], 8); await d.hold([], 10);
    } else {
      await walk(d, 75.6);
      await until(d, [], s => deck(s) < 67, 'cradle leaves', 300); await until(d, [], s => deck(s) > 69.3, 'cradle returns', 300);
      await d.hold(['jump'], 8); await d.hold(['left', 'jump'], 20); await d.hold([], 14);
    }
    let s = await until(d, [], q => q.ground, 'land after the hop', 160);
    if (Math.abs(s.feet - 24) < .1) {
      // Shift to the leading edge first; the deck keeps carrying a standing courier.
      for (let n = 0; n < 20 && (dir === 'right' ? deck(s) + 4 - s.x : s.x - deck(s)) > .8; n++) { await d.hold([dir], 2); await d.hold([], 3); s = await d.read(); }
      await until(d, [], q => dir === 'right' ? deck(q) > 69.4 : deck(q) < 61.6, 'ride the cradle', 260);
      if (dir === 'right') { await until(d, ['right'], q => q.x > 75.4, 'step off east', 90); await stand(d, 27, 'east stair head'); }
      else { await d.hold(['left', 'jump'], 18); await d.hold(['left'], 14); await stand(d, 23, 'survey cut'); }
      return;
    }
    must(i < 4, 'board the cradle', s);
    // Recover from the vault without going back to the floor.
    if (s.feet === 29) { await climb(d, [[29, 64.6, 'right']], 26); await climb(d, [[26, 68, 'left', 0]], 24); }
    must(s.feet < 45, 'the vault should have caught the courier', s);
  }
}
async function villageToCliffs(d: LakeDriver): Promise<void> {
  await leap(d, 'right', 18.4, 11, { run: 16, hold: 30, dashAt: 28, coast: 22 });
  await leap(d, 'right', 46.4, 11, { run: 16, hold: 30, dashAt: 28, coast: 22 });
  await through(d, ['right'], 'l_cliffs', 420);
}
async function caveToHatch(d: LakeDriver): Promise<void> {
  // Dry shelf of the Cave: two ankle-deep basins are waded and climbed out of.
  for (const [edge, lip] of [[62, 56.4], [47, 41.4]] as const) {
    await until(d, ['left'], s => s.x < edge && s.ground && s.feet > 13.5, 'wade the Cave basin', 400);
    await walk(d, lip, .4);
    await d.hold(['left', 'jump'], 26);
    await stand(d, 11, 'far lip of the Cave basin');
  }
  await until(d, ['left'], s => s.x < 20, 'Cave stair', 400);
  for (let i = 0; i < 40; i++) {
    const s = await d.read();
    if (s.wet || s.room !== 'l_cave') return;
    // Hold Down on each plank, then drift to the side of the next one.
    await d.hold(['down'], 18); await d.hold([s.x < 15 ? 'right' : 'left'], 16); await d.hold([], 10);
  }
}
async function wreckToDeep(d: LakeDriver): Promise<void> {
  await walk(d, 17.5, .65);
  await swim(d, [17.5, 28.55], [41.5, 28.55], [41.5, 25.4]); await breathe(d, 41.5);
  await swim(d, [41.5, 28.55], [64, 28.55], [77.5, 26.55], [79.5, 25.55]); await breathe(d, 79.5);
  await swim(d, [79.5, 25.6], [86.5, 26.5]);
  await through(d, ['right'], 'l_deep');
}
async function grottoBridge(d: LakeDriver): Promise<void> {
  await leap(d, 'right', 33, 28, { run: 14, hold: 26, dashAt: 28 });
  await leap(d, 'right', 44.2, 28, { run: 12, hold: 26, dashAt: 28 });
}
