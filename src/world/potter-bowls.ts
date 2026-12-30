import type {RoomDef} from './room';
import {isAuthoredMeasureMarket} from './market-measure';

/** Три чаши под навесом верхнего ряда, между самоваром и лавкой купца. */
export const BOWLS_LAYOUT={
  shelf:[104,27],
  bowls:[{x:100,mark:'cord'},{x:104,mark:'both'},{x:108,mark:'palms'}],
} as const;
export type BowlMark=(typeof BOWLS_LAYOUT.bowls)[number]['mark'];

export function isBowlMarket(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>|undefined):boolean{
  return isAuthoredMeasureMarket(r);
}
