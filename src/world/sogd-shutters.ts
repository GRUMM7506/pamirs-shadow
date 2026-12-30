import type {RoomDef} from './room';

// Флаги двух стадий не меняют формат слота. Длина жилки нужна и симуляции, и валидатору.
export const SOGD_RAIL = 'r_sogd_rail';
export const SOGD_DAYLIGHT = 'r_sogd_daylight';
export const SOGD_SHUTTERS = 'r_sogd_shutters';
export const RAIL_STEPS = 13;

export const SOGD_RAIL_LEGACY_MASK=['11','10','11'] as const;
export const SOGD_RAIL_MASK=['10','10','11'] as const;
export function isAuthoredSogdRail(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=r.footprint?.join('/');
  return r.id==='r_sogd_rail'&&r.zone==='ruins'&&r.x===-28&&r.y===-2&&r.w===2&&r.h===3&&
    (mask===SOGD_RAIL_MASK.join('/')||mask===SOGD_RAIL_LEGACY_MASK.join('/'));
}
