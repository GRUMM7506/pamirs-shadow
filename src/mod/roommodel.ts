/**
 * Комната для редактора: сетка знаков-тайлов и отдельный список сущностей.
 * В файлах комнат сущности часто стоят буквами прямо в сетке (легенда); здесь они вынуты в список,
 * а под ними — тот тайл, который игра и так подставила бы. Туда и обратно комната не меняется:
 * `parseRoom(toDef(toModel(r)))` даёт те же тайлы, тот же фон и те же сущности в том же порядке.
 */
import { T } from '../engine/tilemap';
import { CELL_H, CELL_W, parseRoom, type EntDef, type RoomDef } from '../world/room';
import type { ZoneId } from '../world/zones';

/** Знаки тайлов, которыми рисует редактор (в файле комнаты — они же). */
export const TILES: { ch: string; name: string }[] = [
  { ch: '.', name: 'Пусто' },
  { ch: '#', name: 'Стена' },
  { ch: '=', name: 'Настил (снизу проходим)' },
  { ch: '^', name: 'Шипы' },
  { ch: '~', name: 'Вода' },
  { ch: 'L', name: 'Лава' },
  { ch: 'I', name: 'Лёд' },
  { ch: '%', name: 'Ломкая стена' },
  { ch: '?', name: 'Фальшивая стена (тайный проход)' },
  { ch: ':', name: 'Задняя стена (пусто, но за спиной кладка)' },
  { ch: 'w', name: 'Вода у задней стены' },
];
const CHAR_OF: Record<number, string> = { [T.SOLID]: '#', [T.ONEWAY]: '=', [T.SPIKE]: '^', [T.BREAK]: '%', [T.LAVA]: 'L', [T.ICE]: 'I', [T.FAKE]: '?' };

export interface Model {
  def: RoomDef;
  tw: number;
  th: number;
  tiles: string[][];
  ents: EntDef[];
}

export function toModel(def: RoomDef): Model {
  const pr = parseRoom(def);
  const tw = pr.map.w;
  const th = pr.map.h;
  const tiles: string[][] = [];
  for (let y = 0; y < th; y++) {
    const row: string[] = [];
    for (let x = 0; x < tw; x++) {
      const t = pr.map.data[y * tw + x]!;
      const back = pr.back[y * tw + x] === 1;
      row.push(t === T.EMPTY ? (back ? ':' : '.') : t === T.WATER ? (back ? 'w' : '~') : (CHAR_OF[t] ?? '.'));
    }
    tiles.push(row);
  }
  return { def: { ...def }, tw, th, tiles, ents: pr.ents.map((e) => ({ ...e })) };
}

/** Комната в том виде, в каком она ложится в набор: сетка без букв-сущностей, все сущности списком. */
export function toDef(m: Model): RoomDef {
  const d = m.def;
  const out: RoomDef = { id: d.id, zone: d.zone, x: d.x, y: d.y, w: d.w, h: d.h, rows: m.tiles.map((r) => r.join('')), ents: m.ents.map((e) => ({ ...e })) };
  if (d.platformRating !== undefined) out.platformRating = d.platformRating;
  if (d.puzzleRating !== undefined) out.puzzleRating = d.puzzleRating;
  if (d.footprint) out.footprint = [...d.footprint];
  if (d.name !== undefined) out.name = d.name;
  if (typeof d.dark === 'number') out.dark = d.dark;
  if (d.scenerySeed !== undefined) out.scenerySeed = d.scenerySeed;
  if (d.sceneryDensity !== undefined) out.sceneryDensity = d.sceneryDensity;
  if (d.decorations?.length) out.decorations = d.decorations.map((v) => ({ ...v }));
  if (d.foreground !== undefined) out.foreground = d.foreground;
  if (d.foregroundOffset !== undefined) out.foregroundOffset = d.foregroundOffset;
  if (d.music) out.music = d.music;
  if (d.boss) out.boss = d.boss;
  if (d.indoor) out.indoor = true;
  if (d.wind) out.wind = d.wind;
  if (d.note) out.note = d.note;
  if (d.secret) out.secret = true;
  return out;
}

/** Комната одной строкой — так сравниваем правленую со встроенной. */
export const canon = (def: RoomDef): string => JSON.stringify(toDef(toModel(def)));

/** Пустая комната: стены по краю, пол в два тайла. */
export function blankRoom(id: string, zone: ZoneId, x: number, y: number, w: number, hh: number): RoomDef {
  const tw = w * CELL_W;
  const th = hh * CELL_H;
  const rows: string[] = [];
  for (let r = 0; r < th; r++) rows.push(r === 0 || r >= th - 2 ? '#'.repeat(tw) : '#' + '.'.repeat(tw - 2) + '#');
  return { id, zone, x, y, w, h: hh, rows, ents: [], name: 'Новая комната' };
}

