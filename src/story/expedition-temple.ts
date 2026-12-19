import type { SaveData } from '../game/save';
import { local } from './lost-address';

export const TEMPLE_LAMP = 'temple';
export const TEMPLE_OPEN = TEMPLE_LAMP + ':open';

export function templeLampSolved(s: SaveData): boolean {
  // Unlike the decorative sprite’s coordinate key, this condition survived
  // the map rebuild. It belongs to the single-lamp Temple, not other puzzles.
  return (s.flags[TEMPLE_OPEN] ?? 0) > 0;
}

export function templeLampOpened(): string {
  return local(
    'Храмовая лампа зажглась. Внутренняя решётка поднялась.',
    'Чароғаки маъбад фурӯзон шуд. Панҷараи дарунӣ боло рафт.',
    'The temple lamp is lit. The inner grille has lifted.',
  );
}
