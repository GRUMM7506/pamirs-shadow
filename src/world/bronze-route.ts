import { CRYPT, cryptLampsSolved } from './crypt-lamps';
import { SOGD_SHUTTERS } from './sogd-shutters';

export const BRONZE_ROOM = 'r_boss';
export const BRONZE_WEST_ROUTE = 'all:' + CRYPT.open + ',' + SOGD_SHUTTERS;

export function bronzeWestReady(flags: Record<string, number>): boolean {
  return cryptLampsSolved(flags) && (flags[SOGD_SHUTTERS] ?? 0) > 0;
}

export function bronzeAlreadyWon(flags: Record<string, number>, bosses: readonly string[]): boolean {
  return (flags['boss:bronze'] ?? 0) > 0 || bosses.includes('bronze');
}
