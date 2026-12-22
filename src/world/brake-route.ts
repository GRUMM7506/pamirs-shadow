import type {RoomDef} from './room';

export const BRAKE_ROOM='v_brake';
export const BRAKE_MASK=['11','01','01','11'] as const;
export const BRAKE_CANYON_GATE='all:v_upper_lantern,ab:swim';
export const BRAKE_DRYING_GATE='all:mill_brake,mill_clutch,ab:double';
export const BRAKE_LAYOUT={
  ribs:{ribs:[73,76,50],brake:[13,16,0]},
  drying:{drying:[89,6,10],brake:[30,23,27]},
  low:{low:[13,16,0],brake:[43,46,67]},
  start:[32,27],belt:[41,27],gear:[39,25],cloth:[41,23],
  north:{span:[13,16],treads:[3,6,9]},
  banks:[[17,28,9],[29,40,11],[47,53,14],[31,53,28]],
  steps:{span:[43,46],treads:[14,17,20,23,26]},
  ladder:{span:[34,38],treads:[14,17,20,23,26],bottom:28,top:11},
} as const;

export function isAuthoredBrake(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===BRAKE_ROOM&&room.x===6&&room.y===-20&&room.w===2&&room.h===4&&
    room.footprint?.join('/')===BRAKE_MASK.join('/');
}
