/**
 * Портреты персонажей 48×48 — собраны кодом из параметров (FaceDef из lore.ts + облик из looks.ts).
 * У каждого лица есть настроения, моргание и три положения рта: окно диалога просит нужный кадр,
 * кадры запекаются один раз при первом показе и дальше только берутся из кэша.
 */
import { mix } from './canvas';
import { lookOf, type Backdrop, type Look } from './looks';
import { Pix } from './pixels';

export interface FaceDef {
  /** Авторский диалоговый портрет; общая геометрия остальных жителей не меняется. */
  portrait?: 'tigran' | 'seda';
  skin: string;
  hair: string;
  eyes?: string;
  hat?: 'cap' | 'tubeteika' | 'turban' | 'hood' | 'scarf' | 'none' | 'helmet' | 'crown';
  hatColor?: string;
  hatColor2?: string;
  beard?: 'none' | 'short' | 'long' | 'mustache';
  beardColor?: string;
  cloth: string;
  cloth2?: string;
  old?: boolean;
  glasses?: boolean;
  glow?: string;
  smile?: boolean;
  shadow?: boolean;
}

/** Настроение реплики: спокойно, радостно, удивлённо, грустно, вопросительно. */
export type Mood = 'calm' | 'happy' | 'wow' | 'sad' | 'ask';
const MOODS: readonly Mood[] = ['calm', 'happy', 'wow', 'sad', 'ask'];

/** Размер портрета в пикселях (квадрат). Окна рисуют его в рамке 48×48 — пиксель в пиксель. */
export const PORTRAIT = 48;

export const SEDA_STYLE = { hatColor: '#443951', hatColor2: '#c18e91' };

const defs: Record<string, FaceDef> = {
  hero: {
    skin: '#d9a27a',
    hair: '#1b1226',
    hat: 'cap',
    hatColor: '#1e5f6e',
    hatColor2: '#3fe0d0',
    cloth: '#2a3d6b',
    cloth2: '#ff3d8b',
    smile: true,
  },
};
/** Цвет «голоса» персонажа — им подсвечен контур портрета. */
const rims: Record<string, string> = { hero: '#3fe0d0' };

export function registerFace(id: string, f: FaceDef, rim?: string): void {
  defs[id] = id === 'seda' ? { ...f, ...SEDA_STYLE, portrait: 'seda', glasses: true } : f;
  if (rim) rims[id] = rim;
  cache.delete(id);
}

/** The restored journal can show Sharif without loading his Workshop. Share
 * the original portrait definition with the dialogue actor, and leave an
 * already registered face/cache intact on subsequent journal renders. */
export function registerSharifPortrait(): void {
  if (defs.sharif) return;
  registerFace('sharif', { skin: '#ca946a', hair: '#736660', beard: 'short', beardColor: '#a99b8c', hat: 'tubeteika', hatColor: '#386467', hatColor2: '#e7b879', cloth: '#95613f', cloth2: '#bdb79e', old: true, smile: true }, '#ffbf70');
}

/** Настроение по тексту реплики (знаки препинания и пара словечек). */
export function moodOf(text: string): Mood {
  if (text.includes('Шучу') || text.includes('Ха-') || text.includes('хе-хе')) return 'happy';
  if (text.includes('!')) return 'wow';
  if (text.endsWith('?') || text.endsWith('?»')) return 'ask';
  if (text.includes('…') || text.includes('...')) return 'sad';
  return 'calm';
}

const cache = new Map<string, (HTMLCanvasElement | undefined)[]>();
const ticks = new Map<string, number>();

function idHash(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Портрет персонажа. Без аргументов — живой кадр: моргает сам (часы — число запросов).
 * `t` — кадр реплики, `talk` — сейчас говорит (рот шевелится), `mood` — настроение реплики.
 */
export function getPortrait(
  id: string,
  t?: number,
  talk = false,
  mood: Mood = 'calm',
): HTMLCanvasElement | null {
  const f = defs[id];
  if (!f) return null;
  let clock = t;
  if (clock === undefined) {
    clock = (ticks.get(id) ?? 0) + 1;
    ticks.set(id, clock);
  }
  const h = idHash(id);
  const m = mood === 'calm' && f.smile ? 'happy' : mood;
  // моргает раз в три секунды с небольшим разбросом, иногда дважды подряд
  const per = 170 + (h % 60);
  const ph = (clock + (h % per)) % per;
  const blink = ph < 6 || (h % 3 === 0 && ph > 12 && ph < 17) ? 1 : 0;
  let mouth = 0;
  if (talk) {
    const k = ((clock >> 2) + (h & 3)) % 6;
    mouth = k === 0 || k === 3 ? 0 : k === 1 || k === 4 ? 1 : k === 2 ? 2 : 1;
  }
  const idx = (MOODS.indexOf(m) * 2 + blink) * 3 + mouth;
  let arr = cache.get(id);
  if (!arr) {
    arr = [];
    cache.set(id, arr);
  }
  let c = arr[idx];
  if (!c) {
    c = drawFace(f, lookOf(id), { mood: m, blink: !!blink, mouth: mouth as 0 | 1 | 2 }, rims[id]).toCanvas();
    arr[idx] = c;
  }
  return c;
}

// ─────────── цвет ───────────
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * k)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * k)));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
/** Светлее с тёплым оттенком (свет лампы сверху слева). */
function warm(hex: string, k: number): string {
  return mix(hex, '#fff0d0', k);
}
/** Тень с холодным оттенком. */
function cool(hex: string, k: number): string {
  return mix(shade(hex, 1 - k), '#2a1a4a', k * 0.5);
}

function rnd(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface FaceState {
  mood: Mood;
  blink: boolean;
  mouth: 0 | 1 | 2;
}

interface Geo {
  top: number;
  hair: number;
  eyeY: number;
  mouthY: number;
  chin: number;
  hw: number;
  jaw: number;
  /** Кривизна подбородка: 1 — острый, 3 — квадратный. */
  curve: number;
  /** Ширина плеч (половина). */
  sh: number;
  /** Верх плеч. */
  shY: number;
  big: boolean;
}

function geometry(f: FaceDef, L: Look): Geo {
  const g: Geo = {
    top: 7,
    hair: 13,
    eyeY: 22,
    mouthY: 31,
    chin: 36,
    hw: 9,
    jaw: 4,
    curve: 1.6,
    sh: 19,
    shY: 39,
    big: false,
  };
  switch (L.build) {
    case 'kid':
      Object.assign(g, {
        top: 12,
        hair: 18,
        eyeY: 26,
        mouthY: 33,
        chin: 37,
        hw: 10,
        jaw: 6,
        curve: 2.4,
        sh: 15,
        shY: 41,
        big: true,
      });
      break;
    case 'old':
    case 'oldwoman':
      Object.assign(g, { top: 7, hair: 13, eyeY: 22, mouthY: 31, chin: 37, hw: 8.6, jaw: 4, curve: 1.8 });
      if (L.build === 'oldwoman') Object.assign(g, { hw: 9.6, jaw: 5, curve: 2.3, chin: 36 });
      break;
    case 'woman':
    case 'spirit':
      Object.assign(g, { hw: 9.3, jaw: 4.3, curve: 1.9, sh: 17, big: true });
      break;
    case 'stout':
      Object.assign(g, { hw: 10, jaw: 6, curve: 2.4, sh: 21, chin: 37 });
      break;
    case 'thin':
      Object.assign(g, { hw: 8, jaw: 3.5, curve: 1.5, sh: 17, chin: 37 });
      break;
    case 'guard':
      Object.assign(g, { hw: 9.2, jaw: 5.5, curve: 2.6, sh: 21 });
      break;
  }
  if (L.face === 'round') g.curve = Math.max(g.curve, 2.2);
  if (L.face === 'square') g.jaw += 1;
  if (L.face === 'long') g.chin += 1;
  void f;
  return g;
}

/** Полуширина лица на строке y. */
function halfW(g: Geo, y: number): number {
  const y0 = g.eyeY - 3;
  if (y < g.top) return 0;
  if (y < y0) {
    const k = (y0 - y) / (y0 - g.top + 0.6);
    return g.hw * Math.sqrt(Math.max(0, 1 - k * k));
  }
  const y1 = g.mouthY - 4;
  if (y <= y1) return g.hw;
  if (y > g.chin) return 0;
  const t = (y - y1) / (g.chin - y1 + 0.5);
  return g.hw - (g.hw - g.jaw) * Math.pow(t, 1 / g.curve) * (0.55 + 0.45 * t);
}

const CX = 23.5;
const OUT = '#05020a';

function span(g: Geo, y: number): [number, number] {
  const w = halfW(g, y);
  if (w <= 0) return [1, 0];
  return [Math.ceil(CX - w), Math.floor(CX + w)];
}

/** Переложить непрозрачные пиксели слоя на холст. */
function paste(dst: Pix, src: Pix): void {
  for (let i = 0; i < src.w * src.h; i++) {
    const a = src.data[i * 4 + 3]!;
    if (!a) continue;
    if (a === 255) {
      dst.data[i * 4] = src.data[i * 4]!;
      dst.data[i * 4 + 1] = src.data[i * 4 + 1]!;
      dst.data[i * 4 + 2] = src.data[i * 4 + 2]!;
      dst.data[i * 4 + 3] = 255;
    } else {
      const k = a / 255;
      for (let c = 0; c < 3; c++)
        dst.data[i * 4 + c] = dst.data[i * 4 + c]! * (1 - k) + src.data[i * 4 + c]! * k;
    }
  }
}

/** Полупрозрачная точка поверх (для свечения, пара, бликов фона). */
function glaze(p: Pix, x: number, y: number, color: string, a: number): void {
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
  const n = parseInt(color.slice(1), 16);
  const i = (y * p.w + x) * 4;
  p.data[i] = p.data[i]! * (1 - a) + ((n >> 16) & 255) * a;
  p.data[i + 1] = p.data[i + 1]! * (1 - a) + ((n >> 8) & 255) * a;
  p.data[i + 2] = p.data[i + 2]! * (1 - a) + (n & 255) * a;
}

// ─────────── фон ───────────
function backdrop(p: Pix, kind: Backdrop, tint: string, seed: number): void {
  const N = PORTRAIT;
  const top = mix(tint, '#120a22', 0.72);
  const bot = mix(tint, '#08040f', 0.86);
  for (let y = 0; y < N; y++) {
    const c = mix(top, bot, y / (N - 1));
    for (let x = 0; x < N; x++) p.set(x, y, c);
  }
  const r = rnd(seed);
  const faint = (x: number, y: number, c: string, a: number): void => glaze(p, x, y, c, a);
  switch (kind) {
    case 'tea': {
      // тёплый свет лампы и розетки сюзане
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++)
          faint(x, y, '#ffb05a', Math.max(0, 0.22 - Math.hypot(x - 10, y - 8) / 120));
      for (const [ox, oy] of [
        [6, 30],
        [42, 12],
        [40, 38],
      ] as const) {
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          faint(Math.round(ox + Math.cos(ang) * 5), Math.round(oy + Math.sin(ang) * 5), '#c8402a', 0.35);
          if (a % 2 === 0)
            faint(Math.round(ox + Math.cos(ang) * 3), Math.round(oy + Math.sin(ang) * 3), '#ffd46b', 0.25);
        }
        faint(ox, oy, '#ffd46b', 0.4);
      }
      break;
    }
    case 'city':
      for (let i = 0; i < 9; i++) {
        const x = Math.floor(r() * 44) + 1;
        const y = Math.floor(r() * 30) + 2;
        const c = r() < 0.5 ? '#ff3d8b' : r() < 0.5 ? '#3fe0d0' : '#ffd46b';
        for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) faint(x + j, y + k, c, 0.28);
      }
      break;
    case 'river':
    case 'lake':
    case 'spring': {
      const c = kind === 'spring' ? '#9ae8ff' : '#5ab8e8';
      if (kind === 'lake') {
        // хребет за озером
        for (let x = 0; x < N; x++) {
          const h = 20 + Math.round(Math.sin(x * 0.21 + seed) * 3 + Math.sin(x * 0.07) * 4);
          for (let y = h; y < 30; y++) faint(x, y, '#3a4a7a', 0.35);
          faint(x, h, '#e8f0ff', 0.25);
        }
      }
      for (let i = 0; i < 26; i++) {
        const x = Math.floor(r() * 44);
        const y = (kind === 'lake' ? 31 : 6) + Math.floor(r() * (kind === 'lake' ? 16 : 40));
        const len = 2 + Math.floor(r() * 4);
        for (let k = 0; k < len; k++) faint(x + k, y, c, 0.22);
      }
      if (kind === 'spring')
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++)
            faint(x, y, '#9ae8ff', Math.max(0, 0.3 - Math.hypot(x - 24, y - 22) / 70));
      break;
    }
    case 'grid':
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          if (x % 8 === 3 || y % 8 === 3) faint(x, y, '#c8a0ff', 0.12);
        }
      for (let k = 0; k < 3; k++) {
        const cy = 10 + k * 14;
        for (let x = 0; x < N; x++) faint(x, Math.round(cy + Math.sin(x * 0.18 + k) * 3), '#ffd46b', 0.18);
      }
      break;
    case 'arch':
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const d = Math.hypot(x - 23.5, Math.max(0, 18 - y));
          if (d > 15 && d < 19 && y < 48) faint(x, y, '#c8a060', 0.32);
          if (d >= 19) faint(x, y, '#5a3a1a', 0.2);
          if (d > 16.5 && d < 17.5 && (x + y) % 3 === 0) faint(x, y, '#ffd46b', 0.35);
        }
      break;
    case 'cave':
      for (let i = 0; i < 7; i++) {
        const x = 2 + i * 7 + Math.floor(r() * 3);
        const len = 3 + Math.floor(r() * 7);
        for (let k = 0; k < len; k++)
          for (let w = 0; w < Math.max(1, 3 - Math.floor((k * 3) / len)); w++)
            faint(x + w, k, '#6a5a7a', 0.45);
      }
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++)
          faint(x, y, '#ffb05a', Math.max(0, 0.18 - Math.hypot(x - 24, y - 14) / 110));
      break;
    case 'peaks':
      for (let x = 0; x < N; x++) {
        const h =
          24 - Math.round(Math.abs(((x * 1.3 + seed) % 22) - 11) * 1.1) + Math.round(Math.sin(x * 0.4) * 1.5);
        for (let y = h; y < N; y++) faint(x, y, y < h + 3 ? '#e8f0ff' : '#4a5a8a', y < h + 3 ? 0.35 : 0.3);
      }
      for (let i = 0; i < 8; i++) faint(Math.floor(r() * N), Math.floor(r() * 14), '#ffffff', 0.5);
      break;
    case 'reeds':
      for (let i = 0; i < 14; i++) {
        const x = Math.floor(r() * N);
        const h = 14 + Math.floor(r() * 20);
        for (let y = N - h; y < N; y++)
          faint(x + Math.round(Math.sin(y * 0.15 + i) * 0.6), y, '#8aa84a', 0.3);
        faint(x, N - h - 1, '#c8a05a', 0.5);
        faint(x, N - h - 2, '#c8a05a', 0.5);
      }
      break;
    case 'meadow':
      for (let x = 0; x < N; x++) {
        const h = 30 + Math.round(Math.sin(x * 0.12 + 1) * 4);
        for (let y = h; y < N; y++) faint(x, y, '#5a8a3a', 0.3);
      }
      // облако-баран
      for (const [ox, oy, rr] of [
        [8, 8, 3],
        [12, 7, 4],
        [16, 9, 3],
        [36, 12, 3],
        [40, 11, 3],
      ] as const)
        for (let y = -rr; y <= rr; y++)
          for (let x = -rr; x <= rr; x++)
            if (x * x + y * y <= rr * rr) faint(ox + x, oy + y, '#f4ecd8', 0.22);
      break;
    case 'stars':
      for (let i = 0; i < 34; i++) {
        const x = Math.floor(r() * N);
        const y = Math.floor(r() * N);
        faint(x, y, '#f4ecd8', 0.25 + r() * 0.45);
      }
      // созвездие
      {
        const pts: [number, number][] = [
          [4, 6],
          [10, 4],
          [15, 9],
          [9, 13],
        ];
        for (let i = 0; i < pts.length - 1; i++) {
          const [a, b] = [pts[i]!, pts[i + 1]!];
          for (let k = 0; k <= 8; k++)
            faint(
              Math.round(a[0] + ((b[0] - a[0]) * k) / 8),
              Math.round(a[1] + ((b[1] - a[1]) * k) / 8),
              '#9a9aff',
              0.2,
            );
        }
        for (const [x, y] of pts) faint(x, y, '#ffffff', 0.8);
      }
      break;
    case 'gate':
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const row = Math.floor(y / 6);
          if (y % 6 === 0 || (x + (row % 2) * 5) % 10 === 0) faint(x, y, '#05020a', 0.35);
          else if ((x * 7 + y * 3) % 11 === 0) faint(x, y, '#8a9ab8', 0.1);
        }
      break;
    case 'bazaar':
      for (let x = 0; x < N; x++)
        for (let y = 0; y < 6; y++) faint(x, y, Math.floor(x / 4) % 2 ? '#2a3d8a' : '#ffd46b', 0.28);
      for (let x = 0; x < N; x += 4) faint(x + 2, 6, '#ffd46b', 0.3);
      for (const lx of [6, 41]) {
        faint(lx, 7, '#ffd46b', 0.4);
        for (let y = 8; y < 13; y++) for (let x = -1; x <= 1; x++) faint(lx + x, y, '#ffb05a', 0.4);
        for (let y = 4; y < 20; y++)
          for (let x = -6; x <= 6; x++)
            faint(lx + x, y, '#ffb05a', Math.max(0, 0.12 - Math.hypot(x, y - 10) / 60));
      }
      break;
  }
  // виньетка
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = Math.hypot((x - 23.5) / 24, (y - 22) / 26);
      if (d > 0.8) glaze(p, x, y, '#05020a', Math.min(0.55, (d - 0.8) * 1.4));
    }
}

// ─────────── лицо ───────────
export function drawFace(
  f: FaceDef,
  L: Look = lookOf(''),
  st: FaceState = { mood: f.smile ? 'happy' : 'calm', blink: false, mouth: 0 },
  rim?: string,
): Pix {
  if (f.portrait === 'tigran') return tigranPortrait(f, L, st, rim);
  const N = PORTRAIT;
  const seed = (parseInt(f.cloth.slice(1), 16) ^ parseInt(f.skin.slice(1), 16)) >>> 0;
  const out = new Pix(N, N);
  backdrop(out, L.bg, f.glow ?? f.cloth2 ?? f.cloth, seed);
  if (f.glow)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++)
        glaze(out, x, y, f.glow, Math.max(0, 0.35 - Math.hypot(x - 24, y - 21) / 50));

  const g = geometry(f, L);
  const p = new Pix(N, N); // фигура на прозрачном слое: обведём контуром и подсветим край
  const sk = f.shadow ? '#2a1644' : f.skin;
  const T = {
    base: sk,
    light: warm(sk, 0.18),
    hi: warm(sk, 0.32),
    shade: cool(sk, 0.2),
    deep: cool(sk, 0.36),
    lip: mix(sk, '#9a2a3a', 0.42),
    lipD: mix(sk, '#4a0a1a', 0.6),
    blush: mix(sk, '#ff5a6a', 0.22),
  };
  const r = rnd(seed + 11);
  const hatC = f.hatColor ?? '#2a2a3a';
  const bald = !!f.old && (f.hat === 'none' || !f.hat);
  const hoodBack = f.hat === 'hood' && L.hood === 'back';
  const covered =
    f.hat === 'scarf' || (f.hat === 'hood' && !hoodBack) || (f.hat === 'helmet' && L.helmet === 'guard');

  // ── волосы за спиной и накидки за плечами ──
  if (L.hairLong && !covered) {
    for (let y = g.hair - 2; y < N; y++) {
      const w = Math.min(13, 9 + (y - g.hair) * 0.25);
      for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
        const wave = Math.sin(y * 0.4 + x * 0.3) > 0.6;
        p.set(x, y, wave ? warm(f.hair, 0.25) : x > CX + w - 3 ? shade(f.hair, 0.75) : f.hair);
      }
    }
  }
  if (hoodBack) {
    // капюшон откинут: лежит складками за шеей и на плечах
    for (let y = g.mouthY - 2; y < N; y++) {
      const w = Math.min(g.sh, g.hw + 2 + (y - g.mouthY) * 0.6);
      for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
        const fold = (x - Math.round(CX) + 40) % 5 === 0 && y > g.mouthY;
        p.set(
          x,
          y,
          fold
            ? shade(hatC, 0.7)
            : x > CX + w - 3
              ? shade(hatC, 0.75)
              : y === g.mouthY - 2
                ? warm(hatC, 0.2)
                : hatC,
        );
      }
    }
  } else if (f.hat === 'scarf' || f.hat === 'hood') {
    // ткань спадает на плечи
    for (let y = g.eyeY - 2; y < N; y++) {
      const w = Math.min(g.sh - 1, g.hw + 3 + (y - g.eyeY) * 0.45);
      for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++)
        p.set(x, y, x > CX + w - 3 ? shade(hatC, 0.72) : x < CX - w + 2 ? shade(hatC, 0.9) : hatC);
    }
  }
  if (L.back === 'thermobox') {
    // термокороб над плечом
    p.rect(30, 26, 15, 16, '#e85a2a');
    p.rect(30, 26, 15, 2, '#ff8a5a');
    p.rect(43, 28, 2, 14, '#a83a1a');
    p.rect(33, 31, 9, 3, '#ffd46b');
  }
  if (L.back === 'pack') {
    p.rect(2, 26, 10, 18, '#5a4a6a');
    p.rect(2, 26, 10, 2, '#7a6a8a');
    p.rect(4, 30, 6, 1, '#e83a5a');
  }

  // ── плечи и одежда ──
  bust(p, f, L, g, r);

  // ── шея ──
  const neckW =
    L.build === 'stout' ? 6 : L.build === 'kid' || L.build === 'woman' || L.build === 'spirit' ? 4 : 5;
  // шарф или платок закрывают низ шеи — шея кончается над ними
  const scarfed = L.garment === 'jacket' && (!!L.scarf || (!!f.cloth2 && !L.stripe));
  for (let y = g.chin - 4; y < g.shY + (scarfed ? -2 : 2); y++)
    for (let x = Math.round(CX - neckW); x <= Math.round(CX + neckW - 1); x++)
      p.set(x, y, x > CX + neckW - 3 || y < g.chin + 2 ? T.shade : T.base);
  if (L.build !== 'kid' && L.build !== 'woman' && L.build !== 'spirit' && L.build !== 'oldwoman') {
    p.set(Math.round(CX), g.chin + 3, T.deep); // кадык
  }

  // ── уши ──
  const earY = g.eyeY - 1;
  const hwE = Math.round(g.hw);
  for (let y = earY; y < earY + 6; y++) {
    const inset = y === earY || y === earY + 5 ? 1 : 0;
    p.set(Math.ceil(CX - hwE) - 1 + inset, y, T.base);
    p.set(Math.ceil(CX - hwE) - 2 + inset * 2, y, y > earY && y < earY + 5 ? T.base : T.shade);
    p.set(Math.floor(CX + hwE) + 1 - inset, y, T.shade);
    p.set(Math.floor(CX + hwE) + 2 - inset * 2, y, y > earY && y < earY + 5 ? T.shade : T.deep);
  }
  p.set(Math.ceil(CX - hwE) - 1, earY + 2, T.deep);
  p.set(Math.floor(CX + hwE) + 1, earY + 2, T.deep);

  // ── лицо ──
  for (let y = g.top; y <= g.chin; y++) {
    const [x0, x1] = span(g, y);
    for (let x = x0; x <= x1; x++) {
      const rel = (x - CX) / (halfW(g, y) || 1);
      let c = T.base;
      if (rel > 0.84) c = T.deep;
      else if (rel > 0.5) c = T.shade;
      else if (rel < -0.86) c = T.shade;
      if (y >= g.hair && y < g.hair + 4 && rel > -0.65 && rel < 0.15) c = T.light;
      if (y >= g.eyeY + 3 && y <= g.eyeY + 4 && rel > -0.78 && rel < -0.42) c = T.light;
      if (y >= g.chin - 1 && rel > -0.4) c = T.shade;
      if (y === g.chin && rel > 0.2) c = T.deep;
      p.set(x, y, c);
    }
  }
  if (L.build === 'thin' || (L.wrinkles ?? 0) >= 2) {
    // скулы
    for (let y = g.eyeY + 4; y < g.mouthY - 1; y++) {
      p.set(Math.ceil(CX - g.hw) + 1, y, T.shade);
      p.set(Math.floor(CX + g.hw) - 1, y, T.deep);
    }
  }
  if (L.build === 'stout') {
    // второй подбородок
    for (let x = Math.round(CX - 3); x <= Math.round(CX + 2); x++) p.set(x, g.chin - 2, T.shade);
  }

  // ── волосы / лысина ──
  if (bald) {
    for (let y = g.top; y < g.hair + 1; y++) {
      const [x0, x1] = span(g, y);
      for (let x = x0; x <= x1; x++) if (y < g.top + 3 && x < CX - 1 && x > CX - 6) p.set(x, y, T.hi);
    }
    // седой венчик над ушами
    for (let y = g.hair - 1; y < g.eyeY + 2; y++) {
      const [x0, x1] = span(g, y);
      for (let k = 0; k < 2; k++) {
        p.set(x0 + k - 1, y, k ? f.hair : shade(f.hair, 0.8));
        p.set(x1 - k + 1, y, k ? shade(f.hair, 0.85) : shade(f.hair, 0.7));
      }
    }
  } else if (!covered) {
    hair(p, f, L, g, r);
  }

  // ── морщины ──
  const wr = L.wrinkles ?? (f.old ? 2 : 0);
  if (wr >= 2) {
    for (let k = 0; k < 2; k++)
      for (let x = Math.round(CX - 4); x <= Math.round(CX + 3); x++)
        if ((x + k) % 5 !== 0) p.set(x, g.hair + 1 + k * 2, T.shade);
    // носогубные
    for (let k = 0; k < 4; k++) {
      p.set(Math.round(CX - 4 - k * 0.3), g.mouthY - 4 + k, T.shade);
      p.set(Math.round(CX + 4 + k * 0.3), g.mouthY - 4 + k, T.deep);
    }
  }

  // ── глаза, брови, нос, рот ──
  eyes(p, f, L, g, st, T, wr);
  nose(p, L, g, T);
  if (L.blush || st.mood === 'happy') {
    const bc = st.mood === 'happy' || L.blush ? T.blush : T.base;
    for (const bx of [CX - 6.5, CX + 5.5])
      for (let k = 0; k < 3; k++) p.set(Math.round(bx + k - 1), g.eyeY + 5, mix(bc, '#ff5a6a', 0.15));
  }
  beard(p, f, g, r, 'under');
  mouth(p, f, g, st, T);
  beard(p, f, g, r, 'over');

  // ── головной убор и очки ──
  headwear(p, f, L, g, T, r);
  if (f.glasses) glasses(p, f, f.portrait === 'seda' ? { ...L, bg: 'city' } : L, g);
  if (f.portrait === 'seda') {
    // Headband over the dark kerchief, ear cup and a stepped mouth microphone.
    p.line(17, g.top - 2, 29, g.top - 2, '#9b9bad', 1);
    p.line(29, g.top - 2, 36, g.eyeY - 1, '#9b9bad', 1);
    p.rect(35, g.eyeY - 1, 4, 7, '#0d0716');
    p.rect(36, g.eyeY, 2, 4, '#63586f');
    p.set(36, g.eyeY, '#73c8b3');
    p.line(36, g.eyeY + 6, 34, g.mouthY + 1, '#0d0716', 1);
    p.line(34, g.mouthY + 1, 29, g.mouthY + 1, '#0d0716', 1);
    p.rect(28, g.mouthY, 3, 2, '#2a2a3a');
  }
  if (L.earrings && !covered) {
    const ey = g.eyeY + 5;
    for (const ex of [Math.ceil(CX - hwE) - 2, Math.floor(CX + hwE) + 2]) {
      p.set(ex, ey, L.earrings);
      p.set(ex, ey + 1, shade(L.earrings, 0.7));
      p.set(ex, ey + 2, L.earrings);
    }
  }
  if (L.pencil && f.portrait !== 'seda') {
    const x0 = Math.floor(CX + hwE);
    for (let k = 0; k < 7; k++)
      p.set(
        x0 - 2 + k,
        g.eyeY - 6 + Math.floor(k * 0.6),
        k === 6 ? '#ff9ab8' : k === 0 ? '#3a2a1a' : '#ffd46b',
      );
  }
  // ── вещи в кадре ──
  extras(p, f, L, g, T);

  // контур и подсветка края цветом голоса
  const rimC = rim ?? f.cloth2 ?? '#ffd46b';
  rimLight(p, rimC);
  p.outline(OUT);
  paste(out, p);
  if (f.glow)
    for (let i = 0; i < 18; i++) glaze(out, Math.floor(r() * N), Math.floor(r() * N), '#ffffff', 0.3);
  // рамка-кант
  for (let k = 0; k < N; k++) {
    glaze(out, k, 0, '#000000', 0.4);
    glaze(out, k, N - 1, '#000000', 0.4);
    glaze(out, 0, k, '#000000', 0.4);
    glaze(out, N - 1, k, '#000000', 0.4);
  }
  return out;
}

/** Тигран говорит с открытым лицом. Боевая фигура с тёмным лицом рисуется отдельно. */
function tigranPortrait(f: FaceDef, L: Look, st: FaceState, rim?: string): Pix {
  const out = new Pix(PORTRAIT, PORTRAIT);
  const seed = (parseInt(f.cloth.slice(1), 16) ^ parseInt(f.skin.slice(1), 16)) >>> 0;
  backdrop(out, L.bg, f.cloth2 ?? '#c73b4e', seed);
  const p = new Pix(PORTRAIT, PORTRAIT);
  const red = f.cloth2 ?? '#c73b4e';
  const skin = f.skin;
  const skinL = warm(skin, 0.15);
  const skinH = warm(skin, 0.26);
  const skinS = cool(skin, 0.16);
  const skinD = cool(skin, 0.29);

  // Separate sloping shoulders and a softly rounded hood: this is a sweatshirt,
  // not a straight cap joined to a triangular cloak.
  for (let y = 33; y < PORTRAIT; y++) {
    const width = Math.min(21, 11 + (y - 33) * 0.9);
    for (let x = Math.ceil(CX - width); x <= Math.floor(CX + width); x++) {
      const edge = Math.abs(x - CX) / width;
      const c = x > 31 ? '#11121a' : edge > 0.9 ? '#1d1d27' : x < 19 ? '#24232d' : '#181922';
      p.set(x, y, c);
    }
  }
  for (let y = 4; y <= 37; y++) {
    const width = y < 18
      ? 14.5 * Math.sqrt(Math.max(0, 1 - ((y - 18) / 15) ** 2))
      : y < 29 ? 14.5 - (y - 18) * 0.08 : 13.6 - (y - 29) * 0.48;
    for (let x = Math.ceil(CX - width); x <= Math.floor(CX + width); x++) {
      const rel = (x - CX) / width;
      const c = rel < -0.8 ? '#44404a' : rel < -0.5 ? '#2d2c36' : rel > 0.6 ? '#0b0c12' : '#191a23';
      p.set(x, y, c);
    }
  }
  // Deep lining around the face, with its own curved opening and warm left edge.
  for (let y = 9; y <= 36; y++) {
    const w = 11.5 * Math.sqrt(Math.max(0, 1 - ((y - 22) / 14) ** 2));
    for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) p.set(x, y, '#090b12');
  }
  p.line(13, 14, 17, 9, '#56505a');
  p.line(17, 9, 23, 7, '#494650');
  p.line(23, 7, 29, 10, '#32323e');
  p.line(29, 10, 34, 18, '#252733');
  p.line(12, 17, 11, 26, '#34343e');
  p.line(11, 26, 15, 34, '#3e3b45');
  p.line(35, 18, 36, 28, '#252330');
  p.line(36, 28, 32, 35, '#35232e');
  p.line(14, 17, 13, 27, '#38282e');
  p.line(33, 19, 34, 27, '#49272f');

  // Short neck, ears within the hood opening, and a young adult's jaw.
  p.rect(20, 29, 9, 10, skinS);
  p.rect(22, 34, 4, 4, skin);
  p.line(20, 34, 27, 36, skinD);
  p.ellipse(15, 22, 2, 3, skinS);
  p.ellipse(32, 22, 2, 3, skinD);
  p.line(14, 21, 14, 23, skinD);
  const widths = [3, 6, 8, 9, 9, 9, 9, 9, 9, 9, 9, 8.5, 8.5, 8, 7.5, 7, 6.5, 6, 5, 4, 3];
  for (let row = 0; row < widths.length; row++) {
    const y = 12 + row;
    const w = widths[row]!;
    for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
      const side = (x - CX) / w;
      let c = side > 0.64 ? skinD : side > 0.22 ? skinS : side < -0.82 ? skinS : skin;
      if (y >= 14 && y <= 17 && x >= 19 && x <= 23) c = skinL;
      if (y >= 23 && y <= 25 && x >= 17 && x <= 19) c = skinL;
      if (y >= 30 && Math.abs(x - CX) < 3) c = y === 32 ? skinS : skinL;
      p.set(x, y, c);
    }
  }
  // A little hair shows under the fabric; the forehead no longer ends at a flat black bar.
  p.line(18, 12, 22, 10, '#14141c', 2);
  p.line(22, 10, 28, 12, '#14141c', 2);
  p.line(17, 13, 16, 18, '#23202a');
  p.line(30, 14, 31, 20, '#181820');
  p.line(19, 13, 22, 12, '#403239');
  p.set(19, 14, skinS); p.set(28, 14, skinD);

  const eyeY = st.mood === 'wow' ? 19 : 20;
  const brow = '#392a2b';
  const eyelid = '#523a37';
  for (const [side, x0] of [[0, 17], [1, 26]] as const) {
    const browY = st.mood === 'wow' ? 16 : st.mood === 'ask' && side === 0 ? 16 : 17;
    for (let i = 0; i < 5; i++) {
      const inner = side === 0 ? i >= 3 : i < 2;
      const rise = st.mood === 'sad' && inner ? -1 : st.mood === 'happy' && i === 2 ? -1 : 0;
      p.set(x0 + i, browY + rise, brow);
      if (inner && st.mood !== 'wow') p.set(x0 + i, browY + rise + 1, '#684b3d');
    }
    if (st.blink) {
      p.line(x0, 21, x0 + 3, 21, eyelid);
      p.set(x0 + (side ? 4 : -1), 20, skinD);
      continue;
    }
    const rows = st.mood === 'wow' ? 3 : st.mood === 'happy' ? 1 : 2;
    for (let y = eyeY; y < eyeY + rows; y++) {
      p.rect(x0, y, 4, 1, '#ddcbb3');
      p.set(x0 + 1, y, '#624d3b');
      p.set(x0 + 2, y, '#302c2e');
    }
    p.line(x0, eyeY - 1, x0 + 3, eyeY - 1, eyelid);
    p.set(x0, eyeY, skinH);
    if (rows > 1) p.set(x0 + 1, eyeY, '#baa985');
    p.line(x0 + 1, eyeY + rows, x0 + 3, eyeY + rows, skinS);
  }

  // Nose and lips use skin-coloured shadows rather than black schematic outlines.
  p.line(23, 20, 23, 24, skinL);
  p.line(25, 22, 25, 25, skinS);
  p.set(23, 25, skinH); p.set(24, 25, skinL);
  p.set(22, 26, '#93634e'); p.set(25, 26, '#875a4b');
  p.line(23, 26, 24, 26, skinS);
  p.set(24, 28, '#a77359');
  const lip = '#87574e';
  const lipL = mix(skin, '#bd7766', 0.25);
  const smile = st.mood === 'happy';
  if (st.mouth === 0 && st.mood !== 'wow') {
    p.line(21, 29, 27, 29, lip);
    p.line(23, 30, 26, 30, lipL);
    if (smile) { p.set(21, 28, lip); p.set(28, 28, lip); }
    if (st.mood === 'sad') { p.set(21, 30, lip); p.set(28, 30, lip); }
    if (st.mood === 'ask') p.set(27, 28, lip);
  } else {
    const h = st.mouth === 2 ? 3 : 2;
    p.rect(smile ? 21 : 22, 29, smile ? 7 : 5, h, '#4b3032');
    if (st.mouth === 2) p.rect(smile ? 22 : 23, 29, smile ? 5 : 3, 1, '#d8c9b4');
    p.line(23, 29 + h, 26, 29 + h, lipL);
    if (smile) { p.set(21, 28, lip); p.set(28, 28, lip); }
  }

  // The front rolls overlap at the neckline, then drawstrings fall onto the hoodie.
  p.line(14, 29, 18, 36, '#25232d', 3);
  p.line(18, 36, 23, 40, '#34313b', 3);
  p.line(32, 30, 29, 36, '#13161f', 3);
  p.line(29, 36, 24, 40, '#24232e', 3);
  p.line(15, 30, 19, 36, '#51414a');
  p.line(19, 36, 23, 39, '#453640');
  p.line(31, 31, 28, 36, shade(red, 0.5));
  p.line(28, 36, 25, 39, shade(red, 0.63));
  p.line(10, 38, 16, 40, '#3a3641');
  p.line(16, 40, 18, 46, '#2c2934');
  p.line(33, 39, 38, 43, '#292630');
  p.line(38, 43, 40, 47, '#20212b');
  p.line(20, 39, 19, 44, '#a39590');
  p.line(28, 39, 29, 45, '#766770');
  p.rect(18, 44, 2, 2, '#b5414c');
  p.rect(29, 45, 2, 2, '#ab3b4d');
  p.line(24, 42, 24, 47, '#11131b');
  p.rect(32, 44, 4, 1, shade(red, 0.75));

  rimLight(p, rim ?? red);
  p.outline(OUT);
  paste(out, p);
  for (let k = 0; k < PORTRAIT; k++) {
    glaze(out, k, 0, '#000000', 0.4); glaze(out, k, PORTRAIT - 1, '#000000', 0.4);
    glaze(out, 0, k, '#000000', 0.4); glaze(out, PORTRAIT - 1, k, '#000000', 0.4);
  }
  return out;
}

/** Край силуэта справа подсвечен цветом персонажа (контровой свет). */
function rimLight(p: Pix, c: string): void {
  const n = parseInt(c.slice(1), 16);
  const cr = (n >> 16) & 255;
  const cg = (n >> 8) & 255;
  const cb = n & 255;
  for (let y = 0; y < p.h; y++)
    for (let x = p.w - 2; x >= 0; x--) {
      if (!p.get(x, y) || p.get(x + 1, y)) continue;
      for (let k = 0; k < 2; k++) {
        const i = (y * p.w + x - k) * 4;
        if (!p.data[i + 3]) break;
        const a = k ? 0.18 : 0.42;
        p.data[i] = p.data[i]! * (1 - a) + cr * a;
        p.data[i + 1] = p.data[i + 1]! * (1 - a) + cg * a;
        p.data[i + 2] = p.data[i + 2]! * (1 - a) + cb * a;
      }
    }
}

function bust(p: Pix, f: FaceDef, L: Look, g: Geo, r: () => number): void {
  const N = PORTRAIT;
  const c1 = f.cloth;
  const c2 = f.cloth2 ?? L.stripe ?? shade(c1, 1.3);
  const st = L.stripe ?? c2;
  const y0 = g.shY;
  const inner =
    L.garment === 'chapan' || L.garment === 'caftan'
      ? '#e8e0d0'
      : L.garment === 'jacket'
        ? shade(c1, 0.6)
        : c2;
  for (let y = y0; y < N; y++) {
    const k = Math.min(1, (y - y0 + 1) / 5);
    const w = g.sh * (0.62 + 0.38 * Math.sqrt(k));
    for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
      const rel = (x - CX) / w;
      let c = c1;
      if (L.garment === 'chapan' && Math.floor((x + 40) / 2) % 3 === 0) c = st;
      if (L.garment === 'dress' && (x + y * 2) % 6 < 2 && L.build !== 'spirit') c = mix(c1, st, 0.55);
      if (L.garment === 'puffer' && (y - y0) % 4 === 3) c = shade(c1, 0.72);
      if (L.garment === 'armor')
        c =
          (y - y0) % 3 === 0
            ? shade(c1, 0.6)
            : (x + Math.floor((y - y0) / 3) * 2) % 4 === 0
              ? shade(c1, 0.75)
              : c1;
      if (rel > 0.55) c = shade(c, 0.74);
      else if (rel < -0.8) c = shade(c, 0.88);
      if (y === y0 && Math.abs(rel) < 0.9) c = warm(c, 0.12);
      p.set(x, y, c);
    }
  }
  const neckY = g.chin + 2;
  switch (L.garment) {
    case 'chapan':
    case 'caftan': {
      // запах: рубаха в вырезе, кант по краю
      for (let y = y0 - 1; y < N; y++) {
        const d = Math.max(0, Math.round((y - y0 + 2) * 0.55));
        for (let x = Math.round(CX - 4 + d * 0.2); x <= Math.round(CX + 4 - d); x++)
          p.set(x, y, y < y0 + 8 ? inner : c1);
        const ex = Math.round(CX + 4 - d);
        p.set(ex, y, c2);
        p.set(ex + 1, y, shade(c2, 0.7));
        p.set(Math.round(CX - 5 + d * 0.2), y, c2);
      }
      if (L.garment === 'caftan') {
        // согдийские треугольные отвороты с жемчужником
        for (let y = y0; y < y0 + 8; y++)
          for (let k = 0; k < 8 - (y - y0); k++) {
            const x = Math.round(CX + 5 + k);
            p.set(x, y, (x + y) % 3 === 0 ? '#f4ecd8' : c2);
            const xl = Math.round(CX - 6 - k);
            p.set(xl, y, (xl + y) % 3 === 0 ? '#f4ecd8' : shade(c2, 0.9));
          }
      }
      break;
    }
    case 'jacket': {
      for (let y = y0; y < N; y++) p.set(Math.round(CX), y, shade(c1, 0.55));
      for (let k = 0; k < 4; k++) {
        p.set(Math.round(CX - 2 - k), y0 + k, warm(c1, 0.15));
        p.set(Math.round(CX + 1 + k), y0 + k, shade(c1, 0.85));
      }
      if (L.stripe)
        for (let x = Math.ceil(CX - g.sh) + 1; x <= Math.floor(CX + g.sh) - 1; x++)
          if (Math.abs(x - CX) > 1) p.set(x, y0 + 6, L.stripe);
      // шарф героя или шейный платок (у Рафика — тёплый, чтобы курьер читался в темноте)
      const sc = L.scarf ?? (f.cloth2 && !L.stripe ? f.cloth2 : undefined);
      if (sc) {
        // Stepped folds wrap around the neck; the knot holds a broad falling tail.
        p.blit([
          '..hhhhhhhhhh....',
          '.hssssssssssh...',
          'hsssssddddsssh..',
          '.dsssssssssddk..',
          '..ddddssssskkk..',
          '....ddddddskhk..',
          '..........kskh..',
          '..........kssh..',
          '.........kssdh..',
          '.........kssdh..',
          '........ksssdh..',
          '........kssddh..',
          '.........kkkh...',
        ], { s: sc, h: warm(sc, .25), d: shade(sc, .68), k: shade(sc, .48) },
        Math.round(CX - 8), y0 - 3);
      }
      break;
    }
    case 'vest': {
      for (let y = y0; y < N; y++)
        for (let x = Math.round(CX - 5); x <= Math.round(CX + 4); x++)
          p.set(x, y, x > CX + 2 ? shade(c2, 0.8) : c2);
      for (let y = y0; y < N; y++) {
        p.set(Math.round(CX - 6), y, L.stripe ?? warm(c1, 0.2));
        p.set(Math.round(CX + 5), y, L.stripe ?? warm(c1, 0.2));
      }
      for (let k = 0; k < 3; k++) p.set(Math.round(CX), y0 + 2 + k * 3, shade(c2, 0.6));
      break;
    }
    case 'dress': {
      // вышитый ворот
      for (let x = Math.round(CX - 5); x <= Math.round(CX + 4); x++) {
        p.set(x, y0, c2);
        if (x % 2) p.set(x, y0 + 1, st);
      }
      for (let y = y0; y < y0 + 7; y++) p.set(Math.round(CX), y, y % 2 ? st : c2);
      break;
    }
    case 'overalls': {
      for (let y = y0; y < N; y++)
        for (let x = Math.round(CX - 8); x <= Math.round(CX + 7); x++)
          p.set(x, y, x > CX + 4 ? shade('#5a5a6a', 0.8) : '#6a6a7a');
      for (let y = y0 + 4; y < N; y++)
        for (let x = Math.round(CX - 6); x <= Math.round(CX + 5); x++)
          p.set(x, y, x > CX + 3 ? shade(c1, 0.75) : c1);
      for (const sx of [CX - 7, CX + 5])
        for (let y = y0; y < y0 + 5; y++) p.set(Math.round(sx), y, shade(c1, 0.9));
      if (L.stripe) for (let x = Math.round(CX - 6); x <= Math.round(CX + 5); x++) p.set(x, y0 + 7, L.stripe);
      break;
    }
    case 'coat': {
      for (let k = 0; k < 6; k++) {
        p.set(Math.round(CX - 1 - k), y0 + k, warm(c1, 0.2));
        p.set(Math.round(CX - 1 - k), y0 + k + 1, shade(c1, 0.75));
        p.set(Math.round(CX + k), y0 + k, shade(c1, 0.7));
      }
      for (let y = y0; y < y0 + 4; y++)
        for (let x = Math.round(CX - 1); x <= Math.round(CX); x++) p.set(x, y, inner);
      for (let k = 0; k < 2; k++) p.set(Math.round(CX + 1), y0 + 6 + k * 3, L.stripe ?? '#ffd46b');
      if (L.sash)
        for (let x = Math.ceil(CX - g.sh) + 2; x < Math.floor(CX + g.sh) - 1; x++) p.set(x, N - 2, L.sash);
      break;
    }
    case 'puffer': {
      for (let y = neckY - 2; y < y0 + 3; y++)
        for (let x = Math.round(CX - 6); x <= Math.round(CX + 5); x++)
          p.set(x, y, x > CX + 2 ? shade(c1, 0.75) : y === neckY - 2 ? warm(c1, 0.2) : c1);
      for (let y = neckY - 1; y < N; y++) p.set(Math.round(CX), y, L.stripe ?? '#ffffff');
      break;
    }
    case 'armor': {
      // наплечники и латунная кромка
      for (const sx of [-1, 1]) {
        for (let y = y0 - 1; y < y0 + 5; y++)
          for (let k = 0; k < 7; k++) {
            const x = Math.round(CX + sx * (g.sh - 3 - k));
            p.set(x, y, y === y0 - 1 ? warm(c1, 0.3) : (y + k) % 3 === 0 ? shade(c1, 0.65) : warm(c1, 0.08));
          }
      }
      for (let x = Math.round(CX - 7); x <= Math.round(CX + 6); x++) p.set(x, y0 + 1, L.stripe ?? '#c8a040');
      for (let y = y0 + 3; y < N; y += 3) p.set(Math.round(CX), y, L.stripe ?? '#c8a040');
      break;
    }
  }
  void r;
}

function hair(p: Pix, f: FaceDef, L: Look, g: Geo, r: () => number): void {
  const hc = f.hair;
  const hl = warm(hc, 0.22);
  const hd = shade(hc, 0.7);
  const hatted =
    f.hat === 'tubeteika' || f.hat === 'cap' || f.hat === 'turban' || f.hat === 'helmet' || f.hat === 'crown';
  // шапка волос над лбом
  for (let y = g.top - 1; y < g.hair + 1; y++) {
    const w = halfW(g, y) + 1;
    if (w <= 1) continue;
    for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
      const rel = (x - CX) / w;
      // блик — полумесяцем на левой стороне макушки, а не россыпью точек
      const dy = y - g.top;
      const sheen = rel > -0.62 && rel < -0.12 && dy >= 1 && dy <= 3 && (dy !== 3 || (x & 1) === 0);
      p.set(x, y, rel > 0.45 ? hd : sheen ? hl : hc);
    }
  }
  // чёлка: зачёс набок — слева длиннее, к правому виску короче; без провалов посередине
  let prev = -1;
  for (let x = Math.ceil(CX - g.hw); x <= Math.floor(CX + g.hw); x++) {
    const t = (CX + g.hw - x) / (2 * g.hw);
    let len = hatted ? (r() < 0.4 ? 1 : 0) : Math.round(0.6 + t * 2.4) + (r() < 0.25 ? 1 : 0);
    if (!hatted && prev >= 0) len = Math.max(len, prev - 1);
    prev = len;
    for (let k = 0; k < len; k++)
      p.set(x, g.hair + 1 + k, x > CX + 3 ? hd : k === len - 1 && len > 1 ? hd : hc);
  }
  // виски
  for (
    let y = g.hair;
    y < g.eyeY + (L.build === 'woman' || L.build === 'spirit' || L.hairLong ? 9 : 2);
    y++
  ) {
    const [x0, x1] = span(g, y);
    p.set(x0, y, hc);
    p.set(x0 + 1, y, y < g.eyeY - 1 ? hc : p.get(x0 + 1, y) ? hc : hc);
    p.set(x1, y, hd);
    if (y < g.eyeY - 1) p.set(x1 - 1, y, hd);
  }
  if (L.hairLong) {
    // пряди вдоль лица
    for (let y = g.hair; y < g.chin + 4; y++) {
      const [x0, x1] = span(g, Math.min(y, g.mouthY));
      p.set(x0 - 1, y, hc);
      p.set(x0 - 2, y, (y & 3) === 0 ? hl : hc);
      p.set(x1 + 1, y, hd);
      p.set(x1 + 2, y, hd);
    }
  }
}

function eyes(
  p: Pix,
  f: FaceDef,
  L: Look,
  g: Geo,
  st: FaceState,
  T: Record<string, string>,
  wr: number,
): void {
  const iris = f.shadow ? '#ff3d8b' : (f.eyes ?? '#2a160e');
  const lash = f.shadow ? '#ff3d8b' : '#1a0a10';
  const white = f.shadow ? '#3a1a54' : '#efe6dc';
  const big = g.big;
  const ey = g.eyeY;
  const browC =
    f.beardColor && (f.old || L.brows === 'bushy')
      ? f.beardColor
      : shade(f.hair, f.hair === '#e8e8f0' ? 0.9 : 1);
  const lefts = [Math.round(CX - 5.5), Math.round(CX + 2.5)];
  const m = st.mood;
  lefts.forEach((x0, side) => {
    // брови
    const thick = L.brows === 'thick' || L.brows === 'bushy' ? 2 : 1;
    const browY = ey - (m === 'wow' ? 5 : 4) - (big ? 1 : 0);
    for (let k = 0; k < 5; k++) {
      const kk = side ? k : 4 - k; // kk: 0 у переносицы, 4 у виска
      let dy = 0;
      if (m === 'sad') dy = kk < 2 ? -1 : kk > 3 ? 1 : 0;
      else if (m === 'ask') dy = side === 0 ? (kk > 0 ? -1 : 0) : kk < 2 ? 1 : 0;
      else if (m === 'happy') dy = kk === 2 || kk === 3 ? -1 : 0;
      else if (m === 'calm') dy = kk === 0 ? 1 : 0;
      else if (m === 'wow') dy = kk === 2 ? -1 : 0;
      const x = x0 - 1 + k + (side ? 1 : 0) - (side ? 0 : 0);
      for (let t = 0; t < thick; t++) p.set(x, browY + dy + t, t ? shade(browC, 0.75) : browC);
      if (L.brows === 'bushy' && kk > 2) p.set(x, browY + dy - 1, browC);
    }
    // глаз 4×2 (у детей и девушек — 4×3)
    const h = big ? 3 : 2;
    if (st.blink) {
      for (let k = 0; k < 4; k++) p.set(x0 + k, ey + h - 1, lash);
      p.set(side ? x0 + 4 : x0 - 1, ey + h - 2, lash);
      return;
    }
    let top = ey;
    let bottom = ey + h - 1;
    if (m === 'wow') top -= 1;
    if (m === 'happy') bottom -= 1; // щурится
    if (m === 'sad' || f.old) top += big ? 1 : 0;
    for (let y = top; y <= bottom; y++) for (let k = 0; k < 4; k++) p.set(x0 + k, y, white);
    // зрачок смотрит чуть вправо — на собеседника
    const ix = x0 + 1 + (side ? 0 : 1) - (side ? 0 : 1);
    for (let y = top; y <= bottom; y++) {
      p.set(ix, y, iris);
      p.set(ix + 1, y, shade(iris, 0.7));
    }
    if (bottom - top >= 1) p.set(ix, top, shade(iris, 1.6));
    p.set(ix + 1, top, '#ffffff');
    // веко и ресницы
    for (let k = 0; k < 4; k++) p.set(x0 + k, top - 1, lash);
    if (L.build === 'woman' || L.build === 'spirit' || L.build === 'oldwoman')
      p.set(side ? x0 + 4 : x0 - 1, top - 2, lash);
    if (f.old || m === 'sad')
      for (let k = 0; k < 4; k++) {
        p.set(x0 + k, top - 1, T.shade!);
        p.set(x0 + k, top, k === 0 || k === 3 ? T.shade! : lash);
      }
    // нижнее веко
    if (m === 'happy') for (let k = 0; k < 4; k++) p.set(x0 + k, bottom + 1, T.light!);
    else p.set(x0 + 1, bottom + 1, T.shade!);
    // морщинки у глаз
    if (wr >= 1) {
      const ox = side ? x0 + 4 : x0 - 1;
      const dir = side ? 1 : -1;
      p.set(ox + dir, ey + 1, T.shade!);
      if (wr >= 2) {
        p.set(ox + dir, ey + 3, T.shade!);
        p.set(ox, ey + 3, T.shade!);
      }
      for (let k = 0; k < 3; k++) p.set(x0 + k + (side ? 1 : 0), bottom + 2, T.shade!);
    }
  });
}

function nose(p: Pix, L: Look, g: Geo, T: Record<string, string>): void {
  const ey = g.eyeY;
  const len = L.face === 'long' || L.build === 'old' ? 6 : L.build === 'kid' ? 3 : 5;
  const x = Math.round(CX);
  for (let k = 0; k < len; k++) {
    p.set(x - 1, ey + 1 + k, T.light!);
    p.set(x + 1, ey + 2 + k, T.shade!);
  }
  const by = ey + 1 + len;
  p.set(x - 1, by, T.hi!);
  p.set(x, by, T.light!);
  p.set(x - 2, by + 1, T.deep!);
  p.set(x + 1, by + 1, T.deep!);
  p.set(x - 1, by + 1, T.shade!);
  p.set(x, by + 1, T.shade!);
  if (L.build === 'stout' || L.face === 'round') p.set(x + 2, by, T.shade!);
}

function mouth(p: Pix, f: FaceDef, g: Geo, st: FaceState, T: Record<string, string>): void {
  const y = g.mouthY;
  const x0 = Math.round(CX - 3);
  const m = st.mood;
  const dark = '#3a0e14';
  if (st.mouth === 0) {
    if (m === 'wow') {
      p.rect(x0 + 2, y, 3, 2, dark);
      p.set(x0 + 2, y - 1, T.lipD!);
      p.set(x0 + 4, y - 1, T.lipD!);
      p.rect(x0 + 2, y + 2, 3, 1, T.lip!);
      return;
    }
    for (let k = 1; k < 6; k++) p.set(x0 + k, y, T.lipD!);
    p.rect(x0 + 2, y + 1, 3, 1, T.lip!);
    if (m === 'happy') {
      p.set(x0, y - 1, T.lipD!);
      p.set(x0 + 6, y - 1, T.lipD!);
      p.set(x0 + 1, y, T.lipD!);
    } else if (m === 'sad') {
      p.set(x0, y + 1, T.lipD!);
      p.set(x0 + 6, y + 1, T.lipD!);
    } else if (m === 'ask') {
      p.set(x0 + 6, y - 1, T.lipD!);
    }
    return;
  }
  const wide = m === 'happy' ? 1 : 0;
  const h = st.mouth === 1 ? 2 : 3;
  for (let yy = 0; yy < h; yy++) {
    const w = yy === h - 1 ? 3 : 5 + wide * 2;
    const xs = x0 + 3 - Math.floor(w / 2) - (yy === h - 1 ? 0 : 0);
    for (let k = 0; k < w; k++) p.set(xs + k, y + yy, dark);
  }
  if (st.mouth === 2) {
    for (let k = 0; k < 3 + wide * 2; k++) p.set(x0 + 2 - wide + k, y, '#f4ecd8');
    p.set(x0 + 3, y + h - 1, '#c84a5a');
  }
  p.rect(x0 + 2, y + h, 3, 1, T.lip!);
  if (m === 'happy') {
    p.set(x0 - 1 + 1, y - 1, T.lipD!);
    p.set(x0 + 6, y - 1, T.lipD!);
  }
  void f;
}

function beard(p: Pix, f: FaceDef, g: Geo, r: () => number, layer: 'under' | 'over'): void {
  if (!f.beard || f.beard === 'none') return;
  const bc = f.beardColor ?? f.hair;
  const bl = warm(bc, 0.25);
  const bd = shade(bc, 0.72);
  const my = g.mouthY;
  const x0 = Math.round(CX - 3);
  if (layer === 'under') {
    if (f.beard === 'short' || f.beard === 'long') {
      const end = f.beard === 'long' ? 47 : g.chin + 3;
      for (let y = my - 4; y <= end; y++) {
        let w =
          y <= g.chin
            ? halfW(g, y)
            : Math.max(2, halfW(g, g.chin) + (f.beard === 'long' ? 2 - (y - g.chin) * 0.35 : -(y - g.chin)));
        if (f.beard === 'long' && y > g.chin) w = Math.max(1.5, 7 - (y - g.chin) * 0.45);
        for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
          // щёки выше рта — только по краям
          if (y < my - 1 && Math.abs(x - CX) < w - 2.5) continue;
          const rel = (x - CX) / (w || 1);
          const strand = (x * 5 + Math.floor(y / 2) * 3) % 7 === 0;
          p.set(x, y, strand ? bl : rel > 0.5 ? bd : r() < 0.12 ? bd : bc);
        }
      }
      // губа видна в бороде
      for (let k = 1; k < 6; k++) p.set(x0 + k, my, shade(bc, 0.5));
    }
    return;
  }
  // усы поверх рта
  if (f.beard === 'mustache' || f.beard === 'short' || f.beard === 'long') {
    const droop = f.beard === 'mustache' ? 3 : f.beard === 'long' ? 3 : 1;
    for (let k = -1; k < 8; k++) p.set(x0 + k, my - 1, k === 3 ? bd : bc);
    for (let k = 0; k < 7; k++) if (k !== 3) p.set(x0 + k, my - 2, k < 3 ? bl : bc);
    for (let d = 0; d < droop; d++) {
      p.set(x0 - 1, my + d, bc);
      p.set(x0 + 7, my + d, bd);
    }
  }
}

function headwear(p: Pix, f: FaceDef, L: Look, g: Geo, T: Record<string, string>, r: () => number): void {
  const hc = f.hatColor ?? '#2a2a3a';
  const h2 = f.hatColor2 ?? '#ffd27a';
  const hl = warm(hc, 0.22);
  const hd = shade(hc, 0.68);
  const top = g.top;
  switch (f.hat) {
    case 'tubeteika': {
      // чустская тюбетейка: чёрная, четыре белых «перчинки», вышитый околыш
      const y0 = top - 2;
      const y1 = g.hair + 1;
      for (let y = y0; y <= y1; y++) {
        const w = 9.5 + ((y - y0) / (y1 - y0)) * 1.2;
        for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
          const rel = (x - CX) / w;
          p.set(x, y, y === y0 ? hl : rel > 0.55 ? hd : hc);
        }
      }
      // грани
      for (let y = y0 + 1; y < y1 - 1; y++) {
        p.set(Math.round(CX - 5.5), y, hd);
        p.set(Math.round(CX + 5.5), y, shade(hc, 0.5));
      }
      // перчинки (миндалины с завитком)
      const pepper = (cx: number, w: number): void => {
        const yy = y0 + 2;
        for (let k = 0; k < 4; k++) {
          const ww = k === 0 ? 1 : k < 3 ? w : w - 1;
          for (let j = 0; j < ww; j++) p.set(cx - Math.floor(ww / 2) + j, yy + k, h2);
        }
        p.set(cx + Math.ceil(w / 2), yy, h2);
        p.set(cx, yy + 2, hc);
      };
      pepper(Math.round(CX), 3);
      pepper(Math.round(CX - 8), 2);
      pepper(Math.round(CX + 8), 2);
      for (let x = Math.ceil(CX - 10.5); x <= Math.floor(CX + 10.5); x++) {
        p.set(x, y1, (x & 1) === 0 ? h2 : hc);
        p.set(x, y1 - 1, hd);
      }
      break;
    }
    case 'cap': {
      const y0 = top - 2;
      const y1 = g.hair + 1;
      for (let y = y0; y <= y1; y++) {
        const k = (y - y0) / (y1 - y0);
        const w = 7 + Math.sqrt(k) * 4;
        for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
          const rel = (x - CX) / w;
          p.set(x, y, rel > 0.5 ? hd : rel < -0.4 && y < y0 + 3 ? hl : hc);
        }
      }
      p.set(Math.round(CX), y0, h2);
      for (let y = y0 + 1; y < y1; y++) p.set(Math.round(CX), y, shade(hc, 0.8));
      if (L.capBack) {
        // козырёк назад: спереди застёжка
        p.rect(Math.round(CX - 2), y1 - 3, 4, 3, '#140c1c');
        for (let x = Math.round(CX - 3); x <= Math.round(CX + 2); x++) p.set(x, y1, h2);
      } else {
        // козырёк смотрит на нас: дуга шире тульи, светлый верх, тёмная кромка, тень на лбу
        for (let x = Math.ceil(CX - 13); x <= Math.floor(CX + 13); x++) {
          const rel = (x - CX) / 13;
          const sag = Math.abs(rel) < 0.55 ? 1 : 0;
          const yb = y1 + sag;
          p.set(x, yb, rel > 0.45 ? hc : hl);
          p.set(x, yb + 1, rel > 0.55 ? shade(hc, 0.6) : hc);
          p.set(x, yb + 2, shade(hc, 0.42));
          const [f0, f1] = span(g, yb + 3);
          if (x >= f0 && x <= f1) p.set(x, yb + 3, T.shade!);
        }
        for (let x = Math.ceil(CX - 3); x <= Math.floor(CX + 2); x++) p.set(x, y0 + 4, h2);
        if (L.bg === 'reeds') p.rect(Math.round(CX - 1), y0 + 3, 3, 3, h2); // кокарда егеря
      }
      break;
    }
    case 'turban': {
      const y0 = top - 5;
      const y1 = g.hair + 2;
      for (let y = y0; y <= y1; y++) {
        const k = (y - y0) / (y1 - y0);
        const w = 7 + Math.sqrt(k) * 6;
        for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
          const rel = (x - CX) / w;
          const band = Math.floor((x - CX) * 0.5 + y * 0.9) % 3 === 0;
          p.set(x, y, rel > 0.55 ? hd : band ? shade(hc, 0.8) : y < y0 + 2 ? hl : hc);
        }
      }
      // жемчужина и перо
      p.circle(Math.round(CX), y1 - 4, 2, h2);
      p.set(Math.round(CX) - 1, y1 - 5, '#ffffff');
      for (let k = 0; k < 5; k++)
        p.set(Math.round(CX) + 1 + Math.floor(k * 0.4), y1 - 7 - k, k > 2 ? '#f4ecd8' : h2);
      break;
    }
    case 'scarf':
    case 'hood': {
      if (L.hood === 'back') {
        // откинутый капюшон уже лежит за плечами; на шее — пыльный платок
        const c2 = f.cloth2 ?? h2;
        for (let y = g.chin + 1; y < g.chin + 5; y++) {
          const w = 5 + (y - g.chin) * 0.8;
          for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++)
            p.set(x, y, (x + y) % 4 === 0 ? shade(c2, 0.8) : x > CX + w - 2 ? shade(c2, 0.75) : c2);
        }
        for (let k = 0; k < 3; k++) p.set(Math.round(CX - 1 + k), g.chin + 5, shade(c2, 0.85));
        break;
      }
      // ткань обрамляет лицо: от темени к скулам; платок открывает пробор
      const fh = f.hat === 'scarf' ? g.hair - 1 : g.hair + 1;
      const y0 = top - 3;
      for (let y = y0; y <= g.chin + 1; y++) {
        const fw = halfW(g, y);
        const w = Math.max(fw + 3, y < g.eyeY ? g.hw + 3 : fw + 3);
        const ww = y < g.top + 3 ? Math.min(w, 6 + (y - y0) * 2.2) : w;
        for (let x = Math.ceil(CX - ww); x <= Math.floor(CX + ww); x++) {
          const inFace = fw > 0 && x >= CX - fw + (y < g.hair + 2 ? 99 : 0.5) && x <= CX + fw - 0.5;
          const forehead = y < fh;
          if (inFace && !forehead) continue;
          if (!forehead && fw > 0 && Math.abs(x - CX) < fw + 0.5) continue;
          const rel = (x - CX) / ww;
          let c = rel > 0.55 ? hd : rel < -0.6 ? hl : hc;
          if (f.portrait !== 'seda' && f.hat === 'scarf' && (x * 2 + y * 3) % 7 === 0) c = h2;
          if (f.portrait !== 'seda' && f.hat === 'scarf' && (x * 2 + y * 3) % 7 === 3 && (x + y) % 2 === 0) c = shade(h2, 0.7);
          p.set(x, y, c);
        }
      }
      // кромка
      for (let y = g.hair - 1; y <= g.chin; y++) {
        const fw = halfW(g, y);
        if (fw <= 0) continue;
        p.set(Math.ceil(CX - fw) - 1, y, f.hat === 'hood' || f.portrait === 'seda' ? h2 : hd);
        p.set(Math.floor(CX + fw) + 1, y, f.hat === 'hood' || f.portrait === 'seda' ? shade(h2, 0.7) : shade(hc, 0.5));
      }
      for (let x = Math.ceil(CX - g.hw); x <= Math.floor(CX + g.hw); x++)
        p.set(x, fh - 1, f.hat === 'hood' || f.portrait === 'seda' ? h2 : hd);
      if (f.hat === 'scarf') {
        // волосы на пробор из-под платка
        const hc0 = f.hair;
        for (let y = fh; y < fh + 2; y++) {
          const [x0, x1] = span(g, y);
          for (let x = x0; x <= x1; x++) {
            const part = Math.abs(x - CX) < 1 && y === fh + 1;
            const len = Math.abs(x - CX) / (x1 - x0 + 1);
            if (y === fh + 1 && len < 0.25 && !part) continue;
            p.set(
              x,
              y,
              part ? T.light! : x > CX ? shade(hc0, 0.8) : (x + y) % 4 === 0 ? warm(hc0, 0.25) : hc0,
            );
          }
        }
      }
      if (L.hood === 'fur') {
        // овчинная оторочка: кудрявая, в два пикселя
        const fur = (x: number, y: number): void => {
          const k = (x * 7 + y * 5) % 5;
          p.set(x, y, k === 0 ? shade(h2, 0.72) : k === 3 ? warm(h2, 0.35) : h2);
        };
        for (let y = fh - 2; y <= g.chin + 1; y++) {
          const fw = halfW(g, Math.min(y, g.chin));
          if (fw <= 0) continue;
          for (let k = 1; k <= 2; k++) {
            fur(Math.ceil(CX - fw) - k, y);
            fur(Math.floor(CX + fw) + k, y);
          }
        }
        for (let x = Math.ceil(CX - g.hw) - 1; x <= Math.floor(CX + g.hw) + 1; x++) {
          fur(x, fh - 1);
          fur(x, fh - 2);
        }
      }
      if (L.goggles) {
        // очки-маска на лбу
        const gy = g.hair - 3;
        for (let x = Math.ceil(CX - g.hw - 2); x <= Math.floor(CX + g.hw + 2); x++)
          p.set(x, gy + 1, '#2a2a3a');
        for (const gx of [CX - 5, CX + 4]) {
          p.rect(Math.round(gx - 3), gy - 1, 6, 4, '#2a2a3a');
          p.rect(Math.round(gx - 2), gy, 4, 2, '#ffb05a');
          p.set(Math.round(gx - 2), gy, '#fff4c8');
        }
      }
      break;
    }
    case 'helmet': {
      if (L.helmet === 'guard') {
        // шлем-шишак с наносником и бармицей
        const y0 = top - 6;
        for (let y = y0; y <= g.hair + 2; y++) {
          const k = (y - y0) / (g.hair + 2 - y0);
          const w = 1 + Math.sqrt(k) * 10.5;
          for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
            const rel = (x - CX) / w;
            p.set(x, y, rel > 0.45 ? hd : rel < -0.2 && rel > -0.5 ? warm(hc, 0.45) : hc);
          }
        }
        for (let x = Math.ceil(CX - 11); x <= Math.floor(CX + 11); x++) {
          p.set(x, g.hair + 1, h2);
          p.set(x, g.hair + 2, (x & 1) === 0 ? shade(h2, 0.7) : h2);
        }
        p.rect(Math.round(CX) - 1, y0 - 2, 2, 3, h2);
        for (let y = g.hair + 3; y < g.eyeY + 5; y++) {
          p.set(Math.round(CX) - 1, y, y === g.eyeY + 4 ? h2 : hc);
          p.set(Math.round(CX), y, hd);
        }
        // бармица
        for (let y = g.hair + 3; y < g.chin + 6; y++) {
          const fw = Math.max(halfW(g, Math.min(y, g.chin)), 5);
          for (let k = 1; k < 5; k++) {
            const c = (y + k) % 2 === 0 ? '#8a9ab8' : '#5a6a8a';
            if (y > g.eyeY - 2 || k > 2) {
              p.set(Math.ceil(CX - fw) - k, y, c);
              p.set(Math.floor(CX + fw) + k, y, shade(c, 0.75));
            }
          }
          if (y > g.chin - 1)
            for (let x = Math.ceil(CX - fw); x <= Math.floor(CX + fw); x++)
              p.set(x, y, (x + y) % 2 === 0 ? '#6a7a9a' : '#4a5a7a');
        }
      } else {
        // каска спелеолога с фонарём
        const y0 = top - 4;
        const y1 = g.hair + 1;
        for (let y = y0; y <= y1; y++) {
          const k = (y - y0) / (y1 - y0);
          const w = 5 + Math.sqrt(k) * 6.5;
          for (let x = Math.ceil(CX - w); x <= Math.floor(CX + w); x++) {
            const rel = (x - CX) / w;
            p.set(x, y, rel > 0.5 ? hd : rel < -0.3 && rel > -0.7 && y < y1 - 2 ? warm(hc, 0.4) : hc);
          }
        }
        for (let x = Math.ceil(CX - 12.5); x <= Math.floor(CX + 12.5); x++) {
          p.set(x, y1 + 1, x > CX + 8 ? hd : hc);
          p.set(x, y1 + 2, shade(hc, 0.55));
        }
        // фонарь
        p.rect(Math.round(CX - 3), y0 + 2, 6, 5, '#3a3a4a');
        p.circle(Math.round(CX), y0 + 4, 2, '#fff4c8');
        p.set(Math.round(CX) - 1, y0 + 3, '#ffffff');
      }
      break;
    }
    case 'crown': {
      p.rect(Math.round(CX - 6), top - 2, 12, 4, h2);
      for (const dx of [-6, -1, 4]) p.rect(Math.round(CX + dx), top - 5, 2, 3, h2);
      p.set(Math.round(CX), top, '#ff2a4a');
      break;
    }
  }
  void T;
  void r;
}

function glasses(p: Pix, f: FaceDef, L: Look, g: Geo): void {
  const ey = g.eyeY;
  const frame = L.bg === 'grid' ? '#5a3a7a' : L.bg === 'stars' ? '#c8a040' : '#2a2a3a';
  for (const x0 of [Math.round(CX - 6.5), Math.round(CX + 1.5)]) {
    for (let k = 0; k < 6; k++) {
      p.set(x0 + k, ey - 2, frame);
      p.set(x0 + k, ey + (g.big ? 3 : 2) + 1, frame);
    }
    for (let y = ey - 1; y <= ey + (g.big ? 3 : 2); y++) {
      p.set(x0 - 1 + (y === ey - 1 ? 1 : 0), y, frame);
      p.set(x0 + 6 - (y === ey - 1 ? 1 : 0), y, frame);
    }
    p.set(x0 + 1, ey - 1, '#ffffff');
    p.set(x0 + 4, ey + 2, '#c8f0ff');
  }
  p.set(Math.round(CX) - 1, ey - 1, frame);
  p.set(Math.round(CX), ey - 1, frame);
  void f;
}

/** Вещи, по которым узнают: пиала с паром, бинокль на груди, моток верёвки, телефон. */
function extras(p: Pix, _f: FaceDef, L: Look, g: Geo, T: Record<string, string>): void {
  const N = PORTRAIT;
  switch (L.prop) {
    case 'piala': {
      // ладонь и пиала у груди, пар вьётся
      const px = 34;
      const py = 42;
      p.rect(px - 1, py + 2, 10, 4, T.base!);
      p.rect(px + 7, py + 1, 2, 3, T.shade!);
      for (let k = 0; k < 9; k++) p.set(px + k, py, k % 3 === 1 ? '#2a6ac8' : '#f4ecd8');
      for (let k = 1; k < 8; k++) p.set(px + k, py + 1, k % 2 ? '#e8e0d0' : '#2a6ac8');
      p.rect(px + 2, py + 2, 5, 1, '#c8c0b0');
      p.rect(px + 1, py - 1, 7, 1, '#8a4a1a');
      break;
    }
    case 'binoculars': {
      for (let k = 0; k < 10; k++) {
        p.set(Math.round(CX - 9 + k), g.shY + k * 0.5, '#2a2014');
        p.set(Math.round(CX + 9 - k), g.shY + k * 0.5, '#2a2014');
      }
      p.rect(Math.round(CX - 6), g.shY + 6, 5, 6, '#2a2a2a');
      p.rect(Math.round(CX + 1), g.shY + 6, 5, 6, '#2a2a2a');
      p.rect(Math.round(CX - 1), g.shY + 7, 2, 3, '#4a4a4a');
      p.rect(Math.round(CX - 5), g.shY + 11, 3, 1, '#5ab8e8');
      p.rect(Math.round(CX + 2), g.shY + 11, 3, 1, '#5ab8e8');
      break;
    }
    case 'phone': {
      p.rect(36, 38, 6, 10, '#1a1a2a');
      p.rect(37, 39, 4, 7, '#5ef0e0');
      p.set(38, 41, '#ff3d8b');
      p.rect(34, 44, 9, 4, T.base!);
      break;
    }
    case 'water': {
      for (let k = 0; k < 7; k++) p.set(8 + ((k * 13) % 30), 38 + ((k * 7) % 9), '#c8f0ff');
      break;
    }
    case 'spear': {
      p.rect(42, 0, 2, N, '#6a4a2a');
      p.rect(41, 0, 4, 5, '#c8d8f8');
      p.set(42, 0, '#ffffff');
      p.rect(41, 6, 4, 1, '#c8a040');
      break;
    }
    case 'crook': {
      for (let y = 4; y < N; y++) p.set(42, y, '#8a6a3a');
      for (let k = 0; k < 6; k++)
        p.set(42 - k + (k > 3 ? 0 : 0), 4 - Math.round(Math.sin((k / 5) * Math.PI) * 3), '#8a6a3a');
      p.set(37, 5, '#8a6a3a');
      p.set(37, 6, '#8a6a3a');
      break;
    }
  }
  if (L.back === 'rope') {
    // моток верёвки через плечо
    for (let k = 0; k < 18; k++) {
      const x = Math.round(CX - 14 + k * 1.2);
      const y = g.shY + Math.round(k * 0.55);
      p.set(x, y, k % 3 ? '#e8c85a' : '#a8862a');
      p.set(x, y + 1, '#a8862a');
    }
  }
  if (L.back === 'thermobox') {
    for (let k = 0; k < 12; k++) p.set(Math.round(CX + 11 - k * 1.3), g.shY + Math.round(k * 0.7), '#140c1c');
  }
  if (L.back === 'tube')
    for (let k = 0; k < 9; k++) p.set(Math.round(CX - 12 + k), g.shY + 1 + Math.round(k * 0.8), '#5a3a1a');
}
