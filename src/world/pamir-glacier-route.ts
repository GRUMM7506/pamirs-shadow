import {isAuthoredGlacier} from './expedition-glacier-heart';
import {darkWon} from './fann-dark';
import {WATCH_ROUTE} from './pamir-watch-route';
import type {RoomDef} from './room';

export const PAMIR_GLACIER_ROOM='p_glacier';
export const PAMIR_GLACIER_MASK=['11','10','11','01','01','01'] as const;
export const GLACIER_SHRINE_GATE='all:'+WATCH_ROUTE.ready+',boss:dark';
export const GLACIER_LEDGE_GATE='all:boss:leopard,ab:hook';

export {isAuthoredGlacier} from './expedition-glacier-heart';

export function isGlacierLedgeGateFace(room:RoomDef):boolean {
  return isAuthoredGlacier(room)||(room.id==='v_ledge'&&room.x===7&&room.y===-6&&room.footprint?.join('/')==='001/111/101');
}
type Progress={flags:Record<string,number>;bosses:readonly string[]};
export function glacierShrineReady(save:Progress):boolean{
  return (save.flags[WATCH_ROUTE.ready]??0)>0&&darkWon(save.flags,save.bosses);
}
export function glacierLedgeReady(save:Progress,hook:boolean):boolean{
  return hook&&((save.flags['boss:leopard']??0)>0||save.bosses.includes('leopard'));
}
