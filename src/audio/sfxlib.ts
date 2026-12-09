/**
 * Звуки героя и мира — синтез «как у фоли-артиста»: каждый звук собран из слоёв
 * (щелчок атаки, тело, шум со свипом фильтра, модальный металл/стекло/дерево, гранулы, хвост),
 * у каждого несколько вариаций (seed), шаги и приземления зависят от поверхности.
 * Чистые массивы без WebAudio — рендерится и тестируется в node.
 */

export type Surface = 'brick' | 'rock' | 'pebble' | 'sandstone' | 'crystal' | 'snow' | 'adobe';

export interface Gen {
  sr: number;
  r: () => number;
  surf: Surface;
}

// ───────────── примитивы ─────────────

function rngOf(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

/** Таблица синуса: в тонах частота меняется на лету, рекуррентный синус не подходит. */
const SIN_N = 8192;
const SIN = new Float32Array(SIN_N + 1);
for (let i = 0; i <= SIN_N; i++) SIN[i] = Math.sin((i / SIN_N) * TAU);
/** Синус фазы в оборотах (0..1 и дальше). */
function sinT(x: number): number {
  const p = (x - Math.floor(x)) * SIN_N;
  const i = p | 0;
  return SIN[i]! + (SIN[i + 1]! - SIN[i]!) * (p - i);
}
const rnd = (g: Gen, a: number, b: number): number => a + (b - a) * g.r();

/** Биквад RBJ: lp, hp, bp (пик 0 дБ). Коэффициенты можно менять на лету. */
class Biquad {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  constructor(
    private type: 'lp' | 'hp' | 'bp',
    private sr: number,
  ) {}
  set(fc: number, q: number): void {
    const w = (TAU * Math.min(fc, this.sr * 0.45)) / this.sr;
    const cs = Math.cos(w);
    const al = Math.sin(w) / (2 * q);
    const a0 = 1 + al;
    let b0: number;
    let b1: number;
    let b2: number;
    if (this.type === 'lp') {
      b0 = (1 - cs) / 2;
      b1 = 1 - cs;
      b2 = b0;
    } else if (this.type === 'hp') {
      b0 = (1 + cs) / 2;
      b1 = -(1 + cs);
      b2 = b0;
    } else {
      b0 = al;
      b1 = 0;
      b2 = -al;
    }
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = (-2 * cs) / a0;
    this.a2 = (1 - al) / a0;
  }
  run(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

type Color = 'white' | 'pink' | 'brown';

/** Источник шума нужного цвета. */
function noiseSrc(g: Gen, color: Color): () => number {
  if (color === 'white') return () => g.r() * 2 - 1;
  if (color === 'brown') {
    let v = 0;
    return () => {
      v = (v + (g.r() * 2 - 1) * 0.08) * 0.995;
      return v * 3;
    };
  }
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  return () => {
    const w = g.r() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    return (b0 + b1 + b2 + w * 0.1848) * 0.25;
  };
}

/** Огибающая: атака (линейно), затем экспонента с постоянной tau; cut — жёсткий конец. */
function env(t: number, att: number, tau: number): number {
  if (t < 0) return 0;
  if (t < att) return t / att;
  return Math.exp(-(t - att) / tau);
}

interface NoiseOpt {
  at?: number;
  dur: number;
  att?: number;
  tau: number;
  /** Частота фильтра: число или [начало, конец] (экспоненциально), или [a, b, c] через середину. */
  fc: number | number[];
  q?: number;
  type?: 'lp' | 'hp' | 'bp';
  color?: Color;
  gain: number;
  /** Амплитудная модуляция (трепет ткани, крыльев): частота, глубина. */
  am?: [number, number];
}

function sweep(fc: number | number[], k: number): number {
  if (typeof fc === 'number') return fc;
  if (fc.length === 2) return fc[0]! * Math.pow(fc[1]! / fc[0]!, k);
  if (k < 0.5) return fc[0]! * Math.pow(fc[1]! / fc[0]!, k * 2);
  return fc[1]! * Math.pow(fc[2]! / fc[1]!, (k - 0.5) * 2);
}

function addNoise(out: Float32Array, g: Gen, o: NoiseOpt): void {
  const s0 = Math.floor((o.at ?? 0) * g.sr);
  const n = Math.min(out.length - s0, Math.floor(o.dur * g.sr));
  const f = new Biquad(o.type ?? 'bp', g.sr);
  const src = noiseSrc(g, o.color ?? 'white');
  const q = o.q ?? 1;
  let a0 = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 15) === 0) {
      f.set(sweep(o.fc, i / n), q);
      const t = i / g.sr;
      a0 = env(t, o.att ?? 0.002, o.tau) * o.gain;
      if (o.am) a0 *= 1 - o.am[1] + o.am[1] * (0.5 + 0.5 * sinT(o.am[0] * t));
    }
    let a = a0;
    // мягкий хвост в последние 10 мс, чтобы не щёлкало
    const left = n - i;
    if (left < g.sr * 0.01) a *= left / (g.sr * 0.01);
    out[s0 + i]! += f.run(src()) * a;
  }
}

interface ToneOpt {
  at?: number;
  dur: number;
  att?: number;
  tau: number;
  f0: number;
  f1?: number;
  /** Скорость сдвига частоты: доля длительности (меньше — быстрее падение). */
  glide?: number;
  wave?: 'sin' | 'tri';
  gain: number;
  vib?: [number, number];
  /** Простая FM: отношение и индекс (затухает вместе с огибающей). */
  fm?: [number, number];
}

function addTone(out: Float32Array, g: Gen, o: ToneOpt): void {
  const s0 = Math.floor((o.at ?? 0) * g.sr);
  const n = Math.min(out.length - s0, Math.floor(o.dur * g.sr));
  const f1 = o.f1 ?? o.f0;
  const gl = Math.max(0.001, (o.glide ?? 1) * o.dur * 0.35);
  const att = o.att ?? 0.001;
  const fade = g.sr * 0.008;
  const inv = 1 / g.sr;
  let ph = 0;
  let mph = 0;
  let f = o.f0;
  let e = 0;
  for (let i = 0; i < n; i++) {
    // частота и огибающая меняются медленно — пересчёт раз в 16 отсчётов
    if ((i & 15) === 0) {
      const t = i * inv;
      f = f1 + (o.f0 - f1) * Math.exp(-t / gl);
      if (o.vib) f *= 1 + sinT(o.vib[0] * t) * o.vib[1];
      e = env(t, att, o.tau);
    }
    let pm = 0;
    if (o.fm) {
      mph += f * o.fm[0] * inv;
      pm = sinT(mph) * o.fm[1] * e;
    }
    ph += f * inv;
    const x = ph + pm / TAU;
    const v = o.wave === 'tri' ? 1 - 4 * Math.abs(x - Math.floor(x) - 0.5) : sinT(x);
    let a = e * o.gain;
    const left = n - i;
    if (left < fade) a *= left / fade;
    out[s0 + i]! += v * a;
  }
}

/** Модальный синтез: набор негармонических мод (металл, стекло, дерево, камень). */
function addModal(
  out: Float32Array,
  g: Gen,
  o: { at?: number; f0: number; modes: [number, number, number][]; gain: number; dur?: number },
): void {
  const s0 = Math.floor((o.at ?? 0) * g.sr);
  const longest = Math.max(...o.modes.map((m) => m[2]));
  const n = Math.min(out.length - s0, Math.floor((o.dur ?? longest * 6) * g.sr));
  for (const [ratio, amp, tau] of o.modes) {
    const f = o.f0 * ratio * (1 + (g.r() - 0.5) * 0.004);
    if (f > g.sr * 0.45) continue;
    const w = (TAU * f) / g.sr;
    const ph = g.r() * TAU;
    const d = Math.exp(-1 / (tau * g.sr));
    let a = amp * o.gain;
    // мягкое начало в 1 мс — без цифрового щелчка
    const att = Math.floor(g.sr * 0.001);
    // синус рекуррентно: y[n] = 2cos(w)·y[n-1] − y[n-2], без Math.sin на каждый отсчёт
    const c2 = 2 * Math.cos(w);
    let y1 = Math.sin(ph - w);
    let y2 = Math.sin(ph - 2 * w);
    for (let i = 0; i < n; i++) {
      const y = c2 * y1 - y2;
      y2 = y1;
      y1 = y;
      out[s0 + i]! += y * a * (i < att ? i / att : 1);
      a *= d;
      if (a < 1e-5) break;
    }
  }
}

/** Гранулы: россыпь коротких отфильтрованных щелчков (гравий, осколки, снег, цепь). */
function addGrains(
  out: Float32Array,
  g: Gen,
  o: {
    at?: number;
    dur: number;
    count: number;
    fc: [number, number];
    q?: number;
    tau: [number, number];
    gain: number;
    fall?: number;
  },
): void {
  for (let k = 0; k < o.count; k++) {
    // гранулы гуще в начале
    const at = (o.at ?? 0) + Math.pow(g.r(), 1.6) * o.dur;
    const fc = o.fc[0] * Math.pow(o.fc[1] / o.fc[0], g.r());
    const tau = rnd(g, o.tau[0], o.tau[1]);
    const fall = o.fall ? Math.exp(-(at - (o.at ?? 0)) / o.fall) : 1;
    addNoise(out, g, {
      at,
      dur: tau * 5 + 0.003,
      att: 0.0005,
      tau,
      fc,
      q: o.q ?? 3,
      gain: o.gain * rnd(g, 0.4, 1) * fall,
    });
  }
}

/** Щелчок атаки: 1–3 мс яркого шума. */
function addClick(out: Float32Array, g: Gen, at: number, gain: number, fc = 4000): void {
  addNoise(out, g, { at, dur: 0.006, att: 0.0003, tau: 0.0012, fc, type: 'hp', q: 0.7, gain });
}

// ───────────── поверхности ─────────────

interface SurfaceSpec {
  /** Полоса шарканья, Гц. */
  scuff: number;
  scuffQ: number;
  /** Гранулы: сколько, полоса. */
  grains: number;
  grainFc: [number, number];
  /** Глухость удара (частота тела). */
  thump: number;
  /** Звонкая мода (кристалл, кирпич) или 0. */
  ring: number;
  color: Color;
  /** Мокро: брызги (кирпич под дождём). */
  wet: boolean;
}

const SURF: Record<Surface, SurfaceSpec> = {
  brick: {
    scuff: 950,
    scuffQ: 0.9,
    grains: 1,
    grainFc: [1400, 2600],
    thump: 120,
    ring: 0,
    color: 'white',
    wet: true,
  },
  rock: {
    scuff: 1100,
    scuffQ: 0.9,
    grains: 7,
    grainFc: [1500, 4200],
    thump: 105,
    ring: 0,
    color: 'pink',
    wet: false,
  },
  pebble: {
    scuff: 1300,
    scuffQ: 1,
    grains: 9,
    grainFc: [2600, 6200],
    thump: 110,
    ring: 0,
    color: 'white',
    wet: false,
  },
  sandstone: {
    scuff: 2600,
    scuffQ: 0.6,
    grains: 4,
    grainFc: [3000, 7000],
    thump: 95,
    ring: 0,
    color: 'pink',
    wet: false,
  },
  crystal: {
    scuff: 1800,
    scuffQ: 1.4,
    grains: 3,
    grainFc: [3500, 7000],
    thump: 115,
    ring: 2350,
    color: 'white',
    wet: false,
  },
  snow: {
    scuff: 1200,
    scuffQ: 0.8,
    grains: 16,
    grainFc: [900, 3200],
    thump: 85,
    ring: 0,
    color: 'pink',
    wet: false,
  },
  adobe: {
    scuff: 800,
    scuffQ: 0.8,
    grains: 3,
    grainFc: [1200, 2600],
    thump: 90,
    ring: 0,
    color: 'brown',
    wet: false,
  },
};

/** Касание подошвой: тело + шарканье + гранулы поверхности. w — сила (0..1.5). */
function footContact(out: Float32Array, g: Gen, at: number, w: number): void {
  const s = SURF[g.surf];
  addTone(out, g, { at, dur: 0.09, tau: 0.025, f0: s.thump * 1.6, f1: s.thump, glide: 0.2, gain: 0.55 * w });
  addNoise(out, g, {
    at,
    dur: 0.09,
    att: 0.002,
    tau: 0.022 * (g.surf === 'snow' ? 1.8 : 1),
    fc: s.scuff * rnd(g, 0.85, 1.2),
    q: s.scuffQ,
    color: s.color,
    gain: 0.5 * w,
  });
  if (s.grains)
    addGrains(out, g, {
      at: at + 0.003,
      dur: g.surf === 'snow' ? 0.07 : 0.045,
      count: Math.round(s.grains * (0.6 + w * 0.5)),
      fc: s.grainFc,
      q: g.surf === 'snow' ? 1.5 : 4,
      tau: [0.0015, 0.005],
      gain: 0.32 * w,
    });
  if (s.ring)
    addModal(out, g, {
      at,
      f0: s.ring * rnd(g, 0.9, 1.15),
      modes: [
        [1, 0.05, 0.08],
        [2.32, 0.03, 0.05],
      ],
      gain: w,
    });
  if (s.wet)
    addNoise(out, g, { at: at + 0.004, dur: 0.07, tau: 0.02, fc: [2600, 1500], q: 0.8, gain: 0.1 * w });
}

// ───────────── рецепты ─────────────

const mk = (g: Gen, sec: number): Float32Array => new Float32Array(Math.ceil(g.sr * sec));

/** Шорох ткани/воздуха — основа прыжков и взмахов. */
function whoosh(
  out: Float32Array,
  g: Gen,
  at: number,
  dur: number,
  fc: number[],
  gain: number,
  q = 1.2,
): void {
  addNoise(out, g, { at, dur, att: dur * 0.3, tau: dur * 0.35, fc, q, color: 'pink', gain });
}

export interface Recipe {
  /** Сколько вариаций держать. */
  variants: number;
  /** Зависит от поверхности под ногами. */
  surface?: boolean;
  /** Громкость относительно старого звука того же имени (подстройка микса). */
  trim?: number;
  make(g: Gen): Float32Array;
}

const BELL: [number, number, number][] = [
  [1, 1, 0.9],
  [2.0, 0.35, 0.5],
  [2.76, 0.4, 0.35],
  [5.4, 0.15, 0.15],
  [8.9, 0.06, 0.07],
];
const METAL: [number, number, number][] = [
  [1, 1, 0.25],
  [2.76, 0.6, 0.16],
  [5.4, 0.35, 0.09],
  [8.93, 0.2, 0.05],
  [13.3, 0.1, 0.03],
];
const GLASS: [number, number, number][] = [
  [1, 1, 0.5],
  [2.71, 0.45, 0.3],
  [5.13, 0.25, 0.16],
  [8.6, 0.1, 0.08],
];
const WOOD: [number, number, number][] = [
  [1, 1, 0.03],
  [2.57, 0.45, 0.018],
  [4.21, 0.2, 0.01],
];
const CLAY: [number, number, number][] = [
  [1, 1, 0.025],
  [1.83, 0.6, 0.02],
  [3.1, 0.35, 0.012],
  [4.6, 0.2, 0.008],
];

export const RECIPES: Record<string, Recipe> = {
  // ── движение ──
  step: {
    variants: 8,
    surface: true,
    trim: 1.15,
    make(g) {
      const o = mk(g, 0.16);
      // пятка и носок
      footContact(o, g, 0, rnd(g, 0.8, 1));
      footContact(o, g, rnd(g, 0.018, 0.034), rnd(g, 0.35, 0.55));
      return o;
    },
  },
  jump: {
    variants: 6,
    surface: true,
    make(g) {
      const o = mk(g, 0.28);
      footContact(o, g, 0, 0.8);
      whoosh(o, g, 0.005, 0.22, [500, 1500 * rnd(g, 0.9, 1.15), 900], 0.75, 1.1);
      return o;
    },
  },
  djump: {
    variants: 4,
    trim: 0.95,
    make(g) {
      const o = mk(g, 0.75);
      // взмах «крыльев» света: два порыва воздуха и россыпь звона
      whoosh(o, g, 0, 0.26, [500, 2200, 1100], 0.7, 1.4);
      addNoise(o, g, {
        at: 0.02,
        dur: 0.2,
        att: 0.03,
        tau: 0.06,
        fc: 900,
        q: 0.8,
        color: 'pink',
        gain: 0.35,
        am: [22, 0.7],
      });
      const base = [659, 784, 988, 1318];
      const shift = rnd(g, 0.97, 1.03);
      base.forEach((f, i) =>
        addModal(o, g, { at: 0.03 + i * 0.035, f0: f * shift, modes: GLASS, gain: 0.06 * (1 - i * 0.12) }),
      );
      addGrains(o, g, {
        at: 0.05,
        dur: 0.35,
        count: 10,
        fc: [2600, 5200],
        q: 4,
        tau: [0.002, 0.008],
        gain: 0.07,
        fall: 0.2,
      });
      return o;
    },
  },
  land: {
    variants: 6,
    surface: true,
    trim: 1.1,
    make(g) {
      const o = mk(g, 0.32);
      addTone(o, g, { dur: 0.22, tau: 0.06, f0: 130, f1: 48, glide: 0.25, gain: 0.9 });
      addNoise(o, g, {
        dur: 0.25,
        att: 0.003,
        tau: 0.06,
        fc: 700,
        type: 'lp',
        q: 0.7,
        color: 'brown',
        gain: 0.35,
      });
      footContact(o, g, 0, 1.1);
      footContact(o, g, rnd(g, 0.012, 0.025), 0.6);
      return o;
    },
  },
  slide: {
    variants: 6,
    surface: true,
    make(g) {
      // скольжение по стене: шорох с гранулами, без удара
      const o = mk(g, 0.14);
      const s = SURF[g.surf];
      addNoise(o, g, {
        dur: 0.13,
        att: 0.03,
        tau: 0.06,
        fc: s.scuff * 0.9,
        q: 0.8,
        color: s.color,
        gain: 0.4,
      });
      addGrains(o, g, { dur: 0.1, count: 4, fc: s.grainFc, q: 3, tau: [0.001, 0.004], gain: 0.12 });
      return o;
    },
  },
  dash: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.45);
      // рывок: доплеровский порыв, хлопок плаща и низкий толчок воздуха
      whoosh(o, g, 0, 0.32, [3200, 1600, 450], 1, 1.6);
      addNoise(o, g, {
        dur: 0.3,
        att: 0.01,
        tau: 0.08,
        fc: 260,
        type: 'lp',
        q: 0.7,
        color: 'brown',
        gain: 0.6,
      });
      addNoise(o, g, {
        at: 0.01,
        dur: 0.18,
        att: 0.01,
        tau: 0.05,
        fc: 1100,
        q: 0.9,
        color: 'pink',
        gain: 0.4,
        am: [rnd(g, 24, 32), 0.8],
      });
      addTone(o, g, { dur: 0.16, tau: 0.05, f0: 110, f1: 42, glide: 0.3, gain: 0.55 });
      return o;
    },
  },
  hook: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.4);
      // бросок нити: свист, звон цепочки, щелчок зацепа
      whoosh(o, g, 0, 0.12, [1800, 4200], 0.5, 2);
      addGrains(o, g, {
        at: 0.02,
        dur: 0.12,
        count: 12,
        fc: [3000, 7500],
        q: 8,
        tau: [0.002, 0.006],
        gain: 0.3,
      });
      addClick(o, g, 0.1, 0.6, 3000);
      addModal(o, g, { at: 0.1, f0: rnd(g, 820, 980), modes: METAL, gain: 0.18 });
      return o;
    },
  },
  splash: {
    variants: 5,
    make(g) {
      const o = mk(g, 0.6);
      // шлепок по воде, брызги и пузыри
      addNoise(o, g, { dur: 0.1, att: 0.001, tau: 0.025, fc: 1400, q: 0.8, gain: 0.8 });
      addNoise(o, g, {
        at: 0.01,
        dur: 0.4,
        att: 0.02,
        tau: 0.12,
        fc: [2600, 1300],
        q: 0.7,
        gain: 0.4,
      });
      const bubbles = 6 + Math.floor(g.r() * 6);
      for (let i = 0; i < bubbles; i++) {
        const f = rnd(g, 500, 1800);
        addTone(o, g, {
          at: rnd(g, 0.02, 0.4),
          dur: 0.05,
          att: 0.001,
          tau: 0.015,
          f0: f,
          f1: f * 2.2,
          glide: 1.5,
          gain: rnd(g, 0.08, 0.2),
        });
      }
      return o;
    },
  },

  // ── бой ──
  swing: {
    variants: 6,
    trim: 1.05,
    make(g) {
      const o = mk(g, 0.26);
      // взмах: широкая полоса воздуха едет вверх и вниз — шорох, а не свист
      const top = rnd(g, 1700, 2200);
      addNoise(o, g, { dur: 0.2, att: 0.05, tau: 0.045, fc: [800, top, 650], q: 2.2, gain: 0.9 });
      whoosh(o, g, 0, 0.18, [700, 1700, 500], 0.5, 0.8);
      addTone(o, g, { dur: 0.12, att: 0.01, tau: 0.04, f0: 190, f1: 110, glide: 0.4, gain: 0.25 });
      return o;
    },
  },
  thrust: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.3);
      addNoise(o, g, { dur: 0.13, att: 0.008, tau: 0.035, fc: [2400, 800], q: 2, gain: 1 });
      whoosh(o, g, 0, 0.12, [1700, 550], 0.5, 0.9);
      addTone(o, g, { dur: 0.14, att: 0.005, tau: 0.045, f0: 240, f1: 120, glide: 0.35, gain: 0.3 });
      addModal(o, g, { at: 0.02, f0: rnd(g, 1300, 1500), modes: METAL, gain: 0.04 });
      return o;
    },
  },
  heavy: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.5);
      addNoise(o, g, { dur: 0.32, att: 0.09, tau: 0.07, fc: [900, 2600, 600], q: 4, gain: 1 });
      whoosh(o, g, 0, 0.3, [600, 1800, 400], 0.6, 0.7);
      addNoise(o, g, {
        at: 0.06,
        dur: 0.3,
        att: 0.04,
        tau: 0.08,
        fc: 200,
        type: 'lp',
        color: 'brown',
        gain: 0.6,
      });
      addModal(o, g, { at: 0.05, f0: rnd(g, 1900, 2300), modes: METAL, gain: 0.06 });
      return o;
    },
  },
  hit: {
    variants: 6,
    make(g) {
      const o = mk(g, 0.32);
      // удар по врагу: щелчок, тело, хруст с насыщением, хвост рассечения, звяк клинка
      addClick(o, g, 0, 0.9, 3500);
      addTone(o, g, { dur: 0.16, tau: 0.045, f0: 210, f1: 65, glide: 0.25, gain: 0.9 });
      addNoise(o, g, { dur: 0.12, att: 0.001, tau: 0.03, fc: rnd(g, 900, 1500), q: 1, gain: 0.9 });
      addNoise(o, g, {
        at: 0.005,
        dur: 0.14,
        att: 0.003,
        tau: 0.04,
        fc: [5500, 2500],
        type: 'hp',
        q: 0.7,
        gain: 0.35,
      });
      addModal(o, g, { f0: rnd(g, 2100, 2600), modes: METAL, gain: 0.05 });
      return saturate(o, 1.6);
    },
  },
  kill: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.9);
      addClick(o, g, 0, 1, 3000);
      addTone(o, g, { dur: 0.5, tau: 0.16, f0: 160, f1: 38, glide: 0.4, gain: 1 });
      addNoise(o, g, { dur: 0.16, tau: 0.04, fc: 1200, q: 0.9, gain: 0.8 });
      // рассыпается: шум уходит вниз, искры падают
      addNoise(o, g, {
        at: 0.03,
        dur: 0.6,
        att: 0.02,
        tau: 0.18,
        fc: [3500, 300],
        type: 'lp',
        q: 0.8,
        color: 'pink',
        gain: 0.5,
      });
      addGrains(o, g, {
        at: 0.05,
        dur: 0.5,
        count: 18,
        fc: [2500, 8000],
        q: 7,
        tau: [0.002, 0.01],
        gain: 0.22,
        fall: 0.25,
      });
      return saturate(o, 1.4);
    },
  },
  deflect: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.9);
      addClick(o, g, 0, 1, 2800);
      addModal(o, g, { f0: rnd(g, 820, 980), modes: METAL, gain: 0.35 });
      addModal(o, g, { at: 0.004, f0: rnd(g, 1500, 1750), modes: BELL, gain: 0.07 });
      addNoise(o, g, { dur: 0.08, tau: 0.015, fc: 1900, q: 1, gain: 0.5 });
      addTone(o, g, { dur: 0.1, tau: 0.03, f0: 210, f1: 120, glide: 0.3, gain: 0.3 });
      return o;
    },
  },
  clink: {
    variants: 5,
    make(g) {
      const o = mk(g, 0.5);
      addClick(o, g, 0, 0.6, 2800);
      addModal(o, g, { f0: rnd(g, 1000, 1300), modes: METAL, gain: 0.2 });
      return o;
    },
  },
  charge: {
    variants: 2,
    make(g) {
      const o = mk(g, 0.5);
      addNoise(o, g, { dur: 0.45, att: 0.3, tau: 0.08, fc: [400, 2800], q: 3, color: 'pink', gain: 0.45 });
      addTone(o, g, {
        dur: 0.45,
        att: 0.25,
        tau: 0.12,
        f0: 220,
        f1: 660,
        glide: 2.5,
        gain: 0.25,
        vib: [14, 0.02],
      });
      return o;
    },
  },
  charged: {
    variants: 2,
    make(g) {
      const o = mk(g, 0.9);
      addClick(o, g, 0, 0.4, 3000);
      [587, 880, 1175].forEach((f, i) => addModal(o, g, { at: i * 0.03, f0: f, modes: BELL, gain: 0.1 }));
      addGrains(o, g, { dur: 0.3, count: 8, fc: [2800, 5500], q: 5, tau: [0.002, 0.006], gain: 0.06 });
      return o;
    },
  },
  cast: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.7);
      // луч лампы: выдох пламени, под ним — тёплый тон
      whoosh(o, g, 0, 0.3, [500, 2000], 0.6, 1.5);
      addNoise(o, g, { dur: 0.45, att: 0.03, tau: 0.13, fc: [350, 1100, 300], type: 'lp', color: 'pink', gain: 0.55, am: [31, 0.35] });
      for (const [f, d] of [
        [440, -0.004],
        [440, 0.004],
        [660, 0],
        [880, 0.003],
      ] as const)
        addTone(o, g, {
          at: 0.02,
          dur: 0.6,
          att: 0.08,
          tau: 0.18,
          f0: f * (1 + d) * 0.7,
          f1: f * (1 + d),
          glide: 0.6,
          gain: 0.09,
        });
      addGrains(o, g, {
        at: 0.05,
        dur: 0.4,
        count: 9,
        fc: [1800, 4200],
        q: 4,
        tau: [0.001, 0.004],
        gain: 0.1,
        fall: 0.25,
      });
      return o;
    },
  },

  // ── урон, жизнь ──
  hurt: {
    variants: 3,
    trim: 1.1,
    make(g) {
      const o = mk(g, 0.75);
      // удар по телу: глухой толчок, шлепок по куртке и сбитое дыхание — никакого звона
      addTone(o, g, { dur: 0.32, tau: 0.09, f0: 190, f1: 62, glide: 0.3, gain: 0.32 });
      addClick(o, g, 0, 0.5, 1200);
      // шлепок — в середине спектра: динамик телефона низ не отдаёт, а удар должен быть слышен и там
      addNoise(o, g, { dur: 0.16, att: 0.001, tau: 0.035, fc: [820, 380], q: 0.9, gain: 2.2 });
      addNoise(o, g, { dur: 0.3, tau: 0.08, fc: 520, type: 'lp', color: 'pink', gain: 0.7 });
      // выдох: полоса «а-х» съезжает вниз
      addNoise(o, g, { at: 0.05, dur: 0.3, att: 0.03, tau: 0.09, fc: [900, 520], q: 3.5, color: 'pink', gain: 1.5 });
      addTone(o, g, { at: 0.04, dur: 0.26, att: 0.02, tau: 0.08, f0: rnd(g, 300, 340), f1: 180, glide: 0.5, wave: 'tri', gain: 0.3 });
      return saturate(o, 1.5);
    },
  },
  die: {
    variants: 1,
    make(g) {
      const o = mk(g, 2.2);
      addTone(o, g, { dur: 0.6, tau: 0.2, f0: 150, f1: 40, glide: 0.3, gain: 1 });
      addNoise(o, g, { dur: 0.2, tau: 0.05, fc: 1500, q: 0.8, gain: 0.7 });
      // долгое падение тона и выдох ветра
      addTone(o, g, {
        at: 0.08,
        dur: 1.9,
        att: 0.1,
        tau: 0.6,
        f0: 440,
        f1: 55,
        glide: 0.6,
        wave: 'tri',
        gain: 0.22,
        vib: [5, 0.015],
      });
      addTone(o, g, {
        at: 0.08,
        dur: 1.9,
        att: 0.1,
        tau: 0.6,
        f0: 660,
        f1: 82,
        glide: 0.6,
        gain: 0.1,
        vib: [5, 0.015],
      });
      addNoise(o, g, {
        at: 0.1,
        dur: 2,
        att: 0.3,
        tau: 0.6,
        fc: [1200, 300],
        q: 0.7,
        color: 'pink',
        gain: 0.35,
      });
      return o;
    },
  },
  shatter: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.7);
      // сердце-стекло трескается
      addClick(o, g, 0, 0.8, 5000);
      addNoise(o, g, { dur: 0.06, tau: 0.012, fc: 4000, q: 0.8, gain: 0.6 });
      for (let i = 0; i < 9; i++)
        addModal(o, g, {
          at: Math.pow(g.r(), 1.8) * 0.35,
          f0: rnd(g, 2200, 6500),
          modes: GLASS,
          gain: rnd(g, 0.02, 0.05),
        });
      return o;
    },
  },
  focus: {
    variants: 2,
    make(g) {
      const o = mk(g, 1.1);
      for (const [f, gn] of [
        [220, 0.22],
        [330, 0.14],
        [440, 0.1],
        [660, 0.05],
      ] as const)
        addTone(o, g, {
          dur: 1.05,
          att: 0.35,
          tau: 0.3,
          f0: f,
          f1: f * 1.5,
          glide: 4,
          gain: gn,
          vib: [5, 0.004],
        });
      addNoise(o, g, { dur: 1, att: 0.5, tau: 0.2, fc: [3000, 9000], type: 'hp', q: 0.7, gain: 0.08 });
      return o;
    },
  },
  healed: {
    variants: 2,
    make(g) {
      const o = mk(g, 1.4);
      [784, 988, 1175, 1568].forEach((f, i) =>
        addModal(o, g, { at: i * 0.055, f0: f, modes: BELL, gain: 0.12 }),
      );
      for (const f of [392, 587])
        addTone(o, g, { dur: 1.2, att: 0.08, tau: 0.35, f0: f, gain: 0.08, vib: [5, 0.003] });
      return o;
    },
  },
  heartbeat: {
    variants: 1,
    make(g) {
      const o = mk(g, 0.5);
      addTone(o, g, { dur: 0.15, tau: 0.04, f0: 75, f1: 45, glide: 0.4, gain: 1 });
      addNoise(o, g, { dur: 0.06, tau: 0.015, fc: 300, type: 'lp', color: 'brown', gain: 0.3 });
      addTone(o, g, { at: 0.2, dur: 0.18, tau: 0.05, f0: 66, f1: 40, glide: 0.4, gain: 0.75 });
      return o;
    },
  },

  // ── добыча ──
  coin: {
    variants: 5,
    trim: 0.9,
    make(g) {
      const o = mk(g, 0.7);
      const f = rnd(g, 1150, 1280);
      const coin: [number, number, number][] = [
        [1, 1, 0.25],
        [2.31, 0.5, 0.15],
        [3.85, 0.25, 0.08],
      ];
      addClick(o, g, 0, 0.3, 3200);
      addModal(o, g, { f0: f, modes: coin, gain: 0.25 });
      addModal(o, g, { at: 0.06, f0: f * 1.335, modes: coin, gain: 0.3 });
      return o;
    },
  },
  gem: {
    variants: 3,
    make(g) {
      const o = mk(g, 1);
      addModal(o, g, { f0: rnd(g, 860, 900), modes: GLASS, gain: 0.25 });
      addModal(o, g, { at: 0.05, f0: rnd(g, 1290, 1330), modes: GLASS, gain: 0.2 });
      addGrains(o, g, {
        at: 0.04,
        dur: 0.4,
        count: 8,
        fc: [2800, 5500],
        q: 5,
        tau: [0.002, 0.006],
        gain: 0.06,
        fall: 0.2,
      });
      return o;
    },
  },
  crystal: {
    variants: 3,
    make(g) {
      const o = mk(g, 1.2);
      addModal(o, g, { f0: rnd(g, 1010, 1070), modes: GLASS, gain: 0.25 });
      addModal(o, g, { at: 0.05, f0: rnd(g, 1520, 1600), modes: GLASS, gain: 0.13 });
      return o;
    },
  },

  // ── разрушение ──
  pot: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.55);
      addClick(o, g, 0, 0.8, 3000);
      addModal(o, g, { f0: rnd(g, 600, 800), modes: CLAY, gain: 0.5 });
      for (let i = 0; i < 10; i++)
        addModal(o, g, {
          at: 0.02 + Math.pow(g.r(), 1.5) * 0.35,
          f0: rnd(g, 1500, 4500),
          modes: CLAY,
          gain: rnd(g, 0.05, 0.12),
        });
      addNoise(o, g, { dur: 0.3, att: 0.005, tau: 0.08, fc: 1800, q: 0.7, color: 'pink', gain: 0.3 });
      return o;
    },
  },
  break: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.9);
      addTone(o, g, { dur: 0.4, tau: 0.12, f0: 110, f1: 40, glide: 0.4, gain: 0.9 });
      addNoise(o, g, {
        dur: 0.6,
        att: 0.003,
        tau: 0.15,
        fc: 900,
        type: 'lp',
        q: 0.7,
        color: 'brown',
        gain: 0.6,
      });
      addGrains(o, g, {
        at: 0.01,
        dur: 0.6,
        count: 40,
        fc: [500, 3000],
        q: 2,
        tau: [0.003, 0.012],
        gain: 0.4,
        fall: 0.3,
      });
      return saturate(o, 1.3);
    },
  },
  cut: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.15);
      addNoise(o, g, { dur: 0.09, att: 0.004, tau: 0.02, fc: [7000, 3500], type: 'hp', q: 0.7, gain: 0.6 });
      addGrains(o, g, { dur: 0.06, count: 5, fc: [3000, 7000], q: 3, tau: [0.001, 0.003], gain: 0.25 });
      return o;
    },
  },
  rock: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.6);
      addTone(o, g, { dur: 0.3, tau: 0.08, f0: 120, f1: 50, glide: 0.4, gain: 0.7 });
      addNoise(o, g, { dur: 0.45, att: 0.005, tau: 0.12, fc: 600, type: 'lp', color: 'brown', gain: 0.6 });
      addGrains(o, g, { dur: 0.3, count: 14, fc: [400, 2000], q: 2, tau: [0.004, 0.015], gain: 0.35 });
      return o;
    },
  },

  // ── враги и стражи ──
  windup: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.5);
      // замах: напряжение растёт — шум и тон ползут вверх, под ними низкое рычание
      addNoise(o, g, { dur: 0.45, att: 0.35, tau: 0.06, fc: [300, 2200], q: 2.5, color: 'pink', gain: 0.6 });
      addTone(o, g, {
        dur: 0.45,
        att: 0.3,
        tau: 0.08,
        f0: 100,
        f1: 420,
        glide: 3,
        wave: 'tri',
        gain: 0.35,
        fm: [0.5, 2],
      });
      addNoise(o, g, {
        dur: 0.45,
        att: 0.3,
        tau: 0.08,
        fc: 180,
        type: 'lp',
        color: 'brown',
        gain: 0.4,
        am: [32, 0.6],
      });
      return o;
    },
  },
  screech: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.65);
      const f = rnd(g, 850, 1000);
      addTone(o, g, {
        dur: 0.58,
        att: 0.02,
        tau: 0.25,
        f0: f,
        f1: f * 1.6,
        glide: 2,
        gain: 0.35,
        vib: [28, 0.09],
        fm: [1.5, 2.5],
      });
      addNoise(o, g, { dur: 0.55, att: 0.02, tau: 0.2, fc: [2500, 4000], q: 3, gain: 0.4, am: [28, 0.5] });
      return saturate(o, 1.5);
    },
  },
  growl: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.75);
      addTone(o, g, {
        dur: 0.7,
        att: 0.06,
        tau: 0.3,
        f0: 90,
        f1: 62,
        glide: 1,
        gain: 0.7,
        fm: [0.5, 3.5],
        vib: [9, 0.1],
      });
      addNoise(o, g, {
        dur: 0.7,
        att: 0.05,
        tau: 0.28,
        fc: 500,
        type: 'lp',
        color: 'brown',
        gain: 0.6,
        am: [rnd(g, 26, 34), 0.75],
      });
      addNoise(o, g, { dur: 0.6, att: 0.05, tau: 0.2, fc: 1100, q: 2, gain: 0.15, am: [30, 0.8] });
      return saturate(o, 2);
    },
  },
  slam: {
    variants: 3,
    trim: 1.1,
    make(g) {
      const o = mk(g, 1.1);
      // удар о землю: глубокий толчок, гул, обломки
      addClick(o, g, 0, 0.7, 2000);
      addTone(o, g, { dur: 0.8, tau: 0.25, f0: 95, f1: 30, glide: 0.4, gain: 1 });
      addNoise(o, g, { dur: 0.9, att: 0.004, tau: 0.25, fc: 320, type: 'lp', color: 'brown', gain: 0.8 });
      addNoise(o, g, { dur: 0.2, tau: 0.05, fc: 900, q: 0.8, gain: 0.5 });
      addGrains(o, g, {
        at: 0.02,
        dur: 0.7,
        count: 30,
        fc: [400, 2500],
        q: 2,
        tau: [0.004, 0.014],
        gain: 0.3,
        fall: 0.35,
      });
      return saturate(o, 1.8);
    },
  },
  fire: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.55);
      // огонь: шипящий выдох и треск углей
      addNoise(o, g, {
        dur: 0.5,
        att: 0.04,
        tau: 0.14,
        fc: [700, 1800, 500],
        type: 'lp',
        q: 0.9,
        color: 'pink',
        gain: 0.8,
      });
      addNoise(o, g, { dur: 0.4, att: 0.03, tau: 0.1, fc: 2200, q: 0.7, gain: 0.15 });
      addGrains(o, g, { dur: 0.45, count: 14, fc: [1100, 3600], q: 4, tau: [0.0008, 0.003], gain: 0.4 });
      addTone(o, g, { dur: 0.3, att: 0.01, tau: 0.09, f0: 150, f1: 70, glide: 0.4, gain: 0.35 });
      return o;
    },
  },
  // пламя: рёв огня с трепетом — струи, шары, вспышки
  flame: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.9);
      addNoise(o, g, { dur: 0.8, att: 0.05, tau: 0.25, fc: [420, 1500, 380], type: 'lp', q: 0.8, color: 'pink', gain: 1, am: [rnd(g, 17, 27), 0.45] });
      addNoise(o, g, { dur: 0.6, att: 0.04, tau: 0.16, fc: [900, 2200, 700], q: 0.9, color: 'pink', gain: 0.7, am: [rnd(g, 9, 13), 0.5] });
      addTone(o, g, { dur: 0.4, att: 0.02, tau: 0.12, f0: 120, f1: 62, glide: 0.5, gain: 0.2 });
      addGrains(o, g, { at: 0.05, dur: 0.7, count: 10, fc: [1000, 3200], q: 3, tau: [0.0008, 0.003], gain: 0.5 });
      return o;
    },
  },
  // огонь занялся: хлопок воздуха, язык пламени и первые искры
  ignite: {
    variants: 3,
    make(g) {
      const o = mk(g, 1.1);
      addTone(o, g, { dur: 0.25, att: 0.004, tau: 0.07, f0: 140, f1: 58, glide: 0.4, gain: 0.3 });
      addNoise(o, g, { dur: 0.5, att: 0.01, tau: 0.14, fc: [1600, 420], type: 'lp', color: 'pink', gain: 0.7 });
      addNoise(o, g, { at: 0.12, dur: 0.9, att: 0.15, tau: 0.3, fc: [700, 1200, 600], type: 'lp', color: 'pink', gain: 0.6, am: [rnd(g, 14, 22), 0.5] });
      addGrains(o, g, { at: 0.1, dur: 0.9, count: 12, fc: [1000, 3400], q: 3, tau: [0.0008, 0.003], gain: 0.6, fall: 0.3 });
      return o;
    },
  },
  zap: {
    variants: 3,
    make(g) {
      const o = mk(g, 0.25);
      addTone(o, g, {
        dur: 0.2,
        tau: 0.06,
        f0: 1900,
        f1: 220,
        glide: 0.5,
        wave: 'tri',
        gain: 0.4,
        fm: [2.01, 5],
      });
      addGrains(o, g, { dur: 0.15, count: 16, fc: [2500, 9000], q: 2, tau: [0.0005, 0.002], gain: 0.5 });
      return saturate(o, 2);
    },
  },
  shoot: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.2);
      addTone(o, g, { dur: 0.12, tau: 0.035, f0: 950, f1: 320, glide: 0.4, gain: 0.5, fm: [1.5, 1.5] });
      addNoise(o, g, { dur: 0.1, att: 0.002, tau: 0.025, fc: [2500, 800], q: 1.2, gain: 0.5 });
      return o;
    },
  },

  // ── механизмы ──
  neon_on: {
    variants: 2,
    make(g) {
      const o = mk(g, 0.32);
      // неон: щелчок стартера, гудение 120 Гц с треском
      addClick(o, g, 0, 0.5, 3000);
      addTone(o, g, {
        at: 0.02,
        dur: 0.28,
        att: 0.01,
        tau: 0.12,
        f0: 120,
        wave: 'tri',
        gain: 0.4,
        fm: [3, 2.5],
      });
      addGrains(o, g, {
        at: 0.02,
        dur: 0.2,
        count: 10,
        fc: [3000, 8000],
        q: 2,
        tau: [0.0005, 0.002],
        gain: 0.25,
      });
      return o;
    },
  },
  neon_off: {
    variants: 2,
    make(g) {
      const o = mk(g, 0.3);
      addTone(o, g, {
        dur: 0.26,
        att: 0.005,
        tau: 0.1,
        f0: 120,
        f1: 55,
        glide: 0.7,
        wave: 'tri',
        gain: 0.4,
        fm: [3, 2],
      });
      addClick(o, g, 0.2, 0.3, 3000);
      return o;
    },
  },
  lamp: {
    variants: 2,
    make(g) {
      const o = mk(g, 1);
      // фонарь: вспышка пламени и стеклянный звон
      addNoise(o, g, {
        dur: 0.4,
        att: 0.03,
        tau: 0.12,
        fc: [400, 2500],
        type: 'lp',
        color: 'pink',
        gain: 0.6,
      });
      addModal(o, g, { at: 0.08, f0: 990, modes: GLASS, gain: 0.12 });
      addModal(o, g, { at: 0.12, f0: 1480, modes: GLASS, gain: 0.06 });
      addGrains(o, g, { at: 0.1, dur: 0.6, count: 9, fc: [1200, 3200], q: 3, tau: [0.0008, 0.003], gain: 0.25 });
      return o;
    },
  },
  gate: {
    variants: 2,
    make(g) {
      const o = mk(g, 1.1);
      // каменные ворота: скрежет, гул и тяжёлый стук в конце
      addNoise(o, g, { dur: 0.9, att: 0.1, tau: 0.4, fc: 260, type: 'lp', color: 'brown', gain: 0.8 });
      addGrains(o, g, { dur: 0.8, count: 45, fc: [300, 1800], q: 3, tau: [0.004, 0.012], gain: 0.25 });
      addNoise(o, g, { dur: 0.8, att: 0.1, tau: 0.3, fc: 700, q: 6, gain: 0.2, am: [17, 0.7] });
      addTone(o, g, { at: 0.75, dur: 0.3, tau: 0.08, f0: 110, f1: 40, glide: 0.4, gain: 0.8 });
      return saturate(o, 1.4);
    },
  },
  lever: {
    variants: 2,
    make(g) {
      const o = mk(g, 0.35);
      addClick(o, g, 0, 0.6, 3500);
      addModal(o, g, { f0: rnd(g, 380, 450), modes: WOOD, gain: 0.5 });
      addModal(o, g, { at: 0.03, f0: rnd(g, 900, 1100), modes: METAL, gain: 0.12 });
      return o;
    },
  },

  // ── фон зон: редкие события поверх подложки ──
  amb_drip: {
    variants: 6,
    make(g) {
      const o = mk(g, 0.35);
      // капля: «плинк» вверх и крошечный всплеск
      const f = rnd(g, 900, 2200);
      addTone(o, g, { dur: 0.08, att: 0.001, tau: 0.02, f0: f, f1: f * 1.8, glide: 1.2, gain: 0.5 });
      addNoise(o, g, { dur: 0.03, tau: 0.006, fc: 3000, q: 1, gain: 0.15 });
      return o;
    },
  },
  amb_bird: {
    variants: 8,
    make(g) {
      const o = mk(g, 1);
      // птица: 2–5 коротких свистов с изгибом высоты
      const n = 2 + Math.floor(g.r() * 4);
      const base = rnd(g, 2600, 4200);
      let t = 0;
      for (let i = 0; i < n; i++) {
        const d = rnd(g, 0.04, 0.11);
        const up = g.r() < 0.5;
        addTone(o, g, {
          at: t,
          dur: d,
          att: 0.006,
          tau: d * 0.6,
          f0: base * (up ? 0.8 : 1.25),
          f1: base * (up ? 1.2 : 0.85),
          glide: 0.8,
          gain: 0.35,
          vib: [rnd(g, 30, 60), 0.03],
        });
        t += d + rnd(g, 0.02, 0.12);
      }
      return o;
    },
  },
  amb_cricket: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.6);
      // сверчок: серия трелей
      const f = rnd(g, 4200, 5200);
      const pulses = 3 + Math.floor(g.r() * 3);
      for (let i = 0; i < pulses; i++)
        addTone(o, g, { at: i * 0.09, dur: 0.05, att: 0.004, tau: 0.02, f0: f, gain: 0.3, vib: [180, 0.01] });
      return o;
    },
  },
  amb_frog: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.45);
      // лягушка: два-три «ква» с хрипотцой
      const f = rnd(g, 180, 320);
      const n = 2 + Math.floor(g.r() * 2);
      for (let i = 0; i < n; i++)
        addTone(o, g, {
          at: i * 0.13,
          dur: 0.09,
          att: 0.01,
          tau: 0.04,
          f0: f * 1.1,
          f1: f,
          glide: 0.5,
          gain: 0.45,
          fm: [2, 3],
        });
      return o;
    },
  },
  amb_crackle: {
    variants: 4,
    make(g) {
      const o = mk(g, 0.4);
      addGrains(o, g, { dur: 0.35, count: 6, fc: [900, 3200], q: 3, tau: [0.0008, 0.003], gain: 0.6 });
      addNoise(o, g, { dur: 0.3, att: 0.05, tau: 0.1, fc: 500, type: 'lp', color: 'pink', gain: 0.05 });
      return o;
    },
  },
  amb_gust: {
    variants: 3,
    make(g) {
      const o = mk(g, 2.4);
      // порыв ветра со свистом
      addNoise(o, g, {
        dur: 2.3,
        att: 0.9,
        tau: 0.5,
        fc: [300, rnd(g, 700, 1100), 350],
        q: rnd(g, 4, 8),
        color: 'pink',
        gain: 0.6,
      });
      return o;
    },
  },

  // ── интерфейс: мягкое дерево вместо писка ──
  menu: {
    variants: 3,
    trim: 0.9,
    make(g) {
      const o = mk(g, 0.18);
      addModal(o, g, { f0: rnd(g, 620, 680), modes: WOOD, gain: 0.5 });
      addClick(o, g, 0, 0.12, 2600);
      return o;
    },
  },
  blip: {
    variants: 3,
    trim: 0.9,
    make(g) {
      const o = mk(g, 0.12);
      addModal(o, g, { f0: rnd(g, 820, 880), modes: WOOD, gain: 0.4 });
      return o;
    },
  },
  equip: {
    variants: 2,
    make(g) {
      const o = mk(g, 0.4);
      addModal(o, g, { f0: 660, modes: WOOD, gain: 0.4 });
      addModal(o, g, { at: 0.06, f0: 990, modes: METAL, gain: 0.07 });
      whoosh(o, g, 0, 0.12, [800, 1900], 0.2);
      return o;
    },
  },
  deny: {
    variants: 1,
    make(g) {
      const o = mk(g, 0.3);
      addModal(o, g, { f0: 330, modes: WOOD, gain: 0.6 });
      addModal(o, g, { at: 0.09, f0: 262, modes: WOOD, gain: 0.6 });
      return o;
    },
  },
  save: {
    variants: 1,
    make(g) {
      const o = mk(g, 2);
      // чайхана: тёплый звон пиалы
      addModal(o, g, {
        f0: 523,
        modes: [
          [1, 1, 1.2],
          [2.32, 0.5, 0.7],
          [4.25, 0.25, 0.35],
          [6.63, 0.1, 0.18],
        ],
        gain: 0.3,
      });
      addModal(o, g, { at: 0.14, f0: 784, modes: BELL, gain: 0.14 });
      addModal(o, g, { at: 0.28, f0: 1046, modes: BELL, gain: 0.08 });
      return o;
    },
  },
  chest: {
    variants: 2,
    make(g) {
      const o = mk(g, 1.2);
      // крышка: скрип дерева и звон находки
      addNoise(o, g, { dur: 0.18, att: 0.03, tau: 0.08, fc: [500, 900], q: 8, gain: 0.3, am: [40, 0.8] });
      addModal(o, g, { at: 0.12, f0: 300, modes: WOOD, gain: 0.5 });
      [523, 659, 784, 1046].forEach((f, i) =>
        addModal(o, g, { at: 0.2 + i * 0.07, f0: f, modes: BELL, gain: 0.12 }),
      );
      return o;
    },
  },
  upgrade: {
    variants: 1,
    make(g) {
      const o = mk(g, 2);
      [392, 523, 659, 784, 1046].forEach((f, i) =>
        addModal(o, g, { at: i * 0.09, f0: f, modes: BELL, gain: 0.13 }),
      );
      addTone(o, g, { at: 0.3, dur: 1.5, att: 0.2, tau: 0.5, f0: 784, gain: 0.06, vib: [6, 0.005] });
      addTone(o, g, { at: 0.3, dur: 1.5, att: 0.2, tau: 0.5, f0: 392, gain: 0.08 });
      return o;
    },
  },
  ability: {
    variants: 1,
    make(g) {
      const o = mk(g, 3);
      // получение способности: подъём, хор колоколов и долгий тёплый хвост
      addNoise(o, g, { dur: 0.8, att: 0.6, tau: 0.15, fc: [500, 6000], q: 2, color: 'pink', gain: 0.25 });
      [262, 392, 523, 659, 784, 1046].forEach((f, i) =>
        addModal(o, g, { at: 0.5 + i * 0.08, f0: f, modes: BELL, gain: 0.13 }),
      );
      for (const f of [131, 196, 262, 330])
        addTone(o, g, { at: 0.5, dur: 2.4, att: 0.05, tau: 0.8, f0: f, gain: 0.08, vib: [5, 0.003] });
      addGrains(o, g, {
        at: 0.5,
        dur: 1.2,
        count: 30,
        fc: [5000, 11000],
        q: 6,
        tau: [0.002, 0.008],
        gain: 0.08,
        fall: 0.6,
      });
      return o;
    },
  },
  secret: {
    variants: 1,
    make(g) {
      const o = mk(g, 1.6);
      [523, 659, 784, 988, 1175, 1318].forEach((f, i) =>
        addModal(o, g, { at: i * 0.075, f0: f, modes: GLASS, gain: 0.12 }),
      );
      return o;
    },
  },
};

/** Мягкое насыщение — плотность ударов. */
function saturate(o: Float32Array, k: number): Float32Array {
  let pk = 0;
  for (const v of o) pk = Math.max(pk, Math.abs(v));
  if (pk === 0) return o;
  const n = Math.tanh(k);
  for (let i = 0; i < o.length; i++) o[i] = (Math.tanh((o[i]! / pk) * k) / n) * pk;
  return o;
}

/** Громкость звука: RMS самого громкого окна в 250 мс (по нему выравниваю со старым набором). */
export function loudness(d: Float32Array, sr: number): number {
  const w = Math.min(d.length, Math.floor(sr * 0.25));
  const hop = Math.max(1, Math.floor(sr * 0.025));
  // префиксные суммы квадратов
  const pre = new Float64Array(d.length + 1);
  for (let i = 0; i < d.length; i++) pre[i + 1] = pre[i]! + d[i]! * d[i]!;
  let best = 0;
  for (let s = 0; s + w <= d.length; s += hop) best = Math.max(best, pre[s + w]! - pre[s]!);
  return Math.sqrt(best / Math.max(1, w));
}

/**
 * Отрендерить вариацию: seed — номер вариации, target — громкость (RMS начала), к которой
 * привести звук. Возвращает null, если рецепта нет.
 */
export function renderRecipe(
  name: string,
  sr: number,
  seed: number,
  surf: Surface,
  target: number,
): Float32Array | null {
  const rec = RECIPES[name];
  if (!rec) return null;
  const g: Gen = {
    sr,
    r: rngOf(
      0x9e3779b1 ^
        (seed * 7919 + name.length * 104729 + (rec.surface ? surf.length * 31 + surf.charCodeAt(0) : 0)),
    ),
    surf,
  };
  const d = rec.make(g);
  // DC и случайный «хвост» внизу — убираем
  let m = 0;
  for (const v of d) m += v;
  m /= d.length;
  for (let i = 0; i < d.length; i++) d[i]! -= m;
  const l = loudness(d, sr);
  const k = l > 0 ? (target * (rec.trim ?? 1)) / l : 1;
  let pk = 0;
  for (let i = 0; i < d.length; i++) {
    d[i]! *= k;
    pk = Math.max(pk, Math.abs(d[i]!));
  }
  // не выше 0.95: лучше чуть тише, чем клип
  if (pk > 0.95) for (let i = 0; i < d.length; i++) d[i]! *= 0.95 / pk;
  // плавные края
  const f = Math.min(d.length, Math.floor(sr * 0.004));
  for (let i = 0; i < f; i++) d[d.length - 1 - i]! *= i / f;
  return d;
}

/** Поверхность под ногами по зоне (в горах Памира снег). */
export function surfaceOf(zone: string, material: string): Surface {
  if (zone === 'pamir') return 'snow';
  return (
    ['brick', 'rock', 'pebble', 'sandstone', 'crystal', 'adobe'].includes(material) ? material : 'rock'
  ) as Surface;
}
