/** WebAudio-реализация звука: SFX из буферов, трекер-секвенсор с упреждающим планированием, слои по интенсивности. */
import { prologueScore } from './prologue';
import { TAPE, TAPE_SAME, type OwnTape, type SoundApi } from './sound';
import { renderSfx, SFX } from './synth';
import { buildSong, musicianBar, type Layer, type NoteEv, type Song } from './music';
import { makeImpulse, makeInsert, PAN, Voices } from './voices';
import { Ambience } from './ambience';
import { loudness, RECIPES, renderRecipe, surfaceOf, type Surface } from './sfxlib';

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
  /** Сколько раз песни зоны уже прозвучали целиком. */
  pass: number;
}

/** Дека своей кассеты: плеер файла, его вход в граф и узлы «без голоса». */
interface Deck {
  url: string;
  novoice: boolean;
  el: HTMLAudioElement;
  src: MediaElementAudioSourceNode;
  out: GainNode;
  fx: AudioNode[];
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
  /** Сколько нот музыки сейчас в графе (для проверки, что отзвучавшие убираются). */
  get liveNotes(): number {
    return this.voices?.count ?? 0;
  }
  private sfxCache = new Map<string, AudioBuffer>();
  /** Вариации синтезированных звуков: имя (или имя:поверхность) → буферы. */
  private variants = new Map<string, AudioBuffer[]>();
  private lastVariant = new Map<string, number>();
  private warmQueue: [string, Surface][] = [];
  private warming = false;
  private surf: Surface = 'brick';
  private zoneId = 'city';
  private indoor = false;
  private under = false;
  private sfxRoom!: ConvolverNode;
  private sfxRoomSend!: GainNode;
  private sfxTone!: BiquadFilterNode;
  private musicDuck!: GainNode;
  private ambBus!: GainNode;
  private amb: Ambience | null = null;
  private ambZone: string | null = null;
  private playing: Playing | null = null;
  private want: string | null = null;
  analyser: AnalyserNode | null = null;
  private lastSfx = new Map<string, number>();
  private lastDie = -99;
  /** Когда последний раз будили уснувший звук (мс). */
  private lastWake = 0;
  private level = 0;
  private vol = { music: 0.7, sfx: 0.8 };
  /** Дутарист в чайхане: своя шина мимо «стены» (фильтра музыки). */
  private chayBus: GainNode | null = null;
  private chayOut: AudioNode | null = null;
  private chay = { end: 0, bar: 0, chord: 0 };
  /** Своя кассета игрока: что вставлено и собранная под неё цепочка. */
  private own: OwnTape | null = null;
  private deck: Deck | null = null;
  /** Кассета, которую плеер не смог прочитать: вместо неё играют записи игры, пока не вставят другую. */
  private badTape: string | null = null;
  /** Имя записи, вместо которой сейчас играет кассета (или '@tape'). */
  private tapeOn: string | null = null;
  /** Сообщить игре, что запись зазвучала (магнитофон запоминает услышанное). */
  onMusic: ((name: string) => void) | null = null;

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
      // срез инфранизов (бурдон, саб) и лимитер на выходе — без перегрузки на любых сочетаниях
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 28;
      const lim = c.createDynamicsCompressor();
      lim.threshold.value = -2;
      lim.knee.value = 0;
      lim.ratio.value = 20;
      lim.attack.value = 0.002;
      lim.release.value = 0.12;
      this.master.connect(hp).connect(comp).connect(lim).connect(c.destination);
      this.musicBus = c.createGain();
      this.tone = c.createBiquadFilter();
      this.tone.type = 'lowpass';
      this.tone.frequency.value = 18000;
      this.musicDuck = c.createGain();
      this.musicBus.connect(this.musicDuck).connect(softTop(c)).connect(this.tone).connect(this.master);
      // звуки: глушение под водой и эхо комнаты (короткая свёртка, доля по зоне)
      this.sfxBus = c.createGain();
      this.sfxTone = c.createBiquadFilter();
      this.sfxTone.type = 'lowpass';
      this.sfxTone.frequency.value = 20000;
      this.sfxBus.connect(this.sfxTone).connect(this.master);
      this.sfxRoom = c.createConvolver();
      setTimeout(() => (this.sfxRoom.buffer = makeImpulse(c, 1.3)), 60);
      this.sfxRoomSend = c.createGain();
      this.sfxBus.connect(this.sfxRoomSend).connect(this.sfxRoom).connect(this.sfxTone);
      this.applyRoom();
      this.queueWarm();
      // фон зоны — тоже глохнет под водой
      this.ambBus = c.createGain();
      this.ambBus.connect(this.sfxTone);
      setTimeout(() => {
        this.amb = new Ambience({ ctx: c, play: (n, p, v, pan) => this.playBuf(n, p, v, pan) }, this.ambBus);
        this.amb.set(this.ambZone);
        this.applyAmb();
      }, 120);
      this.delay = c.createDelay(1);
      this.feedback = c.createGain();
      this.feedback.gain.value = 0.35;
      const wet = c.createGain();
      wet.gain.value = 0.5;
      this.delay.connect(this.feedback).connect(this.delay);
      this.delay.connect(wet).connect(this.musicBus);
      // буферы свёрток ставлю отдельными задачами: подготовка импульса в Chrome не мгновенная
      this.reverb = c.createConvolver();
      setTimeout(() => (this.reverb.buffer = makeImpulse(c, 2.6)), 0);
      this.reverb.connect(this.musicBus);
      this.voices = new Voices(c);
      // музыкант сидит слева от героя, звук — живой и сухой, с комнатой чайханы
      this.chayBus = c.createGain();
      this.chayBus.gain.value = 0;
      this.chayBus.connect(this.master);
      const chayRoom = c.createGain();
      chayRoom.gain.value = 0.35;
      this.chayBus.connect(chayRoom).connect(this.sfxRoom);
      if (typeof c.createStereoPanner === 'function') {
        const sp = c.createStereoPanner();
        sp.pan.value = -0.25;
        sp.connect(this.chayBus);
        this.chayOut = sp;
      } else this.chayOut = this.chayBus;
      this.applyVolumes();
      setInterval(() => this.schedule(), 25);
      this.analyser = c.createAnalyser();
      this.analyser.fftSize = 2048;
      comp.connect(this.analyser);
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          void this.ctx.suspend();
          // своя кассета — отдельный плеер: без паузы лента мотается дальше в тишине
          if (this.tapeOn) this.deck?.el.pause();
        } else {
          void this.ctx.resume();
          this.wakeDeck();
        }
      });
      if (this.want) {
        const w = this.want;
        this.want = null;
        this.music(w);
      }
    }
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => undefined);
      // звук усыпляли (звонок) — лента кассеты тоже встала; пускаем её прямо из нажатия игрока
      if (!document.hidden) this.wakeDeck();
    }
  }

  score() {
    return this.ctx ? prologueScore(this.ctx,this.musicBus,this.sfxBus) : undefined;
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
    this.ambBus?.gain.setTargetAtTime(this.vol.sfx * 0.9, t, 0.05);
    this.applyChay();
  }

  /** Дутарист слышен, только пока герой сидит в чайхане (и не на бою стража). */
  private applyChay(): void {
    if (!this.ctx || !this.chayBus) return;
    const on = this.level < 0 && !!this.playing && !this.playing.song.drive;
    this.chayBus.gain.setTargetAtTime(on ? this.vol.music * 0.5 : 0, this.ctx.currentTime, on ? 0.6 : 0.25);
  }

  private get chayOn(): boolean {
    return this.level < 0 && !!this.playing && !this.playing.song.drive;
  }

  /** Такт дутариста с момента t. */
  private chayBar(p: Playing, t: number): void {
    const sd = 60 / p.song.bpm / 4;
    if (!this.chay.chord) this.chay.chord = p.song.root;
    for (const e of musicianBar(this.chay.bar, this.chay.chord, p.song.root, p.song.scale, Math.random)) {
      const h = humanize(e);
      this.voices.play(
        h,
        t + e.step * sd + (e.step % 2 === 1 ? sd * p.song.swing : 0) + (Math.random() - 0.5) * 0.014,
        sd,
        this.chayOut!,
        null,
      );
    }
    this.chay.bar++;
    this.chay.end = t + 16 * sd;
  }

  /** Событие фона: без защиты от повтора и без приседания музыки. */
  private playBuf(name: string, pitch: number, vol: number, pan: number): void {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !RECIPES[name]) return;
    const b = this.pickVariant(name);
    if (!b) return;
    const src = c.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = pitch;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(g);
    if (typeof c.createStereoPanner === 'function') {
      const sp = c.createStereoPanner();
      sp.pan.value = pan;
      g.connect(sp).connect(this.sfxBus);
      dropWhenDone(src, g, sp);
    } else {
      g.connect(this.sfxBus);
      dropWhenDone(src, g);
    }
    src.start();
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
    if (name === 'die') this.lastDie = now;
    if (name === 'heartbeat') this.heartbeatMuffle();
    const b = this.pickVariant(name) ?? this.sfxBuffer(name);
    if (!b) return;
    const src = c.createBufferSource();
    src.buffer = b;
    // вариация уже разная — высоту трогаем совсем чуть-чуть
    src.playbackRate.value = pitch * (1 + (Math.random() - 0.5) * (RECIPES[name] ? 0.03 : 0.06));
    const g = c.createGain();
    g.gain.value = vol * (RECIPES[name] ? 1 + (Math.random() - 0.5) * 0.12 : 1);
    src.connect(g);
    if (typeof c.createStereoPanner === 'function') {
      const sp = c.createStereoPanner();
      sp.pan.value = (Math.random() - 0.5) * 0.16;
      g.connect(sp).connect(this.sfxBus);
      dropWhenDone(src, g, sp);
    } else {
      g.connect(this.sfxBus);
      dropWhenDone(src, g);
    }
    src.start();
    const duck = DUCK[name];
    if (duck) this.duckMusic(duck[0], duck[1]);
  }

  /** Последнее сердце: музыка на удар сердца глохнет и медленно возвращается — «туннель». */
  private heartbeatMuffle(): void {
    if (this.under || this.level < 0) return;
    const t = this.ctx!.currentTime;
    const f = this.tone.frequency;
    f.cancelScheduledValues(t);
    f.setTargetAtTime(1800, t, 0.04);
    f.setTargetAtTime(toneHz(this.level, this.under, !!this.tapeOn), t + 0.3, 0.45);
  }

  /** Музыка коротко «приседает», чтобы важный звук прозвучал. */
  private duckMusic(depth: number, sec: number): void {
    const t = this.ctx!.currentTime;
    const p = this.musicDuck.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    p.linearRampToValueAtTime(1 - depth, t + 0.03);
    p.setValueAtTime(1 - depth, t + sec * 0.4);
    p.linearRampToValueAtTime(1, t + sec);
  }

  /** Вариация синтезированного звука, не та же, что в прошлый раз. */
  private pickVariant(name: string): AudioBuffer | null {
    const rec = RECIPES[name];
    if (!rec) return null;
    const key = rec.surface ? name + ':' + this.surf : name;
    let arr = this.variants.get(key);
    if (!arr || arr.length === 0) {
      this.renderVariant(name, this.surf);
      arr = this.variants.get(key)!;
    }
    let i = Math.floor(Math.random() * arr.length);
    if (arr.length > 1 && i === this.lastVariant.get(key)) i = (i + 1) % arr.length;
    this.lastVariant.set(key, i);
    return arr[i]!;
  }

  /** Дорендерить следующую вариацию звука (если их ещё не хватает). */
  private renderVariant(name: string, surf: Surface): void {
    const c = this.ctx!;
    const rec = RECIPES[name]!;
    const key = rec.surface ? name + ':' + surf : name;
    const arr = this.variants.get(key) ?? [];
    if (arr.length >= rec.variants) return;
    const legacy = SFX[name] ? loudness(renderSfx(SFX[name]!, c.sampleRate), c.sampleRate) : 0.08;
    const d = renderRecipe(name, c.sampleRate, arr.length, surf, legacy);
    if (!d) return;
    const b = c.createBuffer(1, d.length, c.sampleRate);
    b.copyToChannel(d as Float32Array<ArrayBuffer>, 0);
    arr.push(b);
    this.variants.set(key, arr);
  }

  /** Прогрев вариаций в простое: по одной за раз, частые звуки первыми. */
  private queueWarm(): void {
    const names = Object.keys(RECIPES).sort((a, b) => RECIPES[b]!.variants - RECIPES[a]!.variants);
    for (const n of names) for (let v = 0; v < RECIPES[n]!.variants; v++) this.warmQueue.push([n, this.surf]);
    this.pumpWarm();
  }

  private pumpWarm(): void {
    if (this.warming) return;
    this.warming = true;
    type Deadline = { timeRemaining(): number; didTimeout: boolean };
    const ric = (
      window as unknown as {
        requestIdleCallback?: (cb: (d: Deadline) => void, o?: { timeout: number }) => number;
      }
    ).requestIdleCallback;
    const idle = (cb: (d: Deadline | null) => void, timeout: number, late = 30): void => {
      if (ric) ric.call(window, cb, { timeout });
      else setTimeout(() => cb(null), late);
    };
    let waitHeavy = 0;
    const step = (d: Deadline | null): void => {
      const job = this.warmQueue[0];
      if (!job || !this.ctx) {
        this.warming = false;
        return;
      }
      // долгие звуки — только когда у браузера правда есть время (или ждём уже долго)
      if (HEAVY.has(job[0]) && d && !d.didTimeout && d.timeRemaining() < 22 && waitHeavy++ < 40) {
        idle(step, 3000);
        return;
      }
      waitHeavy = 0;
      // нет requestIdleCallback (Safari, iPhone) — простоя не узнать: сначала всё лёгкое, долгие потом и вразрядку
      const [pick] = this.warmQueue.splice(ric ? 0 : warmPick(this.warmQueue), 1);
      this.renderVariant(pick![0], pick![1]);
      idle(step, 600, HEAVY.has(pick![0]) ? HEAVY_GAP : 30);
    };
    idle(step, 600);
  }

  private setAmb(zone: string | null): void {
    this.ambZone = zone;
    this.amb?.set(zone);
  }

  env(zone: string, material: string, indoor: boolean): void {
    this.setAmb(zone);
    const surf = surfaceOf(zone, material);
    const changed = surf !== this.surf;
    this.zoneId = zone;
    this.indoor = indoor;
    this.surf = surf;
    if (!this.ctx) return;
    this.applyRoom();
    this.applyAmb();
    if (changed) {
      // шаги новой поверхности — вперёд очереди
      const jobs: [string, Surface][] = [];
      for (const [n, rec] of Object.entries(RECIPES))
        if (rec.surface) for (let v = 0; v < rec.variants; v++) jobs.push([n, surf]);
      this.warmQueue.unshift(...jobs);
      this.pumpWarm();
    }
  }

  underwater(on: boolean): void {
    if (on === this.under) return;
    this.under = on;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxTone.frequency.setTargetAtTime(on ? 900 : 20000, t, 0.08);
    this.applyLevel(false);
  }

  /** Доля эха комнаты: пещеры и руины гулкие, горы и тугаи открытые. */
  private applyRoom(): void {
    const send = this.indoor ? 0.16 : (ROOM[this.zoneId] ?? 0.1);
    this.sfxRoomSend.gain.setTargetAtTime(send, this.ctx!.currentTime, 0.2);
  }

  voice(seed: number, pitch: number): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const k = `v${seed % 5}:${pitch.toFixed(2)}`;
    let b = this.sfxCache.get(k);
    if (!b) {
      // мягкий слог: треугольник с падающим тоном и срезом — «бу-бу», а не треск
      const f = 190 * pitch * (1 + (seed % 5) * 0.06);
      const data = renderSfx([{ wave: 'tri', f0: f * 1.12, f1: f * 0.9, dur: 0.07, vol: 0.2, lp: 1100 }], c.sampleRate);
      b = c.createBuffer(1, data.length, c.sampleRate);
      b.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
      this.sfxCache.set(k, b);
    }
    const src = c.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.15;
    src.connect(this.sfxBus);
    dropWhenDone(src, src);
    src.start();
  }

  // ─────────── Музыка ───────────
  music(name: string | null, quiet = false): void {
    if (name && (name === 'title' || name.startsWith('ending'))) {
      // меню и титры — без фона зоны
      this.setAmb(null);
      // из игры могли выйти под водой или сидя в чайхане: в меню глушить уже нечего
      this.underwater(false);
      if (this.level < 0) this.intensity(0);
    }
    if (!this.ctx) {
      this.want = name;
      return;
    }
    if ((this.playing?.name ?? this.tapeOn ?? null) === name) return;
    const c = this.ctx;
    const t = c.currentTime;
    if (name && name !== TAPE) this.onMusic?.(name);
    // вторая половина того же боя: своя кассета играет дальше, не с начала
    if (name && this.tapeOn && this.own?.as && tapeKey(name) === this.own.as && tapeKey(this.tapeOn) === this.own.as) {
      this.tapeOn = name;
      return;
    }
    if (this.tapeOn) this.stopDeck();
    if (this.playing && !name && !quiet && this.playing.song.drive && t - this.lastDie > 3) {
      // страж повержен: трек не затухает, а кончается аккордом на сильной доле
      this.cadence(this.playing);
      this.playing = null;
    } else if (this.playing) {
      const old = this.playing;
      old.bus.gain.cancelScheduledValues(t);
      old.bus.gain.setValueAtTime(old.bus.gain.value, t);
      old.bus.gain.linearRampToValueAtTime(0, t + 0.8);
      setTimeout(() => old.bus.disconnect(), 1200);
      this.playing = null;
    }
    if (!name) return;
    // своя кассета: в магнитофоне или вместо выбранной записи
    if (
      this.own &&
      this.own.url !== this.badTape &&
      (name === TAPE || this.own.as === tapeKey(name)) &&
      this.startDeck(name)
    )
      return;
    this.startSong(name);
  }

  /** Собрать и запустить запись игры (синтезатор). */
  private startSong(name: string): void {
    const c = this.ctx;
    const song = buildSong(name);
    if (!c || !song) return;
    const t = c.currentTime;
    // дутарист начинает с тоники новой песни, а не с баса прежней
    this.chay.chord = 0;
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
    this.playing = {
      name,
      song,
      bus,
      layers,
      outs: new Map(),
      duck,
      send,
      rev,
      step: 0,
      next: t + 0.15,
      pass: 0,
    };
    this.applySong(this.playing, t);
    this.applyLevel(true);
  }

  // ─────────── Своя кассета ───────────
  tape(t: OwnTape | null): void {
    const was = this.tapeOn;
    // та же кассета играет и остаётся на своём месте — лента идёт дальше, не с начала
    if (was && t && this.deck?.url === t.url && (was === TAPE || t.as === tapeKey(was))) {
      this.own = t;
      if (this.buildDeck()) return;
    }
    if (was) this.stopDeck();
    this.own = t;
    // играла кассета — продолжаем тем, что теперь положено на её место
    if (was && this.ctx) this.music(was === TAPE && !t ? null : was);
  }

  /**
   * Собрать деку под вставленную кассету. «Без голоса»: голос обычно сведён в середину стерео —
   * вычитаем правый канал из левого, а низ (бас и бочка тоже в середине) возвращаем отдельно.
   */
  private buildDeck(): boolean {
    const c = this.ctx;
    const o = this.own;
    if (!c || !o) return false;
    try {
      // та же лента: плеер не трогаем (играет дальше), «без голоса» — только перецепить узлы
      if (this.deck && this.deck.url === o.url) {
        if (this.deck.novoice !== o.novoice) this.wireDeck(this.deck, o.novoice);
        return true;
      }
      this.dropDeck();
      const el = new Audio(o.url);
      el.loop = true;
      el.preload = 'auto';
      const src = c.createMediaElementSource(el);
      const out = c.createGain();
      out.gain.value = 0;
      out.connect(this.musicBus);
      const d: Deck = { url: o.url, novoice: o.novoice, el, src, out, fx: [] };
      this.wireDeck(d, o.novoice);
      // файл не читается — не молчим, а играем запись игры
      el.addEventListener('error', () => this.deckFailed(el, true));
      this.deck = d;
      return true;
    } catch {
      // недособранную деку не оставляем: в следующий раз соберётся заново (или сыграет запись игры)
      this.dropDeck();
      return false;
    }
  }

  /** Путь от плеера до выхода деки: напрямую или через вычитание голоса. */
  private wireDeck(d: Deck, novoice: boolean): void {
    const c = this.ctx!;
    const { src, out } = d;
    src.disconnect();
    for (const n of d.fx) n.disconnect();
    d.fx = [];
    d.novoice = novoice;
    if (novoice && typeof c.createChannelSplitter === 'function') {
      const sp = c.createChannelSplitter(2);
      const neg = c.createGain();
      neg.gain.value = -1;
      const side = c.createBiquadFilter();
      side.type = 'highpass';
      side.frequency.value = 160;
      src.connect(sp);
      sp.connect(side, 0);
      sp.connect(neg, 1);
      neg.connect(side);
      const mono = c.createGain();
      mono.channelCount = 1;
      mono.channelCountMode = 'explicit';
      mono.gain.value = 0.9;
      const low = c.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 160;
      src.connect(mono).connect(low);
      side.connect(out);
      low.connect(out);
      d.fx = [sp, neg, side, mono, low];
    } else src.connect(out);
  }

  private dropDeck(): void {
    const d = this.deck;
    if (!d) return;
    d.el.pause();
    d.src.disconnect();
    d.out.disconnect();
    this.deck = null;
  }

  private startDeck(name: string): boolean {
    if (!this.buildDeck() || !this.deck || !this.ctx) return false;
    const d = this.deck;
    const t = this.ctx.currentTime;
    d.el.currentTime = 0;
    this.tapeOn = name;
    this.playDeck(d);
    d.out.gain.cancelScheduledValues(t);
    d.out.gain.setValueAtTime(0, t);
    d.out.gain.linearRampToValueAtTime(TAPE_LEVEL, t + 0.8);
    this.setTone(t, 0.2);
    return true;
  }

  /** Пустить ленту. Не пошла (браузер не дал, файл не читается) — вместо тишины играет запись игры. */
  private playDeck(d: Deck): void {
    const el = d.el;
    void el.play().catch((err: unknown) => {
      const why = (err as { name?: string } | null)?.name;
      // прервали сами (пауза, вкладку спрятали, сменили кассету) — это не отказ
      if (why !== 'AbortError') this.deckFailed(el, why === 'NotSupportedError');
    });
  }

  /** Кассета должна играть, а лента стоит (вкладку прятали, звук усыпляли) — дальше с того же места. */
  private wakeDeck(): void {
    const d = this.deck;
    if (d && this.tapeOn && d.el.paused) this.playDeck(d);
  }

  /**
   * Плеер не смог играть кассету. forGood — файл не читается вовсе: к нему больше не обращаемся
   * (иначе каждая смена музыки — новая попытка и тишина). Запись, которую кассета подменяла, играет синтезатор.
   */
  private deckFailed(el: HTMLAudioElement, forGood: boolean): void {
    const d = this.deck;
    if (!d || d.el !== el) return;
    const name = this.tapeOn;
    if (forGood) {
      this.badTape = d.url;
      this.tapeOn = null;
      this.dropDeck();
    } else if (name) this.stopDeck();
    // у самой кассеты в магнитофоне замены нет — там остаётся тишина
    if (name && name !== TAPE && !this.playing) this.startSong(name);
  }

  private stopDeck(): void {
    const d = this.deck;
    this.tapeOn = null;
    if (!d || !this.ctx) return;
    const t = this.ctx.currentTime;
    d.out.gain.cancelScheduledValues(t);
    d.out.gain.setValueAtTime(d.out.gain.value, t);
    d.out.gain.linearRampToValueAtTime(0, t + 0.6);
    const el = d.el;
    setTimeout(() => {
      if (this.tapeOn === null || this.deck?.el !== el) el.pause();
    }, 700);
  }

  /** Финальный аккорд стража: тарелка, большой барабан, медь и хор в мажорной терции. */
  private cadence(p: Playing): void {
    const sd = 60 / p.song.bpm / 4;
    let t = p.next;
    for (let st = p.step; st % 4 !== 0; st++) t += sd;
    const r = p.song.root;
    const hit = (
      inst: NoteEv['inst'],
      layer: NoteEv['layer'],
      midi: number,
      len: number,
      vel: number,
    ): void => this.note(p, { step: 0, inst, layer, midi, len, vel }, t, sd);
    hit('crash', 'action', 0, 1, 1);
    hit('tom', 'action', 0, 1, 0.9);
    hit('kick', 'action', 0, 1, 0.9);
    hit('snare', 'action', 0, 1, 0.7);
    for (const k of [0, 4, 7]) hit('brass', 'action', r - 12 + k, 14, 0.8);
    for (const k of [0, 4, 7, 12]) hit('choir', 'calm', r + k - 12, 24, 0.55);
    const rr = r - 12 > 50 ? r - 24 : r - 12;
    hit('riff', 'action', rr, 12, 0.9);
    hit('riff', 'action', rr + 7, 12, 0.8);
    hit('bass', 'action', rr - 12, 16, 0.9);
    hit('lead', 'lead', r + 12, 16, 0.6);
    hit('lead', 'lead', r + 4, 16, 0.4);
    const g = p.bus.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(1, t);
    g.setValueAtTime(1, t + 2.4);
    g.linearRampToValueAtTime(0, t + 4.5);
    const bus = p.bus;
    setTimeout(() => bus.disconnect(), (t - this.ctx!.currentTime + 5) * 1000);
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
    this.applyAmb();
    this.applyLevel(false);
    this.applyChay();
    if (v < 0) this.chay.bar = 0;
  }

  /** Фон: в помещении и в бою тише, в чайхане чуть приглушён. */
  private applyAmb(): void {
    const v = this.level;
    this.amb?.setLevel((this.indoor ? 0.5 : 1) * (v < 0 ? 0.6 : v >= 1 ? 0.35 : v > 0 ? 0.8 : 1));
  }

  /**
   * Общий срез музыки — к значению под текущее место героя. Прежние планы (возврат после удара сердца)
   * отменяются: иначе они сработают позже и перебьют новое значение.
   */
  private setTone(t: number, tc: number): void {
    const f = this.tone.frequency;
    f.cancelScheduledValues(t);
    f.setTargetAtTime(toneHz(this.level, this.under, !!this.tapeOn), t, tc);
  }

  private applyLevel(now: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // срез общий и для своей кассеты — двигаем его, даже когда синтезатор молчит
    this.setTone(t, this.under ? 0.12 : 0.4);
    const p = this.playing;
    if (!p) return;
    const v = this.level;
    const tc = now ? 0.01 : 0.6;
    const calm = v < 0 ? 0.7 : 1;
    const action = v < 0 ? 0 : 0.35 + 0.65 * Math.min(1, v);
    const lead = v < 0 ? 0 : 1;
    p.layers.calm.gain.setTargetAtTime(calm, t, tc);
    p.layers.action.gain.setTargetAtTime(action, t, tc);
    p.layers.lead.gain.setTargetAtTime(lead, t, tc);
  }

  private schedule(): void {
    const c = this.ctx;
    const p = this.playing;
    if (!c) return;
    // звук усыпили не мы (звонок, другая вкладка со звуком, смена устройства) — будим, пока страница на виду
    if (c.state !== 'running') {
      const now = Date.now();
      if (!document.hidden && now - this.lastWake > 1000) {
        this.lastWake = now;
        void c
          .resume()
          .then(() => this.wakeDeck())
          .catch(() => undefined);
      }
      return;
    }
    // отзвучавшие ноты — вон из графа: иначе они копятся до сборки мусора и звук начинает рваться
    this.voices.sweep(c.currentTime);
    if (!p) return;
    // защита после сна вкладки
    if (p.next < c.currentTime - 0.5) p.next = c.currentTime + 0.05;
    while (p.next < c.currentTime + 0.12) {
      if (p.step >= p.song.steps) {
        // песня кончилась: следующая в цепочке зоны (или повтор, у стражей — сразу)
        p.step = 0;
        p.pass++;
        const n = buildSong(p.song.next ?? p.song.id, p.pass >> (p.song.next ? 1 : 0));
        if (n) {
          p.song = n;
          this.applySong(p, p.next);
          // аккорд дутариста — заново от тоники: бас прежней песни к новой не подходит
          this.chay.chord = 0;
        }
        // у песен зоны — короткий вдох между темами (раньше молчала до полуминуты — казалось, что музыка слетела)
        if (!p.song.drive && p.song.next) {
          p.next += SONG_GAP[0] + Math.random() * (SONG_GAP[1] - SONG_GAP[0]);
          continue;
        }
      }
      const stepDur = 60 / p.song.bpm / 4;
      const at = p.next + (p.step % 2 === 1 ? stepDur * p.song.swing : 0);
      for (const e of p.song.byStep[p.step]!)
        this.note(
          p,
          HUMAN.has(e.inst) ? humanize(e) : e,
          at + (HUMAN.has(e.inst) ? (Math.random() - 0.5) * 0.012 : 0),
          stepDur,
        );
      // дутарист вступает с сильной доли песни (бас этого такта уже известен)
      if (p.step % 16 === 0 && this.chayOn && this.chay.end <= p.next + 0.02) this.chayBar(p, p.next);
      p.step++;
      p.next += stepDur;
    }
    // в передышке между песнями дутарист играет один, попадая тактами в начало следующей песни
    if (this.chayOn && p.next > c.currentTime + 0.6 && this.chay.end < c.currentTime + 0.12) {
      const bar = (60 / p.song.bpm / 4) * 16;
      const from = Math.max(this.chay.end, c.currentTime + 0.05);
      this.chayBar(p, p.next - Math.floor((p.next - from) / bar) * bar);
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
    if (e.inst === 'bass' || e.inst === 'sub') this.chay.chord = e.midi;
    this.voices.play(e, t, stepDur, out, p.send);
  }
}

/** Долгие в рендере звуки (≥ 8 мс): прогреваются только в настоящем простое. */
const HEAVY = new Set([
  'die',
  'ability',
  'upgrade',
  'save',
  'healed',
  'focus',
  'secret',
  'chest',
  'djump',
  'kill',
  'slam',
  'gate',
]);

/** Пауза после долгого звука там, где простоя браузера не узнать (нет requestIdleCallback), мс. */
const HEAVY_GAP = 400;

/** Что прогревать следующим без requestIdleCallback: первый лёгкий звук очереди; остались одни долгие — первый. */
export function warmPick(queue: readonly (readonly [string, unknown])[]): number {
  const i = queue.findIndex((j) => !HEAVY.has(j[0]));
  return i < 0 ? 0 : i;
}

/**
 * Срез общего фильтра музыки, Гц. В чайхане музыка зоны «за стеной» (своя кассета играет в самой комнате —
 * её стена не глушит), под водой глохнет всё, иначе фильтр открыт.
 */
export function toneHz(level: number, under: boolean, tape: boolean): number {
  return level < 0 && !tape ? 1400 : under ? 700 : 18000;
}

/** Живые инструменты: чуть «плавают» во времени и силе удара. */
const HUMAN = new Set(['rubab', 'dutar', 'santur', 'nay', 'ghijak', 'tak', 'dum', 'jingle']);
function humanize(e: NoteEv): NoteEv {
  return { ...e, vel: e.vel * (0.92 + Math.random() * 0.16) };
}

/** Сильные звуки, под которые музыка приседает: глубина, длительность. */
/** Пауза между темами зоны, с: от и до. */
export const SONG_GAP: readonly [number, number] = [2.5, 5];

const tapeKey = (name: string): string => TAPE_SAME[name] ?? name;

/** Громкость своей кассеты относительно музыки игры: сведённая запись громче синтезатора. */
const TAPE_LEVEL = 0.5;

const DUCK: Record<string, [number, number]> = {
  hurt: [0.45, 0.7],
  die: [0.7, 2.2],
  ability: [0.55, 2.5],
  upgrade: [0.4, 1.6],
  secret: [0.3, 1.2],
  kill: [0.15, 0.4],
};

/** Эхо комнат по зонам (доля посыла в короткую свёртку). */
const ROOM: Record<string, number> = {
  city: 0.1,
  varzob: 0.14,
  lake: 0.12,
  ruins: 0.22,
  caves: 0.34,
  pamir: 0.07,
  hisor: 0.2,
  tugai: 0.06,
  asht: 0.06,
};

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

/** Разовый звук доиграл — отцепить его узлы: браузер сам делает это только при сборке мусора. */
function dropWhenDone(src: AudioBufferSourceNode, ...nodes: AudioNode[]): void {
  src.onended = (): void => {
    for (const n of nodes) n.disconnect();
  };
}

/** Уровень сигнала на выходе (для тестов и отладки). */
export function audioLevel(e: WebAudioSound): { rms: number; peak: number; state: string; notes: number } {
  const a = e.analyser;
  if (!a || !e.ctx) return { rms: 0, peak: 0, state: 'none', notes: 0 };
  const d = new Float32Array(a.fftSize);
  a.getFloatTimeDomainData(d);
  let s = 0;
  let pk = 0;
  for (const v of d) {
    s += v * v;
    pk = Math.max(pk, Math.abs(v));
  }
  return { rms: Math.sqrt(s / d.length), peak: pk, state: e.ctx.state, notes: e.liveNotes };
}

/** Мягкий верх музыки: полка −4 дБ от 3 кГц. Блеск остаётся, резь уходит. */
function softTop(c: BaseAudioContext): BiquadFilterNode {
  const f = c.createBiquadFilter();
  f.type = 'highshelf';
  f.frequency.value = 3000;
  f.gain.value = -4;
  return f;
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
  const top = softTop(c);
  top.connect(c.destination);
  bus.connect(top);
  const rev = c.createConvolver();
  rev.buffer = makeImpulse(c, 2.6);
  const revSend = c.createGain();
  revSend.gain.value = first.space;
  bus.connect(revSend).connect(rev).connect(top);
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
  /** Поставить ноты до момента until — как планировщик в игре: понемногу, а отзвучавшее убирать. */
  const fill = (until: number): void => {
    while (t < until && t < sec - 0.2) {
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
        voices.play(e, t + (step % 2 === 1 ? sd * song.swing : 0), sd, out, send);
      }
      step++;
      t += sd;
    }
  };
  // все ноты сразу ставить нельзя: тысячи ждущих узлов обсчитываются каждый блок, и рендер идёт дольше самой музыки
  const TICK = 0.25;
  if (typeof c.suspend === 'function') {
    for (let at = TICK; at < sec; at += TICK)
      void c.suspend(at).then(() => {
        voices.sweep(at);
        fill(at + TICK + 0.15);
        void c.resume();
      });
    fill(TICK + 0.15);
  } else fill(sec);
  return c.startRendering();
}
