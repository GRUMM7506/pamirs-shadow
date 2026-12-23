import type {RoomDef} from './room';

export const LOW_ROOM='v_low';
export const LOW_MASK=['11','01','01','11','01','01','11','10'] as const;
export const LOW_BRAKE_GATE='all:v_upper_lantern,ab:swim';
export const LOW_EAGLE_GATE=LOW_BRAKE_GATE;
export const LOW_VANE_GATE='all:ab:swim,v_upper_lantern';
export const LOW_LAYOUT={
  brake:{brake:[43,46,67],low:[13,16,0]},
  vane:{vane:[13,16,101],low:[43,46,0]},
  eagle:{eagle:[13,16,0],low:[13,16,135]},
  start:[21,10],
  north:{left:[13,16],right:[43,46],treads:[3,6,9]},
  brakeCabin:{x:47,y:64,w:4,dy:-33,period:400},
  upper:{x:35,y:61,w:8,dy:-47,period:490},
  lower:{x:46,y:112,w:8,dy:-47,period:510},
  upperTread:[35,42,11],
  lowerTread:[46,53,62],
  upperCatch:62,lowerCatch:113,
  lantern:[21,124],
  tether:{x:23,top:114,bottom:124,left:20,right:24},
  lanternTread:[19,23,114],
  lanternCatch:[19,23,125],
  lowerSteps:{span:[13,17],treads:[115,118,121,124,127,130,133]},
} as const;

export function isAuthoredLow(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return room.id===LOW_ROOM&&room.x===7&&room.y===-16&&room.w===2&&room.h===8&&
    room.footprint?.join('/')===LOW_MASK.join('/');
}
