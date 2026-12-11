/** Формат запечённых спрайтов. Проверяется до выделения холстов и изменения живого атласа. */
import type { Frame } from './atlas';
import type { HeroMeta } from './hero';

export const BAKED_FORMAT = 1;
export const MAX_MANIFEST_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export type PackedFrame = Omit<Frame, 'src'>;

export interface BakedImage {
  file: string;
  width: number;
  height: number;
  bytes: number;
}
export interface BakedHero {
  frames: [string, HeroMeta][];
  animations: string[];
  tintHeight: number;
  positions: [string, { x: number; y: number }][];
  scarf: { color: string; shade: string; accent: string };
}
export interface BakedManifest {
  format: typeof BAKED_FORMAT;
  revision: string;
  atlas: BakedImage;
  tint: BakedImage;
  frames: [string, PackedFrame][];
  animations: [string, { frames: string[]; durs: number[]; loop: boolean }][];
  hero: BakedHero;
}

const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const integer = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 8192;
const name = (v: unknown): v is string => typeof v === 'string' && /^[a-zA-Z0-9_:-]{1,120}$/.test(v);
const array = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length > 0 && v.length <= max;

function image(v: unknown): v is BakedImage {
  return record(v) && typeof v.file === 'string' && /^[a-z0-9-]+\.png$/.test(v.file) && integer(v.width, 1, 2048) && integer(v.height, 1, 2048) && integer(v.bytes, 1, MAX_IMAGE_BYTES);
}

/** Недоверенный/устаревший JSON не должен оставлять игру с наполовину установленными кадрами. */
export function readBakedManifest(raw: unknown, revision: string): BakedManifest {
  const bad = (): never => { throw new Error('Неверный формат запечённых спрайтов'); };
  if (!record(raw) || raw.format !== BAKED_FORMAT || raw.revision !== revision || !image(raw.atlas) || !image(raw.tint)) return bad();
  if (!array(raw.frames, 4096) || !array(raw.animations, 512) || !record(raw.hero)) return bad();
  const frames = new Map<string, PackedFrame>();
  for (const item of raw.frames) {
    if (!Array.isArray(item) || item.length !== 2 || !name(item[0]) || frames.has(item[0]) || !record(item[1])) return bad();
    const f = item[1];
    if (!integer(f.w, 1, 2048) || !integer(f.h, 1, 2048) || !finite(f.ax) || !finite(f.ay)) return bad();
    for (const [x, y] of [['x', 'y'], ['fx', 'fy'], ['wx', 'wy']] as const) {
      if (!integer(f[x], 0, raw.atlas.width - f.w) || !integer(f[y], 0, raw.atlas.height - f.h)) return bad();
    }
    // Белая пара расположена рядом; кадры без белой копии ссылаются на исходный прямоугольник.
    if ((f.wx !== f.x || f.wy !== f.y) && (f.wx as number) + f.w * 2 + 1 > raw.atlas.width) return bad();
    frames.set(item[0], { x: f.x as number, y: f.y as number, w: f.w, h: f.h, ax: f.ax, ay: f.ay, fx: f.fx as number, fy: f.fy as number, wx: f.wx as number, wy: f.wy as number });
  }
  const animations: BakedManifest['animations'] = [];
  const animNames = new Set<string>();
  for (const item of raw.animations) {
    if (!Array.isArray(item) || item.length !== 2 || !name(item[0]) || animNames.has(item[0]) || !record(item[1])) return bad();
    const a = item[1];
    if (!array(a.frames, 512) || !Array.isArray(a.durs) || a.durs.length !== a.frames.length || typeof a.loop !== 'boolean') return bad();
    if (!a.frames.every((f) => typeof f === 'string' && frames.has(f)) || !a.durs.every((d) => typeof d === 'number' && Number.isFinite(d) && d > 0 && d < 10000)) return bad();
    animNames.add(item[0]);
    animations.push([item[0], { frames: a.frames as string[], durs: a.durs as number[], loop: a.loop }]);
  }
  const h = raw.hero;
  if (!array(h.frames, 2048) || !array(h.positions, 2048) || h.positions.length !== h.frames.length || !array(h.animations, 512) || !integer(h.tintHeight, 1, 1024)) return bad();
  if (!record(h.scarf) || ![h.scarf.color, h.scarf.shade, h.scarf.accent].every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))) return bad();
  if (!h.animations.every((a) => typeof a === 'string' && animNames.has(a))) return bad();
  const heroFrames: BakedHero['frames'] = [];
  const heroNames = new Set<string>();
  for (const item of h.frames) {
    if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== 'string' || !frames.has(item[0]) || heroNames.has(item[0]) || !record(item[1])) return bad();
    const m = item[1];
    if (![m.nx, m.ny, m.lx, m.ly, m.hx, m.hy].every(finite) || !integer(m.lamp, 0, 2)) return bad();
    heroNames.add(item[0]);
    heroFrames.push([item[0], { nx: m.nx as number, ny: m.ny as number, lx: m.lx as number, ly: m.ly as number, hx: m.hx as number, hy: m.hy as number, lamp: m.lamp as 0 | 1 | 2 }]);
  }
  const positions: BakedHero['positions'] = [];
  const positionsSeen = new Set<string>();
  for (const item of h.positions) {
    if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== 'string' || !heroNames.has(item[0]) || positionsSeen.has(item[0]) || !record(item[1])) return bad();
    const f = frames.get(item[0])!;
    const p = item[1];
    if (!integer(p.x, 0, raw.tint.width - f.w * 2 - 1) || !integer(p.y, 0, raw.tint.height - h.tintHeight - f.h)) return bad();
    positionsSeen.add(item[0]);
    positions.push([item[0], { x: p.x, y: p.y }]);
  }
  // Эти кадры нужны уже первому экрану/первому шагу; неполный манифест отклоняется до запуска.
  if (!frames.has('ui_heart') || !frames.has('chirog0') || !animNames.has('hero_idle') || !animNames.has('hero_run')) return bad();
  return { format: BAKED_FORMAT, revision, atlas: raw.atlas, tint: raw.tint, frames: [...frames], animations, hero: { frames: heroFrames, animations: h.animations as string[], tintHeight: h.tintHeight, positions, scarf: h.scarf as BakedHero['scarf'] } };
}
