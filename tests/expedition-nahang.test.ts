import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { deep } from '../src/world/expedition-deep';
import { byNahangRope, DEEP_ARENA as N, nahangSignalReady } from '../src/world/expedition-nahang';

const room = deep.find(r => r.id === 'l_deep')!;

test('the copper bell action requires a dry courier at its ring, never a swimmer underneath', () => {
  const rope = { cx: (N.ropeX + 0.5) * TILE, cy: (N.ropeY + 0.35) * TILE, inWater: false };
  expect(byNahangRope(rope)).toBe(true);
  expect(byNahangRope({ ...rope, cx: rope.cx + 32 })).toBe(false);
  expect(byNahangRope({ ...rope, inWater: true })).toBe(false);
  expect(byNahangRope({ ...rope, cy: rope.cy + 35 })).toBe(false);
  expect(nahangSignalReady({ l_guide_line: 1, l_guide_bell: 1, l_lantern_lit: 1 })).toBe(false);
  expect(nahangSignalReady({ l_guide_done: 0, l_hold_drained: -1 })).toBe(false);
  for (const key of ['l_guide_done', 'l_hold_drained', 'l_boat_log']) {
    const flags = { [key]: 1 };
    expect(nahangSignalReady(flags)).toBe(true);
    expect(flags).toEqual({ [key]: 1 });
  }
});

test('authored Naҳang chamber genuinely traps only the local bay while grilles are closed', () => {
  expect(room.ents!.filter(e => e.type === 'boss')).toEqual([{ type: 'boss', boss: 'nahang', x: 40, y: 32 }]);
  const grilles = room.ents!.filter(e => e.type === 'gate' && e.flag === N.flag);
  expect(grilles).toHaveLength(2);
  const w = room.rows[0]!.length;
  const blockers = new Set(grilles.flatMap(e => Array.from({ length: Number(e.h) }, (_, j) => (e.y + j) * w + e.x)));
  const flood = (closed: boolean) => {
    const seen = new Set<number>();
    const remaining = [29 * w + 42];
    for (let i = 0; i < remaining.length; i++) {
      const k = remaining[i]!, x = k % w, y = Math.floor(k / w);
      if (seen.has(k) || (closed && blockers.has(k)) || !'.~'.includes(room.rows[y]?.[x] ?? '#')) continue;
      seen.add(k);
      remaining.push(k - w, k + w);
      if (x > 0) remaining.push(k - 1);
      if (x < w - 1) remaining.push(k + 1);
    }
    return (x: number, y: number) => seen.has(y * w + x);
  };
  const open = flood(false), shut = flood(true);
  for (const [x, y] of [[0, 25], [63, 24], [173, 9], [135, 0]]) {
    expect(open(x!, y!), `${x},${y}: ordinary route`).toBe(true);
    expect(shut(x!, y!), `${x},${y}: separate from combat`).toBe(false);
  }
  expect(shut(47, 22)).toBe(true); // refuge without opening either grille
  expect(room.rows[22]![47]).toBe('.');
  expect(room.rows[23]!.slice(49, 53)).toBe('~~~~');
});

test('the pump and concealed cache keep older saves on their existing keys', () => {
  expect(room.ents).toEqual(expect.arrayContaining([
    { type: 'gate', x: 133, y: 1, w: 4, h: 1, flag: 'l_hold_drained', style: 'shutter' },
    { type: 'lever', x: 173, y: 9, flag: 'l_hold_drained' },
    { type: 'secret', key: 'secret:l_deep:sealed-log', x: 171, y: 13, w: 6, h: 2 },
    { type: 'coins', key: 'coins:l_deep:sealed-log', purse: true, x: 174, y: 14, amount: 85 },
  ]));
});
