import type {RoomDef} from './room';

/** Места поручения внутри уже принятой геометрии Двора и Турникета. */
export const FIFTH_LAYOUT={
  yard:'c_night_yard',scan:'c_rating_scan',
  phone:[2,10],board:[8,10],
  tape:[12,10],wheel:[27,10],lift:[57,10],
  /** Центр колеса в конце замера: 28 плиток ровного пола, люк по дороге накрыт настилом. */
  end:55.5,
} as const;
export const FIFTH_METRES=FIFTH_LAYOUT.end-(FIFTH_LAYOUT.wheel[0]+.5);

export function isFifthRoom(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'>|undefined,which:'yard'|'scan'):boolean{
  return !!r&&(which==='yard'?r.id===FIFTH_LAYOUT.yard&&r.x===4&&r.y===8&&r.w===1&&r.h===2
    :r.id===FIFTH_LAYOUT.scan&&r.x===3&&r.y===10&&r.w===2&&r.h===1);
}
