/** Формат комнат как данных + разбор ASCII. */
import { T, Tilemap } from '../engine/tilemap';
import type { ZoneId } from './zones';

export const CELL_W = 30;
export const CELL_H = 17;

export interface EntDef {
  type: string;
  x: number;
  y: number;
  /** Произвольные параметры: вид врага, текст, id предмета, и т.п. */
  [k: string]: unknown;
}

/** Ручной декоративный объект, без коллизий. x/y — тайл опоры (пол или потолок). */
export interface DecorationDef {
  kind: string;
  x: number;
  y: number;
  far?: boolean;
}

export interface RoomDef {
  id: string;
  zone: ZoneId;
  /** Положение на карте мира (в клетках). */
  x: number;
  y: number;
  /** Размер в клетках. */
  w: number;
  h: number;
  /** Missing = full rectangle. Each 1 owns a 30 × 17 tile cell. */
  footprint?: string[];
  platformRating?: number;
  puzzleRating?: number;
  rows: string[];
  ents?: EntDef[];
  /** Буквы в сетке → сущности (локально для комнаты). */
  legend?: Record<string, Omit<EntDef, 'x' | 'y'>>;
  name?: string;
  dark?: number;
  /** Seed автоматического среднего плана; без значения — хэш id комнаты. */
  scenerySeed?: number;
  /** Плотность автоматического среднего плана: 0 — нет, 1 — обычная, 2 — повышенная. */
  sceneryDensity?: number;
  /** Дополнительный ручной средний план. Плотность 0 оставляет только его и архитектуру. */
  decorations?: DecorationDef[];
  /** false отключает только декоративные силуэты переднего плана комнаты. */
  foreground?: boolean;
  /** Смещение нижнего переднего плана в пикселях; положительное — вниз. */
  foregroundOffset?: number;
  music?: string;
  /** Комната-арена босса. */
  boss?: string;
  /** Без фонового неба (закрытое помещение). */
  indoor?: boolean;
  /** Ветер (px/кадр, ±). */
  wind?: number;
  /** Подсказка на карте. */
  note?: string;
  /** Тайная комната: на карте появляется, только когда герой в ней побывал. */
  secret?: boolean;
}

/** Символы тайлов. Всё остальное — сущности (по легенде). */
export const TILE_CHARS: Record<string, number> = {
  '.': T.EMPTY,
  ' ': T.EMPTY,
  '#': T.SOLID,
  '=': T.ONEWAY,
  '^': T.SPIKE,
  '~': T.WATER,
  '%': T.BREAK,
  L: T.LAVA,
  I: T.ICE,
  '?': T.FAKE,
  ':': T.EMPTY,
  w: T.WATER,
};

/** Глобальная легенда сущностей по умолчанию. */
export const DEFAULT_LEGEND: Record<string, Omit<EntDef, 'x' | 'y'>> = {
  P: { type: 'start' },
  S: { type: 'save' },
  $: { type: 'coins', amount: 5 },
  '*': { type: 'heart' },
  '+': { type: 'vessel' },
  o: { type: 'anchor' },
  C: { type: 'crystal' },
  // враги
  c: { type: 'enemy', kind: 'crawler' },
  d: { type: 'enemy', kind: 'drone' },
  x: { type: 'enemy', kind: 'spitter' },
  h: { type: 'enemy', kind: 'hopper' },
  v: { type: 'enemy', kind: 'bat' },
  g: { type: 'enemy', kind: 'shield' },
  f: { type: 'enemy', kind: 'fish' },
  j: { type: 'enemy', kind: 'jelly' },
  r: { type: 'enemy', kind: 'crab' },
  a: { type: 'enemy', kind: 'guardian' },
  t: { type: 'enemy', kind: 'turret' },
  z: { type: 'enemy', kind: 'swarm' },
  u: { type: 'enemy', kind: 'lurker' },
  q: { type: 'enemy', kind: 'cbug' },
  i: { type: 'enemy', kind: 'wisp' },
  y: { type: 'enemy', kind: 'wolf' },
  e: { type: 'enemy', kind: 'eagle' },
  G: { type: 'enemy', kind: 'golem' },
  K: { type: 'enemy', kind: 'knight' },
};

export interface ParsedRoom {
  def: RoomDef;
  map: Tilemap;
  back: Uint8Array;
  ents: EntDef[];
}

export function roomTileSize(def: RoomDef): { tw: number; th: number } {
  return { tw: def.w * CELL_W, th: def.h * CELL_H };
}

export function parseRoom(def: RoomDef): ParsedRoom {
  const { tw, th } = roomTileSize(def);
  const map = new Tilemap(tw, th);
  const back = new Uint8Array(tw * th);
  const ents: EntDef[] = [];
  const legend = { ...DEFAULT_LEGEND, ...(def.legend ?? {}) };
  for (let y = 0; y < th; y++) {
    const row = def.rows[y] ?? '';
    for (let x = 0; x < tw; x++) {
      if (def.footprint && !ownsTile(def, x, y)) {
        map.data[y * tw + x] = T.SOLID;
        continue;
      }
      const ch = row[x] ?? '#';
      const t = TILE_CHARS[ch];
      if (t !== undefined) {
        map.data[y * tw + x] = t;
        if (ch === ':' || ch === 'w') back[y * tw + x] = 1;
      } else {
        const e = legend[ch];
        if (e) ents.push({ ...e, x, y } as EntDef);
        // под сущностью — пусто; но рыба в воде не должна оставлять в ней квадратную дыру:
        // вода слева, вода сверху или вода справа — сразу или за соседними буквами-сущностями.
        // Вода только снизу не считается: буква над поверхностью стоит в воздухе.
        let rx = x + 1;
        while (rx < tw && TILE_CHARS[row[rx] ?? '#'] === undefined) rx++;
        const wet = (x > 0 && map.data[y * tw + x - 1] === T.WATER) || (y > 0 && map.data[(y - 1) * tw + x] === T.WATER) || TILE_CHARS[row[rx] ?? '#'] === T.WATER;
        map.data[y * tw + x] = wet ? T.WATER : T.EMPTY;
        if (x > 0 && back[y * tw + x - 1]) back[y * tw + x] = 1;
      }
    }
  }
  for (const e of def.ents ?? []) ents.push({ ...e });
  return { def, map, back, ents };
}

/** Проверка размеров сетки (для тестов и валидатора). */
export function checkRoomShape(def: RoomDef): string[] {
  const errs: string[] = [];
  const { tw, th } = roomTileSize(def);
  if (def.rows.length !== th) errs.push(`${def.id}: строк ${def.rows.length}, нужно ${th}`);
  def.rows.forEach((r, i) => {
    if (r.length !== tw) errs.push(`${def.id}: строка ${i} длиной ${r.length}, нужно ${tw}`);
  });
  for (const [v, min, max] of [[def.platformRating, 1, 10], [def.puzzleRating, 0, 5]] as const) {
    if (v !== undefined && (!Number.isInteger(v) || v < min || v > max))
      errs.push(def.id + ': оценка должна быть целым числом ' + min + '…' + max);
  }
  const mask = def.footprint;
  if (!mask) return errs;
  const fail = (message: string) => errs.push(def.id + ': ' + message);
  if (!Array.isArray(mask) || mask.length !== def.h || mask.some((s) => typeof s !== 'string' || s.length !== def.w || /[^01]/.test(s))) {
    fail('неверная маска комнаты');
    return errs;
  }
  const left = new Set<number>();
  mask.forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (v === '1') left.add(y * def.w + x);
    }),
  );
  const first = left.values().next().value;
  if (first === undefined) fail('пустая форма');
  else {
    const queue = [first];
    left.delete(first);
    for (const i of queue) {
      const x = i % def.w;
      for (const n of [i - def.w, i + def.w, x ? i - 1 : -1, x + 1 < def.w ? i + 1 : -1]) if (left.delete(n)) queue.push(n);
    }
    if (left.size) fail('части формы не связаны по стороне');
  }
  for (const e of [...(def.ents ?? []), ...(def.decorations ?? [])]) {
    if (!ownsTile(def, e.x, e.y)) fail('опора в вырезе ' + e.x + ',' + e.y);
  }
  for (let y = 0; y < th; y++)
    for (let x = 0; x < tw; x++) {
      if (!ownsTile(def, x, y) && !/^[#. ]$/.test(def.rows[y]?.[x] ?? '#')) {
        fail('содержимое в вырезе ' + x + ',' + y);
        return errs;
      }
    }
  return errs;
}

export function ownsCell(r: RoomDef, x: number, y: number): boolean {
  return x >= 0 && x < r.w && y >= 0 && y < r.h && (!r.footprint || r.footprint[y]?.[x] === '1');
}

export function ownsTile(r: RoomDef, x: number, y: number): boolean {
  return ownsCell(r, Math.floor(x / CELL_W), Math.floor(y / CELL_H));
}

/** Only true boundaries. x,y are on the owning side, in local tiles. */
export function* boundaries(r: RoomDef) {
  for (let j = 0; j < r.h; j++)
    for (let i = 0; i < r.w; i++) {
      if (!ownsCell(r, i, j)) continue;
      for (const [side, dx, dy] of [
        ['l', -1, 0],
        ['r', 1, 0],
        ['u', 0, -1],
        ['d', 0, 1],
      ] as const) {
        if (ownsCell(r, i + dx, j + dy)) continue;
        yield { i, j, side, dx, dy, x: i * CELL_W + (dx > 0 ? CELL_W - 1 : 0), y: j * CELL_H + (dy > 0 ? CELL_H - 1 : 0), length: dx ? CELL_H : CELL_W };
      }
    }
}

export function mapAnchor(r: RoomDef): [number, number] {
  const x = r.w / 2,
    y = r.h / 2;
  if (!r.footprint) return [x, y];
  // The travel marker must point to the actual stop, never to a shop in a cutout.
  const tea = r.ents?.find((e) => e.type === 'save');
  if (tea) {
    const i = Math.floor(tea.x / CELL_W), j = Math.floor(tea.y / CELL_H);
    if (ownsCell(r, i, j)) return [i + 0.5, j + 0.5];
  }
  let best = Infinity,
    point: [number, number] = [x, y];
  for (let j = 0; j < r.h; j++)
    for (let i = 0; i < r.w; i++) {
      if (!ownsCell(r, i, j)) continue;
      const dist = (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2;
      if (dist < best) {
        best = dist;
        point = [i + 0.5, j + 0.5];
      }
    }
  return point;
}
