import type {RoomDef} from './room';

export const VANE_ROOM='v_vane';
export const VANE_MASK=['10','11','01','01','11','10'] as const;
export const VANE_RIBS_GATE='all:ab:swim,v_upper_lantern';
export const VANE_LAYOUT={
  ribs:{ribs:[133,136,16],vane:[13,16,0]},
  low:{low:[43,46,0],vane:[13,16,101]},
  service:{
    east:[42,45], west:[13,16], turn:79,
    // Both spans stay entirely in their respective occupied atlas column;
    // the dry crossover runs within the shared band below row 68.
    eastTreads:[22,25,28,31,34,37,40,43,46,49,52,55,58,61,64,67,70,73,76],
    westTreads:[79,82,85,88,91,94,97,99],
  },
  start:[19,19],
  vane:[20,19],
  weight:[22,19],
  deposit:[35,21],
  wind:{left:25,right:38,top:17,bottom:24},
  north:{span:[13,16],treads:[3,6,9,12,15,18]},
  west:[11,26,20],
  east:[30,53,22],
  catch:[27,29,26],
  recovery:[[27,27,23],[29,29,23]],
} as const;

export function isAuthoredVane(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===VANE_ROOM&&room.x===8&&room.y===-22&&room.w===2&&room.h===6&&
    room.footprint?.join('/')===VANE_MASK.join('/');
}
