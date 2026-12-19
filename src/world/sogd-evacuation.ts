import type { RoomDef } from './room';

/** The Hall's existing public gate also releases the shortcut over the evacuation route. */
export const SOGD_PUBLIC = 'sogd_public:open';
export const SOGD_EVACUATION_LEGACY = ['k_entry', 'k_crystal', 'k_bats', 'k_root', 'k_boss', 'p_camp'] as const;

export const SOGD_GATE_TOP = 'r_sogd_gate_top';

export function isAuthoredGateTop(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === SOGD_GATE_TOP && def.w === 3 && def.h === 3 &&
    def.footprint?.join('/') === '110/111/100';
}

export const SOGD_GATE_INSIDE = 'r_sogd_gate_inside';

export function isAuthoredGateInside(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === SOGD_GATE_INSIDE && def.w === 3 && def.h === 2 &&
    def.footprint?.join('/') === '111/001';
}
