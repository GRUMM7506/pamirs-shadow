/**
 * Обновление установленной игры (PWA).
 * Новый service worker скачивает свежую сборку в фоне и ждёт. Включается он кнопкой «Обновить игру»,
 * чтобы не подменять файлы под уже идущей игрой. После включения страница перезагружается.
 */

/** Ровно то, что нужно от регистрации SW — так модуль проверяется в тестах без браузера. */
export interface SwWorker {
  state: string;
  postMessage(m: unknown): void;
  addEventListener(t: 'statechange', f: () => void): void;
}
export interface SwRegistration {
  installing: SwWorker | null;
  waiting: SwWorker | null;
  update(): Promise<unknown>;
  addEventListener(t: 'updatefound', f: () => void): void;
}
export interface SwContainer {
  controller: unknown;
  addEventListener(t: 'controllerchange', f: () => void): void;
}

export type CheckResult = 'ready' | 'none' | 'offline' | 'unsupported';

let reg: SwRegistration | null = null;
let sw: SwContainer | null = null;
let waiting: SwWorker | null = null;
let applying = false;
let reload: () => void = () => location.reload();

/** Свежая сборка скачана и ждёт включения. */
export const updateReady = (): boolean => waiting !== null;
/** Игра работает через service worker (проверять обновления есть смысл). */
export const updateSupported = (): boolean => reg !== null;

function track(w: SwWorker | null): void {
  if (!w) return;
  const done = (): void => {
    // первая установка (контроллера ещё нет) — это не обновление
    if (w.state === 'installed' && sw?.controller) waiting = w;
  };
  done();
  w.addEventListener('statechange', done);
}

export function initUpdate(r: SwRegistration, c: SwContainer, onReload?: () => void): void {
  reg = r;
  sw = c;
  waiting = null;
  applying = false;
  if (onReload) reload = onReload;
  track(r.waiting);
  track(r.installing);
  r.addEventListener('updatefound', () => track(r.installing));
  c.addEventListener('controllerchange', () => {
    if (applying) reload();
  });
}

/** Спросить сервер о новой версии и дождаться, пока она скачается. */
export async function checkUpdate(timeoutMs = 20000): Promise<CheckResult> {
  if (!reg) return 'unsupported';
  if (waiting) return 'ready';
  try {
    await reg.update();
  } catch {
    return 'offline';
  }
  const w = reg.installing ?? reg.waiting;
  if (!w) return 'none';
  track(w);
  if (w.state === 'installed') return waiting ? 'ready' : 'none';
  return new Promise((res) => {
    const t = setTimeout(() => res(waiting ? 'ready' : 'none'), timeoutMs);
    w.addEventListener('statechange', () => {
      if (w.state === 'installed' || w.state === 'redundant') {
        clearTimeout(t);
        res(waiting ? 'ready' : 'none');
      }
    });
  });
}

/** Включить скачанную версию и перезапустить игру. */
export function applyUpdate(): boolean {
  if (!waiting) return false;
  applying = true;
  waiting.postMessage('skip');
  // если событие смены контроллера потеряется — всё равно перезапустимся
  setTimeout(() => reload(), 4000);
  return true;
}

/** Фоновая проверка: при запуске, при возврате в игру и раз в полчаса. */
export function watchUpdates(): void {
  const poke = (): void => void checkUpdate().catch(() => undefined);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') poke();
  });
  setInterval(poke, 30 * 60 * 1000);
}

/** Метка сборки: версия и короткий хэш коммита. */
export const BUILD = `v${__VERSION__}${__COMMIT__ ? ' · ' + __COMMIT__ : ''}`;

/** Игру на этом устройстве уже запускали (известно после `justUpdated`). */
export let playedBefore = false;

/** Если игра только что обновилась — вернуть строку для тоста (один раз). */
export function justUpdated(): string | null {
  try {
    const prev = localStorage.getItem('pamir-build');
    playedBefore = prev !== null;
    localStorage.setItem('pamir-build', BUILD);
    return prev && prev !== BUILD ? `Игра обновлена: ${BUILD}` : null;
  } catch {
    return null;
  }
}
