/** Фабрика сущностей по описанию из данных комнаты. */
import { TILE } from '../config';
import type { EntDef } from '../world/room';
import type { Entity } from './entity';
import type { Play } from './play';
import type { Ability } from './player';
import { ENEMY_TYPES } from './entities/enemies';
import { Anchor, CoinCache, Crystal, itemKey, LightBolt, SavePoint, ShadeCoins, Shrine, Sign, Upgrade } from './entities/items';
import { Current, Gate, HintZone, Lamp, Lever, MovingPlatform, NeonSign, RockSpawner } from './entities/mech';
import { spawnExtra } from './spawnextra';

const num = (v: unknown, d: number): number => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string): string => (typeof v === 'string' ? v : d);

export function spawnEntity(def: EntDef, p: Play): Entity | null {
  const { x, y } = def;
  const collected = (kind: string): string | null => {
    const key = itemKey(p, x, y, kind);
    return p.save.collected.includes(key) ? null : key;
  };
  switch (def.type) {
    case 'start':
      return null;
    case 'save':
      return new SavePoint(x, y, str(def.id, p.def.id));
    case 'coins': {
      const key = collected('coins');
      return key ? new CoinCache(x, y, num(def.amount, 5), key) : null;
    }
    case 'heart':
    case 'vessel': {
      const key = collected(def.type);
      return key ? new Upgrade(x, y, def.type, key) : null;
    }
    case 'shrine':
      return new Shrine(x, y, def.ability as Ability, p);
    case 'anchor':
      return new Anchor(x, y);
    case 'crystal':
      return new Crystal(x, y);
    case 'sign':
      return new Sign(x, y, str(def.text, '...'), def.wall === true);
    case 'enemy': {
      const C = ENEMY_TYPES[str(def.kind, 'crawler')];
      return C ? new C(p, x, y) : null;
    }
    case 'neon':
      return new NeonSign(p, x, y, num(def.w, 3), str(def.word, 'НОН'), str(def.color, '#ff3d8b'), num(def.period, 240), num(def.offset, 0), def.always === true);
    case 'gate':
      return new Gate(p, x, y, num(def.h, 3), str(def.flag, 'gate'), (def.style as 'bars' | 'stone' | 'light') ?? 'bars', num(def.w, 1));
    case 'lamp':
      return new Lamp(p, x, y, str(def.flag, 'lamp'), num(def.need, 1));
    case 'lever':
      return new Lever(p, x, y, str(def.flag, 'lever'));
    case 'current':
      return new Current(x, y, num(def.w, 4), num(def.h, 2), num(def.flow, 1));
    case 'rocks':
      return new RockSpawner(x, y, num(def.w, 6), num(def.every, 90));
    case 'platform':
      return new MovingPlatform(p, x, y, num(def.w, 3), num(def.dx, 0), num(def.dy, 0), num(def.period, 240));
    case 'hint':
      return new HintZone(x, y, num(def.w, 2), num(def.h, 3), str(def.text, ''), (def.need as string) ?? null);
    case 'lightbolt':
      return new LightBolt(num(def.px, 0), num(def.py, 0), num(def.dir, 1));
    case 'shade':
      return new ShadeCoins(x * TILE, y * TILE, num(def.amount, 0));
    default:
      return spawnExtra(def, p);
  }
}
