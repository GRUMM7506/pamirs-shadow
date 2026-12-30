import type { RoomDef } from './room';

export const SOGD_EDICT = {
  room: 'r_sogd_edict',
  flag: 'sogd_edict:open',
  holdTicks: 36,
} as const;

export function isAuthoredEdict(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === SOGD_EDICT.room && def.w === 2 && def.h === 2 &&
    def.footprint?.[0] === '11' && def.footprint[1] === '10';
}
