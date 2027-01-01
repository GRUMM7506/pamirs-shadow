import { describe, expect, it, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Enemy } from '../src/game/entities/enemies';
import { ELITE_KINDS } from '../src/game/entities/elites';
import { Shot } from '../src/game/entities/items';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave, type SaveData } from '../src/game/save';
import { DANGER } from '../src/world/expedition-danger';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn(), checkAchievements: vi.fn() }));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink),
    set: () => true,
    apply: () => sink,
    construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
  (globalThis as { document?: unknown }).document ??= sink;
  (globalThis as { ImageData?: unknown }).ImageData ??= class {
    readonly data: Uint8ClampedArray;
    constructor(readonly width: number, readonly height: number) {
      this.data = new Uint8ClampedArray(width * height * 4);
    }
  };
});

type Tactic = (foe: Enemy, pl: Play['player'], swing: number, t: number, p: Play) => Action[];
const toward = (foe: Enemy, pl: Play['player']): [Action, Action] => (foe.cx > pl.cx ? ['right', 'left'] : ['left', 'right']);

/** Напор: подойти, бить в упор, отступать после удара. */
const press: Tactic = (foe, pl, swing) => {
  const near = Math.abs(foe.cx - pl.cx), [to, away] = toward(foe, pl), keys: Action[] = [];
  if (near < 34 && swing === 0) keys.push(to, 'attack');
  else if (near < 22 || (foe.windup > 0 && near < 60)) keys.push(away);
  else if (near > 30) keys.push(to);
  if (foe.windup > 0 && foe.windup < 8 && near < 70) keys.push('jump');
  return keys;
};
/** Выждать рывок, перепрыгнуть его и ударить в спину, пока враг открыт. */
const counter: Tactic = (foe, pl, swing) => {
  const near = Math.abs(foe.cx - pl.cx), [to, away] = toward(foe, pl), keys: Action[] = [];
  const facingMe = Math.sign(pl.cx - foe.cx) === foe.facing, state = (foe as unknown as { state: number }).state;
  if (state === 1 || state === 2) {
    if (!facingMe && near < 34) keys.push(to, ...(swing === 0 ? (['attack'] as const) : []));
    else if (state === 2 && near < 62) keys.push(to, 'jump');
    else if (!facingMe) keys.push(to);
    else if (near < 48) keys.push(away);
  } else if (state === 3 && near < 34 && swing === 0) keys.push(to, 'attack');
  else if (state === 3 && near > 28) keys.push(to);
  else if (near < 52) keys.push(away);
  else if (near > 74) keys.push(to);
  return keys;
};
/** Встретить рывок ударом: на разбеге щит опущен. */
const meet: Tactic = (foe, pl, swing) => {
  const near = Math.abs(foe.cx - pl.cx), [to, away] = toward(foe, pl), state = (foe as unknown as { state: number }).state;
  if (state === 2) return near < 62 && swing === 0 ? [to, 'attack'] : near < 34 ? ['jump', to] : [];
  return near < 66 ? [away] : near > 84 ? [to] : pl.facing === (to === 'right' ? 1 : -1) ? [] : [to];
};
/** Полубосс: уходить от замаха и снарядов, бить в передышку. */
const duel: Tactic = (foe, pl, swing, _t, p) => {
  const near = Math.abs(foe.cx - pl.cx), [to, away] = toward(foe, pl), state = (foe as unknown as { state: number }).state, keys: Action[] = [];
  const reach = foe.w / 2 + 16;
  // снаряд летит в героя — перепрыгнуть
  if (p.ents.some((e) => e instanceof Shot && !e.friendly && Math.abs(e.cx - pl.cx) < 34 && Math.sign(pl.cx - e.cx) === Math.sign(e.vx) && Math.abs(e.cy - pl.cy) < 26)) keys.push('jump');
  // туша несётся на героя — перепрыгнуть её
  if (state === 2 && near < reach + 34 && Math.abs(foe.vx) > 1.5 && Math.sign(pl.cx - foe.cx) === Math.sign(foe.vx)) return [...keys, to, 'jump'];
  if (state === 3) return near < reach && swing === 0 ? [...keys, to, 'attack'] : near > reach - 4 ? [...keys, to] : keys;
  if (state === 2) return near < reach + 40 ? [...keys, away] : keys;
  // замах: отойти на безопасное
  if (near < reach + 46) keys.push(away);
  else if (near > reach + 90) keys.push(to);
  return keys;
};
/** То же, но с ударом-другим между приёмами. */
const greedy: Tactic = (foe, pl, swing, t, p) => {
  const near = Math.abs(foe.cx - pl.cx), [to] = toward(foe, pl), f = foe as unknown as { state: number; stateT: number };
  if (f.state === 0 && f.stateT < 22 && near < foe.w / 2 + 40) return near < foe.w / 2 + 16 && swing === 0 ? [to, 'attack'] : near > foe.w / 2 + 12 ? [to] : [];
  return duel(foe, pl, swing, t, p);
};
/** Держаться вплотную и бить, не отступая: для тех, кто опасен издали. */
const crowd: Tactic = (foe, pl, swing) => {
  const near = Math.abs(foe.cx - pl.cx), [to, away] = toward(foe, pl), keys: Action[] = [];
  if (near < 36 && swing === 0) keys.push(to, 'attack');
  else if (near < 26) keys.push(away);
  else if (near > 32) keys.push(to);
  if (foe.windup > 0 && foe.windup < 5) keys.push('jump');
  return keys;
};

/** Бой со стартовым набором: ни рывка, ни света, ни лечения. */
function fight(room: string, kind: string, x: number, y: number, difficulty: SaveData['difficulty'], tactic: Tactic, side: number): { dead: boolean; hp: number; t: number; trace: string } {
  const input = new Input(), save = newSave();
  save.difficulty = difficulty;
  const game = { input, settings: { shake: false, vibrate: false, lang: 'ru' }, fadeTo: vi.fn(), setScene: vi.fn() } as unknown as Game;
  const p = new Play(game, save, -1);
  Object.assign(p, { weather: () => {}, prepareSeamCamera: () => {}, autosave: vi.fn(), hintOnce: () => {} });
  vi.spyOn(p.heroView, 'update').mockImplementation(() => {});
  p.loadRoom(room, { x: (x + side) * TILE, y: y * TILE });
  const near = (e: { cx: number; y: number; h: number }): number => Math.abs(e.cx - (x + 0.5) * TILE) + Math.abs(e.y + e.h - (y + 1) * TILE);
  const foe = p.ents.filter((e) => e.enemy).sort((a, b) => near(a) - near(b))[0] as Enemy | undefined;
  if (!foe || near(foe) > TILE * 2) throw new Error(`${room}: ${kind} ${x},${y} не появился`);
  const pl = p.player;
  Object.assign(pl.body, { x: (x + side) * TILE, y: (y + 1) * TILE - pl.body.h, vx: 0, vy: 0 });
  let t = 0, swing = 0;
  const trace: string[] = [];
  for (; t < 60 * (ELITE_KINDS.includes(kind) ? 100 : 40) && !foe.dead && p.hp > 0; t++) {
    if (swing > 0) swing--;
    const keys = tactic(foe, pl, swing, t, p);
    if (keys.includes('attack')) swing = 16;
    input.feed(mask(...keys));
    p.update();
    if (t % 200 === 0) trace.push(`${t}:${(pl.cx / TILE).toFixed(1)},${(pl.bottom / TILE).toFixed(1)}/${(foe.cx / TILE).toFixed(1)},${((foe.y + foe.h) / TILE).toFixed(1)} ${p.hp}-${foe.hp}`);
  }
  return { dead: foe.dead, hp: p.hp, t, trace: trace.join(' ') };
}

const all = Object.entries(DANGER).flatMap(([id, foes]) => foes.map(([kind, x, y]) => [id, kind, x, y] as const));
describe('Новых врагов можно одолеть со стартовым набором', () => {
  it.each(all)('%s: %s %i,%i', (id, kind, x, y) => {
    const tries: unknown[] = [];
    // подойти можно с любой стороны: с одной из них за спиной бывает обрыв
    const won = [-6, 6].some((side) => (ELITE_KINDS.includes(kind) ? [duel, greedy, press] : [press, counter, meet, crowd]).some((tactic) => {
      const r = fight(id, kind, x, y, 'normal', tactic, side);
      tries.push(r);
      return r.dead && r.hp > 0;
    }));
    expect(won, JSON.stringify(tries)).toBe(true);
  });
});
