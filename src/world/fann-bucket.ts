import type { RoomDef } from './room';
import { bellowsCheckpoint, FANN_BELLOWS_ROOM } from './fann-bellows';
import type { siphonCheckpoint } from './fann-siphon';

export const FANN_BUCKET_ROOM='k_bucket';
export const FANN_BUCKET_MASK=['110','010','010','010','011','001','001'] as const;
export function isAuthoredFannBucket(def:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return def.id===FANN_BUCKET_ROOM && def.w===3 && def.h===7 && def.footprint?.join('/')===FANN_BUCKET_MASK.join('/');
}
export function bucketCheckpoint(save:Parameters<typeof siphonCheckpoint>[0]):string {
  const upstream=bellowsCheckpoint(save);
  return upstream===FANN_BELLOWS_ROOM?FANN_BUCKET_ROOM:upstream;
}
