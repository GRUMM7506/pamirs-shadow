import { isSolid, T } from '../engine/tilemap';
import { parseRoom, type RoomDef } from './room';

/**
 * Опоры арен, на которые герой не может встать, — с теми умениями, с которыми стража побеждают.
 * Кормится снимками из validateWorld({ onReach }): последний снимок до получения флага стража.
 * Возвращает «комната → список недосягаемых отрезков» (пусто — всё достижимо).
 */
export function arenaReach(rooms: readonly RoomDef[]): {
  onReach: (keys: ReadonlySet<string>, stand: Map<string, Set<string>>) => void;
  result: () => Map<string, string[]>;
} {
  const arenas = new Map<string, string>();
  for (const r of rooms) for (const e of r.ents ?? []) if (e.type === 'boss') arenas.set(`flag:boss:${String(e.boss)}`, r.id);
  const last = new Map<string, Set<string>>();
  return {
    onReach(keys, stand) {
      for (const [flag, rid] of arenas) if (!keys.has(flag) && stand.has(rid)) last.set(rid, stand.get(rid)!);
    },
    result() {
      const out = new Map<string, string[]>();
      for (const [rid, got] of last) {
        const m = parseRoom(rooms.find((r) => r.id === rid)!).map;
        const segs: string[] = [];
        // опора: скала или настил, над ней два тайла пустоты; нижний пол тоже проверяется
        const sup = (x: number, y: number): boolean =>
          (isSolid(m.raw(x, y)) || m.raw(x, y) === T.ONEWAY) && !isSolid(m.raw(x, y - 1)) && m.raw(x, y - 1) !== T.ONEWAY && m.raw(x, y - 1) !== T.SPIKE && !isSolid(m.raw(x, y - 2));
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
