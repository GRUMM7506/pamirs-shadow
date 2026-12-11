/** Формат статической атмосферы: один проверенный набор зоны/масштаба, до 8 МиБ RGBA. */
import { UI_H } from '../config';
import type { ZoneId } from '../world/zones';
import type { BakedImage } from './baked-format';
import { RENDER_CACHE_BUDGET } from './resource-cache';

export const BAKED_ATMOS_FORMAT = 1;
export const MAX_ATMOS_MANIFEST_BYTES = 32 * 1024;
export const MAX_ATMOS_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_ATMOS_ENCODED_BYTES = 4 * 1024 * 1024;
export const MAX_ATMOS_DECODED_BYTES = RENDER_CACHE_BUDGET.atmosphere;
export const ATMOS_WIDTH = 960;
export const ATMOS_HEIGHT = 120;
export const ATMOS_SHAFT_HEIGHT = UI_H + 60;
export const ATMOS_SHAFT_WIDTH = 110 + ATMOS_SHAFT_HEIGHT * 0.36;
export const ATMOS_ZONES = ['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'tugai', 'asht', 'under'] as const satisfies readonly ZoneId[];
export const ATMOS_SLOTS = ['bottom', 'top', 'shaft', 'fog', 'blizzard'] as const;
export type AtmosSlot = typeof ATMOS_SLOTS[number];
export type AtmosScale = 1 | 2;

export interface AtmosExpectation {
  revision: string;
  zone: ZoneId;
  scale: AtmosScale;
  palette: string;
}
export interface BakedAtmosManifest extends AtmosExpectation {
  format: typeof BAKED_ATMOS_FORMAT;
  sway: number;
  images: { bottom: BakedImage; top: BakedImage; shaft: BakedImage | null; fog: BakedImage | null; blizzard: BakedImage | null };
}

export function isAtmosZone(value: unknown): value is ZoneId {
  return typeof value === 'string' && (ATMOS_ZONES as readonly string[]).includes(value);
}
export function isAtmosScale(value: unknown): value is AtmosScale { return value === 1 || value === 2; }

/** Размеры не зависят от viewport; HD3/4 используют тот же набор, что HD2. */
export function atmosLayout(zone: ZoneId, scale: AtmosScale): { sway: number; images: Record<AtmosSlot, { width: number; height: number } | null> } {
  const shafts = ['varzob', 'lake', 'ruins', 'hisor', 'pamir', 'tugai', 'asht'].includes(zone);
  const fogs = ['varzob', 'lake', 'caves', 'pamir', 'hisor', 'city', 'tugai', 'ruins'].includes(zone);
  return {
    sway: ['varzob', 'lake', 'tugai', 'asht'].includes(zone) ? 1 : zone === 'pamir' || zone === 'ruins' ? 0.4 : 0,
    images: {
      bottom: { width: ATMOS_WIDTH * scale, height: ATMOS_HEIGHT * scale },
      top: { width: ATMOS_WIDTH * scale, height: ATMOS_HEIGHT * scale },
      shaft: shafts ? { width: Math.ceil(ATMOS_SHAFT_WIDTH * scale), height: ATMOS_SHAFT_HEIGHT * scale } : null,
      fog: fogs ? { width: 720 * scale, height: 64 * scale } : null,
      blizzard: zone === 'pamir' ? { width: 256 * scale, height: 135 * scale } : null,
    },
  };
}

const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const integer = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Размеры/общий бюджет проверяются до декодирования и изменения живого кеша. */
export function readBakedAtmosManifest(raw: unknown, expected: AtmosExpectation): BakedAtmosManifest {
  const bad = (): never => { throw new Error('Неверный формат запечённой атмосферы'); };
  if (!isAtmosZone(expected.zone) || !isAtmosScale(expected.scale) || !/^[a-f0-9]{20}$/.test(expected.revision) || !/^#[a-fA-F0-9]{6}\|#[a-fA-F0-9]{6}\|#[a-fA-F0-9]{6}$/.test(expected.palette)) return bad();
  if (!record(raw) || raw.format !== BAKED_ATMOS_FORMAT || raw.revision !== expected.revision || raw.zone !== expected.zone || raw.scale !== expected.scale || raw.palette !== expected.palette || !record(raw.images)) return bad();
  const layout = atmosLayout(expected.zone, expected.scale);
  if (raw.sway !== layout.sway || Object.keys(raw.images).length !== ATMOS_SLOTS.length) return bad();
  const images = {} as Record<AtmosSlot, BakedImage | null>;
  const files = new Map<string, BakedImage>();
  let encoded = 0;
  let decoded = 0;
  for (const slot of ATMOS_SLOTS) {
    const spec = raw.images[slot];
    const size = layout.images[slot];
    if (size === null) {
      if (spec !== null) return bad();
      images[slot] = null;
      continue;
    }
    if (!record(spec) || typeof spec.file !== 'string' || !/^atmos-[a-f0-9]{16}\.png$/.test(spec.file) || spec.width !== size.width || spec.height !== size.height || !integer(spec.bytes, 1, MAX_ATMOS_IMAGE_BYTES)) return bad();
    const image: BakedImage = { file: spec.file, width: size.width, height: size.height, bytes: spec.bytes };
    const previous = files.get(image.file);
    if (previous && (previous.width !== image.width || previous.height !== image.height || previous.bytes !== image.bytes)) return bad();
    if (!previous) {
      files.set(image.file, image);
      encoded += image.bytes;
      decoded += image.width * image.height * 4;
    }
    images[slot] = image;
  }
  if (encoded > MAX_ATMOS_ENCODED_BYTES || decoded > MAX_ATMOS_DECODED_BYTES) return bad();
  if (!images.bottom || !images.top) return bad();
  return { format: BAKED_ATMOS_FORMAT, ...expected, sway: layout.sway, images: { ...images, bottom: images.bottom, top: images.top } };
}

/** Сумма уникальных файлов: одинаковые неизменные полотна декодируются один раз. */
export function atmosManifestBytes(data: BakedAtmosManifest): { encoded: number; decoded: number } {
  const seen = new Set<string>();
  let encoded = 0;
  let decoded = 0;
  for (const slot of ATMOS_SLOTS) {
    const spec = data.images[slot];
    if (!spec || seen.has(spec.file)) continue;
    seen.add(spec.file);
    encoded += spec.bytes;
    decoded += spec.width * spec.height * 4;
  }
  return { encoded, decoded };
}
