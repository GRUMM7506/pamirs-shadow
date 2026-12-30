import type {RoomDef} from './room';

export const TUGAI_NET_ROOM='t_net';
export const TUGAI_NET_MASK=['0111','0101','1100','1000'] as const;
export const TUGAI_NET_GATE='ab:double';
export const TUGAI_NET_LAYOUT={
  spoor:[0,6,10],east:[119,23,27],waves:[13,16,0],bottom:[43,46,50],
  start:[106,27],control:[85,9],finish:[55,9],read:[55,9],
  knots:[[76,79,8],[69,72,6],[62,65,8]],
  banks:[[82,118,10],[31,58,10]],
  hammock:[[59,68,16],[73,81,16]],catch:[[59,68,16],[73,81,16]],
  partition:[69,12,72,15],
  recovery:[[59,62,13],[78,81,13]],
  rightShaft:{span:[102,110],treads:[10,13,16,19,22,25,28]},
  leftShaft:{span:[42,48],treads:[10,13,16,19,22,25,28,31,34,37,40,43,46,47]},
  wavesSteps:[[22,27,11],[19,21,8],[13,18,5],[13,16,3]],
  repair:[31,39,41,44],repairNote:[35,44],
  cotton:[0,40,44],
} as const;
export function isAuthoredTugaiNet(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_NET_ROOM&&r.x===7&&r.y===15&&r.w===4&&r.h===4&&r.footprint?.join('/')===TUGAI_NET_MASK.join('/');
}
