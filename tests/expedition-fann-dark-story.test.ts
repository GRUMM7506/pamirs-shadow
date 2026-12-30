import { afterEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { newSave } from '../src/game/save';
import type { Play } from '../src/game/play';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { NAMES_ROOM } from '../src/world/bronze-route';
import { fannDark } from '../src/world/expedition-fann-dark';
import {
  DARK_ARENA as A, DARK_SHOT_BOUNDS, FANN_DARK_ROOM as DARK, darkArenaX, darkCheckpoint, darkWake, darkWon,
} from '../src/world/fann-dark';
import { FANN_ECHO_FLAG as PROOF } from '../src/world/fann-echo';
import { FANN_ROOTS_ROOM as ROOTS } from '../src/world/fann-roots';
import { hasFannPassage } from '../src/world/fann-well';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

vi.mock('../src/ui/dialog', () => ({ DialogModal: class {} }));
vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn() }));
// Every room-stage boolean before darkBuilt; vary darkBuilt explicitly below.
const throughWell = [true, true, true, true, true, true, true, true, true, true, true, true, true,
  true, true, true, true, true, true, true, true, true, true, true, true, true] as const;
afterEach(() => { setLang('ru'); vi.unstubAllEnvs(); vi.resetModules(); });

test('only grounded authentic Echo proof wakes Dark, after the refuge and inside real shutters', () => {
  const middle = (A.wakeLeft + A.wakeRight) * TILE / 2;
  const feet = { cx: middle, bottom: A.floor * TILE, onGround: true };
  for (const proof of [undefined, 0, -1]) {
    expect(darkWake(feet, { ...(proof === undefined ? {} : { [PROOF]: proof }), 'boss:dark': 1, k_fann_drain_latch: 1 })).toBe(false);
  }
  const answer = { [PROOF]: 1 };
  expect(darkWake({ ...feet, onGround: false }, answer)).toBe(false);
  expect(darkWake({ ...feet, bottom: feet.bottom + 2 }, answer)).toBe(false);
  expect(darkWake({ ...feet, bottom: feet.bottom - 2 }, answer)).toBe(false);
  for (const cx of [A.wakeLeft * TILE - .25, A.wakeRight * TILE + .25]) {
    expect(darkWake({ ...feet, cx }, answer)).toBe(false);
  }
  for (const cx of [A.wakeLeft * TILE, middle, A.wakeRight * TILE]) {
    expect(darkWake({ ...feet, cx }, answer)).toBe(true);
  }

  const [left, right] = DARK_SHOT_BOUNDS;
  expect([left, right]).toEqual([(A.shutterLeft + 1) * TILE, A.shutterRight * TILE]);
  expect(darkArenaX(middle, 26)).toBe(middle);
  expect(darkArenaX(-100, 26) - 13).toBeGreaterThan(left);
  expect(darkArenaX(99999, 26) + 13).toBeLessThan(right);
});

test('checkpoint fallbacks and legacy victories never forge Echo proof or change the win list', () => {
  const s = newSave();
  s.visited.push(DARK, ROOTS);
  s.flags['boss:dark'] = -1;
  s.flags[PROOF] = 0;
  s.flags.k_fann_drain_latch = 1;
  const target = () => darkCheckpoint(s.flags, s.bosses);
  expect(darkWon(s.flags, s.bosses)).toBe(false);
  expect(target()).toBe(NAMES_ROOM);
  s.flags[SOGD_PUBLIC] = 1;
  expect(target()).toBe(ROOTS);
  expect(hasFannPassage(s.flags, s.bosses)).toBe(false);
  s.bosses.push('dark');
  expect(target()).toBe(DARK);
  expect(hasFannPassage(s.flags, s.bosses)).toBe(true);
  expect(s.flags[PROOF]).toBe(0);
  expect(s.flags['boss:dark']).toBe(-1);
  expect(s.bosses).toEqual(['dark']);
  s.bosses = [];
  s.flags['boss:dark'] = 1;
  expect(target()).toBe(DARK);
  delete s.flags['boss:dark'];
  s.flags[PROOF] = 1;
  expect(target()).toBe(DARK);
  expect(darkWon(s.flags, s.bosses)).toBe(false);
});

test('native Dark respawn honors a list-only win inside the authored arena without copying flags', async () => {
  vi.stubEnv('PAMIR_WORLD', 'expedition');
  vi.resetModules();
  const { spawnBoss } = await import('../src/game/entities/bosses');
  const s = newSave();
  const p = { def: fannDark, save: s } as unknown as Play;
  s.bosses = ['dark'];
  expect(spawnBoss(p, 'dark', 40, 10)).toBeNull();
  expect(s.flags[PROOF]).toBeUndefined();
  expect(s.flags['boss:dark']).toBeUndefined();
  s.bosses = [];
  s.flags['boss:dark'] = 1;
  expect(spawnBoss(p, 'dark', 40, 10)).toBeNull();
  s.flags['boss:dark'] = -1;
  expect(spawnBoss(p, 'dark', 40, 10)?.touchDamage).toBe(0);
});

test('both outbound and reflected Dark projectiles stop at the real jambs, unbounded shots retain their behavior', async () => {
  const { BossShot } = await import('../src/game/entities/bosses');
  const burst = vi.fn();
  const p = { map: { at: () => T.EMPTY, solidRect: () => false }, parts: { burst }, ents: [] } as unknown as Play;
  const [left, right] = DARK_SHOT_BOUNDS;
  const escaped = [
    new BossShot(left + 5, 100, -4, 0, '#fff'),
    new BossShot(right - 5, 100, 4, 0, '#fff'),
  ];
  escaped[1]!.friendly = true;
  for (const shot of escaped) {
    shot.horizontalBounds = DARK_SHOT_BOUNDS;
    shot.update(p);
    expect(shot.dead).toBe(true);
  }
  expect(burst).toHaveBeenCalledTimes(2);

  const stillInside = new BossShot(left + 5, 100, 4, 0, '#fff');
  stillInside.horizontalBounds = DARK_SHOT_BOUNDS;
  stillInside.update(p);
  expect(stillInside.dead).toBe(false);

  const unrestricted = new BossShot(right - 5, 100, 4, 0, '#fff');
  unrestricted.update(p);
  expect(unrestricted.dead).toBe(false);
});

test.each(['ru', 'tg', 'en'] as const)('journal shows the earned encounter and the dry return (%s)', lang => {
  setLang(lang);
  const s = newSave();
  const goal = (id: string, darkBuilt = true) => expeditionThresholdGoal(s, id, ...throughWell, darkBuilt);
  expect(goal(ROOTS)?.room).toBe(NAMES_ROOM);
  s.flags[SOGD_PUBLIC] = 1;
  s.saveId = ROOTS;
  s.abilities.push('double');
  expect(goal(ROOTS)?.room).not.toBe(DARK);
  s.flags[PROOF] = 1;
  expect(goal(ROOTS, false)?.room).not.toBe(DARK);
  expect(goal(ROOTS)?.room).toBe(DARK);
  expect(goal(DARK)?.room).toBe(DARK);
  expect(wrapText(goal(DARK)!.text, 200).length).toBeLessThanOrEqual(6);
  delete s.flags.fann_echo_addressed;
  s.bosses.push('dark');
  expect(goal(DARK)?.room).toBe(ROOTS);
  expect(goal(ROOTS)?.room).toBe(ROOTS);
  expect(s.flags[PROOF]).toBeUndefined();
});
