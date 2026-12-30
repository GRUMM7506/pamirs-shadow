import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const CAVE_MOUTH_ROOM = 'k_entry';

export function isAuthoredCaveMouth(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === CAVE_MOUTH_ROOM && def.w === 4 && def.h === 2 &&
    def.footprint?.join('/') === '1111/0001';
}

/** Either live exit needs the same real decision. Archived counters and visited rooms are not that decision. */
export function caveMouthCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? CAVE_MOUTH_ROOM : SOGD_NAMES.room;
}
