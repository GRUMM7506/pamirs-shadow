import type {RoomDef} from './room';
import {FANN_DRAIN_LATCH} from './fann-drain';
export const UNDER_NEGATIVE_ROOM='x_negative';
export const UNDER_NEGATIVE_MASK=['11','10'] as const;
export const UNDER_NEGATIVE_ENTRY_GATE=`all:ab:double,${FANN_DRAIN_LATCH}` as const;
export const UNDER_NEGATIVE_EXIT_GATE='design:discover_x_negative';
export const UNDER_NEGATIVE_LAYOUT={
 air:[119,6,10],west:[0,23,27],east:[59,6,10],frame:[30,6,10],
 start:[5,27],control:[20,10],square:[19,4,21,5],drip:[22,10],
 gap:[24,32,11],catch:[24,32,16],retry:[[24,24,14],[32,32,14]],
 read:[38,10],near:[4,23,11],far:[33,59,11],
 shaft:{span:[8,12],treads:[11,14,17,20,23,26,28]},
 frameSafe:[40,10],
} as const;
export const isAuthoredUnderNegative=(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>)=>room.id===UNDER_NEGATIVE_ROOM&&room.x===-13&&room.y===22&&room.w===2&&room.h===2&&room.footprint?.join('/')===UNDER_NEGATIVE_MASK.join('/');
