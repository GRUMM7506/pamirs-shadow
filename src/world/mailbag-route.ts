import type {RoomDef} from './room';
export const PAMIR_MAILBAG_ROOM='p_mailbag';
export const PAMIR_MAILBAG_MASK=['10','11'] as const;
export const PAMIR_MAILBAG_ENTRY_GATE='all:ab:hook,boss:leopard';
export const PAMIR_MAILBAG_EXIT_GATE='design:discover_p_mailbag';
export const PAMIR_MAILBAG_LAYOUT={
 board:[59,40,44],west:[0,6,10],bottom:[43,46,33],scree:[13,16,0],
 start:[5,10],control:[24,27],launch:[20,26,28],ring:[34,24],block:[32,34,18,21],
 clasp:[35,22],bridge:[39,42,27],ledge:[43,55,27],read:[48,26],
 catch:[27,42,32],leftRecovery:[27,29,30],rightRecovery:[40,42,29],
 upperShaft:{span:[10,14],treads:[11,14,17,20,23,26,28]},
 boardShaft:{span:[50,54],treads:[28,31,34,37,40,43,45]},
 boardSafe:[56,44],screeTreads:[3,6,8,10],screeSafe:[19,12],
} as const;
export function isAuthoredPamirMailbag(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===PAMIR_MAILBAG_ROOM&&r.x===21&&r.y===-2&&r.w===2&&r.h===2&&r.footprint?.join('/')===PAMIR_MAILBAG_MASK.join('/');
}
