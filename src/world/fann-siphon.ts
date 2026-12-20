import type { RoomDef } from './room';
import { darkWon } from './fann-dark';
import { FANN_DRAIN_ROOM, drainCheckpoint, isAuthoredFannDrain } from './fann-drain';

export const FANN_SIPHON_ROOM = 'k_siphon';
export const FANN_SIPHON_MASK = ['111111', '100001', '110000'] as const;
export const FANN_SIPHON_GATE = 'all:boss:dark,ab:swim,ab:double';
export const SIPHON_PHASE = 142;

export function isAuthoredFannSiphon(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === FANN_SIPHON_ROOM && def.w === 6 && def.h === 3 && def.footprint?.join('/') === FANN_SIPHON_MASK.join('/');
}

type SiphonProgress = { flags: Record<string, number>; bosses: readonly string[]; abilities: readonly string[] };
export function siphonUnlocked(save: SiphonProgress): boolean {
  return darkWon(save.flags, save.bosses) && save.abilities.includes('swim') && save.abilities.includes('double');
}

export function siphonGateRoom(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return isAuthoredFannDrain(def) || isAuthoredFannSiphon(def);
}

export function siphonCheckpoint(save: SiphonProgress): string {
  const upstream = drainCheckpoint(save.flags, save.bosses);
  return upstream === FANN_DRAIN_ROOM && siphonUnlocked(save) ? FANN_SIPHON_ROOM : upstream;
}
