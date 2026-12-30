import type { RoomDef } from './room';

export const WELL_BOWL = {
  room: 'r_well',
  count: 'well',
  open: 'well:open',
  key: 'lamp:r_well:24,13',
  x: 47,
  y: 45,
  hold: 30,
} as const;

/** Recognize the authored Expedition Well without treating the Classic room or Atlas as playable. */
export function isAuthoredWell(r: Pick<RoomDef, 'id' | 'x' | 'y' | 'w' | 'h' | 'footprint'>): boolean {
  return r.id === WELL_BOWL.room && r.x === -16 && r.y === 5 && r.w === 2 && r.h === 3 &&
    r.footprint?.join('/') === '11/10/11';
}

export function wellBowlSolved(f: Readonly<Record<string, number>>): boolean {
  return (f[WELL_BOWL.open] ?? 0) > 0 || (f[WELL_BOWL.key] ?? 0) > 0;
}

export function restoreWellBowlFlags(f: Record<string, number>): void {
  f[WELL_BOWL.key] = Math.max(f[WELL_BOWL.key] ?? 0, 1);
  f[WELL_BOWL.open] = Math.max(f[WELL_BOWL.open] ?? 0, 1);
  f[WELL_BOWL.count] = Math.max(f[WELL_BOWL.count] ?? 0, 1);
}
