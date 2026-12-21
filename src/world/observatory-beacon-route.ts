import {OBSERVATORY as O} from './observatory';
import {pamirLeopardWon} from './expedition-pamir-peak';
import type {RoomDef} from './room';

export const OBSERVATORY_BEACON_ROOM='p_star_beacon';
export const OBSERVATORY_BEACON_MASK=['11','01','01'] as const;
export const OBSERVATORY_BEACON_LAYOUT={
  gallery:[0,6,10],watch:[59,23,27],start:[5,10],
  lens:[24,10],lookout:[31,10],returnFloor:28,
} as const;
export const OBSERVATORY_BACK_GATE='all:boss:leopard,'+O.shutter;
export const WATCH_REAR_BEACON_ARRIVAL={x:34.5,floor:113} as const;

export function isAuthoredObservatoryBeacon(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===OBSERVATORY_BEACON_ROOM&&r.x===23&&r.y===-11&&r.w===2&&r.h===3&&
    r.footprint?.join('/')===OBSERVATORY_BEACON_MASK.join('/');
}
export function ownsObservatoryShutter(save:{flags:Record<string,number>}):boolean{
  return (save.flags[O.shutter]??0)>0;
}
export function observatoryBackReady(save:Parameters<typeof pamirLeopardWon>[0]):boolean{
  return ownsObservatoryShutter(save)&&pamirLeopardWon(save);
}
