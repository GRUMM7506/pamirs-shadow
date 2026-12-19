import { TILE } from '../config';
import type { RoomDef } from './room';
import { FANN_ECHO_FLAG } from './fann-echo';
import { FANN_ROOTS_ROOM } from './fann-roots';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_DARK_ROOM = 'k_boss';
export const FANN_DARK_MASK = ['1111111','0000001'] as const;
// All combat positions use the same dry stone floor, not the lowest atlas cell.
export const DARK_ARENA = { floor:11, shutterLeft:20, shutterRight:61, wakeLeft:24, wakeRight:57 } as const;

export const DARK_SHOT_BOUNDS=[(DARK_ARENA.shutterLeft+1)*TILE,DARK_ARENA.shutterRight*TILE] as const;

export function isAuthoredFannDark(def: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return def.id===FANN_DARK_ROOM && def.w===7 && def.h===2 &&
    def.footprint?.join('/')===FANN_DARK_MASK.join('/');
}

export function darkWon(flags: Record<string,number>, bosses: readonly string[]): boolean {
  return (flags['boss:dark']??0)>0 || bosses.includes('dark');
}

export function darkCheckpoint(flags: Record<string,number>, bosses: readonly string[]): string {
  if(!publicNames(flags))return SOGD_NAMES.room;
  return (flags[FANN_ECHO_FLAG]??0)>0 || darkWon(flags,bosses) ? FANN_DARK_ROOM : FANN_ROOTS_ROOM;
}

export function darkWake(p:{cx:number;bottom:number;onGround:boolean}, flags:Record<string,number>): boolean {
  return (flags[FANN_ECHO_FLAG]??0)>0 && p.onGround &&
    Math.abs(p.bottom-DARK_ARENA.floor*TILE)<=1 &&
    p.cx>=DARK_ARENA.wakeLeft*TILE && p.cx<=DARK_ARENA.wakeRight*TILE;
}

export function darkArenaX(x:number,width=0): number {
  return Math.max((DARK_ARENA.shutterLeft+1)*TILE+width/2+4,
    Math.min(DARK_ARENA.shutterRight*TILE-width/2-4,x));
}
