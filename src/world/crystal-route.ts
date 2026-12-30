import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const CRYSTAL_ROOM = 'k_crystal';

export function isAuthoredCrystal(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === CRYSTAL_ROOM && def.w === 5 && def.h === 4 &&
    def.footprint?.join('/') === '01110/11011/10001/00001';
}

/** Only transferred checkpoints need this check; the actual Cave Mouth door is unconditional. */
export function crystalCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? CRYSTAL_ROOM : SOGD_NAMES.room;
}
