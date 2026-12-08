/** Установка игры как приложения (PWA) и полный экран на телефоне. */

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPrompt | null = null;
let installed = false;

export function initInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPrompt;
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
  });
}

/** Игра уже запущена как приложение (с главного экрана). */
export function isStandalone(): boolean {
  return (
    matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function isIOS(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

const isTouch = (): boolean => matchMedia('(pointer: coarse)').matches;

/**
 * Как можно установить: 'prompt' — браузер даст системное окно установки,
 * 'ios' / 'menu' — только через меню браузера (покажем инструкцию), null — не нужно.
 */
export function installMode(): 'prompt' | 'ios' | 'menu' | null {
  if (installed || isStandalone()) return null;
  if (deferred) return 'prompt';
  if (isIOS()) return 'ios';
  if (isTouch()) return 'menu';
  return null;
}

/** Показать системное окно установки. true — игрок согласился. */
export async function promptInstall(): Promise<boolean> {
  const d = deferred;
  if (!d) return false;
  deferred = null;
  await d.prompt();
  const r = await d.userChoice;
  if (r.outcome === 'accepted') installed = true;
  return r.outcome === 'accepted';
}

/** Шаги установки через меню браузера: короткие фразы, экран сам переносит строки. */
export function installHelp(mode: 'ios' | 'menu'): string[] {
  return mode === 'ios'
    ? ['Нажми «Поделиться» внизу Safari — квадрат со стрелкой.', 'Выбери «На экран Домой».']
    : ['Открой меню браузера — три точки вверху.', 'Выбери «Установить приложение» или «Добавить на главный экран».'];
}

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

/** Страница сейчас во весь экран (в старых Safari — с префиксом). */
export function isFullscreen(): boolean {
  const d = document as FsDoc;
  return !!(d.fullscreenElement ?? d.webkitFullscreenElement);
}

/** Умеет ли браузер разворачивать страницу (iPhone — нет: там только установка на главный экран). */
export function canFullscreen(): boolean {
  const el = document.documentElement as FsEl;
  return !!(el.requestFullscreen ?? el.webkitRequestFullscreen);
}

/** Игрок сам вышел из полного экрана — до конца сеанса не разворачиваем заново по касанию. */
let userLeft = false;
let wanted = false;
/** Запрос не прошёл (вызван не из жеста) — повторить в ближайшем настоящем жесте. */
let pending = false;

function lockLandscape(): void {
  try {
    const p = (screen.orientation as unknown as { lock?: (o: string) => Promise<void> } | undefined)?.lock?.('landscape');
    p?.catch(() => {
      /* поворот не закрепить — игра сама повернёт кадр */
    });
  } catch {
    /* старый браузер */
  }
}

/** Сам запрос. retry — если браузер отказал, повторить в следующем жесте. */
/** Когда спрашивали в последний раз: одно касание приходит и как pointerup, и как touchend. */
let askedAt = -1e9;

function request(retry: boolean): void {
  const now = performance.now();
  if (now - askedAt < 400) return;
  askedAt = now;
  const el = document.documentElement as FsEl;
  try {
    if (el.requestFullscreen) {
      const p = el.requestFullscreen({ navigationUI: 'hide' }) as Promise<void> | undefined;
      p?.catch(() => {
        pending = retry;
      });
    } else el.webkitRequestFullscreen?.();
  } catch {
    pending = retry;
  }
}

/** Следить за входом и выходом: после входа закрепить альбомную ориентацию. */
export function initFullscreen(onChange: () => void): void {
  const on = (): void => {
    if (isFullscreen()) lockLandscape();
    else if (wanted) userLeft = true;
    wanted = isFullscreen();
    onChange();
  };
  document.addEventListener('fullscreenchange', on);
  document.addEventListener('webkitfullscreenchange', on);
  // меню выбирает пункт на тике игры, уже после события; если браузер из-за этого отказал,
  // запрос повторяется прямо в обработчике следующего жеста
  const again = (): void => {
    if (!pending) return;
    pending = false;
    if (!isFullscreen()) request(false);
  };
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, again, true);
}

/**
 * Войти в полный экран и повернуть в альбомную ориентацию. Жестом браузер считает отпускание
 * пальца (pointerup / touchend / click) и нажатие клавиши, но не касание.
 * auto — вход «сам по касанию»: не повторяется, если игрок вышел из полного экрана сам.
 */
export function enterFullscreen(auto = false): void {
  if (isFullscreen() || isStandalone() || !canFullscreen()) return;
  if (auto && userLeft) return;
  if (!auto) userLeft = false;
  request(!auto);
}

export function exitFullscreen(): void {
  pending = false;
  if (!isFullscreen()) return;
  wanted = false;
  const d = document as FsDoc;
  try {
    if (d.exitFullscreen) void d.exitFullscreen().catch(() => undefined);
    else d.webkitExitFullscreen?.();
  } catch {
    /* уже не в полном экране */
  }
}

export function toggleFullscreen(): void {
  if (isFullscreen()) exitFullscreen();
  else enterFullscreen();
}
