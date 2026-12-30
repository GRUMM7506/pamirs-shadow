import type { RoomDef } from './room';

export const WAVES_ROOM = 't_waves';
export const WAVES_GATE = 'ab:double';
export const WAVES_MASK = ['111', '001'] as const;
export const WAVES_LAYOUT = {
  spoor: { spoor: [0, 40, 44], waves: [89, 6, 10] },
  spoorBank: { landing: [1, 4, 45], board: [5, 7, 44], catwalk: [8, 27, 43] },
  net: [13, 16, 0],
  start: [86, 10],
  gong: [73, 10],
  rope: [79, 10],
  pattern: [71, 10],
  arena: [32, 69, 11],
  banks: [[32, 48, 11], [54, 69, 11]],
  refuge: [47, 53, 8],
  underpass: {
    west: [61, 64], east: [82, 85], treads: [11, 14, 17, 20],
    floor: 23, wet: [69, 22, 77, 22], bridge: [68, 78, 21],
  },
} as const;

export function isAuthoredWaves(r: Pick<RoomDef, 'id' | 'x' | 'y' | 'w' | 'h' | 'footprint'>): boolean {
  return r.id === WAVES_ROOM && r.x === 8 && r.y === 18 && r.w === 3 && r.h === 2
    && r.footprint?.join('/') === WAVES_MASK.join('/');
}
