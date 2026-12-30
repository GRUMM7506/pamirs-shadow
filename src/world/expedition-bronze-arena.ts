import { TILE } from '../config';

// Interior faces of the two bronze shutters; the outer galleries stay safe.
export const BRONZE_ARENA = {
  left: 15 * TILE,
  right: 45 * TILE,
  floor: 12 * TILE,
  wakeLeft: 18.5 * TILE,
  wakeRight: 41 * TILE,
} as const;

export function isExpeditionBronzeRoom(def: { id: string; w: number; h: number }): boolean {
  return def.id === 'r_boss' && def.w === 8 && def.h === 2;
}

export function onBronzeArenaFloor(player: { cx: number; bottom: number; onGround: boolean }): boolean {
  return player.onGround &&
    player.cx >= BRONZE_ARENA.wakeLeft && player.cx <= BRONZE_ARENA.wakeRight &&
    Math.abs(player.bottom - BRONZE_ARENA.floor) <= 1;
}
