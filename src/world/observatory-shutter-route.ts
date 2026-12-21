import {isAuthoredObservatoryBeacon} from './observatory-beacon-route';
import {OBSERVATORY as O} from './observatory';
import {previewPassages} from './preview-passages';
import type {RoomDef} from './room';

export const OBSERVATORY_SHUTTER_ROOM='p_star_shutter';
export const OBSERVATORY_SHUTTER_MASK=['011','110','010'] as const;
export const OBSERVATORY_SHUTTER_LAYOUT={
  eaves:[0,23,27], beacon:[89,6,10], copper:[13,16,33],
  start:[4,27], station:[40,24], shelter:[31,45,22], arrivalShelter:[0,6,21],
  vane:[47,21], lookout:[62,10],
} as const;

export function isAuthoredObservatoryShutter(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===OBSERVATORY_SHUTTER_ROOM&&r.x===20&&r.y===-11&&r.w===3&&r.h===3&&
    r.footprint?.join('/')===OBSERVATORY_SHUTTER_MASK.join('/');
}

/** Future gallery work may advertise the beacon only when its real pair exists. */
export function observatoryBeaconLinked(shutter:RoomDef|undefined,beacon:RoomDef|undefined):boolean{
  if(!shutter||!beacon||!isAuthoredObservatoryShutter(shutter)||!isAuthoredObservatoryBeacon(beacon))return false;
  const exact=(all:string[][])=>all.length===4&&all.every(keys=>keys.length===1&&keys[0]===O.shutter);
  return exact(previewPassages(shutter,beacon,3,0))&&exact(previewPassages(beacon,shutter,-1,0));
}

export const OBSERVATORY_SHUTTER_SHELTERS=[
  OBSERVATORY_SHUTTER_LAYOUT.shelter,OBSERVATORY_SHUTTER_LAYOUT.arrivalShelter,
] as const;
