/**
 * Голоса музыки поверх WebAudio: струны из буферов Karplus–Strong, дутые и смычковые на
 * осцилляторах с вибрато, хор с формантами, бурдон, барабаны. Работает и с обычным, и с
 * офлайн-контекстом (так проверяю уровни в tools/audiocheck.ts).
 */
import { drum, ksPluck, midiToFreq, type DrumKind } from './synth';
import type { Inst, NoteEv } from './music';

export const DRUMS = new Set<Inst>(['dum', 'tak', 'jingle', 'kick', 'snare', 'hat', 'tom', 'crash', 'clap']);

/** Стерео-расстановка инструментов: струны слева, сантур и колокольчики справа. */
export const PAN: Partial<Record<Inst, number>> = {
  rubab: -0.35,
  dutar: -0.25,
  santur: 0.35,
  nay: 0.22,
  ghijak: -0.2,
  bell: 0.45,
  arp: 0.3,
  lead: 0.1,
  tak: 0.2,
  jingle: 0.35,
  hat: 0.3,
  snare: -0.05,
  tom: -0.1,
  crash: 0.25,
  clap: -0.1,
  brass: -0.15,
};

/** Что уходит в эхо. */
const ECHO = new Set<Inst>(['rubab', 'dutar', 'santur', 'arp', 'bell', 'nay', 'solo', 'cowbell']);

/** Сколько голос звучит после конца ноты (затухание), с. */
const TAIL: Partial<Record<Inst, number>> = {
  drone: 3,
  choir: 1.2,
  riser: 0.1,
  pad: 0.45,
  bass: 0.08,
  sub: 0.32,
  lead: 0.08,
  solo: 0.1,
  nay: 0.22,
  ghijak: 0.27,
  riff: 0.06,
  brass: 0.14,
  b808: 0.14,
};

/** Ковбелл звенит коротко, сколько бы ни длилась нота. */
const cowbellLen = (dur: number): number => Math.max(0.16, Math.min(dur + 0.1, 0.42));

/** Параметр считается раз в блок (128 отсчётов), а не на каждом отсчёте: на слух то же, процессору — в разы легче. */
function slow(p: AudioParam): void {
  try {
    p.automationRate = 'k-rate';
  } catch {
    /* старый браузер: остаётся как было */
  }
}

/** Кривая перегруза (мягкое насыщение tanh). */
function driveCurve(k: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(x * k) / Math.tanh(k);
  }
  return c;
}

/**
 * Общая цепочка эффектов инструмента (одна на песню, а не на ноту): у риффа — перегруз,
 * срез верхов и «двойная запись» по краям стерео; у баса стража — лёгкое насыщение.
 * Возвращает вход цепочки или null, если инструменту она не нужна.
 */
export function makeInsert(c: BaseAudioContext, inst: Inst, out: AudioNode): AudioNode | null {
  if (inst === 'riff') {
    const pre = c.createBiquadFilter();
    pre.type = 'highpass';
    pre.frequency.value = 90;
    const sh = c.createWaveShaper();
    sh.curve = driveCurve(14);
    sh.oversample = '2x';
    // «кабинет»: верх срезан круто, середина чуть выбрана — плотно, но не жужжит
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    lp.Q.value = 0.9;
    const mid = c.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 450;
    mid.gain.value = -4;
    const lvl = c.createGain();
    lvl.gain.value = 0.17;
    pre.connect(sh).connect(lp).connect(mid).connect(lvl);
    // старый Safari панорамы не умеет: рифф без «двойной записи», по центру (иначе первая же нота роняет планировщик)
    if (typeof c.createStereoPanner !== 'function') {
      lvl.connect(out);
      return pre;
    }
    const panL = c.createStereoPanner();
    panL.pan.value = -0.7;
    const panR = c.createStereoPanner();
    panR.pan.value = 0.7;
    const haas = c.createDelay(0.05);
    haas.delayTime.value = 0.013;
    lvl.connect(panL).connect(out);
    lvl.connect(haas).connect(panR).connect(out);
    return pre;
  }
  if (inst === 'solo') {
    // соло-гитара: перегруз помягче риффа, середина вперёд, по центру
    const pre = c.createBiquadFilter();
    pre.type = 'highpass';
    pre.frequency.value = 180;
    const sh = c.createWaveShaper();
    sh.curve = driveCurve(7);
    sh.oversample = '2x';
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2900;
    lp.Q.value = 0.8;
    const mid = c.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1100;
    mid.gain.value = 3;
    const lvl = c.createGain();
    lvl.gain.value = 0.14;
    pre.connect(sh).connect(lp).connect(mid).connect(lvl).connect(out);
    return pre;
  }
  if (inst === 'cowbell') {
    // ковбелл фонка: лёгкий перегруз и срез — звенит, но не режет
    const sh = c.createWaveShaper();
    sh.curve = driveCurve(3);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3600;
    const lvl = c.createGain();
    lvl.gain.value = 0.48;
    sh.connect(lp).connect(lvl).connect(out);
    return sh;
  }
  if (inst === 'b808') {
    // бас 808: синус через перегруз — появляются обертоны, и бас слышен даже в динамике телефона
    const sh = c.createWaveShaper();
    sh.curve = driveCurve(6);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    const lvl = c.createGain();
    lvl.gain.value = 0.15;
    sh.connect(lp).connect(lvl).connect(out);
    return sh;
  }
  if (inst === 'bass') {
    const sh = c.createWaveShaper();
    sh.curve = driveCurve(3.5);
    const lvl = c.createGain();
    lvl.gain.value = 0.55;
    sh.connect(lvl).connect(out);
    return sh;
  }
  return null;
}

/** Импульс реверберации: шум с экспоненциальным хвостом, который со временем темнеет. */
export function makeImpulse(c: BaseAudioContext, sec: number): AudioBuffer {
  const sr = c.sampleRate;
  const n = Math.floor(sr * sec);
  const b = c.createBuffer(2, n, sr);
  const pre = Math.floor(sr * 0.012);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let s = 1234567 + ch * 7654321;
    let lp = 0;
    for (let i = pre; i < n; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = s / 2147483648 - 1;
      const t = (i - pre) / sr;
      lp += (v - lp) * (0.85 - 0.7 * (t / sec));
      d[i] = lp * Math.exp((-6.9 * t) / sec);
    }
  }
  return b;
}

export class Voices {
  private plucks = new Map<string, AudioBuffer>();
  private drums = new Map<DrumKind, AudioBuffer>();
  private noiseBuf: AudioBuffer | null = null;
  /** Звучащие ноты: выход ноты и время, когда она смолкнет. */
  private live: { g: GainNode; end: number }[] = [];

  constructor(readonly c: BaseAudioContext) {}

  /**
   * Убрать отзвучавшие ноты из графа. Сам браузер делает это только при сборке мусора, а до неё
   * каждая отыгравшая нота продолжает обсчитываться: за минуту боя их набегает под тысячу,
   * и звук начинает рваться. Зовётся планировщиком музыки.
   */
  sweep(now: number): void {
    const l = this.live;
    let k = 0;
    for (const v of l) {
      if (v.end < now) v.g.disconnect();
      else l[k++] = v;
    }
    l.length = k;
  }
  /** Сколько нот сейчас в графе (для проверки). */
  get count(): number {
    return this.live.length;
  }

  private pluck(inst: 'rubab' | 'dutar' | 'santur', midi: number): AudioBuffer {
    const k = inst + midi;
    const hit = this.plucks.get(k);
    if (hit) return hit;
    const f = midiToFreq(midi);
    const sr = this.c.sampleRate;
    const data =
      inst === 'rubab'
        ? ksPluck(f, sr, 1.4, 0.6)
        : inst === 'dutar'
          ? ksPluck(f, sr, 2.0, 0.42)
          : ksPluck(f, sr, 2.4, 0.78, 11);
    const b = this.c.createBuffer(1, data.length, sr);
    b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    this.plucks.set(k, b);
    return b;
  }

  private drumBuf(kind: DrumKind): AudioBuffer {
    const hit = this.drums.get(kind);
    if (hit) return hit;
    const data = drum(kind, this.c.sampleRate);
    const b = this.c.createBuffer(1, data.length, this.c.sampleRate);
    b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    this.drums.set(kind, b);
    return b;
  }

  private noise(): AudioBuffer {
    if (this.noiseBuf) return this.noiseBuf;
    const sr = this.c.sampleRate;
    const b = this.c.createBuffer(1, sr * 2, sr);
    const d = b.getChannelData(0);
    let s = 424242;
    for (let i = 0; i < d.length; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      d[i] = s / 2147483648 - 1;
    }
    this.noiseBuf = b;
    return b;
  }

  /** Сыграть ноту: out — вход панорамы слоя, echo — посыл в эхо (может не быть). */
  play(e: NoteEv, t: number, stepDur: number, out: AudioNode, echo: AudioNode | null): void {
    const c = this.c;
    const dur = e.len * stepDur;
    const g = c.createGain();
    g.connect(out);
    if (echo && ECHO.has(e.inst)) g.connect(echo);
    if (DRUMS.has(e.inst)) {
      const src = c.createBufferSource();
      src.buffer = this.drumBuf(e.inst as DrumKind);
      g.gain.value = e.vel * (e.inst === 'tom' ? 0.8 : 0.7);
      src.connect(g);
      src.start(t);
      this.live.push({ g, end: t + src.buffer.duration + 0.05 });
      return;
    }
    if (e.inst === 'rubab' || e.inst === 'dutar') {
      const src = c.createBufferSource();
      src.buffer = this.pluck(e.inst, e.midi);
      g.gain.value = e.vel * 0.55;
      src.connect(g);
      src.start(t);
      this.live.push({ g, end: t + src.buffer.duration + 0.05 });
      return;
    }
    if (e.inst === 'santur') {
      // двойные струны чуть врозь — характерное «пение» сантура
      const buf = this.pluck('santur', e.midi);
      for (const rate of [1, 1.0035]) {
        const src = c.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = rate;
        src.connect(g);
        src.start(t);
      }
      g.gain.value = e.vel * 0.32;
      this.live.push({ g, end: t + buf.duration + 0.05 });
      return;
    }
    const f = midiToFreq(e.midi);
    // Голос живёт ровно столько, сколько звучит: лишние доли секунды на каждой ноте — это десятки
    // работающих вхолостую осцилляторов, и на слабом устройстве звук начинает рваться.
    const muted = e.inst === 'riff' && e.len === 1 && e.vel < 0.7;
    const end =
      e.inst === 'bell'
        ? t + 2.25
        : e.inst === 'arp'
          ? t + Math.max(0.08, dur) + 0.02
          : e.inst === 'cowbell'
            ? t + cowbellLen(dur) + 0.02
          : muted
            ? t + Math.min(dur, 0.09) + 0.06
            : t + dur + (TAIL[e.inst] ?? 0.4);
    this.live.push({ g, end: end + 0.05 });
    const osc = (type: OscillatorType, freq: number, detune = 0): OscillatorNode => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = detune;
      // высота меняется плавно (вибрато, подтяжка): хватит пересчёта раз в блок, а не на каждом отсчёте
      slow(o.frequency);
      slow(o.detune);
      o.start(t);
      o.stop(end);
      return o;
    };
    /** Вибрато на detune, вступает не сразу — как у живого музыканта. */
    const vibrato = (targets: OscillatorNode[], rate: number, cents: number, delay: number): void => {
      const l = osc('sine', rate);
      const vg = c.createGain();
      vg.gain.setValueAtTime(0, t);
      vg.gain.setValueAtTime(0, t + Math.min(delay, dur * 0.5));
      vg.gain.linearRampToValueAtTime(cents, t + Math.min(delay + 0.35, dur * 0.9 + 0.05));
      l.connect(vg);
      for (const o of targets) vg.connect(o.detune);
    };
    /** Форшлаг: голос начинает с соседней ноты и соскальзывает. */
    const glide = (targets: OscillatorNode[], mul = 1): void => {
      if (e.grace === undefined) return;
      const gf = midiToFreq(e.grace) * mul;
      for (const o of targets) {
        const base = o.frequency.value;
        o.frequency.setValueAtTime(gf * (base / (f * mul)), t);
        o.frequency.setValueAtTime(gf * (base / (f * mul)), t + 0.05);
        o.frequency.exponentialRampToValueAtTime(base, t + 0.09);
      }
    };
    switch (e.inst) {
      case 'pad': {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        slow(lp.frequency);
        lp.frequency.setValueAtTime(600, t);
        lp.frequency.linearRampToValueAtTime(1100, t + dur * 0.5);
        lp.frequency.linearRampToValueAtTime(700, t + dur);
        osc('sawtooth', f, -7).connect(lp);
        osc('sawtooth', f, 7).connect(lp);
        lp.connect(g);
        const peak = e.vel * 0.06;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + Math.min(0.6, dur * 0.4));
        g.gain.setValueAtTime(peak, t + dur * 0.8);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.4);
        break;
      }
      case 'bass': {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        slow(lp.frequency);
        lp.frequency.setValueAtTime(1400, t);
        lp.frequency.exponentialRampToValueAtTime(260, t + Math.max(0.05, dur * 0.8));
        osc('sawtooth', f).connect(lp);
        osc('square', f / 2).connect(lp);
        lp.connect(g);
        g.gain.setValueAtTime(e.vel * 0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05);
        break;
      }
      case 'sub': {
        osc('sine', f).connect(g);
        const o2 = osc('triangle', f * 2);
        const g2 = c.createGain();
        g2.gain.value = 0.15;
        o2.connect(g2).connect(g);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(e.vel * 0.3, t + 0.06);
        g.gain.linearRampToValueAtTime(e.vel * 0.18, t + dur);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.3);
        break;
      }
      case 'lead': {
        const o1 = osc('square', f);
        const o2 = osc('triangle', f * 2, 4);
        glide([o1, o2], 1);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1900;
        vibrato([o1, o2], 5.5, 20, 0.15);
        o1.connect(lp);
        o2.connect(lp);
        lp.connect(g);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(e.vel * 0.1, t + 0.02);
        g.gain.setValueAtTime(e.vel * 0.1, t + dur * 0.7);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
        break;
      }
      case 'solo': {
        // соло-гитара: пила с лёгкой расстройкой, подтяжка к ноте и певучее вибрато; перегруз — в цепочке трека
        const o1 = osc('sawtooth', f, -4);
        const o2 = osc('sawtooth', f, 5);
        const o3 = osc('square', f / 2);
        glide([o1, o2], 1);
        vibrato([o1, o2], 5.8, 26, 0.12);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        slow(lp.frequency);
        lp.frequency.setValueAtTime(3200, t);
        lp.frequency.exponentialRampToValueAtTime(1500, t + Math.max(0.1, dur));
        const sub = c.createGain();
        sub.gain.value = 0.35;
        o1.connect(lp);
        o2.connect(lp);
        o3.connect(sub).connect(lp);
        lp.connect(g);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(e.vel * 0.9, t + 0.012);
        g.gain.setValueAtTime(e.vel * 0.8, t + dur * 0.8);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.08);
        break;
      }
      case 'cowbell': {
        // ковбелл: два меандра в «кривую» квинту через полосу — металл с высотой, острый удар и быстрый спад
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = Math.min(2800, f * 2.1);
        bp.Q.value = 1.4;
        const o2g = c.createGain();
        o2g.gain.value = 0.7;
        osc('square', f).connect(bp);
        osc('square', f * 1.48).connect(o2g).connect(bp);
        bp.connect(g);
        const len = cowbellLen(dur);
        g.gain.setValueAtTime(e.vel * 0.9, t);
        g.gain.exponentialRampToValueAtTime(e.vel * 0.25, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        break;
      }
      case 'b808': {
        // бас 808: синус; удар — высота падает за сотые секунды, слайд — подъезд от прошлой ноты
        const o = osc('sine', f);
        if (e.grace !== undefined) {
          o.frequency.setValueAtTime(midiToFreq(e.grace), t);
          o.frequency.exponentialRampToValueAtTime(f, t + 0.1);
        } else {
          o.frequency.setValueAtTime(f * 2.4, t);
          o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
        }
        o.connect(g);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(e.vel, t + 0.005);
        g.gain.exponentialRampToValueAtTime(e.vel * 0.55, t + dur * 0.8 + 0.03);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.12);
        break;
      }
      case 'nay': {
        // най: почти чистый тон, мягкая атака, дыхание и позднее вибрато
        const o1 = osc('sine', f);
        const o2 = osc('triangle', f);
        glide([o1, o2]);
        vibrato([o1, o2], 5.2, 16, 0.25);
        const mix = c.createGain();
        mix.gain.value = 1;
        const g2 = c.createGain();
        g2.gain.value = 0.3;
        o1.connect(mix);
        o2.connect(g2).connect(mix);
        // тёплая трубка: верхние призвуки срезаны, остаётся тон и дыхание
        const warm = c.createBiquadFilter();
        warm.type = 'lowpass';
        warm.frequency.value = Math.min(2400, f * 3.2);
        mix.connect(warm).connect(g);
        const br = c.createBufferSource();
        br.buffer = this.noise();
        br.loop = true;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = Math.min(2600, f * 1.6);
        bp.Q.value = 1.4;
        const ng = c.createGain();
        ng.gain.setValueAtTime(0, t);
        ng.gain.linearRampToValueAtTime(e.vel * 0.22, t + 0.03);
        ng.gain.linearRampToValueAtTime(e.vel * 0.07, t + 0.15);
        ng.gain.setValueAtTime(e.vel * 0.07, t + dur);
        ng.gain.linearRampToValueAtTime(0, t + dur + 0.2);
        br.connect(bp).connect(ng).connect(g);
        br.start(t, Math.random() * 1.5);
        br.stop(end);
        const peak = e.vel * 0.14;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.07);
        g.gain.setValueAtTime(peak, t + Math.max(0.08, dur * 0.85));
        g.gain.linearRampToValueAtTime(0, t + dur + 0.2);
        break;
      }
      case 'ghijak': {
        // гиджак: смычок — пила, резонанс корпуса, медленная атака, широкое вибрато
        const o1 = osc('sawtooth', f, -5);
        const o2 = osc('sawtooth', f, 5);
        glide([o1, o2]);
        vibrato([o1, o2], 5.8, 22, 0.2);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = Math.min(2600, f * 5);
        lp.Q.value = 1.5;
        const body = c.createBiquadFilter();
        body.type = 'peaking';
        body.frequency.value = 850;
        body.gain.value = 5;
        body.Q.value = 1.2;
        o1.connect(lp);
        o2.connect(lp);
        lp.connect(body).connect(g);
        const peak = e.vel * 0.12;
        const att = Math.min(0.18, dur * 0.3);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + att);
        g.gain.linearRampToValueAtTime(peak * 0.85, t + Math.max(att + 0.01, dur * 0.85));
        g.gain.linearRampToValueAtTime(0, t + dur + 0.25);
        break;
      }
      case 'choir': {
        // хор «а-а»: пилы через форманты
        const o1 = osc('sawtooth', f, -9);
        const o2 = osc('sawtooth', f, 9);
        vibrato([o1, o2], 4.6, 14, 0.3);
        const src = c.createGain();
        o1.connect(src);
        o2.connect(src);
        for (const [fq, q, amp] of [
          [760, 5, 1],
          [1150, 6, 0.55],
          [2500, 7, 0.22],
        ] as const) {
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = fq;
          bp.Q.value = q;
          const a = c.createGain();
          a.gain.value = amp;
          src.connect(bp).connect(a).connect(g);
        }
        const peak = e.vel * 0.3;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + Math.min(0.8, dur * 0.4));
        g.gain.setValueAtTime(peak, t + dur * 0.8);
        g.gain.linearRampToValueAtTime(0, t + dur + 1);
        break;
      }
      case 'drone': {
        // бурдон: тоника, квинта и октава вниз, фильтр медленно дышит
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 420;
        lp.Q.value = 3;
        slow(lp.frequency);
        const lfo = osc('sine', 0.09);
        const lg = c.createGain();
        lg.gain.value = 240;
        lfo.connect(lg).connect(lp.frequency);
        osc('sawtooth', f, -4).connect(lp);
        const fifth = c.createGain();
        fifth.gain.value = 0.6;
        osc('sawtooth', f * 1.5, 3)
          .connect(fifth)
          .connect(lp);
        osc('sine', f / 2).connect(lp);
        lp.connect(g);
        const peak = e.vel * 0.06;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + Math.min(2.5, dur * 0.3));
        g.gain.setValueAtTime(peak, t + dur);
        g.gain.linearRampToValueAtTime(0, t + dur + 2.8);
        break;
      }
      case 'riff': {
        // струна под перегруз: пила и квадрат; заглушённые ноты — короче и темнее
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        slow(lp.frequency);
        lp.frequency.setValueAtTime(muted ? 1400 : 4200, t);
        lp.frequency.exponentialRampToValueAtTime(muted ? 500 : 1800, t + Math.max(0.06, dur));
        osc('sawtooth', f, -6).connect(lp);
        osc('square', f, 6).connect(lp);
        lp.connect(g);
        const len = muted ? Math.min(dur, 0.09) : dur;
        g.gain.setValueAtTime(e.vel, t);
        g.gain.exponentialRampToValueAtTime(e.vel * 0.5, t + len * 0.9 + 0.01);
        g.gain.linearRampToValueAtTime(0, t + len + 0.04);
        break;
      }
      case 'brass': {
        // медь: три пилы, фильтр раскрывается на атаке
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 2;
        slow(lp.frequency);
        lp.frequency.setValueAtTime(500, t);
        lp.frequency.linearRampToValueAtTime(3200, t + 0.04);
        lp.frequency.exponentialRampToValueAtTime(1100, t + Math.max(0.1, dur));
        for (const d of [-9, 0, 9]) osc('sawtooth', f, d).connect(lp);
        lp.connect(g);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(e.vel * 0.075, t + 0.015);
        g.gain.setValueAtTime(e.vel * 0.075, t + dur * 0.6);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.12);
        break;
      }
      case 'riser': {
        // нарастание: шум, полоса фильтра едет вверх, громкость растёт к следующей части
        const src = c.createBufferSource();
        src.buffer = this.noise();
        src.loop = true;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 2.5;
        slow(bp.frequency);
        bp.frequency.setValueAtTime(350, t);
        bp.frequency.exponentialRampToValueAtTime(7000, t + dur);
        src.connect(bp).connect(g);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(e.vel * 0.22, t + dur);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
        src.start(t, Math.random());
        src.stop(end);
        break;
      }
      case 'arp': {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1600;
        osc('square', f).connect(lp);
        lp.connect(g);
        g.gain.setValueAtTime(e.vel * 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.08, dur));
        break;
      }
      case 'bell': {
        osc('sine', f).connect(g);
        const o2 = osc('sine', f * 2.76);
        const g2 = c.createGain();
        g2.gain.value = 0.2;
        o2.connect(g2).connect(g);
        g.gain.setValueAtTime(e.vel * 0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
        break;
      }
      default:
        break;
    }
  }
}
