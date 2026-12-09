import { TILE } from '../config';
import { T, isSolid, type Tilemap } from '../engine/tilemap';

/**
 * Выход из ямы вверх: куда поставить героя в верхней комнате.
 * Герой влетает снизу в проём пола; раньше он оказывался в воздухе над проёмом и часто падал обратно.
 * Теперь ищем ближайший край пола у проёма — на нём герой и встаёт.
 * Одни правила для игры и для проверки мира (ledgeCell и ledgeSpot), чтобы они не разошлись.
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
 * Клетка глазами героя, вылезающего из ямы — одна раскладка для игры и для проверки мира:
 * 0 — пусто (и брод: вода в один тайл, по ней ходят), 1 — скала, 2 — шипы или лава,
 * 3 — глубокая вода, 4 — односторонняя площадка.
 */
export type LedgeCell = 0 | 1 | 2 | 3 | 4;

/** Тайл → клетка. above и below — тайлы над и под ним: по ним брод отличается от глубокой воды. */
export function ledgeCell(t: number, above: number | undefined, below: number | undefined): LedgeCell {
  if (isSolid(t)) return 1;
  if (t === T.SPIKE || t === T.LAVA) return 2;
  if (t === T.WATER) return above === T.WATER || below === T.WATER ? 3 : 0;
  return t === T.ONEWAY ? 4 : 0;
}

/**
 * Край у проёма по раскладке клеток. Правила одни на игру и на проверку мира:
 * пройти можно сквозь всё, кроме скалы и шипов; стоять — в пустой клетке с пустой клеткой над головой,
 * на скале, на односторонней площадке или на «насесте» (вывеска, подвижная платформа).
 * Влетел в глубокую воду — края нет: дальше герой плывёт.
 * @param rows — высота комнаты в тайлах: в нижней строке стоять не на чем.
 * @param cell — клетка тайла; за пределами комнаты — скала (1).
 * @param perch — в этом тайле сверху лежит опора, которой нет среди тайлов.
 */
export function ledgeSpot(
  tx0: number,
  ty0: number,
  side: -1 | 1,
  rows: number,
  cell: (tx: number, ty: number) => LedgeCell,
  perch: (tx: number, ty: number) => boolean,
): { tx: number; ty: number } | null {
  if (cell(tx0, ty0) === 3 || cell(tx0, ty0 - 1) === 3) return null;
  const open = (tx: number, ty: number): boolean => {
    const c = cell(tx, ty);
    return c !== 1 && c !== 2;
  };
  const standable = (tx: number, ty: number): boolean => {
    if (ty + 1 >= rows || cell(tx, ty) !== 0 || cell(tx, ty - 1) !== 0) return false;
    const under = cell(tx, ty + 1);
    return under === 1 || under === 4 || perch(tx, ty + 1);
  };
  return exitLedge(tx0, ty0, side, open, standable);
}

/**
 * Край у проёма на настоящей карте комнаты (с воротами и прочей динамикой).
 * (x, y, w, h) — хитбокс героя, только что влетевшего снизу; prefer — сторона, куда он смотрит.
 * Возвращает позицию хитбокса стоя на краю или null (вплыл в воду, края рядом нет — летит как раньше).
 */
export function ledgeOnMap(map: Tilemap, x: number, y: number, w: number, h: number, prefer: number): { x: number; y: number } | null {
  const tx0 = Math.floor((x + w / 2) / TILE);
  const ty0 = Math.min(map.h - 1, Math.floor((y + h - 1) / TILE));
  const cell = (tx: number, ty: number): LedgeCell => {
    if (tx < 0 || tx >= map.w || ty < 0 || ty >= map.h) return 1;
    const c = ledgeCell(map.raw(tx, ty), map.raw(tx, ty - 1), map.raw(tx, ty + 1));
    // закрытые ворота и прочая динамика — та же скала
    return c !== 1 && map.solidRect(tx * TILE, ty * TILE, TILE, TILE) ? 1 : c;
  };
  // горящая вывеска или платформа: её верх лежит ровно по верху тайла
  const perch = (tx: number, ty: number): boolean => map.oneWayBelow(tx * TILE, ty * TILE, TILE);
  const first: -1 | 1 = prefer < 0 ? -1 : 1;
  const spot = ledgeSpot(tx0, ty0, first, map.h, cell, perch) ?? ledgeSpot(tx0, ty0, -first as -1 | 1, map.h, cell, perch);
  if (!spot) return null;
  return { x: spot.tx * TILE + Math.floor((TILE - w) / 2), y: (spot.ty + 1) * TILE - h };
}
