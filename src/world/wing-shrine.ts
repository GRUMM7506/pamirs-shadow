import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const WING_SHRINE_ROOM = 'k_shrine';

export function isAuthoredWingShrine(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === WING_SHRINE_ROOM && def.w === 3 && def.h === 2 &&
    def.footprint?.join('/') === '111/001';
}

/** Preserve an old earned ability, but do not start behind two closed chapter shutters. */
export function wingCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? WING_SHRINE_ROOM : SOGD_NAMES.room;
}

export function canTakeWings(flags: Record<string, number>, feet: { bottom: number; cx: number; onGround: boolean },
  altar: { bottom: number; cx: number }): boolean {
  return publicNames(flags) && feet.onGround && Math.abs(feet.bottom - altar.bottom) < 3 &&
    Math.abs(feet.cx - altar.cx) < 18;
}
