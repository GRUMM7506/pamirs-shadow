import type { RoomDef } from './room';
import { SOGD_CLOTH } from './sogd-cloth';
import { SOGD_EDICT } from './sogd-edict';
import { SOGD_PUBLIC } from './sogd-evacuation';

export const SOGD_NAMES = {
  room: 'r_sogd_names',
  lamp: 'sogd_public',
  lampKey: 'lamp:r_sogd_names:23,14',
  holdTicks: 36,
  range: 52,
  needs: [SOGD_EDICT.flag, SOGD_CLOTH.flag],
} as const;

export const SOGD_WITNESSES = 'all:' + SOGD_NAMES.needs.join(',');

export function isAuthoredNames(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === SOGD_NAMES.room && def.w === 3 && def.h === 3 &&
    def.footprint?.join('/') === '010/111/011';
}

export function publicNames(flags: Record<string, number>): boolean {
  return (flags[SOGD_PUBLIC] ?? 0) > 0;
}

export function namesMissing(flags: Record<string, number>): 'edict' | 'cloth' | 'both' | null {
  const edict = (flags[SOGD_EDICT.flag] ?? 0) > 0, cloth = (flags[SOGD_CLOTH.flag] ?? 0) > 0;
  return edict ? (cloth ? null : 'cloth') : (cloth ? 'edict' : 'both');
}
