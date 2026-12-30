import type { RoomDef } from './room';
import { FANN_SALT_LIFT_BRAKE, FANN_SALT_LIFT_ROOM, saltLiftCheckpoint } from './fann-salt-lift';

export const FANN_SCALE_ROOM='k_scale';
export const FANN_SCALE_LEGACY_MASK=['011','001','011','010','110','100','100','100','100','110','010','010','010','011','001','001','011'] as const;
export const FANN_SCALE_MASK=['001','001','011','010','110','100','100','100','100','110','010','010','010','011','001','001','011'] as const;

export function isAuthoredFannScale(def:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=def.footprint?.join('/');
  return def.id===FANN_SCALE_ROOM && def.zone==='caves' && def.x===-35 && def.y===-7 && def.w===3 && def.h===17 &&
    (mask===FANN_SCALE_MASK.join('/')||mask===FANN_SCALE_LEGACY_MASK.join('/'));
}

export function scaleCheckpoint(save:Parameters<typeof saltLiftCheckpoint>[0]):string {
  const upstream=saltLiftCheckpoint(save);
  return upstream===FANN_SALT_LIFT_ROOM&&(save.flags[FANN_SALT_LIFT_BRAKE]??0)>0 ? FANN_SCALE_ROOM : upstream;
}
