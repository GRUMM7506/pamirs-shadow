import type {RoomDef} from './room';
export const TUGAI_WHISPER_ROOM='t_whisper';
export const TUGAI_WHISPER_MASK=['11','10'] as const;
export const TUGAI_WHISPER_ENTRY_GATE='all:ab:double,ab:swim';
export const TUGAI_WHISPER_EXIT_GATE='design:discover_t_whisper';
export const TUGAI_WHISPER_CAMP_GATE='all:design:discover_t_whisper,ab:swim';
export const TUGAI_WHISPER_LAYOUT={
 reed:[149,40,44],west:[0,6,10],camp:[13,16,16],roof:[13,16,0],bottom:[13,16,33],swamp:[13,16,0],
 start:[5,10],root:[23,10],fence:[31,10],read:[31,10],
 water:[33,11,49,15],partition:[39,7,41,12],overhead:[33,49,6],
 nearStep:[29,32,8],farStep:[50,52,8],farBank:[50,56,11],farDive:[46,48],nearDive:[33,35],
 shaft:[13,16],shaftTreads:[3,6,8,11,14,17,20,23,26,29,32],
 campTreads:[11,13,15],swampTreads:[3,6,8],reedSafe:[147,44],
} as const;
export function isAuthoredTugaiWhisper(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===TUGAI_WHISPER_ROOM&&r.x===14&&r.y===7&&r.w===2&&r.h===2&&r.footprint?.join('/')===TUGAI_WHISPER_MASK.join('/');
}
