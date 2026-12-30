import type {RoomDef} from './room';

export const RESONANCE_LIFT_ROOM='k_resonance_01';
export const RESONANCE_LIFT_LEGACY_MASK=['110','011','010','011'] as const;
// Solid roof above the real lift shaft: keep all rock and local coordinates,
// but do not advertise two unplayable ceiling cells on the atlas.
export const RESONANCE_LIFT_MASK=['000','011','010','011'] as const;
export const RESONANCE_LIFT_LAYOUT={
  mirror:[89,23,27],arch:[89,57,61],start:[78,27],
  upperSign:[58,27],lowerSign:[57,61],
  lift:{x:42,y:62,w:9,dy:-34,period:610},
  shaft:[42,22,50,62],bottom:63,upperDock:[51,88,28],lowerDock:[51,73,62],archApron:[74,88,62],
} as const;
export function isAuthoredResonanceLift(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  const shape=r.footprint?.join('/');
  return r.id===RESONANCE_LIFT_ROOM&&r.zone==='caves'&&r.x===-31&&r.y===14&&r.w===3&&r.h===4&&
    (shape===RESONANCE_LIFT_MASK.join('/')||shape===RESONANCE_LIFT_LEGACY_MASK.join('/'));
}
