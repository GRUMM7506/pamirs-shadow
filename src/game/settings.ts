/** Настройки игрока (сохраняются отдельно от слотов). */
import { ACTIONS, BINDINGS_VERSION, DEFAULT_BINDINGS, structuredCloneBindings, upgradeBindings, type Bindings, type KeyStyle } from '../engine/input';
import { storage } from './save';
import { defaultGraphics, normalizeGraphics, type GraphicsSettings } from '../gfx/graphics';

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
  /** Версия раскладки по умолчанию, под которую сохранены `bindings` (см. `upgradeBindings`). */
  bindVer: number;
  /** Мышь управляет героем (удар, рывок — на кнопках мыши). */
  mouse: boolean;
  /** Подсказки клавиш: 0 авто (по тому, что нажимает игрок), 1 стрелки, 2 WASD + мышь, 3 WASD + J K L. */
  keyHints: number;
  /** Последний замеченный набор клавиш — чтобы подсказки были верны с первой секунды. */
  keyStyle: KeyStyle;
  /** Игрока уже спросили, как ему удобнее играть. */
  keysAsked: boolean;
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
  /** Качество картинки: 0 авто, 1 низкое, 2 среднее, 3 высокое, 4 эконом, 5 пользовательское. */
  quality: number;
  /** Собственный набор хранится независимо от выбранного готового качества. */
  customGraphics: GraphicsSettings;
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
    bindVer: BINDINGS_VERSION,
    mouse: true,
    keyHints: 0,
    keyStyle: 0,
    keysAsked: false,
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
    customGraphics: defaultGraphics(),
  };
}

const KEY = 'pamir_shadow_settings';

export function loadSettings(): Settings {
  const d = defaultSettings();
  try {
    const t = storage()?.getItem(KEY);
    if (!t) return d;
    const raw: unknown = JSON.parse(t);
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return d;
    const s = raw as Partial<Settings>;
    const out = { ...d, ...s };
    out.quality = typeof s.quality === 'number' && Number.isInteger(s.quality) && s.quality >= 0 && s.quality <= 5 ? s.quality : d.quality;
    out.customGraphics = normalizeGraphics(Object.hasOwn(s, 'customGraphics') ? s.customGraphics : undefined);
    out.bindings = { ...d.bindings, ...(s.bindings ?? {}) };
    for (const a of ACTIONS) if (!Array.isArray(out.bindings[a])) out.bindings[a] = d.bindings[a];
    // старые настройки: добавить клавиши, появившиеся позже (мышь, E, Q); кто уже играл — того не спрашиваем
    if (s.bindings) upgradeBindings(out.bindings, s.bindVer ?? 1);
    out.bindVer = BINDINGS_VERSION;
    if (out.keyStyle !== 1 && out.keyStyle !== 2) out.keyStyle = 0;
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
