import { storagePrefix } from '../world/classic-profile';
/** Сохранения: сериализация, миграция версий, слоты в localStorage, экспорт/импорт. */
import type { RouteGuidanceMode } from './route-guidance';
import type { Ability } from './player';

export const SAVE_VERSION = 3;
export const SLOTS = 3;
export const HISOR_GUARDIANS = ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard'] as const;

/** Ключи того, что живёт в localStorage помимо слотов: общее для устройства. */
export const STORE = {
  /** Открытые достижения (JSON-массив id). */
  ach: 'pamir_shadow_ach',
  /** Игра пройдена хотя бы раз: открывает хардкор. */
  cleared: 'pamir_shadow_cleared',
  /** Рекорд «Боя со стражами», кадры. */
  rush: 'pamir_shadow_rush_best',
  /** Слот, в который играли последним. */
  last: 'pamir_shadow_last',
  /** Выбранный облик героя. */
  skin: 'pamir_shadow_skin',
  /** Правила «Боя со стражами», выбранные в прошлый раз. */
  rushCfg: 'pamir_shadow_rush_cfg',
  /** Какие записи игрок уже слышал (JSON-массив id треков) — для магнитофона. */
  heard: 'pamir_shadow_heard',
  /** Своя кассета: имя файла, вместо какой записи играть, «без голоса» (сам файл — в IndexedDB). */
  tape: 'pamir_shadow_tape',
} as const;

export interface DroppedCoins {
  room: string;
  x: number;
  y: number;
  amount: number;
}

export interface SaveData {
  version: number;
  /** Комната и чайхана, где сохранились. */
  room: string;
  saveId: string;
  /** Original interim-world address, preserved when Classic 95 resumes at a current samovar. */
  archivedCheckpoint?: { room: string; saveId: string };
  abilities: Ability[];
  maxHp: number;
  heartShards: number;
  lightMax: number;
  coins: number;
  dropped: DroppedCoins | null;
  /** Посещённые комнаты (для карты). */
  visited: string[];
  /** Подобранные предметы и открытые секреты. */
  collected: string[];
  flags: Record<string, number>;
  bosses: string[];
  amulets: string[];
  equipped: string[];
  slotsMax: number;
  frescoes: string[];
  /** Игровое время в кадрах. */
  time: number;
  deaths: number;
  /** Сплиты по зонам (кадры прихода). */
  splits: Record<string, number>;
  ngPlus: number;
  ending: string | null;
  /** Сложность: выбирается при новой игре. Старые сохранения — «нормальный». */
  difficulty: 'easy' | 'normal' | 'hard' | 'hardcore';
  /** Optional in saves made before Expedition route guidance. */
  routeGuidance?: RouteGuidanceMode;
}

export function newSave(): SaveData {
  return {
    version: SAVE_VERSION,
    room: 'c_roof',
    saveId: '',
    abilities: [],
    maxHp: 5,
    heartShards: 0,
    lightMax: 3,
    coins: 0,
    dropped: null,
    visited: [],
    collected: [],
    flags: {},
    bosses: [],
    amulets: [],
    equipped: [],
    slotsMax: 3,
    frescoes: [],
    time: 0,
    deaths: 0,
    splits: {},
    ngPlus: 0,
    ending: null,
    difficulty: 'normal',
  };
}

/** «Новая игра+»: новый круг с амулетами и ячейками прошлого. */
export function ngPlusSave(s: SaveData): SaveData {
  const n = newSave();
  n.ngPlus = s.ngPlus + 1;
  n.amulets = [...s.amulets];
  n.slotsMax = s.slotsMax;
  n.flags = { cleared: 1 };
  // купленные шнурки остаются купленными: их ячейки уже перешли в новый круг, второй раз лавка их не продаст
  for (const [k, v] of Object.entries(s.flags)) if (k.startsWith('shop:slot')) n.flags[k] = v;
  return n;
}

/** Миграция старых версий сохранений. */
export function migrate(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') throw new Error('Пустое сохранение');
  const d = raw as Record<string, unknown>;
  const v = typeof d.version === 'number' ? d.version : 1;
  const base = newSave();
  let out: Record<string, unknown> = { ...base, ...d };
  if (v < 2) {
    // v1: монеты назывались gold, способности — объект флагов
    if (typeof d.gold === 'number') out.coins = d.gold;
    if (d.abilities && !Array.isArray(d.abilities)) {
      out.abilities = Object.entries(d.abilities as Record<string, boolean>)
        .filter(([, on]) => on)
        .map(([k]) => k);
    }
    delete out.gold;
  }
  if (v < 3) {
    // v2: не было сплитов и NG+
    out.splits = (d.splits as Record<string, number>) ?? {};
    out.ngPlus = (d.ngPlus as number) ?? 0;
  }
  out.version = SAVE_VERSION;
  // защита типов
  const arr = (k: keyof SaveData): void => {
    if (!Array.isArray(out[k])) out[k] = [];
  };
  (['abilities', 'visited', 'collected', 'bosses', 'amulets', 'equipped', 'frescoes'] as const).forEach(arr);
  if (typeof out.flags !== 'object' || out.flags === null) out.flags = {};
  if (!['easy', 'normal', 'hard', 'hardcore'].includes(out.difficulty as string)) out.difficulty = 'normal';
  out = { ...out };
  return out as unknown as SaveData;
}

/** Старый слот мог записать победу только в списке. До входа в мир восстановим её
 * для шести печатей Хисора. Финал и необязательные бои этим не пересчитываются. */
export function restoreGuardianFlags(s: Pick<SaveData, 'flags' | 'bosses'>): void {
  for (const id of HISOR_GUARDIANS)
    if (s.bosses.includes(id) && !s.flags['boss:' + id]) s.flags['boss:' + id] = 1;
}

export function serialize(s: SaveData): string {
  return JSON.stringify(s);
}

export function deserialize(text: string): SaveData {
  return migrate(JSON.parse(text));
}

const KEY = (slot: number): string => `pamir_shadow_slot_${slot}`;

export interface Storage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    // Playtests may autosave, even when started directly in a room.
    const preview = import.meta.env?.DEV && typeof location !== 'undefined' &&
      new URLSearchParams(location.search).get('pack') === 'draft';
    const worldStoragePrefix = storagePrefix();
    if (!worldStoragePrefix && !preview) return localStorage;
    const prefix = worldStoragePrefix + (preview ? 'preview:' : '');
    return {
      getItem: k => localStorage.getItem(prefix + k),
      setItem: (k, v) => localStorage.setItem(prefix + k, v),
      removeItem: k => localStorage.removeItem(prefix + k),
    };
  } catch {
    return null;
  }
}

/**
 * Записать в хранилище. false — не вышло: хранилище закрыто (приватный режим, запрет в настройках)
 * или переполнено. Игра от этого не падает — просто не запомнит.
 */
export function storeSet(key: string, value: string, st = storage()): boolean {
  if (!st) return false;
  try {
    st.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Прочитать из хранилища; закрытое хранилище — то же, что пустое. */
export function storeGet(key: string, st = storage()): string | null {
  try {
    return st?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function storeRemove(key: string, st = storage()): void {
  try {
    st?.removeItem(key);
  } catch {
    /* нечего убирать */
  }
}

/** Сколько сердец у героя сейчас: свои и ещё одно от зерна граната, пока оно надето. */
export function maxHearts(s: Pick<SaveData, 'maxHp' | 'equipped'>): number {
  return s.maxHp + (s.equipped.includes('pomegranate') ? 1 : 0);
}

/** Exact local bytes seen by a title-menu operation. Never compare migrated
 * objects: another tab may have saved a new version or a new ghost trail. */
export interface SlotSnapshot {
  readonly save: string | null;
  readonly trail: string | null;
}
export function slotSnapshot(slot: number, st = storage()): SlotSnapshot {
  return { save: storeGet(KEY(slot), st), trail: storeGet('pamir_shadow_trail_' + slot, st) };
}
export function sameSlotSnapshot(a: SlotSnapshot, b: SlotSnapshot): boolean {
  return a.save === b.save && a.trail === b.trail;
}

export function loadSlot(slot: number, st = storage()): SaveData | null {
  const t = storeGet(KEY(slot), st);
  if (!t) return null;
  try {
    return deserialize(t);
  } catch {
    return null;
  }
}

/** Записать слот. false — сохранить не удалось (см. storeSet). */
export function writeSlot(slot: number, s: SaveData, st = storage()): boolean {
  return storeSet(KEY(slot), serialize(s), st);
}

/** Remove only this slot and its ghost trail in the current world's storage. */
export function deleteSlot(slot: number, st = storage()): boolean {
  if (!st || !Number.isInteger(slot) || slot < 0 || slot >= SLOTS) return false;
  const key = KEY(slot);
  const trail = 'pamir_shadow_trail_' + slot;
  try {
    st.removeItem(key);
    if (st.getItem(key) !== null) return false;
    st.removeItem(trail);
    return st.getItem(trail) === null;
  } catch {
    return false;
  }
}

/** Экспорт сохранения в файл (браузер). */
export function exportSave(s: SaveData, slot: number): void {
  const blob = new Blob([serialize(s)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ten-pamira-slot${slot + 1}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/**
 * Импорт из файла: открывает диалог и отдаёт текст выбранного файла. null — файл не выбрали;
 * пустая строка — файл не прочитался. Что в файле — проверяет readSaveFile (game/transfer.ts).
 */
export function pickSaveFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = (): void => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      f.text()
        .then((t) => resolve(t))
        .catch(() => resolve(''));
    };
    // окно выбора закрыли, ничего не выбрав
    inp.addEventListener('cancel', () => resolve(null));
    inp.click();
  });
}
