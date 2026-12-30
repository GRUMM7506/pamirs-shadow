import type {RoomDef} from './room';
export const RIM_ECHO_ROAD_ROOM='rim_echo_road';
export const RIM_ECHO_ROAD_MASK=['11','11'] as const;
export const RIM_ECHO_ROAD_GATE='all:ab:light,ab:hook';
export const RIM_ECHO_ROAD_RECEIPT='design:rim_echo_approach';
export const RIM_ECHO_ROAD_LAYOUT={
 cut:[73,76,16],top:[13,16,0],cutTreads:[11,14],entryTreads:[3,6,9],
 start:[18,10],control:[22,10],launch:[12,23,11],ring:[28,6],ringRoof:[28,2],trueFrame:[27,3,30,7],falseFrame:[24,3,25,7],fake:[24,6],
 target:[35,50,13],read:[44,12],catch:[8,54,33],service:[8,11],serviceTreads:[11,14,17,20,23,26,29,31],farService:[51,54],farTreads:[13,16,19,22,25,28,31],
 end:[13,16,33],cache:[59,23,27],
} as const;
export function isAuthoredRimEchoRoad(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_ECHO_ROAD_ROOM&&d.x===-7&&d.y===26&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_ECHO_ROAD_MASK.join('/');
}
