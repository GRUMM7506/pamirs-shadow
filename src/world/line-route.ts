import { HOME } from './flooded-home';
import { THRESHOLD } from './panjakent-threshold';
import { SOGD_SHUTTERS } from './sogd-shutters';
import type { RoomDef } from './room';

export const LINE_ROOM = 'r_line';
export const LINE_LEGACY_MASK=['111000','111110'] as const;
export const LINE_MASK=['101000','111110'] as const;
export const LINE_YARD_GATE = 'all:'+THRESHOLD.witnessed;
export const LINE_RAIL_GATE = SOGD_SHUTTERS;
export const LINE_HOME_GATE = 'all:boss:bronze,'+HOME.kitchen;
const station = [95,27] as const;

export const LINE_LAYOUT = {
  yard:{yard:[0,6,10],line:[149,23,27]},
  rail:{rail:[13,16,0],line:[13,16,33]},
  home:{home:[43,46,50],line:[73,76,0]},
  vault:[0,6,10],
  start:station, starts:{yard:[145,27],rail:[19,30],home:[76,26]},
  station, slits:[[89,22],[101,21]], slate:[98,27],
  banks:[[17,30,31],[31,51,28],[52,69,26],[70,88,27],[89,123,28],[124,130,26],[131,148,28]],
  homeShaft:{span:[73,76],treads:[3,6,9,12,15,18,21,24],floor:27},
  railLip:[13,16,31],
  yardBypass:{deck:[5,15,8],stone:[7,10,8],eastDrop:[11,13,8],stop:[6,14]},
  railShaft:{span:[21,24],treads:[9,12,15,18,21,24,27,30,33,36,39,42],roof:[3,6],floor:45},
  homeCollar:{span:[43,46],top:40,treads:[43,46,48],edge:50},
} as const;

export function isAuthoredLine(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=r.footprint?.join('/');
  return r.id==='r_line'&&r.zone==='ruins'&&r.x===-28&&r.y===-4&&r.w===6&&r.h===2&&
    (mask===LINE_MASK.join('/')||mask===LINE_LEGACY_MASK.join('/'));
}
