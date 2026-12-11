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
  removeEventListener(t: 'statechange', f: () => void): void;
}
export interface SwRegistration {
  installing: SwWorker | null;
  waiting: SwWorker | null;
  update(): Promise<unknown>;
}
export interface SwContainer {
  controller: unknown;
  addEventListener(t: 'controllerchange', f: () => void): void;
}

export type CheckResult = 'ready' | 'none' | 'offline' | 'retry' | 'unsupported';

let reg: SwRegistration | null = null;
let sw: SwContainer | null = null;
let initialController: unknown = null;
let checking: Promise<CheckResult> | null = null;
let applyTimer: ReturnType<typeof setTimeout> | null = null;
let reload: () => void = () => location.reload();

/** Совпадает с регистрацией даже после обновления из соседней вкладки. */
const readyWorker = (): SwWorker | null => sw?.controller && reg?.waiting?.state === 'installed' ? reg.waiting : null;
const alreadyActivated = (): boolean => Boolean(initialController && sw?.controller && sw.controller !== initialController);
export const updateReady = (): boolean => readyWorker() !== null || alreadyActivated();
export const updateSupported = (): boolean => reg !== null;

export function initUpdate(r: SwRegistration, c: SwContainer, onReload: () => void = () => location.reload()): void {
  reg = r;
  sw = c;
  initialController = c.controller;
  checking = null;
  if (applyTimer !== null) clearTimeout(applyTimer);
  applyTimer = null;
  reload = onReload;
  c.addEventListener('controllerchange', () => {
    if (sw !== c) return;
    // Первая установка не должна считаться обновлением.
    if (!initialController) initialController = c.controller;
    if (applyTimer !== null && alreadyActivated()) {
      clearTimeout(applyTimer);
      applyTimer = null;
      initialController = c.controller;
      reload();
    }
  });
}

/** Один запрос на вкладку; дедлайн охватывает и поиск, и скачивание. */
export function checkUpdate(timeoutMs = 20000): Promise<CheckResult> {
  const r = reg;
  if (!r) return Promise.resolve('unsupported');
  if (updateReady()) return Promise.resolve('ready');
  if (checking) return checking;
  let worker: SwWorker | null = null;
  let onState = (): void => {};
  const result = new Promise<CheckResult>((resolve) => {
    let done = false;
    const finish = (value: CheckResult): void => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      worker?.removeEventListener('statechange', onState);
      resolve(value);
    };
    const timer = setTimeout(() => finish(updateReady() ? 'ready' : 'retry'), timeoutMs);
    // Запоминаем уже скачиваемый worker на случай, если он завершится до ответа update().
    const pending = r.installing;
    void r.update().then(() => {
      if (done) return;
      if (updateReady()) { finish('ready'); return; }
      worker = r.installing ?? pending;
      if (!worker) { finish('none'); return; }
      onState = () => {
        if (updateReady()) finish('ready');
        else if (worker?.state === 'redundant') finish('retry');
        else if (worker?.state === 'installed' || worker?.state === 'activated') finish('none');
      };
      worker.addEventListener('statechange', onState);
      onState();
    }, () => finish(updateReady() ? 'ready' : typeof navigator !== 'undefined' && navigator.onLine ? 'retry' : 'offline'));
  });
  checking = result;
  void result.then(() => { if (checking === result) checking = null; });
  return result;
}

/** Перезагружаемся только после действительной активации. */
export function applyUpdate(onRetry?: () => void): boolean {
  if (applyTimer !== null) return true;
  if (alreadyActivated()) {
    reload();
    return true;
  }
  const w = readyWorker();
  if (!w) return false;
  applyTimer = setTimeout(() => {
    applyTimer = null;
    onRetry?.();
  }, 15000);
  w.postMessage('skip');
  return true;
}

/** Фоновая проверка при запуске, возврате в игру и после восстановления сети. */
export function watchUpdates(): void {
  const poke = (): void => void checkUpdate();
  poke();
  window.addEventListener('online', poke);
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
