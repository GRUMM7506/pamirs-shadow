import type { RoomDef } from './room';

export const PAMIR_CAMP_ROOM = 'p_camp';
export const PAMIR_CAMP_MASK = ['10','11','10'] as const;
export const CAMP_LEDGE_SEAL = { x:0, y:40, h:5, floor:45 } as const;
export const CAMP_LEDGE_SEAL_FLAG = 'seal:p_camp:0,40';
export const CAMP_LEDGE_PASSAGE_KEY = 'secret:v_ledge:28,13';
export const LEDGE_CAMP_FACE = [89,6,10] as const;

export function isAuthoredPamirCamp(d: Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return d.id===PAMIR_CAMP_ROOM&&d.x===10&&d.y===-8&&d.w===2&&d.h===3&&
    d.footprint?.join('/')===PAMIR_CAMP_MASK.join('/');
}

export function isPamirCampLedge(d: Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return d.id==='v_ledge'&&d.x===7&&d.y===-6&&d.w===3&&d.h===3&&
    d.footprint?.join('/')==='001/111/101';
}

export function campLedgeSealOpen(s: {flags:Record<string,number>;collected:readonly string[]}):boolean {
  // Classic broke the same seal from its eastern face, in a different grid.
  return (s.flags[CAMP_LEDGE_SEAL_FLAG]??0)>0||(s.flags['pass:p_camp|v_ledge']??0)>0||
    s.collected.includes('wall:v_ledge:28,13')||s.collected.includes('wall:v_ledge:28,14');
}
