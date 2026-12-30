import {expedition,atlas} from '../world/expedition-mode';
import { isClassic95 } from '../world/classic-profile';
import { saveRoomBounds } from './classic-checkpoint';
/**
 * Перенос прогресса на другое устройство: всё, что помнит это устройство, — одной строкой.
 * Сервера у игры нет, поэтому строку несёт сам игрок: ссылкой, кодом из буфера или файлом.
 * В перенос входят три слота, достижения, открытый хардкор и рекорд «Боя со стражами».
 * Настройки (клавиши, тач, качество) и призраки остаются на устройстве: они про него, а не про игрока.
 */
import { MOVE, TILE } from '../config';
import { CELL_H, CELL_W } from '../world/room';
import { getRoom } from '../world/world';
import { completion } from './completion';
import { deleteSlot, deserialize, loadSlot, migrate, SAVE_VERSION, serialize, SLOTS, storage, STORE, storeSet, writeSlot, type SaveData, type Storage } from './save';

export interface Bundle {
  v: 1;
  slots: (SaveData | null)[];
  /** id открытых достижений. */
  ach: string[];
  /** Игра пройдена хотя бы раз. */
  cleared: boolean;
  /** Рекорд «Боя со стражами» в кадрах, 0 — нет. */
  rush: number;
  /** Слот, в который играли последним (-1 — ни в какой). */
  last: number;
}

/** Почему код не подошёл — строкой, которую можно показать игроку. */
export class TransferError extends Error {}

const PREFIX = 'TP1';
/** Защита от чрезмерно больших кодов и распаковки недоверенных данных. */
const MAX_TRANSFER_TEXT = 1_000_000;
const MAX_TRANSFER_BYTES = 4 * 1024 * 1024;
/** Параметр ссылки: …/#perenos=<код>. */
export const LINK_PARAM = 'perenos';

function readJson<T>(st: Storage | null, key: string, fallback: T): T {
  try {
    const t = st?.getItem(key);
    return t ? (JSON.parse(t) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Собрать всё, что есть на этом устройстве. */
export function collectBundle(st: Storage | null = storage()): Bundle {
  const slots: (SaveData | null)[] = [];
  for (let i = 0; i < SLOTS; i++) slots.push(loadSlot(i, st));
  const ach = readJson<unknown>(st, STORE.ach, []);
  const last = Number(st?.getItem(STORE.last) ?? -1);
  return {
    v: 1,
    slots,
    ach: Array.isArray(ach) ? ach.filter((a): a is string => typeof a === 'string') : [],
    cleared: st?.getItem(STORE.cleared) === '1',
    rush: Math.max(0, Number(st?.getItem(STORE.rush) ?? 0) || 0),
    last: Number.isInteger(last) && last >= 0 && last < SLOTS ? last : -1,
  };
}
/** Есть ли что переносить. */
export function bundleEmpty(b: Bundle): boolean {
  return b.slots.every((s) => !s) && b.ach.length === 0 && !b.cleared && b.rush === 0;
}

// ─────────── Кодирование ───────────
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function toB64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2]! + B64[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
    if (b !== undefined) out += B64[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
    if (c !== undefined) out += B64[c & 63]!;
  }
  return out;
}
function fromB64(text: string): Uint8Array {
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let acc = 0;
  let bits = 0;
  let n = 0;
  for (const ch of text) {
    const v = B64.indexOf(ch);
    if (v < 0) throw new TransferError('В коде посторонние знаки — скопируй его целиком.');
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[n++] = (acc >> bits) & 255;
    }
  }
  return out.subarray(0, n);
}
/** Контрольная сумма (FNV-1a): ловит обрезанный или испорченный код. */
function check(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(7, '0');
}

type StreamCtor = new (format: 'deflate-raw') => { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> };
async function pump(bytes: Uint8Array, Ctor: StreamCtor, maxOutputBytes = Number.POSITIVE_INFINITY): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new Ctor('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxOutputBytes) {
        await reader.cancel();
        throw new TransferError('Код переноса слишком большой — проверь его источник.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
const zipper = (): StreamCtor | null => (typeof CompressionStream !== 'undefined' ? (CompressionStream as unknown as StreamCtor) : null);
const unzipper = (): StreamCtor | null => (typeof DecompressionStream !== 'undefined' ? (DecompressionStream as unknown as StreamCtor) : null);

/**
 * Код переноса: `TP1z.<данные>.<сумма>` (сжатый) или `TP1j.…` (если браузер сжимать не умеет).
 * Только буквы, цифры, «-», «_» и точки: такой код переживает мессенджеры и адресную строку.
 */
export async function encodeBundle(b: Bundle, compress = true): Promise<string> {
  const json = JSON.stringify({ ...b, slots: b.slots.map((s) => (s ? (JSON.parse(serialize(s)) as unknown) : null)) });
  const raw = new TextEncoder().encode(json);
  const Z = compress ? zipper() : null;
  let kind = 'j';
  let bytes: Uint8Array = raw;
  if (Z) {
    try {
      bytes = await pump(raw, Z);
      kind = 'z';
    } catch {
      bytes = raw;
    }
  }
  const body = toB64(bytes);
  return `${PREFIX}${kind}.${body}.${check(body)}`;
}

/** Достать код из чего угодно вставленного: сам код, ссылка с ним, с пробелами и переносами строк. */
export function extractCode(text: string): string | null {
  const flat = text.replace(/\s+/g, '');
  const m = /TP\d[a-z]\.[A-Za-z0-9_-]+\.[a-z0-9]+/.exec(flat);
  return m ? m[0] : null;
}

type SaveRoomBounds = (id: string) => { w: number; h: number } | undefined;
const activeSaveBounds: SaveRoomBounds = id => saveRoomBounds(id, { classic95: isClassic95(), lookup: getRoom });

/** Сохранение из чужих рук: типы на месте, комната существует — иначе игра упадёт уже после приёма. */
export function sane(s: SaveData, lookup: SaveRoomBounds = activeSaveBounds): boolean {
  const dropped = s.dropped;
  const droppedRoom = dropped && typeof dropped === 'object' && !Array.isArray(dropped) && typeof dropped.room === 'string' ? lookup(dropped.room) : undefined;
  const droppedOk = dropped === null || (
    !!dropped && typeof dropped === 'object' && !Array.isArray(dropped) && !!droppedRoom &&
    // Переход проверяет центр героя, а тень сохраняет левый край его хитбокса.
    Number.isFinite(dropped.x) && dropped.x >= -MOVE.hitboxW / 2 && dropped.x < droppedRoom.w * CELL_W * TILE &&
    Number.isFinite(dropped.y) && dropped.y >= 0 && dropped.y < droppedRoom.h * CELL_H * TILE &&
    Number.isSafeInteger(dropped.amount) && dropped.amount > 0
  );
  const nums = [s.maxHp, s.heartShards, s.lightMax, s.coins, s.slotsMax, s.time, s.deaths, s.ngPlus];
  const lists = [s.abilities, s.visited, s.collected, s.bosses, s.amulets, s.equipped, s.frescoes];
  return (
    typeof s.room === 'string' &&
    !!lookup(s.room) &&
    typeof s.saveId === 'string' &&
    nums.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) &&
    lists.every((l) => l.every((x) => typeof x === 'string')) &&
    Object.values(s.flags).every((v) => typeof v === 'number') &&
    typeof s.splits === 'object' &&
    s.splits !== null &&
    droppedOk
  );
}

/**
 * Сохранение из файла (пункт «Импорт»). null — это не сохранение игры: чужой JSON, файл от более
 * новой версии, битые данные. Миграция сама достроит любой объект до «новой игры», поэтому версия
 * и комната проверяются в самом файле, до неё.
 */
export function readSaveFile(text: string, lookup: SaveRoomBounds = activeSaveBounds): SaveData | null {
  try {
    const raw = JSON.parse(text) as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const v = raw.version;
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > SAVE_VERSION) return null;
    if (typeof raw.room !== 'string' || !lookup(raw.room)) return null;
    const s = migrate(raw);
    return sane(s, lookup) ? s : null;
  } catch {
    return null;
  }
}

export async function decodeBundle(text: string, lookup: SaveRoomBounds = activeSaveBounds): Promise<Bundle> {
  if (text.length > MAX_TRANSFER_TEXT) throw new TransferError('Код переноса слишком большой — проверь его источник.');
  const code = extractCode(text);
  if (!code) throw new TransferError(/TP\d[a-z]\./.test(text) ? 'Код обрезан — скопируй его целиком.' : 'Это не код переноса.');
  const [head, body, sum] = code.split('.') as [string, string, string];
  if (!head.startsWith(PREFIX)) throw new TransferError('Код от другой версии игры — обнови игру на обоих устройствах.');
  if (check(body) !== sum) throw new TransferError('Код обрезан или испорчен — скопируй его целиком.');
  let bytes = fromB64(body);
  if (head.endsWith('z')) {
    const U = unzipper();
    if (!U) throw new TransferError('Браузер не умеет распаковать код — обнови его.');
    try {
      bytes = await pump(bytes, U, MAX_TRANSFER_BYTES);
    } catch (error) {
      if (error instanceof TransferError) throw error;
      throw new TransferError('Код испорчен — скопируй его заново.');
    }
  } else if (bytes.byteLength > MAX_TRANSFER_BYTES) {
    throw new TransferError('Код переноса слишком большой — проверь его источник.');
  }
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    throw new TransferError('Код испорчен — скопируй его заново.');
  }
  if (typeof raw !== 'object' || raw === null || !Array.isArray(raw.slots)) throw new TransferError('В коде нет сохранений.');
  const slots: (SaveData | null)[] = [];
  for (let i = 0; i < SLOTS; i++) {
    const s = (raw.slots as unknown[])[i];
    if (!s || typeof s !== 'object') {
      slots.push(null);
      continue;
    }
    let save: SaveData;
    try {
      save = deserialize(JSON.stringify(s));
    } catch {
      throw new TransferError('Код испорчен — скопируй его заново.');
    }
    if (!sane(save, lookup)) throw new TransferError('Эта версия игры не понимает сохранение из кода — обнови игру.');
    slots.push(save);
  }
  const last = Number(raw.last);
  return {
    v: 1,
    slots,
    ach: Array.isArray(raw.ach) ? raw.ach.filter((a): a is string => typeof a === 'string') : [],
    cleared: !!raw.cleared,
    rush: Math.max(0, Number(raw.rush) || 0),
    last: Number.isInteger(last) && last >= 0 && last < SLOTS ? last : -1,
  };
}

/** Ссылка, которая сама предложит перенос, когда её откроют. Код — в «#…»: на сервер он не уходит. */
export function linkFor(code: string, base: string): string {
  const requested = new URLSearchParams(base.split('#', 1)[0]!.split('?', 2)[1] ?? '').get('world');
  const explicit = requested === 'classic' || requested === 'expedition' || requested === 'atlas' ? '?world=' + requested : '';
  return `${base.replace(/[#?].*$/, '')}${explicit}#${LINK_PARAM}=${code}`;
}
/** То, что стоит в адресе после «#perenos=», если страницу открыли по ссылке переноса (как есть, без проверки). */
export function payloadFromHash(hash: string): string | null {
  const m = new RegExp(`[#&]${LINK_PARAM}=([^&]*)`).exec(hash);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]!);
  } catch {
    return m[1]!;
  }
}
/** Оставить в переносе один слот (остальное общее — как было). */
export function onlySlot(b: Bundle, slot: number): Bundle {
  return { ...b, slots: b.slots.map((s, i) => (i === slot ? s : null)), last: b.last === slot ? slot : -1 };
}

// ─────────── Приём ───────────
export interface SlotDiff {
  slot: number;
  /** Что придёт (null — в переносе слот пуст, здешний не тронем). */
  come: { pct: number; time: number; room: string } | null;
  /** Что лежит здесь сейчас. */
  here: { pct: number; time: number; room: string } | null;
  /** Здешний слот продвинут дальше пришедшего: стоит предупредить. */
  loses: boolean;
}
const brief = (s: SaveData | null): SlotDiff['come'] => (s ? { pct: completion(s,expedition&&!atlas), time: s.time, room: s.room } : null);

/** Что изменится, если принять перенос: по слотам. */
export function diffBundle(b: Bundle, st: Storage | null = storage()): SlotDiff[] {
  return b.slots.map((s, i) => {
    const come = brief(s);
    const here = brief(loadSlot(i, st));
    return { slot: i, come, here, loses: !!come && !!here && (here.pct > come.pct || (here.pct === come.pct && here.time > come.time)) };
  });
}

/**
 * Принять перенос. Непустые слоты из переноса заменяют здешние (пустые ничего не стирают),
 * достижения складываются, открытый хардкор остаётся открытым, из двух рекордов берётся лучший.
 */
export function applyBundle(b: Bundle, st: Storage | null = storage()): { slots: number; ach: number } {
  if (!st) return { slots: 0, ach: 0 };
  let slots = 0;
  b.slots.forEach((s, i) => {
    if (!s) return;
    deleteSlot(i, st); // вместе со здешним призраком: он от другого пути
    if (writeSlot(i, s, st)) slots++;
  });
  const mine = readJson<unknown>(st, STORE.ach, []);
  const set = new Set(Array.isArray(mine) ? (mine as string[]) : []);
  const before = set.size;
  for (const a of b.ach) set.add(a);
  if (set.size > before) storeSet(STORE.ach, JSON.stringify([...set]), st);
  if (b.cleared || b.slots.some((s) => !!s?.flags.cleared)) storeSet(STORE.cleared, '1', st);
  const best = Number(st.getItem(STORE.rush) ?? 0) || 0;
  if (b.rush > 0 && (!best || b.rush < best)) storeSet(STORE.rush, String(b.rush), st);
  // «Продолжить» на новом устройстве ведёт в перенесённое: в тот же слот, что и там, иначе — в первый пришедший
  const cont = b.last >= 0 && b.slots[b.last] ? b.last : b.slots.findIndex((s) => !!s);
  if (cont >= 0) storeSet(STORE.last, String(cont), st);
  return { slots, ach: set.size - before };
}
