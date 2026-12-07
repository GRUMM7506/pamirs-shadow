/** WebAudio-реализация звука: SFX из буферов, трекер-секвенсор с упреждающим планированием, слои по интенсивности. */
import type { SoundApi } from './sound';
import { renderSfx, SFX } from './synth';
import { buildSong, type Layer, type NoteEv, type Song } from './music';
import { makeImpulse, makeInsert, PAN, Voices } from './voices';

interface Playing {
  /** Запрошенный трек (зона); играть может его пара из цепочки `next`. */
  name: string;
  song: Song;
  bus: GainNode;
  layers: Record<Layer, GainNode>;
  /** Панорама по инструментам внутри слоя. */
  outs: Map<string, AudioNode>;
  /** Сайдчейн: спокойный слой приседает от бочки стража. */
  duck: GainNode;
  send: GainNode;
  rev: GainNode;
  step: number;
  next: number;
}

export class WebAudioSound implements SoundApi {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private tone!: BiquadFilterNode;
  private delay!: DelayNode;
  private feedback!: GainNode;
  private reverb!: ConvolverNode;
  private voices!: Voices;
  private sfxCache = new Map<string, AudioBuffer>();
  private playing: Playing | null = null;
  private want: string | null = null;
  analyser: AnalyserNode | null = null;
  private lastSfx = new Map<string, number>();
  private level = 0;
  private vol = { music: 0.7, sfx: 0.8 };

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      try {
        this.ctx = new AC({ latencyHint: 'interactive' });
      } catch {
        return;
      }
      const c = this.ctx;
      this.master = c.createGain();
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master.connect(comp).connect(c.destination);
      this.musicBus = c.createGain();
      this.tone = c.createBiquadFilter();
      this.tone.type = 'lowpass';
      this.tone.frequency.value = 18000;
      this.musicBus.connect(this.tone).connect(this.master);
      this.sfxBus = c.createGain();
      this.sfxBus.connect(this.master);
      this.delay = c.createDelay(1);
      this.feedback = c.createGain();
      this.feedback.gain.value = 0.35;
      const wet = c.createGain();
      wet.gain.value = 0.5;
      this.delay.connect(this.feedback).connect(this.delay);
      this.delay.connect(wet).connect(this.musicBus);
      this.reverb = c.createConvolver();
      this.reverb.buffer = makeImpulse(c, 2.6);
      this.reverb.connect(this.musicBus);
      this.voices = new Voices(c);
      this.applyVolumes();
      setInterval(() => this.schedule(), 25);
      this.analyser = c.createAnalyser();
      this.analyser.fftSize = 2048;
      comp.connect(this.analyser);
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else void this.ctx.resume();
      });
      if (this.want) {
        const w = this.want;
        this.want = null;
        this.music(w);
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(music: number, sfx: number): void {
    this.vol = { music, sfx };
    this.applyVolumes();
  }
  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.vol.music * 0.55, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx * 0.9, t, 0.02);
  }

  // ─────────── SFX ───────────
  private sfxBuffer(name: string): AudioBuffer | null {
    const hit = this.sfxCache.get(name);
    if (hit) return hit;
    const def = SFX[name];
    if (!def || !this.ctx) return null;
    const data = renderSfx(def, this.ctx.sampleRate);
    const b = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
    b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    this.sfxCache.set(name, b);
    return b;
  }

  sfx(name: string, pitch = 1, vol = 1): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const last = this.lastSfx.get(name) ?? -1;
    if (now - last < 0.03) return;
    this.lastSfx.set(name, now);
    const b = this.sfxBuffer(name);
    if (!b) return;
    const src = c.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = pitch * (1 + (Math.random() - 0.5) * 0.06);
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.sfxBus);
    src.start();
  }

  voice(seed: number, pitch: number): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const k = `v${seed % 5}:${pitch.toFixed(2)}`;
    let b = this.sfxCache.get(k);
    if (!b) {
      const f = 210 * pitch * (1 + (seed % 5) * 0.07);
      const data = renderSfx(
        [{ wave: 'sq', f0: f, f1: f * 0.85, dur: 0.055, vol: 0.18, duty: 0.3, lp: 2600 }],
        c.sampleRate,
      );
      b = c.createBuffer(1, data.length, c.sampleRate);
      b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
      this.sfxCache.set(k, b);
    }
    const src = c.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.15;
    src.connect(this.sfxBus);
    src.start();
  }

  // ─────────── Музыка ───────────
  music(name: string | null): void {
    if (!this.ctx) {
      this.want = name;
      return;
    }
    if ((this.playing?.name ?? null) === name) return;
    const c = this.ctx;
    const t = c.currentTime;
    if (this.playing) {
      const old = this.playing;
      old.bus.gain.cancelScheduledValues(t);
      old.bus.gain.setValueAtTime(old.bus.gain.value, t);
      old.bus.gain.linearRampToValueAtTime(0, t + 0.8);
      setTimeout(() => old.bus.disconnect(), 1200);
      this.playing = null;
    }
    if (!name) return;
    const song = buildSong(name);
    if (!song) return;
    const bus = c.createGain();
    bus.gain.setValueAtTime(0, t);
    bus.gain.linearRampToValueAtTime(1, t + 1.2);
    bus.connect(this.musicBus);
    const mk = (): GainNode => {
      const g = c.createGain();
      g.connect(bus);
      return g;
    };
    const duck = c.createGain();
    duck.connect(bus);
    const calm = c.createGain();
    calm.connect(duck);
    const layers = { calm, action: mk(), lead: mk() };
    const send = c.createGain();
    send.connect(this.delay);
    const rev = c.createGain();
    bus.connect(rev).connect(this.reverb);
    this.playing = { name, song, bus, layers, outs: new Map(), duck, send, rev, step: 0, next: t + 0.15 };
    this.applySong(this.playing, t);
    this.applyLevel(true);
  }

  /** Эхо и реверберация под текущую песню (меняются при смене песни в цепочке). */
  private applySong(p: Playing, t: number): void {
    p.send.gain.setValueAtTime(p.song.echo, t);
    p.rev.gain.setValueAtTime(p.song.space, t);
    this.delay.delayTime.setValueAtTime((60 / p.song.bpm / 4) * 3, t);
  }

  intensity(v: number): void {
    if (Math.abs(v - this.level) < 0.05) return;
    this.level = v;
    this.applyLevel(false);
  }

  private applyLevel(now: boolean): void {
    const p = this.playing;
    if (!p || !this.ctx) return;
    const t = this.ctx.currentTime;
    const v = this.level;
    const tc = now ? 0.01 : 0.6;
    const calm = v < 0 ? 0.7 : 1;
    const action = v < 0 ? 0 : 0.35 + 0.65 * Math.min(1, v);
    const lead = v < 0 ? 0 : 1;
    p.layers.calm.gain.setTargetAtTime(calm, t, tc);
    p.layers.action.gain.setTargetAtTime(action, t, tc);
    p.layers.lead.gain.setTargetAtTime(lead, t, tc);
    // в чайхане музыка «за стеной»: глуше
    this.tone.frequency.setTargetAtTime(v < 0 ? 1400 : 18000, t, 0.4);
  }

  private schedule(): void {
    const c = this.ctx;
    const p = this.playing;
    if (!c || !p || c.state !== 'running') return;
    // защита после сна вкладки
    if (p.next < c.currentTime - 0.5) p.next = c.currentTime + 0.05;
    while (p.next < c.currentTime + 0.12) {
      if (p.step >= p.song.steps) {
        // песня кончилась: следующая в цепочке зоны или повтор
        p.step = 0;
        const n = p.song.next ? buildSong(p.song.next) : null;
        if (n) {
          p.song = n;
          this.applySong(p, p.next);
        }
      }
      const stepDur = 60 / p.song.bpm / 4;
      for (const e of p.song.byStep[p.step]!) this.note(p, e, p.next, stepDur);
      p.step++;
      p.next += stepDur;
    }
  }

  private note(p: Playing, e: NoteEv, t: number, stepDur: number): void {
    const key = e.layer + e.inst + (p.song.drive ? '!' : '');
    let out = p.outs.get(key);
    if (!out) {
      out = routeInst(this.ctx!, e, p.layers[e.layer], p.song.drive);
      p.outs.set(key, out);
    }
    if (e.inst === 'kick' && p.song.drive) pump(p.duck, t);
    this.voices.play(e, t, stepDur, out, p.send);
  }
}

/** Вход инструмента: цепочка эффектов (у стража) и/или панорама, дальше — слой. */
function routeInst(c: BaseAudioContext, e: NoteEv, layer: AudioNode, drive: boolean): AudioNode {
  const pan = PAN[e.inst] ?? 0;
  let dest = layer;
  if (pan !== 0 && typeof c.createStereoPanner === 'function') {
    const sp = c.createStereoPanner();
    sp.pan.value = pan;
    sp.connect(layer);
    dest = sp;
  }
  return (drive && makeInsert(c, e.inst, dest)) || dest;
}

/** Сайдчейн: короткое «приседание» под удар бочки, к следующему удару уже восстановилось. */
function pump(g: GainNode, t: number): void {
  g.gain.setValueAtTime(1, t);
  g.gain.linearRampToValueAtTime(0.45, t + 0.008);
  g.gain.linearRampToValueAtTime(1, t + 0.09);
}

/** Уровень сигнала на выходе (для тестов и отладки). */
export function audioLevel(e: WebAudioSound): { rms: number; peak: number; state: string } {
  const a = e.analyser;
  if (!a || !e.ctx) return { rms: 0, peak: 0, state: 'none' };
  const d = new Float32Array(a.fftSize);
  a.getFloatTimeDomainData(d);
  let s = 0;
  let pk = 0;
  for (const v of d) {
    s += v * v;
    pk = Math.max(pk, Math.abs(v));
  }
  return { rms: Math.sqrt(s / d.length), peak: pk, state: e.ctx.state };
}

/**
 * Офлайн-рендер трека (для проверки уровней и превью): тот же синтез, все слои на полную.
 * solo — оставить только эти инструменты.
 */
export async function renderSong(id: string, sec: number, solo?: string[]): Promise<AudioBuffer | null> {
  const first = buildSong(id);
  if (!first) return null;
  const sr = 44100;
  const c = new OfflineAudioContext(2, Math.floor(sr * sec), sr);
  const voices = new Voices(c);
  const bus = c.createGain();
  bus.gain.value = 0.55;
  bus.connect(c.destination);
  const rev = c.createConvolver();
  rev.buffer = makeImpulse(c, 2.6);
  const revSend = c.createGain();
  revSend.gain.value = first.space;
  bus.connect(revSend).connect(rev).connect(c.destination);
  const delay = c.createDelay(1);
  delay.delayTime.value = (60 / first.bpm / 4) * 3;
  const fb = c.createGain();
  fb.gain.value = 0.35;
  const send = c.createGain();
  send.gain.value = first.echo;
  const wet = c.createGain();
  wet.gain.value = 0.5;
  send.connect(delay).connect(fb).connect(delay);
  delay.connect(wet).connect(bus);
  const outs = new Map<string, AudioNode>();
  const duck = c.createGain();
  duck.connect(bus);
  let song = first;
  let step = 0;
  let t = 0.05;
  while (t < sec - 0.2) {
    if (step >= song.steps) {
      step = 0;
      song = (song.next ? buildSong(song.next) : null) ?? song;
    }
    const sd = 60 / song.bpm / 4;
    for (const e of song.byStep[step]!) {
      if (solo && !solo.includes(e.inst)) continue;
      const key = e.inst + (e.layer === 'calm' ? 'c' : '') + (song.drive ? '!' : '');
      let out = outs.get(key);
      if (!out) {
        out = routeInst(c, e, e.layer === 'calm' ? duck : bus, song.drive);
        outs.set(key, out);
      }
      if (e.inst === 'kick' && song.drive) pump(duck, t);
      voices.play(e, t, sd, out, send);
    }
    step++;
    t += sd;
  }
  return c.startRendering();
}
