import type {RoomDef} from './room';
export const RIM_ECHO_CACHE_ROOM='rim_echo_cache';
export const RIM_ECHO_CACHE_MASK=['11','01'] as const;
export const RIM_ECHO_CACHE_GATE='rim_echo_cache:entry';
export const RIM_ECHO_CACHE_INNER_GATE='rim_echo_cache:shadow';
export const RIM_ECHO_CACHE_RECEIPT='design:rim_echo_cache';
export const RIM_ECHO_CACHE_FRAME='find:rim_echo_cache:album_frame';
export const RIM_ECHO_CACHE_LAYOUT={
 road:[59,23,27],west:[0,6,10],controlRoad:[56,27],seamMark:[58,25],
 start:[5,10],stance:[26,28,11],turn:[27,10],leftFrame:[20,9],rightFrame:[33,9],leftBox:[18,4,22,10],rightBox:[31,4,35,10],
 frames:[
  {x:328,yTop:148,yBottom:156,receiverX:208,receiverTop:96,receiverBottom:176,notchTop:153,notchBottom:171},
  {x:536,yTop:148,yBottom:156,receiverX:656,receiverTop:64,receiverBottom:176,notchTop:122,notchBottom:141},
 ],
 gate:[41,4,10],claim:[55,31],catch:[40,57,32],service:[48,51],serviceTreads:[11,14,17,20,23,26,29,31],crystal:[8,10],
} as const;
export function isAuthoredRimEchoCache(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return d.id===RIM_ECHO_CACHE_ROOM&&d.x===-5&&d.y===27&&d.w===2&&d.h===2&&d.footprint?.join('/')===RIM_ECHO_CACHE_MASK.join('/');
}
