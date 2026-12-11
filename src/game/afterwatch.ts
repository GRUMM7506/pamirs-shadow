import { isPriceEnding } from './price-ending';
import type { SaveData } from './save';

export const AFTERWATCH = {
  cloth: 'h_afterwatch_cloth',
  done: 'h_afterwatch_posted',
} as const;

export function canSeeAfterwatch(s: SaveData): boolean {
  return !!s.flags['boss:shadow'] && isPriceEnding(s.ending);
}

export function afterwatchGoal(s: SaveData): string | null {
  if (!canSeeAfterwatch(s) || s.flags[AFTERWATCH.done]) return null;
  return s.flags[AFTERWATCH.cloth]
    ? 'Поднимись к верхней раме Ворот Хисора и оставь знак для тех, кто придёт.'
    : 'Поднимись из Тронного зала через люк и подойди к столу у Ворот Хисора.';
}
