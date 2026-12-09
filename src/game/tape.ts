/**
 * Своя кассета: музыкальный файл игрока. Лежит только в его браузере (IndexedDB) и никуда не уходит:
 * в игре чужой музыки нет, а свою каждый ставит себе сам. Настройки кассеты — в localStorage.
 */
import { sound, type OwnTape } from '../audio/sound';
import { storage, STORE } from './save';

export interface TapeMeta {
  /** Имя файла — показать в магнитофоне. */
  name: string;
  /** Вместо какой записи играет (id трека) или null — только в магнитофоне. */
  as: string | null;
  /** Приглушить голос (вычесть середину стерео). */
  novoice: boolean;
}

const DB = 'pamir_shadow_tape';
const BOX = 'tape';
/** Больше не берём: память телефона не резиновая. */
export const TAPE_MAX = 40 * 1024 * 1024;

function open(): Promise<IDBDatabase> {
  return new Promise((ok, fail) => {
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = (): void => void rq.result.createObjectStore(BOX);
    rq.onsuccess = (): void => ok(rq.result);
    rq.onerror = (): void => fail(rq.error ?? new Error('indexedDB'));
  });
}
async function box<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, fail) => {
      const rq = run(db.transaction(BOX, mode).objectStore(BOX));
      rq.onsuccess = (): void => ok(rq.result);
      rq.onerror = (): void => fail(rq.error ?? new Error('indexedDB'));
    });
  } finally {
    db.close();
  }
}

export function tapeMeta(): TapeMeta | null {
  try {
    const m = JSON.parse(storage()?.getItem(STORE.tape) ?? 'null') as Partial<TapeMeta> | null;
    if (!m || typeof m.name !== 'string') return null;
    return { name: m.name, as: typeof m.as === 'string' ? m.as : null, novoice: !!m.novoice };
  } catch {
    return null;
  }
}
function saveMeta(m: TapeMeta | null): void {
  try {
    if (m) storage()?.setItem(STORE.tape, JSON.stringify(m));
    else storage()?.removeItem(STORE.tape);
  } catch {
    /* ignore */
  }
}

let url: string | null = null;
function apply(m: TapeMeta | null): void {
  const t: OwnTape | null = m && url ? { url, as: m.as, novoice: m.novoice } : null;
  sound.tape(t);
}

/** При запуске игры: достать кассету из хранилища и отдать звуку. */
export async function loadTape(): Promise<void> {
  const m = tapeMeta();
  if (!m || typeof indexedDB === 'undefined') return;
  try {
    const blob = await box<Blob | undefined>('readonly', (s) => s.get('file') as IDBRequest<Blob | undefined>);
    if (!blob) return saveMeta(null);
    url = URL.createObjectURL(blob);
    apply(m);
  } catch {
    /* нет хранилища — нет кассеты */
  }
}

/** Вставить кассету: выбранный игроком файл. Возвращает текст ошибки или null. */
export async function insertTape(file: File): Promise<string | null> {
  if (!file.type.startsWith('audio/') && !/\.(mp3|ogg|oga|wav|m4a|aac|flac|opus|webm)$/i.test(file.name)) return 'Это не музыка. Нужен mp3, ogg, wav или m4a.';
  if (file.size > TAPE_MAX) return 'Файл больше 40 МБ — кассета не закроется.';
  try {
    await box('readwrite', (s) => s.put(file, 'file'));
  } catch {
    return 'Браузер не дал сохранить файл.';
  }
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(file);
  const old = tapeMeta();
  const m: TapeMeta = { name: file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 60), as: old?.as ?? null, novoice: old?.novoice ?? false };
  saveMeta(m);
  apply(m);
  return null;
}

/** Поменять настройки кассеты (вместо чего играет, без голоса). */
export function tuneTape(patch: Partial<Pick<TapeMeta, 'as' | 'novoice'>>): void {
  const m = tapeMeta();
  if (!m) return;
  const n = { ...m, ...patch };
  saveMeta(n);
  apply(n);
}

export async function ejectTape(): Promise<void> {
  saveMeta(null);
  sound.tape(null);
  if (url) URL.revokeObjectURL(url);
  url = null;
  try {
    await box('readwrite', (s) => s.delete('file'));
  } catch {
    /* ignore */
  }
}

/** Диалог выбора файла (вызывать по нажатию игрока). */
export function pickTape(): Promise<File | null> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'audio/*,.mp3,.ogg,.wav,.m4a,.aac,.flac,.opus';
    inp.onchange = (): void => resolve(inp.files?.[0] ?? null);
    inp.addEventListener('cancel', () => resolve(null));
    inp.click();
  });
}
