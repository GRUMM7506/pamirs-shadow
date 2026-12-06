/** Фабрика сущностей по описанию из данных комнаты. */
import type { EntDef } from '../world/room';
import type { Entity } from './entity';
import type { Play } from './play';

export function spawnEntity(def: EntDef, p: Play): Entity | null {
  void p;
  switch (def.type) {
    default:
      return null;
  }
}
