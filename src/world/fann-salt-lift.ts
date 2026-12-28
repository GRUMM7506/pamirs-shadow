import { bucketCheckpoint, FANN_BUCKET_ROOM } from './fann-bucket';
import type { RoomDef } from './room';

export const FANN_SALT_LIFT_ROOM = 'k_lift';
// The old west rim was nine completely solid, unconnected atlas cells.
export const FANN_SALT_LIFT_LEGACY_MASK = ['000011','000010','111110','100100','100100','100100','100100','100100','100100','111100'] as const;
export const FANN_SALT_LIFT_MASK = ['000011','000010','011110','000100','000100','000100','000100','000100','000100','001100'] as const;
export const FANN_SALT_LIFT_BRAKE = 'design:lift';

export const SALT_LIFT_LAYOUT = {
  bucket: [73, 76, 169],
  scale: [73, 76, 34],
  rail: [98, 8],
  docks: [159, 107, 42],
} as const;

export type SaltDock = 0 | 1 | 2;

export function saltLiftNext(dock: SaltDock, brakeReleased: boolean): SaltDock {
  if (dock === 0) return 1;
  if (dock === 1) return brakeReleased ? 2 : 0;
  return 0;
}

export function isAuthoredFannSaltLift(def: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return def.id === FANN_SALT_LIFT_ROOM && def.w === 6 && def.h === 10 &&
    [FANN_SALT_LIFT_MASK.join('/'),FANN_SALT_LIFT_LEGACY_MASK.join('/')].includes(def.footprint?.join('/')??'');
}

/** Renderer clipping only for the reclaimed contour, never arbitrary imports. */
export function isTrimmedFannSaltLift(def: Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>): boolean {
  return def.x===-36&&def.y===8&&isAuthoredFannSaltLift(def)&&def.footprint?.join('/')===FANN_SALT_LIFT_MASK.join('/');
}

export function saltLiftCheckpoint(save: Parameters<typeof bucketCheckpoint>[0]): string {
  const upstream = bucketCheckpoint(save);
  return upstream === FANN_BUCKET_ROOM ? FANN_SALT_LIFT_ROOM : upstream;
}
