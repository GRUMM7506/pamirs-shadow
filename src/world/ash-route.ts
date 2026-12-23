import { CLAY_WEST_GATE } from './clay-route';
import type { RoomDef } from './room';

export const ASH_ROOM = 'r_ash';
export const ASH_GATE = CLAY_WEST_GATE;
export const ASH_MASK = ['11', '10'] as const;
export const ASH_LAYOUT = {
  clay: { clay: [43, 46, 0], ash: [13, 16, 33] },
  clayTreads: [3, 5, 8],
  start: [20, 30], charred: [30, 10], shard: [40, 10], gloss: [52, 10],
  shaft: { span: [13, 16], treads: [16, 19, 22, 25, 28, 31], landing: [17, 23, 31] },
  upper: { apron: [17, 21, 14], step: [22, 27, 13], work: [28, 53, 11] },
} as const;

export function isAuthoredAsh(def: Pick<RoomDef, 'id' | 'x' | 'y' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === ASH_ROOM && def.x === -30 && def.y === 5 && def.w === 2 && def.h === 2
    && def.footprint?.join('/') === ASH_MASK.join('/');
}
