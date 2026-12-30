import type {RoomDef} from './room';
export const VARZOB_LINEN_ROOM='v_linen';
export const VARZOB_LINEN_MASK=['10','11'] as const;
export const VARZOB_LINEN_ENTRY_GATE='all:mill_clutch,mill_brake,ab:double';
export const VARZOB_LINEN_EXIT_GATE='design:discover_v_linen';
export const VARZOB_LINEN_DRYING_GATE=VARZOB_LINEN_ENTRY_GATE;
export const VARZOB_LINEN_ROOF_GATE=VARZOB_LINEN_EXIT_GATE;
export const VARZOB_LINEN_LAYOUT={
  drying:[13,16,17],bottom:[43,46,33],roof:[13,16,0],oldRoof:[133,136,33],roofSafe:[138,31],
  start:[54,30],control:[44,26],pickup:[44,26],launch:[41,47,27],
  near:[35,38,26],nearSag:[35,38,28],nearSettled:[30,33,24],far:[24,27,22],farLow:[24,27,24],ledge:[18,21,16],read:[20,15],
  catch:[11,58,31],rightRecovery:[48,51,29],nearRecovery:[39,40,29],settledRecovery:[[28,30,28],[28,30,26]],
  shaft:{span:[11,16],treads:[3,6,9,12,15,18,21,24,27,30]},
  dryingSteps:[[13,16,20],[13,16,22],[13,16,25],[13,16,28],[13,16,31]],
  roofSteps:[11,14,17,20,23,26,29,32],
} as const;
export function isAuthoredVarzobLinen(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===VARZOB_LINEN_ROOM&&r.x===3&&r.y===-20&&r.w===2&&r.h===2&&r.footprint?.join('/')===VARZOB_LINEN_MASK.join('/');
}
