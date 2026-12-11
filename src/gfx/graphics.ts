/** Независимые параметры картинки. Готовые наборы сохраняют прежнее поведение HD/«Эконом». */
import { capFor, HD } from './hd';

export type EffectLevel = 0 | 1 | 2;
export type RenderScale = 1 | 2 | 3 | 4;

export interface GraphicsSettings {
  /** Верхний предел разрешения; маленькое окно не требует максимального масштаба. */
  resolution: RenderScale;
  /** Только небо / слои пейзажа / пейзаж с живыми деталями. */
  background: EffectLevel;
  parallax: boolean;
  /** 1 — мягкая карта в половину логического разрешения; 2 — точная карта. */
  lightDetail: 1 | 2;
  shadows: EffectLevel;
  glow: EffectLevel;
  bloom: EffectLevel;
  fog: EffectLevel;
  shafts: boolean;
  foreground: boolean;
  weather: EffectLevel;
  particles: EffectLevel;
  /** Нет / лёгкие блики / отражение сцены. */
  reflections: EffectLevel;
  caustics: boolean;
  waterWaves: boolean;
  colorGrade: boolean;
  vignette: boolean;
}

/** Общая доступность вспышек применяется и к погоде; отдельная копия настройки не сохраняется. */
export interface RenderGraphics extends GraphicsSettings {
  flashes: boolean;
  /** У готовых наборов прежняя дальняя пелена начинается с HD2; свой набор выбирает её явно. */
  rainVeil: boolean;
}

export function defaultGraphics(): GraphicsSettings {
  return {
    resolution: 4, background: 2, parallax: true, lightDetail: 1, shadows: 2,
    glow: 2, bloom: 2, fog: 2, shafts: true, foreground: true, weather: 2,
    particles: 2, reflections: 2, caustics: true, waterWaves: true,
    colorGrade: true, vignette: true,
  };
}

/** Читаем только известные собственные поля: повреждённый JSON не ломает рендер. */
export function normalizeGraphics(raw: unknown): GraphicsSettings {
  const result = defaultGraphics();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  const data = raw as Record<string, unknown>;
  const levels = ['background', 'shadows', 'glow', 'bloom', 'fog', 'weather', 'particles', 'reflections'] as const;
  const switches = ['parallax', 'shafts', 'foreground', 'caustics', 'waterWaves', 'colorGrade', 'vignette'] as const;
  for (const key of levels) {
    const value = Object.hasOwn(data, key) ? data[key] : undefined;
    if (value === 0 || value === 1 || value === 2) result[key] = value;
  }
  for (const key of switches) {
    const value = Object.hasOwn(data, key) ? data[key] : undefined;
    if (typeof value === 'boolean') result[key] = value;
  }
  if (Object.hasOwn(data, 'resolution') && (data.resolution === 1 || data.resolution === 2 || data.resolution === 3 || data.resolution === 4)) result.resolution = data.resolution;
  if (Object.hasOwn(data, 'lightDetail') && (data.lightDetail === 1 || data.lightDetail === 2)) result.lightDetail = data.lightDetail;
  return result;
}

/** Настоящие значения пресета: пользовательское качество не зависит от автоматических HD-гейтов. */
export function resolveGraphics(quality: number, custom: GraphicsSettings, scale: number, lite: boolean, cap = capFor(quality)): GraphicsSettings {
  if (quality === 5) return normalizeGraphics(custom);
  const out = defaultGraphics();
  // Переход из адаптированного «Авто» в свой набор не должен внезапно поднимать разрешение.
  out.resolution = (quality === 0 ? capFor(5, cap) : capFor(quality)) as RenderScale;
  const economical = lite || quality === 4;
  out.lightDetail = scale < 2 ? 2 : 1;
  out.reflections = scale < 2 ? 1 : 2;
  out.bloom = economical || scale < 2 ? 0 : 2;
  out.fog = economical ? 0 : 2;
  out.shafts = !economical;
  out.foreground = !economical;
  return out;
}

let selected = 0;
let custom = defaultGraphics();
let allowFlashes = true;
let revision = 0;
let seenRevision = -1;
let seenScale = -1;
let seenCap = -1;
let seenLite = false;
const effective: RenderGraphics = { ...defaultGraphics(), flashes: true, rainVeil: true };

/** Меняется только при настройке. Рендер не читает localStorage и не создаёт объекты каждый кадр. */
export function configureGraphics(quality: number, settings: GraphicsSettings, flashes = true): void {
  selected = quality;
  custom = normalizeGraphics(settings);
  allowFlashes = flashes;
  revision++;
}

/** Один объект на все проходы; смена HD автоматически обновляет готовый набор. */
export function graphics(): Readonly<RenderGraphics> {
  if (seenRevision !== revision || seenScale !== HD.s || seenCap !== HD.cap || seenLite !== HD.lite) {
    Object.assign(effective, resolveGraphics(selected, custom, HD.s, HD.lite, HD.cap), { flashes: allowFlashes, rainVeil: selected === 5 || HD.s >= 2 });
    seenRevision = revision;
    seenScale = HD.s;
    seenCap = HD.cap;
    seenLite = HD.lite;
  }
  return effective;
}
