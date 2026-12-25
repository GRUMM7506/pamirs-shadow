import type {RoomDef} from './room';
export const FANN_PAPER_ROOM='k_paper';
export const FANN_PAPER_MASK=['11','10'] as const;
export const FANN_PAPER_ENTRY_GATE='all:boss:leopard,hisor_watch_kept,h_ledger_witnessed';
export const FANN_PAPER_EXIT_GATE='design:discover_k_paper';
export const FANN_PAPER_LAYOUT={
 cave:[73,76,0],bottom:[13,16,33],east:[59,6,10],ledger:[0,6,10],
 start:[19,28],lamp:[24,10],control:[24,10],beamSource:[24,9],seam:[34,8],
 seamSupport:[35,5,35,8],page:[41,10],latch:[23,28],read:[23,28],
 shaft:[13,16],shaftTreads:[11,14,17,20,23,26,29,32],caveTreads:[3,6,8],
 ledgerShelf:[14,16,11],ledgerSafe:[7,10],
} as const;
export function isAuthoredFannPaper(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
 return r.id===FANN_PAPER_ROOM&&r.x===-17&&r.y===8&&r.w===2&&r.h===2&&r.footprint?.join('/')===FANN_PAPER_MASK.join('/');
}
