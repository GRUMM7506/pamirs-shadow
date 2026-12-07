/** Дополнительные сущности: стражи, NPC, фрески, торговец. */
import type { EntDef } from '../world/room';
import type { Entity } from './entity';
import type { Play } from './play';
import { spawnBoss } from './entities/bosses';
import './entities/bosses2';
import { Fresco, Merchant, Npc } from './entities/npcs';
import { rafikRoom } from './lore';

export function spawnExtra(def: EntDef, p: Play): Entity | null {
  switch (def.type) {
    case 'boss':
      return spawnBoss(p, String(def.boss), def.x, def.y);
    case 'npc': {
      const id = String(def.id);
      if (id === 'rafik' && rafikRoom(p.save) !== p.def.id) return null;
      return new Npc(p, def.x, def.y, id);
    }
    case 'fresco':
      return new Fresco(p, def.x, def.y, String(def.id));
    case 'merchant':
      return new Merchant(p, def.x, def.y, typeof def.shop === 'string' ? def.shop : 'city');
    default:
      return null;
  }
}
