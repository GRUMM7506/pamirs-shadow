import type { RoomDef } from './room';
import { siphonCheckpoint, FANN_SIPHON_ROOM } from './fann-siphon';

export const FANN_BELLOWS_ROOM = 'k_bellows';
export const FANN_BELLOWS_LEGACY_MASK = ['11110000','00011111','00110001'] as const;
export const FANN_BELLOWS_MASK = ['11110000','00011111','00110000'] as const;

// Counter-haul: outbound and return loads meet in the middle, never overlap.
export const BELLOWS_HAUL = [
  {x:105,y:24,w:4,dx:35,period:300},
  {x:185,y:24,w:4,dx:-38,period:300},
] as const;

export function isAuthoredFannBellows(def: Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>): boolean {
  const mask=def.footprint?.join('/');
  return def.id===FANN_BELLOWS_ROOM && def.zone==='caves' && def.x===-31 && def.y===24 && def.w===8 && def.h===3 &&
    (mask===FANN_BELLOWS_MASK.join('/')||mask===FANN_BELLOWS_LEGACY_MASK.join('/'));
}

export function bellowsCheckpoint(save: Parameters<typeof siphonCheckpoint>[0]): string {
  const upstream = siphonCheckpoint(save);
  return upstream === FANN_SIPHON_ROOM ? FANN_BELLOWS_ROOM : upstream;
}
