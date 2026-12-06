/** WebAudio-реализация звука: SFX из буферов, трекер-секвенсор с упреждающим планированием, слои по интенсивности. */
import type { SoundApi } from './sound';
import { drum, ksPluck, midiToFreq, renderSfx, SFX, type DrumKind } from './synth';
import { buildSong, type Inst, type Layer, type NoteEv, type Song } from './music';

interface Playing {
  song: Song;
  bus: GainNode;
  layers: Record<Layer, GainNode>;
  send: GainNode;
  step: number;
  next: number;
}

const DRUMS: Inst[] = ['dum', 'tak', 'jingle', 'kick', 'snare', 'hat'];

export class WebAudioSound implements SoundApi {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private tone!: BiquadFilterNode;
  private delay!: DelayNode;
  private feedback!: GainNode;
  private sfxCache = new Map<string, AudioBuffer>();
  private pluckCache = new Map<string, AudioBuffer>();
  private drumCache = new Map<string, AudioBuffer>();
  private playing: Playing | null = null;
  private want: string | null = null;
  analyser: AnalyserNode | null = null;
  private lastSfx = new Map<string, number>();
  private level = 0;
  private vol = { music: 0.7, sfx: 0.8 };

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
      const data = renderSfx([{ wave: 'sq', f0: f, f1: f * 0.85, dur: 0.055, vol: 0.18, duty: 0.3, lp: 2600 }], c.sampleRate);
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
    if ((this.playing?.song.id ?? null) === name) return;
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
    const layers = { calm: mk(), action: mk(), lead: mk() };
    const send = c.createGain();
    send.gain.value = song.echo;
    send.connect(this.delay);
    this.delay.delayTime.setValueAtTime((60 / song.bpm / 4) * 3, t);
    this.playing = { song, bus, layers, send, step: 0, next: t + 0.15 };
    this.applyLevel(true);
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
    const stepDur = 60 / p.song.bpm / 4;
    // защита после сна вкладки
    if (p.next < c.currentTime - 0.5) p.next = c.currentTime + 0.05;
    while (p.next < c.currentTime + 0.12) {
      const s = p.step % p.song.steps;
      for (const e of p.song.events) {
        if (e.step < s) continue;
        if (e.step > s) break;
        this.note(p, e, p.next, stepDur);
      }
      p.step++;
      p.next += stepDur;
    }
  }

  private pluck(inst: 'rubab' | 'dutar', midi: number): AudioBuffer {
    const k = inst + midi;
    const hit = this.pluckCache.get(k);
    if (hit) return hit;
    const c = this.ctx!;
    const data = ksPluck(midiToFreq(midi), c.sampleRate, inst === 'rubab' ? 1.4 : 2.0, inst === 'rubab' ? 0.85 : 0.45);
    const b = c.createBuffer(1, data.length, c.sampleRate);
    b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    this.pluckCache.set(k, b);
    return b;
  }

  private drumBuf(kind: DrumKind): AudioBuffer {
    const hit = this.drumCache.get(kind);
    if (hit) return hit;
    const c = this.ctx!;
    const data = drum(kind, c.sampleRate);
    const b = c.createBuffer(1, data.length, c.sampleRate);
    b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
    this.drumCache.set(kind, b);
    return b;
  }

  private note(p: Playing, e: NoteEv, t: number, stepDur: number): void {
    const c = this.ctx!;
    const out = p.layers[e.layer];
    const dur = e.len * stepDur;
    const g = c.createGain();
    g.connect(out);
    if (DRUMS.includes(e.inst)) {
      const src = c.createBufferSource();
      src.buffer = this.drumBuf(e.inst as DrumKind);
      g.gain.value = e.vel * 0.7;
      src.connect(g);
      src.start(t);
      return;
    }
    if (e.inst === 'rubab' || e.inst === 'dutar') {
      const src = c.createBufferSource();
      src.buffer = this.pluck(e.inst, e.midi);
      g.gain.value = e.vel * 0.55;
      src.connect(g);
      g.connect(p.send);
      src.start(t);
      return;
    }
    const f = midiToFreq(e.midi);
    const osc = (type: OscillatorType, freq: number, detune = 0): OscillatorNode => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      o.detune.value = detune;
      o.start(t);
      o.stop(t + dur + 1);
      return o;
    };
    switch (e.inst) {
      case 'pad': {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        osc('sawtooth', f, -7).connect(lp);
        osc('sawtooth', f, 7).connect(lp);
        lp.connect(g);
        const peak = e.vel * 0.07;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + Math.min(0.5, dur * 0.4));
        g.gain.setValueAtTime(peak, t + dur * 0.8);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
        break;
      }
      case 'bass': {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1400, t);
        lp.frequency.exponentialRampToValueAtTime(260, t + Math.max(0.05, dur * 0.8));
        osc('sawtooth', f).connect(lp);
        osc('square', f / 2).connect(lp);
        lp.connect(g);
        g.gain.setValueAtTime(e.vel * 0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05);
        break;
      }
      case 'lead': {
        const o1 = osc('square', f);
        const o2 = osc('triangle', f * 2, 4);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2600;
        const vib = osc('sine', 5.5);
        const vg = c.createGain();
        vg.gain.value = f * 0.012;
        vib.connect(vg).connect(o1.frequency);
        o1.connect(lp);
        o2.connect(lp);
        lp.connect(g);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(e.vel * 0.1, t + 0.02);
        g.gain.setValueAtTime(e.vel * 0.1, t + dur * 0.7);
        g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
        break;
      }
      case 'arp': {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2200;
        osc('square', f).connect(lp);
        lp.connect(g);
        g.connect(p.send);
        g.gain.setValueAtTime(e.vel * 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.08, dur));
        break;
      }
      case 'bell': {
        osc('sine', f).connect(g);
        const o2 = osc('sine', f * 2.76);
        const g2 = c.createGain();
        g2.gain.value = 0.3;
        o2.connect(g2).connect(g);
        g.connect(p.send);
        g.gain.setValueAtTime(e.vel * 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
        break;
      }
      default:
        break;
    }
  }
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
