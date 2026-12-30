import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_ASCENT_ROOM = 'k_fann_ascent';
export const FANN_ASCENT_MASK = ['110', '011', '010'] as const;

export function isAuthoredFannAscent(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === FANN_ASCENT_ROOM && def.w === 3 && def.h === 3 &&
    def.footprint?.join('/') === FANN_ASCENT_MASK.join('/');
}

export function ascentCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? FANN_ASCENT_ROOM : SOGD_NAMES.room;
}
