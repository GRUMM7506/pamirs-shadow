import type { RoomDef } from './room';
import { FANN_ASCENT_ROOM, isAuthoredFannAscent } from './fann-ascent';
import { FANN_ECHO_FLAG, isAuthoredFannEcho } from './fann-echo';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_WELL_ROOM = 'k_fann_return';
export const FANN_WELL_HEART = 'heart:k_fann_return:8,12';
export const FANN_WELL_MASK = ['111', '001', '011'] as const;

export function isAuthoredFannWell(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === FANN_WELL_ROOM && def.w === 3 && def.h === 3 &&
    def.footprint?.join('/') === FANN_WELL_MASK.join('/');
}

export function hasFannPassage(flags: Record<string, number>, bosses: readonly string[]): boolean {
  // Only actual Echo proof or a completed encounter, never room visits or latch history.
  return (flags[FANN_ECHO_FLAG] ?? 0) > 0 || (flags['boss:dark'] ?? 0) > 0 || bosses.includes('dark');
}

export function fannPassageRoom(def: Parameters<typeof isAuthoredFannWell>[0]): boolean {
  return isAuthoredFannEcho(def) || isAuthoredFannAscent(def) || isAuthoredFannWell(def);
}

export function wellCheckpoint(flags: Record<string, number>, bosses: readonly string[]): string {
  if (!publicNames(flags)) return SOGD_NAMES.room;
  return hasFannPassage(flags, bosses) ? FANN_WELL_ROOM : FANN_ASCENT_ROOM;
}
