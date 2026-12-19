import type { RoomDef } from './room';

export const SOGD_CLOTH = {
  room: 'r_sogd_cloth',
  flag: 'sogd_cloth:open',
  holdTicks: 36,
  floor: 25,
  insideLeft: 13,
  insideRight: 16.05,
  readTile: 14,
} as const;

export function isAuthoredCloth(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === SOGD_CLOTH.room && def.w === 3 && def.h === 2 &&
    def.footprint?.[0] === '111' && def.footprint[1] === '100';
}
