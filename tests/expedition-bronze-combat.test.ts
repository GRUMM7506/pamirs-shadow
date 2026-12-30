import { beforeEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Tilemap, T } from '../src/engine/tilemap';
import { Beam, Bronze, spawnBoss } from '../src/game/entities/bosses';
import type { Play } from '../src/game/play';
import { BRONZE_ARENA as A } from '../src/world/expedition-bronze-arena';

vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn() }));
const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => ({
  get expedition() { return mode.expedition; },
  get atlas() { return mode.atlas; },
}));

function arena() {
  const map = new Tilemap(240, 34);
  for (let x = 0; x < 240; x++) map.set(x, 12, T.SOLID);
  const player = { cx: A.wakeLeft, cy: A.floor - 11, bottom: A.floor, onGround: true, facing: 1 };
  const save = { coins: 9, flags: {} as Record<string, number>, bosses: [] as string[], ngPlus: 0 };
  const p = { def: { id: 'r_boss', w: 8, h: 2, zone: 'ruins' }, player, time: 0, map, save,
    ents: [] as Beam[], input: { down: () => held }, has: () => owns,
  } as unknown as Play;
  let held = true, owns = true;
  return { p, player, map, save, boss: new Bronze(p, 30, 11),
    setHeld: (v: boolean) => { held = v; }, setOwns: (v: boolean) => { owns = v; },
  };
}
beforeEach(() => { mode.expedition = true; mode.atlas = false; });

test('only grounded, charog-owning players cross the wake mark; quiet approach does not hurt', () => {
  const { boss, p, player, setOwns } = arena();
  expect(boss.touchDamage).toBe(0);
  expect(boss.shouldWake(p)).toBe(true);
  player.cx = A.wakeLeft - 1;
  expect(boss.shouldWake(p)).toBe(false);
  player.cx = A.wakeRight + 1;
  expect(boss.shouldWake(p)).toBe(false);
  player.cx = A.wakeRight;
  player.onGround = false;
  expect(boss.shouldWake(p)).toBe(false);
  player.onGround = true;
  player.bottom = A.floor - TILE;
  expect(boss.shouldWake(p)).toBe(false);
  player.bottom = A.floor;
  setOwns(false);
  expect(boss.shouldWake(p)).toBe(false);
  setOwns(true);
  expect(boss.shouldWake(p)).toBe(true);
});

test('real held charog requires a clear path to the heart and opens its usual damage window', () => {
  const { boss, p, player, map, setHeld, setOwns } = arena();
  player.cx = 24 * TILE;
  const lightFor = (ticks: number) => { for (let i = 0; i < ticks; i++) { p.time++; boss.onLit(p); } };
  lightFor(14);
  expect(boss.litT).toBe(0);
  boss.awake = true;
  boss.introT = 1;
  lightFor(14);
  expect(boss.litT).toBe(0);
  boss.introT = 0;
  setHeld(false);
  lightFor(14);
  expect(boss.litT).toBe(0);
  setHeld(true);
  setOwns(false);
  lightFor(14);
  expect(boss.litT).toBe(0);
  setOwns(true);
  for (let y = 6; y < 12; y++) map.set(27, y, T.SOLID);
  lightFor(14);
  expect(boss.litT).toBe(0);
  for (let y = 6; y < 12; y++) map.set(27, y, T.EMPTY);
  const shutter = { x: 27 * TILE, y: 6 * TILE, w: TILE, h: 6 * TILE, active: true, oneWay: false, dx: 0, dy: 0 };
  map.solids.push(shutter);
  lightFor(14);
  expect(boss.litT).toBe(0);
  shutter.active = false;
  lightFor(7);
  expect(boss.shielded(-1, 'melee')).toBe(true);
  expect(boss.shielded(-1, 'light')).toBe(false); // native reflected shots
  lightFor(1);
  expect(boss.litT).toBe(90);
  expect(boss.shielded(-1, 'melee')).toBe(false);
});

test('gaze actual low and high beams stay inside the authored bay, not the huge room', () => {
  const { p, boss } = arena();
  boss.phase = 2;
  boss.state = 4;
  for (const tick of [30, 44]) {
    boss.stateT = tick;
    boss.fight(p);
  }
  expect(p.ents.map(b => [b.x, b.x + b.w, b.y, (b as Beam).tell])).toEqual([
    [A.left, A.right, A.floor - 13, 38],
    [A.left, A.right, A.floor - 52, 82],
  ]);
});

test('old list-only Expedition win never respawns the guardian', () => {
  const { p, save } = arena();
  save.bosses.push('bronze');
  expect(spawnBoss(p, 'bronze', 30, 11)).toBeNull();
  expect(save.coins).toBe(9);
});

test.each(['classic', 'atlas', 'rush', 'legacy shape'])('preserves the legacy Guardian in %s', kind => {
  if (kind === 'classic') mode.expedition = false;
  if (kind === 'atlas') mode.atlas = true;
  const { p, player, setHeld, setOwns } = arena();
  if (kind === 'rush') Object.assign(p, { rush: {} });
  if (kind === 'legacy shape') p.def.w = 2;
  const boss = new Bronze(p, 30, 11);
  player.cx = 64;
  setHeld(false);
  setOwns(false);
  expect(boss.shouldWake(p)).toBe(true);
  expect(boss.touchDamage).toBe(1);
  boss.onLit(p);
  expect(boss.litT).toBe(90);
  boss.state = 4;
  boss.stateT = 30;
  boss.fight(p);
  expect(p.ents.map(b => [b.x, b.x + b.w])).toEqual([[16, p.map.pw - 16]]);
});

test('the Expedition victory saves its 40 coins, defeat and reopen together, once', () => {
  const { p, save, boss } = arena();
  Object.assign(save, { lightMax: 3 });
  const committed: unknown[] = [];
  Object.assign(p, {
    hitsTaken: 3, bossActive: boss, lockedDoors: true, zone: { music: null },
    parts: { burst: () => {} }, ring: () => {}, heal: () => {}, shake: () => {},
    autosave: () => committed.push([save.coins, save.flags['boss:bronze'], [...save.bosses], p.lockedDoors, p.bossActive]),
  });
  boss.finish(p);
  boss.finish(p);
  expect(committed).toEqual([[49, 1, ['bronze'], false, null]]);
  expect(p.ents).toEqual([]);
});
