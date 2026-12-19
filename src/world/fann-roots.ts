import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_ROOTS_ROOM = 'k_root';
export const FANN_ROOTS_MASK = ['00011', '11111', '10001'] as const;
export const ROOTS_SECRET = 'secret:k_root:31,13';
export const ROOTS_PURSE = 'coins:k_root:31,14';
export const ROOTS_VESSEL = 'vessel:k_root:39,8';

export function isAuthoredFannRoots(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === FANN_ROOTS_ROOM && def.w === 5 && def.h === 3 &&
    def.footprint?.join('/') === FANN_ROOTS_MASK.join('/');
}

// An old address neither proves the public reading nor awards another item.
export function rootsCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? FANN_ROOTS_ROOM : SOGD_NAMES.room;
}
