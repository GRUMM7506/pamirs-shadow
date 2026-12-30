import type {RoomDef} from './room';

export const FLUME_ROOM='v_flume';
export const FLUME_MASK=['1000','1000','1000','1110','0010','0010','0111'] as const;
export const FLUME_DRIVE_FLAG='design:mill';
export const FLUME_WHEEL_GATE=FLUME_DRIVE_FLAG;
export const FLUME_STORE_GATE='ab:swim';
export const FLUME_SLUICE_GATE='all:mill_return,ab:double';
export const FLUME_SHORE_GATE='all:ab:swim,v_upper_lantern';

export const FLUME_LAYOUT={
  wheel:{wheel:[73,76,84],flume:[13,16,0]},
  store:{store:[0,6,10],flume:[119,108,112]},
  sluice:{sluice:[0,23,27],flume:[89,74,78]},
  shore:{shore:[43,46,0],flume:[43,46,118]},
  drive:[31,10],shaft:[52,114],start:[22,56],
  wheelCatch:[18,21,80],wheelTread:[73,76,83],
  wheelBanks:[[22,31,82],[32,44,81],[45,57,83],[58,67,82],[68,72,83]],
  upper:{x:9,y:57,w:8,dy:-52,period:510},
  lower:{x:66,y:113,w:8,dy:-51,period:520},
  upperCatch:58,lowerCatch:114,
  topTread:[13,16,2],shoreTread:[43,46,116],
  middleBanks:[[17,27,57],[28,42,59],[43,55,61],[56,65,62],[74,79,62]],
  lowerBanks:[[47,65,115],[74,82,113],[83,94,115],[95,118,113]],
  branchTreads:[62,65,68,71,74,77],branchSpan:[80,85],
  bridge:[66,73,61],
} as const;

export function isAuthoredFlume(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===FLUME_ROOM&&room.x===-4&&room.y===-17&&room.w===4&&room.h===7&&
    room.footprint?.join('/')===FLUME_MASK.join('/');
}
