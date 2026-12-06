/** Дополнительные сущности (NPC, фрески, боссы) — подключаются по мере готовности. */
import type { EntDef } from '../world/room';
import type { Entity } from './entity';
import type { Play } from './play';

export function spawnExtra(def: EntDef, p: Play): Entity | null {
  void def;
  void p;
  return null;
}
