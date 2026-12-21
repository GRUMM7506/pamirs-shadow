import {PAMIR_RETURN as PR} from './pamir-return';
import type {RoomDef} from './room';

export const WATCH_SADDLE_ROOM='p_watch_saddle';
export const WATCH_SADDLE_MASK=['11','11'] as const;
export const WATCH_SADDLE_DONE='p_watch_saddle_done';
export const WATCH_SADDLE_BAG='design:bag';
export const WATCH_SADDLE_BAG_GATE=`all:${PR.sent},${WATCH_SADDLE_DONE},${WATCH_SADDLE_BAG}`;
export const WATCH_SADDLE_LAYOUT={
  vane:[0,23,27],turn:[13,16,33],start:[5,27],watch:[14,27],ring:[28,18],lamp:[33,21],basket:[19,27],
  wolfLane:[19,44,28],eagleLane:[22,51],
  wolves:[[24,27],[35,27]],eagles:[[36,16],[43,18]],
} as const;
export function isAuthoredWatchSaddle(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===WATCH_SADDLE_ROOM&&r.x===23&&r.y===-8&&r.w===2&&r.h===2&&r.footprint?.join('/')===WATCH_SADDLE_MASK.join('/');
}
export function watchSaddleReportReady(save:{flags:Record<string,number>}):boolean{
  return (save.flags[PR.sent]??0)>0&&(save.flags[WATCH_SADDLE_DONE]??0)>0;
}
export function watchSaddleReturnReady(save:{flags:Record<string,number>}):boolean{
  return watchSaddleReportReady(save)&&(save.flags[WATCH_SADDLE_BAG]??0)>0;
}
