import { TILE } from '../config';
import { T, isSolid, type Tilemap } from '../engine/tilemap';

/**
 * Выход из ямы вверх: куда поставить героя в верхней комнате.
 * Герой влетает снизу в проём пола; раньше он оказывался в воздухе над проёмом и часто падал обратно.
 * Теперь ищем ближайший край пола у проёма — на нём герой и встаёт.
 * Одна функция для игры и для проверки мира, чтобы они не разошлись.
 */

/** Насколько далеко вбок от проёма искать край (тайлы). */
export const LEDGE_REACH = 4;
/** Насколько выше места входа может быть край (тайлы). */
export const LEDGE_RISE = 6;

/**
 * @param tx0, ty0 — тайл, где герой влетел (столбец центра, строка ног).
 * @param side — с какой стороны искать: −1 влево, 1 вправо.
 * @param open — тайл проходим для тела героя (не скала и не шипы).
 * @param standable — в этом тайле герой может стоять (ноги в строке ty, опора под ней, голова свободна).
 */
export function exitLedge(
  tx0: number,
  ty0: number,
  side: -1 | 1,
  open: (tx: number, ty: number) => boolean,
  standable: (tx: number, ty: number) => boolean,
): { tx: number; ty: number } | null {
  for (let k = 0; k <= LEDGE_REACH; k++) {
    const tx = tx0 + side * k;
    for (let dy = 0; dy <= LEDGE_RISE; dy++) {
      const ty = ty0 - dy;
      // подняться в проёме до строки ty (голова — строкой выше)…
      if (!open(tx0, ty) || !open(tx0, ty - 1)) break;
      // …и пройти вбок по строкам ty−1..ty
      let clear = true;
      for (let x = tx0 + side; clear && k > 0 && x !== tx + side; x += side) if (!open(x, ty) || !open(x, ty - 1)) clear = false;
      if (clear && standable(tx, ty)) return { tx, ty };
    }
  }
  return null;
}

/**
 * Край у проёма на настоящей карте комнаты (с воротами и прочей динамикой).
 * (x, y, w, h) — хитбокс героя, только что влетевшего снизу; prefer — сторона, куда он смотрит.
 * Возвращает позицию хитбокса стоя на краю или null (вплыл в воду, края рядом нет — летит как раньше).
 */
export function ledgeOnMap(map: Tilemap, x: number, y: number, w: number, h: number, prefer: number): { x: number; y: number } | null {
  const tx0 = Math.floor((x + w / 2) / TILE);
  const ty0 = Math.min(map.h - 1, Math.floor((y + h - 1) / TILE));
  if (map.raw(tx0, ty0) === T.WATER || map.raw(tx0, ty0 - 1) === T.WATER) return null;
  const rock = (tx: number, ty: number): boolean => isSolid(map.raw(tx, ty)) || map.solidRect(tx * TILE, ty * TILE, TILE, TILE);
  const open = (tx: number, ty: number): boolean => {
    const t = map.raw(tx, ty);
    return !rock(tx, ty) && t !== T.SPIKE && t !== T.LAVA;
  };
  const empty = (tx: number, ty: number): boolean => open(tx, ty) && map.raw(tx, ty) !== T.ONEWAY && map.raw(tx, ty) !== T.WATER;
  const standable = (tx: number, ty: number): boolean => {
    if (ty + 1 >= map.h || !empty(tx, ty) || !empty(tx, ty - 1)) return false;
    return rock(tx, ty + 1) || map.raw(tx, ty + 1) === T.ONEWAY;
  };
  const first: -1 | 1 = prefer < 0 ? -1 : 1;
  const spot = exitLedge(tx0, ty0, first, open, standable) ?? exitLedge(tx0, ty0, -first as -1 | 1, open, standable);
  if (!spot) return null;
  return { x: spot.tx * TILE + Math.floor((TILE - w) / 2), y: (spot.ty + 1) * TILE - h };
}
