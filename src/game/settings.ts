/** Настройки игрока (сохраняются отдельно от слотов). */
import { DEFAULT_BINDINGS, structuredCloneBindings, type Bindings } from '../engine/input';
import { storage } from './save';

export type Lang = 'ru' | 'tg' | 'en';

export interface Settings {
  music: number;
  sfx: number;
  shake: boolean;
  flashes: boolean;
  uiScale: number;
  lang: Lang;
  crt: boolean;
  showFps: boolean;
  minimap: boolean;
  bindings: Bindings;
  touchSize: number;
  touchOpacity: number;
  touchOffsetX: number;
  touchOffsetY: number;
  vibrate: boolean;
  speedrunTimer: boolean;
  ghost: boolean;
  /** На телефоне уходить в полный экран при касании. */
  fullscreen: boolean;
  /** Кадр растёт под пропорции экрана (без чёрных полос); выключено — строго 16:9. */
  fitView: boolean;
  /** Качество картинки: 0 авто, 1 низкое (1×), 2 среднее (2×), 3 высокое (до 4×). */
  quality: number;
}

export function defaultSettings(): Settings {
  return {
    music: 0.7,
    sfx: 0.8,
    shake: true,
    flashes: true,
    uiScale: 1,
    lang: 'ru',
    crt: false,
    showFps: false,
    minimap: true,
    bindings: structuredCloneBindings(DEFAULT_BINDINGS),
    touchSize: 1,
    touchOpacity: 0.5,
    touchOffsetX: 0,
    touchOffsetY: 0,
    vibrate: true,
    speedrunTimer: false,
    ghost: true,
    fullscreen: true,
    fitView: true,
    quality: 0,
  };
}

const KEY = 'pamir_shadow_settings';

export function loadSettings(): Settings {
  const d = defaultSettings();
  try {
    const t = storage()?.getItem(KEY);
    if (!t) return d;
    const s = JSON.parse(t) as Partial<Settings>;
    const out = { ...d, ...s };
    out.bindings = { ...d.bindings, ...(s.bindings ?? {}) };
    return out;
  } catch {
    return d;
  }
}

export function saveSettings(s: Settings): void {
  try {
    storage()?.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
