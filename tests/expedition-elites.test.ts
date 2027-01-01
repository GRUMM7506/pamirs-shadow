import { describe, expect, it, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { ELITE_KINDS, type Elite } from '../src/game/entities/elites';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { ELITE_MAKERS } from '../src/gfx/elitesprites';
import { MOB_FX } from '../src/gfx/mobfx';
import { EXPEDITION } from '../src/world/expedition';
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

const placed = Object.entries(DANGER).flatMap(([id, foes]) => foes.filter(([k]) => ELITE_KINDS.includes(k)).map(([kind, x, y]) => ({ id, kind, x, y })));
function enter(id: string, x: number, y: number, save = newSave()): { p: Play; input: Input } {
  const input = new Input();
  const game = { input, settings: { shake: false, vibrate: false, lang: 'ru' }, fadeTo: vi.fn(), setScene: vi.fn() } as unknown as Game;
  const p = new Play(game, save, -1);
  Object.assign(p, { weather: () => {}, prepareSeamCamera: () => {}, autosave: vi.fn(), hintOnce: () => {} });
  vi.spyOn(p.heroView, 'update').mockImplementation(() => {});
  p.loadRoom(id, { x: x * TILE, y: y * TILE });
  return { p, input };
}
const elite = (p: Play): Elite | undefined => p.ents.find((e) => ELITE_KINDS.includes((e as Partial<Elite>).kind ?? '')) as Elite | undefined;

describe('Полубоссы', () => {
  it('в каждой локации ровно один, и все разные', () => {
    const zones = placed.map(({ id }) => EXPEDITION.find((r) => r.id === id)!.zone);
    expect([...zones].sort()).toEqual([...new Set(EXPEDITION.map((r) => r.zone))].sort());
    expect(placed.map((e) => e.kind).sort()).toEqual([...ELITE_KINDS].sort());
  });
  it.each(placed)('$kind: у каждого приёма есть свои кадры и материал', ({ id, kind, x, y }) => {
    const { p } = enter(id, x - 6, y);
    const e = elite(p)!;
    const poses = (e as unknown as { moves: { wind: string; pose: string }[] }).moves.flatMap((m) => [m.wind, m.pose]);
    const f = ELITE_MAKERS[kind]!('#ffffff').f;
    for (const k of ['walk', 'rest', 'hurt', ...poses]) expect(f[k]?.length, `${kind}.${k}`).toBeGreaterThan(0);
    expect(MOB_FX[kind]).toBeDefined();
  });
  it.each(placed)('$kind: побеждён однажды — не возвращается и героя не лечит', ({ id, kind, x, y }) => {
    const { p, input } = enter(id, x - 6, y);
    const e = elite(p)!;
    p.hp = 2;
    e.onHit(p, 999, 1, 'light');
    expect(e.dead).toBe(true);
    input.feed(mask());
    p.update();
    expect(p.hp).toBeLessThanOrEqual(2);
    expect(p.save.flags['elite:' + kind]).toBe(1);
    expect(elite(enter(id, x - 6, y, p.save).p)).toBeUndefined();
  });
  it('копатель под землёй не ранит и не бьётся, но всегда выныривает', () => {
    const at = placed.find((e) => e.kind === 'digger')!;
    const { p, input } = enter(at.id, at.x - 8, at.y);
    const e = elite(p)!;
    let hid = 0, out = 0;
    for (let t = 0; t < 2400; t++) {
      p.hp = p.maxHearts;
      input.feed(mask());
      p.update();
      if (!e.hittable) {
        hid++;
        expect(e.touchDamage).toBe(0);
      } else if (hid) out++;
    }
    expect(hid).toBeGreaterThan(20);
    expect(out).toBeGreaterThan(200);
  });
});
