import type { RoomDef } from './room';

/** Editorial estimates. Never feed these numbers back into movement, enemy stats or rewards. */
export function challenge(r: RoomDef) {
  const city: Record<string, number> = { c_roof: 4, c_last_call: 8 };
  return { skill: r.platformRating ?? city[r.id], puzzle: r.puzzleRating };
}
