/**
 * Фон зон: подложки из шума через фильтры с медленными LFO (дождь, река, ветер, плеск, гул) —
 * живут в аудиопотоке, не нагружая игру, — и редкие события поверх (капли, птицы, сверчки,
 * лягушки, треск углей, порывы ветра). Смена зоны — плавный кроссфейд.
 */

/** Подложка: шум → фильтр (частота может гулять) → громкость (может «дышать»). */
interface Bed {
  type: BiquadFilterType;
  fc: number;
  q?: number;
  gain: number;
  /** Колебание частоты: скорость, размах (Гц). */
  fLfo?: [number, number];
  /** Колебание громкости: скорость, глубина (0..1). */
  gLfo?: [number, number];
  /** Второй фильтр-срез сверху (сделать шум темнее). */
  lp?: number;
  pan?: number;
}

/** Событие: звук из RECIPES, средний интервал (с), громкость, разброс панорамы. */
interface Ev {
  name: string;
  every: number;
  vol: number;
  pitch?: [number, number];
}

interface Scene {
  beds: Bed[];
  events: Ev[];
}

export const SCENES: Record<string, Scene> = {
  city: {
    beds: [
      // дождь по крышам и далёкий гул города
      { type: 'highpass', fc: 2200, lp: 9000, gain: 0.035, gLfo: [0.07, 0.25] },
      { type: 'lowpass', fc: 180, gain: 0.07, gLfo: [0.05, 0.3] },
      { type: 'bandpass', fc: 1200, q: 0.7, lp: 3000, gain: 0.015 },
    ],
    events: [{ name: 'amb_drip', every: 1.2, vol: 0.12, pitch: [0.9, 1.3] }],
  },
  varzob: {
    beds: [
      // река: широкая полоса шума с течением
      { type: 'bandpass', fc: 650, q: 0.6, gain: 0.09, fLfo: [0.13, 180], gLfo: [0.09, 0.2] },
      { type: 'bandpass', fc: 2400, q: 1, gain: 0.025, fLfo: [0.21, 500], pan: 0.3 },
    ],
    events: [{ name: 'amb_bird', every: 7, vol: 0.12, pitch: [0.9, 1.1] }],
  },
  lake: {
    beds: [
      // плеск у берега: тёмный шум волнами
      { type: 'lowpass', fc: 420, gain: 0.11, gLfo: [0.22, 0.75] },
      { type: 'bandpass', fc: 1600, q: 1.2, gain: 0.012, gLfo: [0.31, 0.8], pan: -0.3 },
    ],
    events: [
      { name: 'amb_cricket', every: 2.5, vol: 0.07, pitch: [0.95, 1.05] },
      { name: 'amb_drip', every: 5, vol: 0.08, pitch: [0.6, 0.9] },
    ],
  },
  ruins: {
    beds: [
      // сухой ветер, песок
      { type: 'bandpass', fc: 900, q: 2.5, gain: 0.05, fLfo: [0.06, 400], gLfo: [0.08, 0.6] },
      { type: 'highpass', fc: 4500, lp: 9000, gain: 0.012, gLfo: [0.11, 0.7], pan: 0.4 },
    ],
    events: [{ name: 'amb_gust', every: 11, vol: 0.12 }],
  },
  caves: {
    beds: [
      // гул толщи и далёкий ток воды
      { type: 'lowpass', fc: 110, gain: 0.12, gLfo: [0.03, 0.3] },
      { type: 'bandpass', fc: 300, q: 3, gain: 0.02, fLfo: [0.05, 80] },
    ],
    events: [{ name: 'amb_drip', every: 1.6, vol: 0.16, pitch: [0.7, 1.4] }],
  },
  pamir: {
    beds: [
      // вой ветра на высоте
      { type: 'bandpass', fc: 600, q: 6, gain: 0.11, fLfo: [0.07, 300], gLfo: [0.05, 0.7] },
      { type: 'bandpass', fc: 1400, q: 9, gain: 0.045, fLfo: [0.11, 500], gLfo: [0.09, 0.8], pan: -0.4 },
      { type: 'lowpass', fc: 200, gain: 0.05, gLfo: [0.04, 0.5] },
    ],
    events: [{ name: 'amb_gust', every: 6, vol: 0.18 }],
  },
  hisor: {
    beds: [
      // угли и сквозняк в крепости
      { type: 'highpass', fc: 3500, lp: 8000, gain: 0.01, gLfo: [0.3, 0.5] },
      { type: 'bandpass', fc: 500, q: 2, gain: 0.03, fLfo: [0.05, 150], gLfo: [0.07, 0.5] },
    ],
    events: [{ name: 'amb_crackle', every: 0.9, vol: 0.12, pitch: [0.8, 1.2] }],
  },
  tugai: {
    beds: [
      // шелест камыша
      { type: 'bandpass', fc: 3000, q: 0.8, gain: 0.02, gLfo: [0.12, 0.8] },
      { type: 'lowpass', fc: 300, gain: 0.03, gLfo: [0.08, 0.4] },
    ],
    events: [
      { name: 'amb_frog', every: 3.5, vol: 0.1, pitch: [0.8, 1.2] },
      { name: 'amb_cricket', every: 2, vol: 0.06, pitch: [0.9, 1.1] },
      { name: 'amb_bird', every: 9, vol: 0.08 },
    ],
  },
  asht: {
    beds: [
      // лёгкий ветер в саду
      { type: 'bandpass', fc: 1800, q: 0.7, gain: 0.02, gLfo: [0.1, 0.7] },
      { type: 'lowpass', fc: 260, gain: 0.03, gLfo: [0.06, 0.4] },
    ],
    events: [{ name: 'amb_bird', every: 3, vol: 0.12, pitch: [0.85, 1.2] }],
  },
  under: {
    beds: [
      // гул пустоты и шорох помех
      { type: 'lowpass', fc: 90, gain: 0.05, gLfo: [0.05, 0.5] },
      { type: 'bandpass', fc: 5200, q: 1.4, gain: 0.008, gLfo: [0.31, 0.9] },
    ],
    events: [{ name: 'amb_drip', every: 6, vol: 0.08, pitch: [0.5, 0.8] }],
  },
};

export interface AmbHost {
  ctx: AudioContext;
  /** Сыграть событие (через звуковую шину — с эхом комнаты). */
  play(name: string, pitch: number, vol: number, pan: number): void;
}

/** Одна сцена: узлы подложек и таймер событий. */
class Live {
  out: GainNode;
  private nodes: AudioScheduledSourceNode[] = [];
  private timer = 0;
  constructor(
    private host: AmbHost,
    private scene: Scene,
    noise: AudioBuffer,
    dest: AudioNode,
  ) {
    const c = host.ctx;
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.out.connect(dest);
    for (const b of scene.beds) {
      const src = c.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.playbackRate.value = 0.9 + Math.random() * 0.2;
      const f = c.createBiquadFilter();
      f.type = b.type;
      f.frequency.value = b.fc;
      f.Q.value = b.q ?? 0.7;
      let node: AudioNode = src.connect(f);
      if (b.lp) {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = b.lp;
        node = node.connect(lp);
      }
      const g = c.createGain();
      g.gain.value = b.gain;
      node = node.connect(g);
      if (b.fLfo) this.lfo(b.fLfo[0], b.fLfo[1], f.frequency);
      if (b.gLfo) {
        g.gain.value = b.gain * (1 - b.gLfo[1] / 2);
        this.lfo(b.gLfo[0], b.gain * (b.gLfo[1] / 2), g.gain);
      }
      if (b.pan && typeof c.createStereoPanner === 'function') {
        const p = c.createStereoPanner();
        p.pan.value = b.pan;
        node = node.connect(p);
      }
      node.connect(this.out);
      src.start(c.currentTime, Math.random() * 3);
      this.nodes.push(src);
    }
    if (scene.events.length) this.timer = window.setInterval(() => this.tick(), 250);
  }
  /** Медленное колебание параметра: сумма двух синусов — не так механично. */
  private lfo(rate: number, depth: number, param: AudioParam): void {
    const c = this.host.ctx;
    for (const [k, d] of [
      [1, 0.65],
      [2.73, 0.35],
    ] as const) {
      const o = c.createOscillator();
      o.frequency.value = rate * k * (0.9 + Math.random() * 0.2);
      const g = c.createGain();
      g.gain.value = depth * d;
      o.connect(g).connect(param);
      o.start();
      this.nodes.push(o);
    }
  }
  private tick(): void {
    for (const e of this.scene.events) {
      if (Math.random() > 0.25 / e.every) continue;
      const p = e.pitch ? e.pitch[0] + Math.random() * (e.pitch[1] - e.pitch[0]) : 1;
      this.host.play(e.name, p, e.vol * this.out.gain.value, (Math.random() - 0.5) * 1.4);
    }
  }
  fade(to: number, sec: number): void {
    const t = this.host.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(this.out.gain.value, t);
    this.out.gain.linearRampToValueAtTime(to, t + sec);
  }
  stop(): void {
    this.fade(0, 1.5);
    window.clearInterval(this.timer);
    const t = this.host.ctx.currentTime + 1.6;
    for (const n of this.nodes) n.stop(t);
    setTimeout(() => this.out.disconnect(), 1800);
  }
}

export class Ambience {
  private live: Live | null = null;
  private zone = '';
  private noise: AudioBuffer;
  private level = 1;
  constructor(
    private host: AmbHost,
    private dest: AudioNode,
  ) {
    const c = host.ctx;
    // 3 с белого шума на все подложки (цвет — фильтрами)
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const d = this.noise.getChannelData(0);
    let s = 987654321;
    for (let i = 0; i < d.length; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      d[i] = s / 2147483648 - 1;
    }
  }
  /** Сменить зону (null — тишина: меню, титры). */
  set(zone: string | null): void {
    const z = zone && SCENES[zone] ? zone : '';
    if (z === this.zone) return;
    this.zone = z;
    this.live?.stop();
    this.live = null;
    if (!z) return;
    this.live = new Live(this.host, SCENES[z]!, this.noise, this.dest);
    this.live.fade(this.level, 2);
  }
  /** Общий уровень: в бою и в помещении тише. */
  setLevel(v: number): void {
    if (Math.abs(v - this.level) < 0.02) return;
    this.level = v;
    this.live?.fade(v, 0.8);
  }
}
