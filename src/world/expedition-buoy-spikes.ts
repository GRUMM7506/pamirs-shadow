import type { RoomDef } from './room';

// These authored wet beds have water immediately above floor-mounted traps.
// Do not reinterpret dry, wall or ceiling traps, even in another lake room.
const wetBeds = {
  l_guide_inlet: [-18, -8, '10/11'],
  l_guide_current: [-21, -7, '111/100/110'],
  l_guide_bell: [-22, -8, '11/10/10/10/10'],
} as const;

export function hasExpeditionSubmergedSpikes(def: Pick<RoomDef, 'id' | 'zone' | 'x' | 'y' | 'footprint'>): boolean {
  if (def.zone !== 'lake') return false;
  const wet = wetBeds[def.id as keyof typeof wetBeds];
  return Array.isArray(wet) && def.x === wet[0] && def.y === wet[1] && def.footprint?.join('/') === wet[2];
}
