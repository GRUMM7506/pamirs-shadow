import { describe, expect, test, vi } from 'vitest';
import { CliffBrace, CliffStep } from '../src/game/entities/cliff-brace';
import type { Play } from '../src/game/play';
import { EXPEDITION } from '../src/world/expedition';
import { previewPassages } from '../src/world/preview-passages';
import { CLIFF as C, CLIFF_BRACE_FRAMES } from '../src/world/varzob-cliff';

function rig() {
  const anchor = new CliffBrace(39, 44, 'anchor', true);
  const ring = new CliffBrace(44, 44, 'catch', true);
  const save = { flags: {} as Record<string, number> };
  const autosave = vi.fn();
  const consume = vi.fn();
  const player = { cx: 52 * 16 - 9, cy: 45 * 16 - 13 };
  const raw = { save, autosave, time: 20, has: vi.fn(() => true), ents: [anchor, ring],
    toastMsg: vi.fn(), player, map: { solids: [] as { active: boolean }[] },
    input: { pressed: vi.fn(() => true), consume } };
  const play = raw as unknown as Play;
  const step = new CliffStep(play, 52, 45, true);
  save.flags[C.sluice] = 1;
  const hit = (part: CliffBrace) => part.onHit(play, 1, 0, 'pogo');
  return { anchor, ring, raw, save, play, step, hit, autosave };
}

describe('Expedition cliff mechanics', () => {
  test.each([161, 162, 163])('strike at tick %i after the anchor', age => {
    const { anchor, ring, raw, save, play, hit } = rig();
    expect(hit(anchor)).toBe(true);
    raw.time += age;
    // Play updates entities before checking the player's attack box.
    anchor.update(play);
    ring.update(play);
    hit(ring);
    expect(!!save.flags[C.braced]).toBe(age <= CLIFF_BRACE_FRAMES);
    expect(save.flags[C.crossing]).toBeUndefined();
    if (age > CLIFF_BRACE_FRAMES) {
      expect(hit(anchor)).toBe(true);
      raw.time += 1;
      hit(ring);
      expect(save.flags[C.braced]).toBe(1);
    }
  });

  test('ordinary hits, missing ability, high water, early catch and a room reload do not secure the deck', () => {
    const { anchor, ring, raw, save, play, step, hit, autosave } = rig();
    hit(ring);
    step.update(play);
    expect(save.flags[C.braced]).toBeUndefined();
    expect(save.flags[C.crossing]).toBeUndefined();
    save.flags[C.sluice] = 0;
    hit(anchor);
    save.flags[C.sluice] = 1;
    hit(ring);
    expect(save.flags[C.braced]).toBeUndefined();
    expect(anchor.onHit(play, 1, 0, 'melee')).toBe(false);
    raw.has.mockReturnValue(false);
    expect(hit(anchor)).toBe(false);
    raw.has.mockReturnValue(true);
    expect(hit(anchor)).toBe(true);
    raw.ents[0] = new CliffBrace(39, 44, 'anchor', true);
    hit(ring);
    expect(save.flags[C.braced]).toBeUndefined();
    expect(raw.map.solids[0]?.active).toBe(false);
    expect(autosave).not.toHaveBeenCalled();
  });

  test('the saved latch is not the deck; only the nearby stop materializes it once', () => {
    const { anchor, ring, raw, save, play, step, hit, autosave } = rig();
    hit(anchor);
    hit(ring);
    ring.update(play);
    expect(autosave).toHaveBeenCalledTimes(1);
    expect(save.flags[C.crossing]).toBeUndefined();
    raw.player.cx -= 80;
    step.update(play);
    expect(raw.map.solids[0]?.active).toBe(false);
    raw.player.cx += 80;
    step.update(play);
    expect(save.flags[C.crossing]).toBe(1);
    expect(raw.map.solids[0]?.active).toBe(true);
    step.update(play);
    expect(autosave).toHaveBeenCalledTimes(2);
    new CliffStep(play, 52, 45, true);
    expect(raw.map.solids[1]?.active).toBe(true);
  });

  test('both shortcuts carry their own requirements without blocking the old return', () => {
    const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
    for (const [a, b, x, y] of [
      ['v_gorge', 'v_cliff', 1, 1], ['v_cliff', 'v_gorge', -1, 4],
    ] as const) {
      const routes = previewPassages(room(a), room(b), x, y);
      expect(routes).toHaveLength(4);
      expect(routes.every(r => r.length === 1 && r[0] === C.shortcut)).toBe(true);
    }
    const top = previewPassages(room('v_cliff'), room('v_ledge'), 2, -1);
    expect(top).toHaveLength(5);
    expect(top.every(r => r.length === 1 && r[0] === C.crossing)).toBe(true);
  });
});
