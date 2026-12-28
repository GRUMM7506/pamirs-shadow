import { CLAY_WEST_GATE } from './clay-route';
import type { RoomDef } from './room';

export const DYE_ROOM = 'r_dye';
export const DYE_GATE = CLAY_WEST_GATE;
export const DYE_LEGACY_MASK=['11','10'] as const;
export const DYE_MASK=['11','00'] as const;
export const DYE_LAYOUT = {
  clay: { clay: [43, 46, 50], dye: [13, 16, 0] },
  inside: { inside: [0, 6, 10], dye: [59, 6, 10] },
  start: [18, 10], basin: [26, 10], frame: [40, 10], copy: [43, 10],
  front: [38, 10], rear: [42, 10], insideNotice: [5, 10],
  roofTreads: [3, 5, 8], floor: 11,
  clayShaft: {
    span: [72, 75], treads: [28, 31, 34, 37, 40, 43, 46],
    shoulder: [47, 71, 47], lip: [43, 46, 47],
  },
} as const;

export function isAuthoredDye(def:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=def.footprint?.join('/');
  return def.id==='r_dye'&&def.zone==='ruins'&&def.x===-30&&def.y===10&&def.w===2&&def.h===2&&
    (mask===DYE_MASK.join('/')||mask===DYE_LEGACY_MASK.join('/'));
}
