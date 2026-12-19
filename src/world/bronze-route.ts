import { CRYPT, cryptLampsSolved } from './crypt-lamps';
import { SOGD_SHUTTERS } from './sogd-shutters';

export const BRONZE_ROOM = 'r_boss';
export const BRONZE_WEST_ROUTE = 'all:' + CRYPT.open + ',' + SOGD_SHUTTERS;
export const RUIN_DROP_ROOM = 'r_deep';
// Not the temporary boss-arena grille: both shaft faces require a victory.
export const RUIN_DROP_GATE = 'all:boss:bronze';

export function bronzeWestReady(flags: Record<string, number>): boolean {
  return cryptLampsSolved(flags) && (flags[SOGD_SHUTTERS] ?? 0) > 0;
}

export function bronzeAlreadyWon(flags: Record<string, number>, bosses: readonly string[]): boolean {
  return (flags['boss:bronze'] ?? 0) > 0 || bosses.includes('bronze');
}

export function ruinDropCheckpoint(flags: Record<string, number>, bosses: readonly string[]): string {
  if (!bronzeWestReady(flags)) return CRYPT.room;
  return bronzeAlreadyWon(flags, bosses) ? RUIN_DROP_ROOM : BRONZE_ROOM;
}
