import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_ECHO_ROOM = 'k_fann_echo';
export const FANN_ECHO_MASK = ['110', '011'] as const;
export const FANN_ECHO_FLAG = 'fann_echo_addressed';

export function isAuthoredFannEcho(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === FANN_ECHO_ROOM && def.w === 3 && def.h === 2 &&
    def.footprint?.join('/') === FANN_ECHO_MASK.join('/');
}

export function echoCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? FANN_ECHO_ROOM : SOGD_NAMES.room;
}
