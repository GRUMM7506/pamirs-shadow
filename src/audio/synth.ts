/**
 * Чистый синтез в массивы сэмплов (без WebAudio — тестируется в node):
 * SFX в духе sfxr, щипковые струны Karplus–Strong (рубаб/дутар), дойра, электронные барабаны.
 */

export type Wave = 'sq' | 'saw' | 'sin' | 'tri' | 'noise';

export interface SfxLayer {
  wave: Wave;
  /** Начальная и конечная частота (экспоненциальный сдвиг). */
  f0: number;
  f1?: number;
  dur: number;
  att?: number;
  vol?: number;
  duty?: number;
  /** Вибрато: частота, глубина (доля). */
  vib?: [number, number];
  /** Одно-полюсный ФНЧ, Гц. */
  lp?: number;
  /** Арпеджио: смена множителя частоты каждые t секунд. */
  arp?: { t: number; mul: number[] };
  delay?: number;
}

export type SfxDef = SfxLayer[];

const N = (o: Partial<SfxLayer> & Pick<SfxLayer, 'wave' | 'f0' | 'dur'>): SfxLayer => o;

/** Таблица звуков. Имена совпадают с вызовами sound.sfx(...). */
export const SFX: Record<string, SfxDef> = {
  galleryDrip: [N({ wave: 'sin', f0: 990, f1: 315, dur: .105, vol: .28 })],
  galleryBell: [
    N({ wave: 'sin', f0: 702, dur: .36, vol: .30 }),
    N({ wave: 'sin', f0: 1760, dur: .16, vol: .10 }),
  ],
  galleryLatch: [N({ wave: 'noise', f0: 660, f1: 280, dur: .13, lp: 680, vol: .31 })],
  galleryStep: [N({ wave: 'noise', f0: 480, f1: 140, dur: .12, lp: 520, vol: .31 })],
  jump: [N({ wave: 'sq', f0: 260, f1: 560, dur: 0.12, duty: 0.25, vol: 0.35 })],
  djump: [
    N({ wave: 'sq', f0: 380, f1: 820, dur: 0.14, duty: 0.25, vol: 0.3 }),
    N({ wave: 'tri', f0: 1300, f1: 2000, dur: 0.12, vol: 0.2, delay: 0.03 }),
  ],
  land: [N({ wave: 'noise', f0: 500, f1: 120, dur: 0.08, vol: 0.45, lp: 1400 })],
  step: [N({ wave: 'noise', f0: 900, f1: 300, dur: 0.03, vol: 0.18, lp: 2200 })],
  dash: [
    N({ wave: 'noise', f0: 2400, f1: 400, dur: 0.2, vol: 0.4, lp: 3500 }),
    N({ wave: 'saw', f0: 320, f1: 140, dur: 0.15, vol: 0.15 }),
  ],
  swing: [N({ wave: 'noise', f0: 3200, f1: 900, dur: 0.1, vol: 0.32, lp: 4500 })],
  hit: [
    N({ wave: 'sq', f0: 220, f1: 70, dur: 0.11, vol: 0.4, duty: 0.4 }),
    N({ wave: 'noise', f0: 1800, f1: 200, dur: 0.09, vol: 0.35, lp: 3000 }),
  ],
  kill: [
    N({ wave: 'sq', f0: 420, f1: 50, dur: 0.32, vol: 0.38 }),
    N({ wave: 'noise', f0: 1200, f1: 80, dur: 0.3, vol: 0.4, lp: 2500 }),
  ],
  hurt: [
    N({ wave: 'saw', f0: 340, f1: 90, dur: 0.26, vol: 0.4, vib: [30, 0.15] }),
    N({ wave: 'noise', f0: 900, f1: 200, dur: 0.12, vol: 0.3 }),
  ],
  die: [
    N({ wave: 'saw', f0: 440, f1: 40, dur: 1.0, vol: 0.4, vib: [7, 0.08], lp: 2400 }),
    N({ wave: 'noise', f0: 600, f1: 60, dur: 0.8, vol: 0.2, lp: 900 }),
  ],
  cast: [
    N({ wave: 'tri', f0: 600, f1: 1700, dur: 0.25, vol: 0.4 }),
    N({ wave: 'sq', f0: 1200, f1: 2600, dur: 0.2, vol: 0.12, duty: 0.2 }),
  ],
  zap: [N({ wave: 'saw', f0: 1900, f1: 220, dur: 0.16, vol: 0.3, lp: 5000 })],
  shoot: [N({ wave: 'sq', f0: 950, f1: 320, dur: 0.1, vol: 0.25, duty: 0.3 })],
  coin: [N({ wave: 'sq', f0: 988, dur: 0.18, vol: 0.25, duty: 0.5, arp: { t: 0.055, mul: [1, 1.335] } })],
  chest: [N({ wave: 'tri', f0: 523, dur: 0.45, vol: 0.45, arp: { t: 0.08, mul: [1, 1.26, 1.5, 2] } })],
  upgrade: [
    N({ wave: 'tri', f0: 392, dur: 0.8, vol: 0.45, arp: { t: 0.1, mul: [1, 1.335, 1.68, 2, 2.67] } }),
    N({ wave: 'sq', f0: 784, dur: 0.6, vol: 0.08, duty: 0.25, delay: 0.3, vib: [6, 0.01] }),
  ],
  ability: [
    N({ wave: 'tri', f0: 262, dur: 1.4, vol: 0.4, arp: { t: 0.12, mul: [1, 1.5, 2, 2.5, 3, 4] } }),
    N({ wave: 'saw', f0: 131, dur: 1.4, vol: 0.12, lp: 1200, vib: [5, 0.01] }),
  ],
  secret: [
    N({ wave: 'tri', f0: 523, dur: 0.75, vol: 0.4, arp: { t: 0.09, mul: [1, 1.26, 1.5, 1.89, 2.24, 2.52] } }),
  ],
  save: [
    N({ wave: 'sin', f0: 523, dur: 0.9, vol: 0.4 }),
    N({ wave: 'sin', f0: 784, dur: 0.8, vol: 0.25, delay: 0.12 }),
    N({ wave: 'tri', f0: 1046, dur: 0.6, vol: 0.12, delay: 0.24 }),
  ],
  menu: [N({ wave: 'sq', f0: 660, f1: 700, dur: 0.06, vol: 0.2, duty: 0.25 })],
  blip: [N({ wave: 'sq', f0: 880, dur: 0.035, vol: 0.15, duty: 0.25 })],
  equip: [N({ wave: 'tri', f0: 440, f1: 900, dur: 0.12, vol: 0.35 })],
  deny: [N({ wave: 'sq', f0: 150, dur: 0.18, vol: 0.3, duty: 0.5, arp: { t: 0.06, mul: [1, 0.001, 1] } })],
  gate: [
    N({ wave: 'noise', f0: 220, f1: 60, dur: 0.7, vol: 0.45, lp: 600 }),
    N({ wave: 'sq', f0: 70, f1: 55, dur: 0.6, vol: 0.15, duty: 0.5 }),
  ],
  lever: [
    N({ wave: 'noise', f0: 3000, dur: 0.03, vol: 0.3 }),
    N({ wave: 'sq', f0: 320, f1: 200, dur: 0.1, vol: 0.25, delay: 0.02 }),
  ],
  lamp: [
    N({ wave: 'tri', f0: 300, f1: 900, dur: 0.45, vol: 0.4 }),
    N({ wave: 'sin', f0: 1800, dur: 0.5, vol: 0.12, vib: [9, 0.03], delay: 0.1 }),
  ],
  neon_on: [N({ wave: 'saw', f0: 120, dur: 0.22, vol: 0.18, vib: [50, 0.05], lp: 2000 })],
  neon_off: [N({ wave: 'saw', f0: 120, f1: 60, dur: 0.22, vol: 0.18, lp: 1500 })],
  rock: [N({ wave: 'noise', f0: 320, f1: 80, dur: 0.28, vol: 0.45, lp: 900 })],
  break: [
    N({ wave: 'noise', f0: 1400, f1: 100, dur: 0.38, vol: 0.45, lp: 3000 }),
    N({ wave: 'sq', f0: 160, f1: 60, dur: 0.2, vol: 0.2 }),
  ],
  windup: [N({ wave: 'saw', f0: 100, f1: 420, dur: 0.42, vol: 0.25, lp: 1800 })],
  screech: [N({ wave: 'saw', f0: 900, f1: 1500, dur: 0.55, vol: 0.28, vib: [28, 0.12], lp: 4000 })],
  bleat: [
    N({ wave: 'saw', f0: 520, f1: 430, dur: 0.42, vol: 0.26, vib: [22, 0.09], lp: 2600 }),
    N({ wave: 'sq', f0: 262, f1: 215, dur: 0.4, vol: 0.08, duty: 0.3, vib: [22, 0.09] }),
  ],
  whistle: [
    N({ wave: 'sin', f0: 1500, f1: 2600, dur: 0.22, vol: 0.3 }),
    N({ wave: 'sin', f0: 2600, f1: 1900, dur: 0.3, vol: 0.3, delay: 0.2, vib: [14, 0.02] }),
  ],
  boing: [
    N({ wave: 'tri', f0: 180, f1: 520, dur: 0.18, vol: 0.4 }),
    N({ wave: 'sin', f0: 360, f1: 900, dur: 0.14, vol: 0.15, delay: 0.02 }),
  ],
  growl: [N({ wave: 'saw', f0: 85, f1: 60, dur: 0.6, vol: 0.4, vib: [9, 0.12], lp: 800 })],
  slam: [
    N({ wave: 'noise', f0: 160, f1: 40, dur: 0.5, vol: 0.55, lp: 500 }),
    N({ wave: 'sin', f0: 90, f1: 30, dur: 0.45, vol: 0.5 }),
  ],
  fire: [N({ wave: 'noise', f0: 700, f1: 200, dur: 0.32, vol: 0.35, lp: 1600 })],
  splash: [N({ wave: 'noise', f0: 2800, f1: 500, dur: 0.32, vol: 0.35, lp: 4000 })],
  hook: [
    N({ wave: 'sq', f0: 1500, f1: 600, dur: 0.08, vol: 0.2, duty: 0.3 }),
    N({ wave: 'tri', f0: 2400, dur: 0.06, vol: 0.15, delay: 0.06 }),
  ],
  clink: [
    N({ wave: 'sq', f0: 2000, f1: 1800, dur: 0.06, vol: 0.2, duty: 0.4 }),
    N({ wave: 'tri', f0: 3100, dur: 0.12, vol: 0.12 }),
  ],
  crystal: [
    N({ wave: 'tri', f0: 1568, dur: 0.55, vol: 0.3 }),
    N({ wave: 'sin', f0: 2349, dur: 0.6, vol: 0.18, delay: 0.05 }),
  ],
  focus: [
    N({ wave: 'sin', f0: 220, f1: 660, dur: 0.85, vol: 0.22, att: 0.3, vib: [11, 0.02] }),
    N({ wave: 'tri', f0: 440, f1: 1320, dur: 0.85, vol: 0.08, att: 0.4 }),
  ],
  healed: [
    N({ wave: 'tri', f0: 784, dur: 0.5, vol: 0.38, arp: { t: 0.06, mul: [1, 1.5, 2] } }),
    N({ wave: 'sin', f0: 1568, dur: 0.6, vol: 0.16, delay: 0.08, vib: [6, 0.02] }),
  ],
  heartbeat: [
    N({ wave: 'sin', f0: 70, f1: 40, dur: 0.12, vol: 0.5 }),
    N({ wave: 'sin', f0: 62, f1: 36, dur: 0.14, vol: 0.38, delay: 0.2 }),
  ],
  shatter: [
    N({ wave: 'noise', f0: 4200, f1: 600, dur: 0.22, vol: 0.32, lp: 6000 }),
    N({ wave: 'sq', f0: 1400, f1: 300, dur: 0.12, vol: 0.12, duty: 0.3 }),
  ],
  gem: [N({ wave: 'tri', f0: 1318, dur: 0.3, vol: 0.3, arp: { t: 0.05, mul: [1, 1.5] } })],
  // замах копится, созрел, тяжёлый удар, выпад, отбитый снаряд, разбитый горшок, срезанная трава
  charge: [N({ wave: 'sin', f0: 180, f1: 520, dur: 0.38, vol: 0.14, att: 0.2, vib: [14, 0.02] })],
  charged: [
    N({ wave: 'tri', f0: 1175, dur: 0.22, vol: 0.3, arp: { t: 0.045, mul: [1, 1.5, 2] } }),
    N({ wave: 'sin', f0: 2350, dur: 0.25, vol: 0.1, delay: 0.05 }),
  ],
  heavy: [
    N({ wave: 'noise', f0: 2600, f1: 300, dur: 0.24, vol: 0.45, lp: 3800 }),
    N({ wave: 'saw', f0: 260, f1: 70, dur: 0.22, vol: 0.28, lp: 1800 }),
  ],
  thrust: [
    N({ wave: 'noise', f0: 4200, f1: 1400, dur: 0.14, vol: 0.34, lp: 6000 }),
    N({ wave: 'tri', f0: 900, f1: 1800, dur: 0.1, vol: 0.14 }),
  ],
  deflect: [
    N({ wave: 'sq', f0: 1500, f1: 2600, dur: 0.09, vol: 0.24, duty: 0.3 }),
    N({ wave: 'tri', f0: 3300, dur: 0.2, vol: 0.14, delay: 0.02 }),
  ],
  pot: [
    N({ wave: 'noise', f0: 3400, f1: 500, dur: 0.16, vol: 0.34, lp: 5200 }),
    N({ wave: 'tri', f0: 720, f1: 380, dur: 0.09, vol: 0.2 }),
  ],
  cut: [N({ wave: 'noise', f0: 5200, f1: 2400, dur: 0.07, vol: 0.2, lp: 7000 })],
};

/** Детерминированный шум. */
function noiseGen(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

export function renderSfx(def: SfxDef, sr: number, pitch = 1): Float32Array {
  const len = Math.ceil(sr * Math.max(...def.map((l) => (l.delay ?? 0) + l.dur)) + sr * 0.01);
  const out = new Float32Array(len);
  def.forEach((l, li) => {
    const rnd = noiseGen(1234 + li * 77);
    const start = Math.floor((l.delay ?? 0) * sr);
    const n = Math.floor(l.dur * sr);
    const att = Math.max(1, Math.floor((l.att ?? 0.005) * sr));
    const vol = l.vol ?? 0.3;
    const f0 = l.f0 * pitch;
    const f1 = (l.f1 ?? l.f0) * pitch;
    let phase = 0;
    let nv = 0;
    let lpv = 0;
    const lpk = l.lp ? 1 - Math.exp((-2 * Math.PI * l.lp) / sr) : 1;
    for (let i = 0; i < n && start + i < len; i++) {
      const k = i / n;
      let f = f0 * Math.pow(f1 / f0, k);
      if (l.arp) {
        const idx = Math.min(l.arp.mul.length - 1, Math.floor(i / sr / l.arp.t));
        f *= l.arp.mul[idx]!;
      }
      if (l.vib) f *= 1 + Math.sin((2 * Math.PI * l.vib[0] * i) / sr) * l.vib[1];
      const prev = phase;
      phase = (phase + f / sr) % 1;
      let v: number;
      switch (l.wave) {
        case 'sq':
          v = phase < (l.duty ?? 0.5) ? 1 : -1;
          break;
        case 'saw':
          v = phase * 2 - 1;
          break;
        case 'tri':
          v = phase < 0.5 ? phase * 4 - 1 : 3 - phase * 4;
          break;
        case 'sin':
          v = Math.sin(phase * Math.PI * 2);
          break;
        default:
          // шум с «высотой»: новое значение при переполнении фазы
          if (phase < prev) nv = rnd();
          v = nv;
      }
      if (f < 1) v = 0;
      lpv += (v - lpv) * lpk;
      const env = (i < att ? i / att : 1) * Math.pow(1 - k, 1.6);
      out[start + i]! += lpv * env * vol;
    }
  });
  return out;
}

/** Karplus–Strong: щипковая струна. bright 0..1 — яркость (рубаб ярче, дутар мягче). */
export function ksPluck(freq: number, sr: number, dur: number, bright: number, seed = 7): Float32Array {
  const n = Math.floor(sr * dur);
  const out = new Float32Array(n);
  const period = Math.max(2, Math.round(sr / freq));
  const buf = new Float32Array(period);
  const rnd = noiseGen(seed + Math.round(freq));
  // возбуждение: шум, сглаженный в зависимости от яркости
  let lp = 0;
  for (let i = 0; i < period; i++) {
    lp += (rnd() - lp) * (0.3 + bright * 0.7);
    buf[i] = lp;
  }
  const decay = 0.996 - (1 - bright) * 0.002;
  const blend = 0.5;
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const a = buf[idx]!;
    const b = buf[(idx + 1) % period]!;
    const v = decay * (a * blend + b * (1 - blend));
    buf[idx] = v;
    out[i] = a;
    idx = (idx + 1) % period;
  }
  // корпус инструмента: верх струны срезан плавно (два звена по 6 дБ/окт) — щипок остаётся, «песок» уходит
  const fc = Math.min(3400, Math.max(900, freq * (3 + bright * 5)));
  const k = 1 - Math.exp((-2 * Math.PI * fc) / sr);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < n; i++) {
    y1 += (out[i]! - y1) * k;
    y2 += (y1 - y2) * k;
    out[i] = y2;
  }
  // быстрый «щелчок» медиатора и мягкий хвост
  const fade = Math.floor(sr * 0.02);
  for (let i = 0; i < fade; i++) out[n - 1 - i]! *= i / fade;
  return out;
}

export type DrumKind = 'dum' | 'tak' | 'jingle' | 'kick' | 'snare' | 'hat' | 'tom' | 'crash' | 'clap';

/** Дойра (dum, tak, бубенцы) и электронные барабаны для неонового города и боссов. */
export function drum(kind: DrumKind, sr: number): Float32Array {
  const rnd = noiseGen(99 + kind.length);
  const mk = (dur: number): Float32Array => new Float32Array(Math.floor(sr * dur));
  switch (kind) {
    case 'dum': {
      const o = mk(0.35);
      let ph = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        const f = 55 + 70 * Math.exp(-t * 30);
        ph += f / sr;
        o[i] = (Math.sin(ph * Math.PI * 2) * 0.9 + rnd() * 0.15 * Math.exp(-t * 60)) * Math.exp(-t * 9);
      }
      return o;
    }
    case 'tak': {
      const o = mk(0.12);
      let lp = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        const n = rnd();
        lp += (n - lp) * 0.5;
        const hp = n - lp;
        o[i] = (hp * 0.7 + Math.sin(t * 2 * Math.PI * 820) * 0.3) * Math.exp(-t * 45);
      }
      return o;
    }
    case 'jingle': {
      const o = mk(0.2);
      let prev = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        const n = rnd();
        const h = n - prev;
        prev = n;
        const ring = 0.6 + 0.4 * Math.sin(t * 2 * Math.PI * 38);
        o[i] = h * 0.35 * ring * Math.exp(-t * 20);
      }
      return o;
    }
    case 'kick': {
      const o = mk(0.3);
      let ph = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        ph += (45 + 120 * Math.exp(-t * 40)) / sr;
        // щелчок колотушки в первые миллисекунды — бочку слышно и сквозь гитару
        o[i] = Math.sin(ph * Math.PI * 2) * Math.exp(-t * 10) + rnd() * 0.25 * Math.exp(-t * 320);
      }
      return o;
    }
    case 'snare': {
      const o = mk(0.22);
      let ph = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        ph += (175 + 60 * Math.exp(-t * 60)) / sr;
        o[i] = (rnd() * 0.6 * Math.exp(-t * 16) + Math.sin(ph * Math.PI * 2) * 0.55 * Math.exp(-t * 26)) * 0.9;
      }
      return o;
    }
    case 'tom': {
      // большой барабан (как нагора): низкий гул, мягкий удар колотушки
      const o = mk(0.9);
      let ph = 0;
      let lp = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        ph += (62 + 40 * Math.exp(-t * 18)) / sr;
        lp += (rnd() - lp) * 0.08;
        o[i] = (Math.sin(ph * Math.PI * 2) * Math.exp(-t * 4.5) + lp * 0.6 * Math.exp(-t * 25)) * 0.95;
      }
      return o;
    }
    case 'crash': {
      // тарелка: яркий шум с металлическим звоном и долгим хвостом
      const o = mk(1.6);
      let prev = 0;
      let p1 = 0;
      let p2 = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        const n = rnd();
        const hp = n - prev;
        prev = n;
        p1 += 5270 / sr;
        p2 += 7930 / sr;
        const ring = Math.sign(Math.sin(p1 * Math.PI * 2)) * Math.sign(Math.sin(p2 * Math.PI * 2));
        o[i] = (hp * 0.5 + ring * 0.08) * (Math.exp(-t * 2.6) * 0.8 + Math.exp(-t * 30) * 0.5);
      }
      return o;
    }
    case 'clap': {
      // хлопок: три коротких всплеска и хвост
      const o = mk(0.25);
      let lp = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        const n = rnd();
        lp += (n - lp) * 0.35;
        const bp = n - lp;
        const burst = [0, 0.011, 0.022].reduce((a, d) => a + (t >= d ? Math.exp(-(t - d) * 180) : 0), 0);
        o[i] = bp * (burst * 0.6 + Math.exp(-t * 16) * 0.45);
      }
      return o;
    }
    case 'hat': {
      const o = mk(0.05);
      let prev = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr;
        const n = rnd();
        o[i] = (n - prev) * 0.3 * Math.exp(-t * 80);
        prev = n;
      }
      return o;
    }
  }
}

export function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}
