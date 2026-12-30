import type {RoomDef} from './room';
import {RIM_ECHO_ROAD_RECEIPT} from './echo-rim-road-route';
export const RIM_ECHO_END_ROOM='rim_echo_end';
export const RIM_ECHO_END_MASK=['100','111','010'] as const;
export const RIM_ECHO_END_GATE=RIM_ECHO_ROAD_RECEIPT;
export const RIM_ECHO_END_RECEIPT='design:rim_echo_payoff';
export const RIM_ECHO_END_LAYOUT={
 road:[13,16,33],top:[13,16,0],roadLip:[13,16,33],entryTreads:[3,6,9,12],
 start:[18,13],control:[18,30],foe:[64,30],claim:[80,30],arena:[21,18,83,31],
 rings:[[41,25],[47,25]],ringRoofs:[[41,17],[47,17]],gap:[40,48,31],catch:[31,58,49],
 hardStage:[[4,33,31],[38,39,31],[49,52,31],[57,87,31]],
 service:[8,11],serviceTreads:[14,17,20,23,26,29],recovery1:[34,37],recovery2:[53,56],recoveryTreads:[31,34,37,40,43,46],
} as const;
export function isAuthoredRimEchoEnd(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_ECHO_END_ROOM&&d.x===-7&&d.y===28&&d.w===3&&d.h===3&&d.footprint?.join('/')===RIM_ECHO_END_MASK.join('/');
}
