import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_MAZE_ROOM = 'k_maze';
export const FANN_MAZE_MASK = ['1111', '0001', '0011'] as const;

export function isAuthoredFannMaze(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === FANN_MAZE_ROOM && def.w === 4 && def.h === 3 &&
    def.footprint?.join('/') === FANN_MAZE_MASK.join('/');
}

// Do not infer the public reading from old visits, abilities or evidence.
export function mazeCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? FANN_MAZE_ROOM : SOGD_NAMES.room;
}
