import { afterEach, expect, test, vi } from 'vitest';
import { gateOpen } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { BRONZE_ROOM, BRONZE_WEST_ROUTE, bronzeAlreadyWon, bronzeWestReady } from '../src/world/bronze-route';
import { CRYPT } from '../src/world/crypt-lamps';
import { SOGD_SHUTTERS } from '../src/world/sogd-shutters';

vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
});
afterEach(() => setLang('ru'));

test.each([[0, 0], [1, 0], [0, 1], [1, 1]] as const)(
  'Crypt progress %i and shutters %i are independent even for a restored previous winner',
  (lamps, shutters) => {
    const save = newSave();
    save.bosses = ['bronze'];
    save.flags = { [CRYPT.open]: lamps, [SOGD_SHUTTERS]: shutters };
    const p = { save, lockedDoors: false } as unknown as Play;
    const expected = !!(lamps && shutters);
    expect(bronzeAlreadyWon(save.flags, save.bosses)).toBe(true);
    expect(bronzeWestReady(save.flags)).toBe(expected);
    expect(gateOpen(p, BRONZE_WEST_ROUTE)).toBe(expected);
    p.lockedDoors = true;
    expect(gateOpen(p, BRONZE_WEST_ROUTE)).toBe(expected);
    expect(gateOpen(p, 'boss:bronze')).toBe(false);
  },
);

test.each(['ru', 'tg', 'en'] as const)('the Bronze Hall gets no fake neighbors or unseen spoilers in %s', lang => {
  setLang(lang);
  const save = newSave();
  const next = (room: string, built = true) =>
    expeditionThresholdGoal(save, room, true, true, true, true, true, true, true, true, true, built);
  expect(next(BRONZE_ROOM, false)).toBeNull();
  const before = next(CRYPT.room)!;
  expect(before.room).toBe('r_shrine');
  save.flags[CRYPT.open] = 1;
  expect(next(CRYPT.room)?.room).not.toBe(BRONZE_ROOM);
  save.flags[SOGD_SHUTTERS] = 1;
  const gate = next(CRYPT.room)!;
  const unarmed = next(BRONZE_ROOM)!;
  expect(gate.room).toBe(BRONZE_ROOM);
  expect(unarmed.room).toBe('r_shrine');
  save.abilities.push('light');
  const fight = next(BRONZE_ROOM)!;
  expect(fight.room).toBe(BRONZE_ROOM);
  save.bosses = ['bronze'];
  const exit = next(BRONZE_ROOM)!;
  expect(exit.room).toBe(CRYPT.room);
  for (const goal of [gate, unarmed, fight, exit])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
});
