import { describe, expect, it, vi } from 'vitest';
import { Input } from '../src/engine/input';
import { T, Tilemap } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { FANN_RIM_DRY_DX, FANN_RIM_DRY_W, FANN_TRAIL as F } from '../src/world/fann-trail';

vi.mock('../src/gfx/bossfx', () => ({ disc: vi.fn(), line: vi.fn(), ring: vi.fn() }));
vi.mock('../src/gfx/font', () => ({ drawText: vi.fn() }));
vi.mock('../src/ui/labels', () => ({ promptLabel: vi.fn() }));
vi.mock('../src/game/entities/items', () => ({ prompt: vi.fn() }));
import { FannTrail } from '../src/game/entities/fann-trail';

function scene(star = false) {
  const map = new Tilemap(30, 17);
  const flags: Record<string, number> = { [F.quest]: 1, [F.chalk]: 1 };
  const input = new Input();
  const body = { x: 195, y: 220, w: 10, h: 20 };
  const hero = {
    body, onGround: true, inWater: false,
    get cx() { return body.x + body.w / 2; },
    get cy() { return body.y + body.h / 2; },
    get bottom() { return body.y + body.h; },
  };
  const autosave = vi.fn();
  const toastMsg = vi.fn();
  const p = { map, input, save: { flags }, player: hero, lighting: false, perk: (id: string) => star && id === 'starjump', autosave, toastMsg } as unknown as Play;
  const rim = new FannTrail(12, 14, 'rim');
  const dryX = (12 + FANN_RIM_DRY_DX) * 16;
  for (let i = 0; i < FANN_RIM_DRY_W; i++) map.set(12 + FANN_RIM_DRY_DX + i, 15, T.SOLID);
  return { p, map, input, flags, hero, body, rim, dryX, autosave, toastMsg };
}
function ticks(s: ReturnType<typeof scene>, n: number, e = s.rim): void {
  for (let i = 0; i < n; i++) {
    s.input.feed(0);
    e.update(s.p);
  }
}
function inspect(s: ReturnType<typeof scene>, e = s.rim): void {
  s.body.x = 195;
  s.p.lighting = true;
  ticks(s, 8, e);
}
function standOnDry(s: ReturnType<typeof scene>, e = s.rim): void {
  s.body.x = s.dryX + 3;
  s.p.lighting = false;
  ticks(s, 1, e);
}

describe('обвал Фанских пещер: свет показывает, опору проверяют ногами', () => {
  it('долгое освещение само по себе не завершает проверку; после разведки свет на сухом краю не нужен', () => {
    const s = scene();
    s.p.lighting = true;
    ticks(s, 100);
    expect(s.flags[F.rim]).toBeUndefined();
    expect(s.autosave).not.toHaveBeenCalled();
    standOnDry(s);
    expect(s.flags[F.rim]).toBe(1);
    expect(s.autosave).toHaveBeenCalledTimes(1);
    ticks(s, 10);
    expect(s.autosave).toHaveBeenCalledTimes(1);
    expect(Object.keys(s.flags).sort()).toEqual([F.quest, F.chalk, F.rim].sort());
  });

  it('непрочитанная мокрая грань и прерванный блик не дают проверить сухую опору', () => {
    const s = scene();
    standOnDry(s);
    expect(s.flags[F.rim]).toBeUndefined();
    s.body.x = 195;
    s.p.lighting = true;
    ticks(s, 4);
    s.p.lighting = false;
    ticks(s, 1);
    s.p.lighting = true;
    ticks(s, 7);
    standOnDry(s);
    expect(s.flags[F.rim]).toBeUndefined();
    inspect(s);
    standOnDry(s);
    expect(s.flags[F.rim]).toBe(1);
  });

  it('пролёт, вода, закрытый люк и одна стопа за краем не считаются сухой несущей опорой', () => {
    const s = scene();
    inspect(s);
    s.hero.onGround = false;
    standOnDry(s);
    expect(s.flags[F.rim]).toBeUndefined();
    s.hero.onGround = true;
    s.hero.inWater = true;
    ticks(s, 1);
    expect(s.flags[F.rim]).toBeUndefined();
    s.hero.inWater = false;
    s.map.set(12 + FANN_RIM_DRY_DX, 15, T.EMPTY);
    s.map.solids.push({ x: s.dryX, y: 240, w: 16, h: 16, active: true, oneWay: false, dx: 0, dy: 0 });
    ticks(s, 1);
    expect(s.flags[F.rim]).toBeUndefined();
    s.map.solids.length = 0;
    s.map.set(12 + FANN_RIM_DRY_DX, 15, T.SOLID);
    s.body.x = s.dryX - 2;
    ticks(s, 1);
    expect(s.flags[F.rim]).toBeUndefined();
    s.body.x = s.dryX + FANN_RIM_DRY_W * 16 - s.body.w + 2;
    ticks(s, 1);
    expect(s.flags[F.rim]).toBeUndefined();
    standOnDry(s);
    expect(s.flags[F.rim]).toBe(1);
  });

  it('вся площадка из двух камней принимает шаг, включая центр и дальний край', () => {
    for (const offset of [0, 11, 22]) {
      const s = scene();
      inspect(s);
      s.body.x = s.dryX + offset;
      s.p.lighting = false;
      ticks(s, 1);
      expect(s.flags[F.rim]).toBe(1);
    }
    const s = scene();
    inspect(s);
    s.map.set(12 + FANN_RIM_DRY_DX + 1, 15, T.EMPTY);
    s.body.x = s.dryX + 16;
    ticks(s, 1);
    expect(s.flags[F.rim]).toBeUndefined();
  });

  it('выход из комнаты сбрасывает разведку, а завершённый старый флаг остаётся достаточным', () => {
    const s = scene();
    inspect(s);
    const returned = new FannTrail(12, 14, 'rim');
    standOnDry(s, returned);
    expect(s.flags[F.rim]).toBeUndefined();
    inspect(s, returned);
    standOnDry(s, returned);
    expect(s.flags[F.rim]).toBe(1);
    const loaded = new FannTrail(12, 14, 'rim');
    ticks(s, 1, loaded);
    expect(s.autosave).toHaveBeenCalledTimes(1);
  });

  it('Звёздный разведывает ореолом, но тоже должен пройти к опоре; без поручения метка не записывается', () => {
    const s = scene(true);
    Reflect.deleteProperty(s.flags, F.quest);
    inspect(s);
    standOnDry(s);
    expect(s.flags[F.rim]).toBeUndefined();
    s.flags[F.quest] = 1;
    inspect(s);
    expect(s.input.down('light')).toBe(false);
    expect(s.flags[F.rim]).toBeUndefined();
    s.body.x = s.dryX + 3;
    ticks(s, 1);
    expect(s.flags[F.rim]).toBe(1);
  });
});
