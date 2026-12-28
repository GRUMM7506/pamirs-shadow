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

// The east gallery is wholly within the old massif. The same two outside
// mouths and the original combat deck remain the only campaign passages.
export const DARK_MEMORY_GATE = 'all:boss:dark';
export const DARK_MEMORY = {
  gate: [108,6,5],
  cuts: [
    [108,6,108,10],[109,3,133,10],
    [134,2,144,8],[145,3,166,10],[167,4,179,12],
    [180,3,208,12],[181,13,192,31],[200,13,208,31],
    [193,13,199,20],[193,29,199,31],
  ],
  treads: [
    [181,192,13],[193,199,13],[200,208,13],
    [181,192,16],[181,192,19],[181,192,22],[181,192,25],[181,192,28],[181,192,31],
    [200,208,16],[200,208,19],[200,208,22],[200,208,25],[200,208,28],[200,208,31],
  ],
  notes: [[116,10],[151,10],[175,12],[196,31],[205,27]],
} as const;

export function darkMemoryMounted(def: Pick<RoomDef,'id'|'w'|'h'|'footprint'|'rows'|'ents'>): boolean {
  if(!isAuthoredFannDark(def))return false;
  const [x,y,h]=DARK_MEMORY.gate;
  const gates=def.ents?.filter(e=>e.type==='gate'&&e.flag===DARK_MEMORY_GATE)??[];
  return gates.length===1&&gates[0]!.x===x&&gates[0]!.y===y&&gates[0]!.h===h&&
    (gates[0]!.w??1)===1&&gates[0]!.style==='stone'&&def.rows[y-1]?.[x]==='#'&&
    def.rows[y+h]?.[x]==='#'&&Array.from({length:h},(_,i)=>def.rows[y+i]?.[x]).every(t=>t==='.')&&
    DARK_MEMORY.treads.every(([l,r,f])=>def.rows[f]?.slice(l,r+1)==='='.repeat(r-l+1));
}

export function isAuthoredFannDark(def: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return def.id===FANN_DARK_ROOM && def.w===7 && def.h===2 &&
    def.footprint?.join('/')===FANN_DARK_MASK.join('/');
}

export function darkWon(flags: Record<string,number>, bosses: readonly string[]): boolean {
  return (flags['boss:dark']??0)>0 || bosses.includes('dark');
}

/** Render-only consequence: not mana, a lantern, an ability, or changed AI.
 * The battle and Glow corridor retain their exact original illumination. */
export function darkMemoryAmbient(base:number,cx:number,flags:Record<string,number>,bosses:readonly string[],locked:boolean):number {
  if(locked||!darkWon(flags,bosses)||cx<=109*TILE)return base;
  const progress=Math.min(1,(cx/TILE-109)/5);
  return base+(Math.min(base,.38)-base)*progress;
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
