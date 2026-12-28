import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_ECHO_ROOM = 'k_fann_echo';
export const FANN_ECHO_LEGACY_MASK=['110','011'] as const;
export const FANN_ECHO_MASK=['110','010'] as const;
export const FANN_ECHO_FLAG = 'fann_echo_addressed';

export function isAuthoredFannEcho(def:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=def.footprint?.join('/');
  return def.id==='k_fann_echo'&&def.zone==='caves'&&def.x===-22&&def.y===19&&def.w===3&&def.h===2&&
    (mask===FANN_ECHO_MASK.join('/')||mask===FANN_ECHO_LEGACY_MASK.join('/'));
}

export function echoCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? FANN_ECHO_ROOM : SOGD_NAMES.room;
}
