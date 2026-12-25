import type {RoomDef} from './room';
export const FANN_GLASS_ROOM='k_glass';
export const FANN_GLASS_MASK=['01','11'] as const;
export const FANN_GLASS_ENTRY_GATE='all:ab:double,ab:swim';
export const FANN_GLASS_EXIT_GATE='design:discover_k_glass';
export const FANN_GLASS_LAYOUT={
 pool:[43,46,16],roof:[43,46,0],bottom:[13,16,33],glow:[73,76,0],
 start:[49,10],glowSafe:[79,10],
 poolTreads:[11,13,15],roofTreads:[3,6,8],glowTreads:[3,6,8],
 rightShaft:[53,56],rightTreads:[11,14,17,20,22,25,28],
 leftShaft:[13,16],leftTreads:[22,25,28,31],
 control:[31,28],poolWater:[34,29,46,32],lip:[34,41,22,25],
 launch:[39,41,29],ledge:[46,51,25],read:[48,24],
 catch:[34,46,33],leftBank:[26,33,29],rightBank:[47,53,29],
} as const;
export const isAuthoredFannGlass=(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>)=>room.id===FANN_GLASS_ROOM&&room.x===-6&&room.y===12&&room.w===2&&room.h===2&&room.footprint?.join('/')===FANN_GLASS_MASK.join('/');
