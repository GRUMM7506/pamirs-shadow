/** Сохранения: сериализация, миграция версий, слоты в localStorage, экспорт/импорт. */
import type { Ability } from './player';

export const SAVE_VERSION = 3;
export const SLOTS = 3;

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
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadSlot(slot: number, st = storage()): SaveData | null {
  const t = st?.getItem(KEY(slot));
  if (!t) return null;
  try {
    return deserialize(t);
  } catch {
    return null;
  }
}

export function writeSlot(slot: number, s: SaveData, st = storage()): void {
  st?.setItem(KEY(slot), serialize(s));
}

export function deleteSlot(slot: number, st = storage()): void {
  st?.removeItem(KEY(slot));
  st?.removeItem('pamir_shadow_trail_' + slot);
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

/** Импорт из файла: открывает диалог, возвращает данные. */
export function importSave(): Promise<SaveData | null> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = (): void => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      f.text()
        .then((t) => resolve(deserialize(t)))
        .catch(() => resolve(null));
    };
    inp.click();
  });
}
