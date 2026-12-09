import { isSolid, T } from '../engine/tilemap';
import { parseRoom, type RoomDef } from './room';

/**
 * Опоры арен, на которые герой не может встать, — с теми умениями, с которыми стража побеждают.
 * Кормится снимками из validateWorld({ onReach }): последний снимок до получения флага стража.
 * Возвращает «комната → список недосягаемых отрезков» (пусто — всё достижимо) — для каждой арены мира,
 * в том числе той, где герой не встал ни на одну опору.
 */
export function arenaReach(rooms: readonly RoomDef[]): {
  onReach: (keys: ReadonlySet<string>, stand: Map<string, Set<string>>) => void;
  result: () => Map<string, string[]>;
} {
  const arenas = new Map<string, string>();
  // страж может стоять и буквой в сетке (легенда комнаты), а не только в списке сущностей
  for (const r of rooms) for (const e of parseRoom(r).ents) if (e.type === 'boss') arenas.set(`flag:boss:${String(e.boss)}`, r.id);
  const last = new Map<string, Set<string>>();
  return {
    onReach(keys, stand) {
      for (const [flag, rid] of arenas) if (!keys.has(flag) && stand.has(rid)) last.set(rid, stand.get(rid)!);
    },
    result() {
      const out = new Map<string, string[]>();
      const none = new Set<string>();
      for (const rid of new Set(arenas.values())) {
        const got = last.get(rid) ?? none;
        const m = parseRoom(rooms.find((r) => r.id === rid)!).map;
        const segs: string[] = [];
        // на опоре можно стоять: не шипы, не лава и не глубокая вода (брод в один тайл — можно), голова не в скале и не в опасности
        const feet = (x: number, y: number): boolean => {
          const t = m.raw(x, y);
          return !isSolid(t) && t !== T.ONEWAY && t !== T.SPIKE && t !== T.LAVA && !(t === T.WATER && m.raw(x, y - 1) === T.WATER);
        };
        const head = (x: number, y: number): boolean => {
          const t = m.raw(x, y);
          return !isSolid(t) && t !== T.SPIKE && t !== T.LAVA;
        };
        // опора: скала или настил, над ней два тайла пустоты; нижний пол тоже проверяется
        const sup = (x: number, y: number): boolean => (isSolid(m.raw(x, y)) || m.raw(x, y) === T.ONEWAY) && feet(x, y - 1) && head(x, y - 2);
        for (let y = 2; y < m.h; y++) {
          for (let x = 0; x < m.w; ) {
            if (!sup(x, y)) {
              x++;
              continue;
            }
            let x1 = x;
            while (x1 + 1 < m.w && sup(x1 + 1, y)) x1++;
            let ok = false;
            for (let xx = x; xx <= x1; xx++) if (got.has(`${xx},${y - 1}`)) ok = true;
            if (!ok) segs.push(`${x}–${x1}, строка ${y}`);
            x = x1 + 1;
          }
        }
        out.set(rid, segs);
      }
      return out;
    },
  };
}
