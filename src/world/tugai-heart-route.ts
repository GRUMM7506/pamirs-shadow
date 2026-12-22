import {TILE} from '../config';
import type {RoomDef} from './room';
export const TUGAI_HEART_ROOM='t_heart';
export const TUGAI_HEART_MASK=['11111','00001'] as const;
export const TUGAI_HEART_COINS='coins:t_heart:54,14';
export const TUGAI_HEART_VESSEL='vessel:t_heart:56,14';
export const TUGAI_HEART_LAYOUT={
  oxbow:[0,6,10],start:[9,10],note:[43,10],wake:56,retreat:[53,6,12],
  boss:[74,9],vaultGate:[97,6,14],pool:[69,15,76,15],
  lane:[61,92,15],roots:[[63,70,12],[77,84,12]],
  blind:[129,25,136,28],coins:[131,28],vessel:[134,28],
} as const;
export function isAuthoredTugaiHeart(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_HEART_ROOM&&r.x===15&&r.y===13&&r.w===5&&r.h===2&&r.footprint?.join('/')===TUGAI_HEART_MASK.join('/');
}
export function tugaiAlbastyWon(s:{flags:Record<string,number>;bosses:readonly string[]}):boolean{
  return (s.flags['boss:albasty']??0)>0||s.bosses.includes('albasty');
}
export function tugaiHeartCacheEntered(p:{cx:number;cy:number}):boolean{
  const [l,t,r,b]=TUGAI_HEART_LAYOUT.blind;
  return p.cx>(l+.5)*TILE&&p.cx<(r+.5)*TILE&&p.cy>=t*TILE&&p.cy<(b+1)*TILE;
}
