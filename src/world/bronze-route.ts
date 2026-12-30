import { CRYPT, cryptLampsSolved } from './crypt-lamps';
import { SOGD_SHUTTERS } from './sogd-shutters';
import { SOGD_EDICT } from './sogd-edict';
import { SOGD_CLOTH } from './sogd-cloth';
import { SOGD_NAMES } from './sogd-names';
import { SOGD_GATE_INSIDE, SOGD_GATE_TOP } from './sogd-evacuation';

export const BRONZE_ROOM = 'r_boss';
export const BRONZE_WEST_ROUTE = 'all:' + CRYPT.open + ',' + SOGD_SHUTTERS;
export const RUIN_DROP_ROOM = 'r_deep';
export const EDICT_ROOM = SOGD_EDICT.room;
export const CLOTH_ROOM = SOGD_CLOTH.room;
export const WEST_GATE_ROOM = SOGD_GATE_TOP;
export const GATE_INSIDE_ROOM = SOGD_GATE_INSIDE;
export const CISTERN_ROOM = 'r_sogd_cistern';
export const NAMES_ROOM = SOGD_NAMES.room;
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

/** Imported records keep their content, but not access to a route never opened. */
export function postBronzeCheckpoint(room: string, flags: Record<string, number>, bosses: readonly string[]): string {
  const approach = ruinDropCheckpoint(flags, bosses);
  return approach === RUIN_DROP_ROOM ? room : approach;
}
