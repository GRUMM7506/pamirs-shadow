import type { RoomDef } from './room';
import { FANN_WELL_ROOM, wellCheckpoint } from './fann-well';

/** Механический люк запасного хода между подземным ручьём и Корнями гор. */
export const FANN_DRAIN_LATCH = 'k_fann_drain_latch';

export const FANN_DRAIN_ROOM = 'k_fann_drain';
export const FANN_DRAIN_MASK = ['11','01','11'] as const;

export function isAuthoredFannDrain(def: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return def.id===FANN_DRAIN_ROOM && def.w===2 && def.h===3 &&
    def.footprint?.join('/')===FANN_DRAIN_MASK.join('/');
}

// The new dry hatch grants nothing. An imported slot must not be returned
// into a Well where neither of its earlier exits is available.
export function drainCheckpoint(flags: Record<string,number>, bosses: readonly string[]): string {
  const upstream=wellCheckpoint(flags,bosses);
  return upstream===FANN_WELL_ROOM ? FANN_DRAIN_ROOM : upstream;
}
