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

export function installHelp(mode: 'ios' | 'menu'): string[] {
  return mode === 'ios'
    ? ['В Safari нажми «Поделиться»', '(квадрат со стрелкой внизу экрана),', 'потом «На экран Домой».', '', 'Игра появится значком и будет', 'открываться во весь экран, без сети.']
    : ['Открой меню браузера (три точки вверху)', 'и выбери «Установить приложение»', 'или «Добавить на главный экран».', '', 'Игра появится значком и будет', 'открываться во весь экран, без сети.'];
}

/** Войти в полный экран и повернуть в альбомную ориентацию (только по жесту игрока). */
export function enterFullscreen(): void {
  if (document.fullscreenElement || isStandalone()) return;
  const el = document.documentElement;
  if (!el.requestFullscreen) return; // iPhone: только через установку на главный экран
  el.requestFullscreen({ navigationUI: 'hide' })
    .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => {
      /* браузер не позволил — играем в окне */
    });
}
