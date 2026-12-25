import {TILE} from '../config';
import {windGust} from '../game/player';
import type {RoomDef} from './room';

export const PAMIR_TRACK02_ROOM='p_track_02';
export const PAMIR_TRACK02_MASK=['0011','1110'] as const;
export const PAMIR_TRACK02_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK02_WIND=.30;
export const TRACK02_PHASE_OFFSET=157;
export const PAMIR_TRACK02_LAYOUT={
  prior:[59,40,44],west:[0,23,27],start:[5,27],first:[21,27],second:[100,9],sail:[74,9],
  gaps:[[24,26,28],[95,97,10]],
  zones:[[22,31,20,31],[92,99,3,14]],
  lowerBanks:[[1,23,28],[27,39,28],[40,53,25],[54,67,28],[68,78,25],[79,88,28]],
  lowerNet:[24,26,32],lowerRecovery:[24,25,30],
  shaft:{span:[82,88],treads:[10,13,16,19,22,25,28]},
  upperBanks:[[68,94,10],[98,112,10]],upperNet:[89,117,15],upperRecovery:[113,117,13],upperNearRecovery:[97,98,13],
  track03:[73,76,0],
  priorCollar:{step:[56,57,43],floor:[58,59,45]},
} as const;
export function isAuthoredPamirTrack02(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK02_ROOM&&r.x===30&&r.y===-14&&r.w===4&&r.h===2&&r.footprint?.join('/')===PAMIR_TRACK02_MASK.join('/');
}
export function pamirTrack02Wind(px:number,py:number,time:number):number{
  const x=px/TILE,y=py/TILE;
  for(const [i,[l,r,t,b]] of PAMIR_TRACK02_LAYOUT.zones.entries())
    if(x>=l&&x<r&&y>=t&&y<b)return (i===0?-1:1)*PAMIR_TRACK02_WIND*windGust(time+(i===0?0:TRACK02_PHASE_OFFSET));
  return 0;
}
