import { TILE } from '../config';

export const NAHANG_ROUTE = 'all:boss:nahang';
export const DEEP_ARENA = {
  left: 31, right: 61, highestSwimRow: 24, ropeX: 47, ropeY: 22,
  flag: 'boss:nahang', reward: 40,
} as const;

export function byNahangRope(p: { cx: number; cy: number; inWater: boolean }): boolean {
  const ox = (DEEP_ARENA.ropeX + 0.5) * TILE;
  const oy = (DEEP_ARENA.ropeY + 0.35) * TILE;
  return !p.inWater && Math.hypot(p.cx - ox, p.cy - oy) < 26;
}

/** The last two are durable evidence from an older, already-played Expedition slot. */
export function nahangSignalReady(f: Record<string, number>): boolean {
  return ['l_guide_done', 'l_hold_drained', 'l_boat_log'].some(k => (f[k] ?? 0) > 0);
}
