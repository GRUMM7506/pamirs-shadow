/** Dev-хуки: телепорт, способности, флаги, состояние. Используются e2e, скриншотами и бенчмарком. */
import { BIT, type Action } from './engine/input';
import { TILE } from './config';
import { T } from './engine/tilemap';
import type { Game } from './game/game';
import { Play } from './game/play';
import { newSave, type SaveData } from './game/save';
import { workStats, type FrameStats, type Loop } from './engine/loop';
import { capturePerformance, type PerformanceSnapshot } from './performance';
import { installPerfPanel } from './ui/perf-panel';
import { BossBot, RouteBot, stateHash } from './bot';
import { arenaEntry } from './ui/bossrush';
import { Beam, BossShot, Bouncer, IcePatch, Phantom } from './game/entities/bosses';
import { FallingRock } from './game/entities/items';
import { sound } from './audio/sound';
import { setHeroSkin, type SkinId } from './gfx/hero';
import { audioLevel, renderSong, WebAudioSound } from './audio/engine';
import { ABILITIES, type Ability } from './game/player';
import type { Difficulty } from './game/difficulty';
import { allRooms, getRoom } from './world/world';
import { parseRoom } from './world/room';
import { checkUpdate, updateReady } from './ui/update';

/** Найти, где встать в комнате: старт/чайхана или свободная клетка над полом ближе к центру. */
export function spawnPoint(id: string): { x: number; y: number } {
  const def = getRoom(id);
  if (!def) throw new Error('Нет комнаты ' + id);
  const pr = parseRoom(def);
  const sp = pr.ents.find((e) => e.type === 'save' || e.type === 'start');
  if (sp) return { x: sp.x, y: sp.y };
  const m = pr.map;
  const cx = m.w >> 1;
  let best: { x: number; y: number; d: number } | null = null;
  for (let y = 1; y < m.h - 1; y++)
    for (let x = 1; x < m.w - 1; x++) {
      const t = m.data[y * m.w + x]!;
      const up = m.data[(y - 1) * m.w + x]!;
      const below = m.data[(y + 1) * m.w + x]!;
      if (t !== T.EMPTY || up !== T.EMPTY) continue;
      if (below !== T.SOLID && below !== T.ONEWAY) continue;
      const d = Math.abs(x - cx) + Math.abs(y - m.h / 2) * 0.5;
      if (!best || d < best.d) best = { x, y, d };
    }
  return best ?? { x: 2, y: 2 };
}

export interface BotResult {
  frames: number;
  hash: string;
  room: string;
  done: boolean;
  hp: number;
  masks: number[];
  error: string;
  trace?: string[];
}

/**
 * Сохранение для бота: лёгкая сложность — стражи ровно такие, как до уровней сложности.
 * Бот проверяет, что сюжет проходим от начала до конца, а не баланс «нормального» и выше.
 */
function botSave(): SaveData {
  const s = newSave();
  s.difficulty = 'easy';
  return s;
}

/** Сценарии бота: стартовое состояние, контроллер, условие успеха. */
const SCENARIOS: Record<
  string,
  { setup(game: Game): Play; ctl(): { step(p: Play): number }; done(p: Play): boolean }
> = {
  zone1: {
    setup(game) {
      const p = new Play(game, botSave(), -1);
      game.setScene(p);
      return p;
    },
    ctl: () =>
      new RouteBot([
        { room: 'c_roof', dir: 'r' },
        { room: 'c_antenna', dir: 'r' },
        { room: 'c_market', dir: 'r' },
      ]),
    done: (p) => p.def.id === 'c_tower',
  },
  boss1: {
    setup(game) {
      const s = botSave();
      s.abilities = ['dash'];
      s.maxHp = 10;
      const p = new Play(game, s, -1);
      p.startAt = { id: 'c_boss', ...arenaEntry('c_boss') };
      game.setScene(p);
      return p;
    },
    ctl: () => new BossBot(),
    done: (p) => !!p.save.flags['boss:serpent'],
  },
};

/** Сценарий «boss:<комната>:<hp>:<способности через запятую>» — для прогона баланса. */
function bossScenario(kind: string): (typeof SCENARIOS)[string] {
  const [, room, hp, ab] = kind.split(':') as [string, string, string, string];
  const def = getRoom(room)!;
  return {
    setup(game) {
      const s = botSave();
      s.abilities = (ab ? ab.split(',') : []) as Ability[];
      s.maxHp = Number(hp) || 5;
      const p = new Play(game, s, -1);
      p.startAt = { id: room, ...arenaEntry(room) };
      game.setScene(p);
      return p;
    },
    ctl: () => new BossBot(),
    done: (p) => !!p.save.flags['boss:' + def.boss],
  };
}

export interface DevApi {
  tp(id: string, tx?: number, ty?: number): void;
  /** Войти на арену стража, как из «боя со стражами». */
  arena(id: string): void;
  /** Сколько каких угроз стража сейчас на арене. */
  hazards(): Record<string, number>;
  /** Бросить в героя угрозу стража (для теста отбития): shot — сгусток, rock — камень с потолка, boulder — валун. */
  toss(kind: 'shot' | 'rock' | 'boulder', dx: number): void;
  give(...ab: string[]): void;
  flag(k: string, v?: number): void;
  rooms(): string[];
  state(): { room: string; x: number; y: number; hp: number; dead: boolean; scene: string; fading: boolean };
  play(): Play | null;
  /** Открыть сцену/окно для скриншотов и тестов. */
  open(what: string): void;
  newGame(slot?: number): void;
  /** Призрак бежит рядом с героем по прямой (для скриншотов). */
  ghostDemo(): void;
  /** Сдвинуть время сцены (кадры). */
  skip(frames: number): void;
  /**
   * Синхронно прогнать ввод: шаги [«right+jump», кадров]. Возвращает состояние героя на каждом кадре.
   * Для функциональных тестов способностей.
   */
  drive(steps: [string, number][]): DriveFrame[];
  /** Проверка обновления PWA (как пункт меню). */
  checkUpdate(): Promise<string>;
  updateReady(): boolean;
  audio(): { rms: number; peak: number; state: string; notes: number };
  /** Включить запись как в бою (все слои) или выключить музыку. */
  music(id: string | null): void;
  /** Офлайн-рендер трека: уровни и, по запросу, WAV (base64, 16 бит, стерео). */
  renderMusic(
    id: string,
    sec: number,
    solo?: string[],
    wav?: boolean,
  ): Promise<{ rms: number; peak: number; wav?: string }>;
  /** Бот: записать прохождение сценария; replay — воспроизвести записанное. */
  bot(kind: string, maxFrames: number): BotResult;
  /** Прохождение по сюжету одним сохранением: святилища по порядку, стражи ботом, финал и титры. */
  story(slot?: number): Promise<StoryStep[]>;
  replay(kind: string, masks: number[]): BotResult;
  /** Бесконечный случайный ввод в реальном времени (бенчмарк). */
  autoplay(seed: number | null): void;
  perf(n: number): FrameStats & { ents: number; parts: number };
  /** Графические ресурсы и интервалы кадров; подробный учёт canvas включается через ?perf=1. */
  renderStats(): PerformanceSnapshot;
  /** Случайный ввод в комнате: кадры игровой логики без ожидания реального времени. */
  fuzz(
    id: string,
    frames: number,
    seed: number,
  ): { ok: boolean; error: string; room: string; nan: boolean; frames: number };
}

export interface StoryStep {
  step: string;
  ok: boolean;
  attempts: number;
  seconds: number;
  hpLeft: number;
  note: string;
}

/** Критический путь: святилище → страж. Порядок — как в игре. */
const STORY: { shrine: string | null; ability: Ability | null; boss: string | null }[] = [
  { shrine: 'c_shrine', ability: 'dash', boss: 'c_boss' },
  { shrine: 'v_gorge', ability: 'pogo', boss: null },
  { shrine: 'v_wall', ability: 'wall', boss: 'v_bridge' },
  { shrine: 'l_cave', ability: 'swim', boss: 'l_deep' },
  { shrine: 'r_shrine', ability: 'light', boss: 'r_boss' },
  { shrine: 'k_shrine', ability: 'double', boss: 'k_boss' },
  { shrine: 'p_shrine', ability: 'hook', boss: 'p_peak' },
  { shrine: null, ability: null, boss: 'h_throne' },
];

export interface DriveFrame {
  room: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: string;
  hp: number;
  wall: number;
  water: boolean;
  lit: boolean;
  light: number;
  ents: number;
  modal: string;
}

export function installDev(game: Game): DevApi {
  const play = (): Play | null => (game.scene instanceof Play ? game.scene : null);
  const api: DevApi = {
    tp(id, tx, ty) {
      const p = play();
      if (!p) return;
      const sp = tx === undefined || ty === undefined ? spawnPoint(id) : { x: tx, y: ty };
      p.modal = null;
      p.loadRoom(id, { x: sp.x * TILE + 3, y: (sp.y + 1) * TILE - 20 });
    },
    arena(id) {
      const p = play();
      if (!p) return;
      p.modal = null;
      p.loadRoom(id, arenaEntry(id));
    },
    toss(kind, dx) {
      const p = play();
      if (!p) return;
      const pl = p.player;
      const x = pl.cx + dx;
      if (kind === 'shot') p.ents.push(new BossShot(x, pl.cy, -Math.sign(dx) * 2.5, 0, '#ff3d8b', 3));
      else if (kind === 'boulder')
        p.ents.push(new Bouncer(x, pl.cy - 4, -Math.sign(dx) * 2, 0, pl.y + pl.body.h, '#8a6a50', 8));
      else {
        const r = new FallingRock(pl.cx - 5 + dx, pl.y - 70);
        r.warn = 0;
        p.ents.push(r);
      }
    },
    hazards() {
      const out: Record<string, number> = { beam: 0, bouncer: 0, ice: 0, phantom: 0, moth: 0 };
      for (const e of play()?.ents ?? []) {
        if (e.dead) continue;
        if (e instanceof Beam) out.beam!++;
        else if (e instanceof Bouncer) out.bouncer!++;
        else if (e instanceof IcePatch) out.ice!++;
        else if (e instanceof Phantom) out.phantom!++;
        else if (e instanceof BossShot && e.homing > 0) out.moth!++;
      }
      return out;
    },
    give(...ab) {
      const p = play();
      if (!p) return;
      const list = ab.includes('all') ? [...ABILITIES] : (ab as Ability[]);
      for (const a of list) if (!p.save.abilities.includes(a)) p.save.abilities.push(a);
    },
    flag(k, v = 1) {
      const p = play();
      if (p) p.save.flags[k] = v;
    },
    rooms: () => allRooms().map((r) => r.id),
    state() {
      const p = play();
      if (!p)
        return { room: '', x: 0, y: 0, hp: 0, dead: false, scene: game.scene?.id ?? '', fading: game.fading };
      return {
        room: p.def.id,
        x: p.player.x,
        y: p.player.y,
        hp: p.hp,
        dead: p.deathT > 0,
        scene: 'Play',
        fading: game.fading,
      };
    },
    play,
    open(what) {
      const p = play();
      const [kind, arg] = what.split(':') as [string, string | undefined];
      if (kind === 'title') {
        void import('./ui/title').then((m) => game.setScene(new m.Title(game, arg !== 'press')));
      } else if (kind === 'ending') {
        const s = p?.save ?? newSave();
        s.ending = arg === 'true' ? 'true' : 'plain';
        void import('./ui/ending').then((m) => game.setScene(new m.Ending(game, s, -1)));
      } else if (kind === 'achievements') {
        void import('./ui/achievements').then((m) => game.setScene(new m.AchievementsScene(game)));
      } else if (kind === 'rush') {
        void import('./ui/bossrush').then((m) => game.setScene(new m.RushSetup(game)));
      } else if (kind === 'fight') {
        // сразу в бой: fight:bronze,hard,5,blade+quick
        const [foe = 'all', diff = 'normal', hp = '7', am = ''] = (arg ?? '').split(',');
        void import('./ui/bossrush').then((m) =>
          m.startBossRush(game, {
            foe,
            diff: diff as Difficulty,
            hp: Number(hp),
            amulets: am ? am.split('+') : [],
          }),
        );
      } else if (kind === 'skins') {
        void import('./ui/skins').then((m) => game.setScene(new m.SkinsScene(game)));
      } else if (kind === 'tape') {
        void import('./ui/tape').then((m) => game.setScene(new m.TapeScene(game)));
      } else if (!p) return;
      else if (kind === 'shop')
        void import('./ui/shop').then((m) => (p.modal = new m.ShopModal(arg ?? 'city')));
      else if (kind === 'fresco')
        void import('./game/entities/npcs').then((m) =>
          import('./game/lore').then((l) => (p.modal = new m.FrescoModal(arg!, l.FRESCOES[arg!]!, true))),
        );
      else if (kind === 'npc')
        void import('./game/entities/npcs').then((m) => new m.Npc(p, 0, 0, arg!).talk(p));
      else if (kind === 'talk')
        // конкретный разговор, каким бы ни было его условие (предпросмотр из редактора сюжета): ничего не отмечает и не дарит
        void Promise.all([
          import('./game/entities/npcs'),
          import('./ui/dialog'),
          import('./story/catalog'),
        ]).then(async ([n, d, c]) => {
          await n.registerCast();
          const t = c.talkEntries().find((e) => e.id === arg);
          if (t) p.modal = new d.DialogModal(t.def.lines.map(([who, text]) => ({ who, text })));
        });
      else if (kind === 'travel')
        void import('./ui/travel').then((m) => (p.modal = new m.TravelView(p, () => (p.modal = null))));
      else if (kind === 'pause') p.openPause();
      else if (kind === 'map') p.openMap();
      else if (kind === 'photo')
        void import('./ui/photo').then((m) => {
          const ph = new m.PhotoMode(p);
          ph.filter = Number(arg ?? 0);
          ph.t = 200;
          p.modal = ph;
        });
    },
    ghostDemo() {
      const p = play();
      if (!p) return;
      void import('./game/ghost').then((m) => {
        const g = new m.GhostTrail();
        const pl = p.player;
        const t0 = p.save.time;
        for (let t = t0; t < t0 + 3000; t++)
          g.record(t, p.def.id, pl.x - 50 + ((t - t0) % 600) * 0.3, pl.y + pl.body.h, 'hero_run', 1);
        p.ghost = g;
        p.game.settings.ghost = true;
      });
    },
    newGame(slot = 0) {
      game.setScene(new Play(game, newSave(), slot));
    },
    fuzz(id, frames, seed) {
      let p = play();
      if (!p) {
        api.newGame(0);
        p = play()!;
      }
      p.slot = -1;
      api.give('all');
      api.tp(id);
      let r = seed >>> 0 || 1;
      const rnd = (): number => {
        r ^= r << 13;
        r ^= r >>> 17;
        r ^= r << 5;
        return (r >>> 0) / 4294967296;
      };
      const masks: number[] = [];
      let m = 0;
      for (let i = 0; i < frames; i++) {
        if (i % 8 === 0) {
          m = 0;
          // влево/вправо, прыжки, удары, рывки, свет, иногда вверх/вниз; без паузы и карты
          if (rnd() < 0.45) m |= 1 << 0;
          else if (rnd() < 0.8) m |= 1 << 1;
          if (rnd() < 0.15) m |= 1 << 2;
          if (rnd() < 0.15) m |= 1 << 3;
          if (rnd() < 0.5) m |= 1 << 4;
          if (rnd() < 0.4) m |= 1 << 5;
          if (rnd() < 0.15) m |= 1 << 6;
          if (rnd() < 0.1) m |= 1 << 7;
          if (rnd() < 0.05) m |= 1 << 8;
          if (rnd() < 0.2) m |= 1 << 11;
        }
        masks.push(i % 8 === 7 ? m & ~(1 << 4) : m);
      }
      const inp = game.input;
      inp.playback = masks;
      inp.playIndex = 0;
      let error = '';
      let nan = false;
      let n = 0;
      try {
        for (; n < frames; n++) {
          game.update();
          if (n % 20 === 0) game.render(1);
          const cur = play();
          if (cur) {
            if (cur.modal && n % 30 === 0) cur.modal = null;
            const pl = cur.player;
            if (!Number.isFinite(pl.x) || !Number.isFinite(pl.y)) nan = true;
          }
        }
      } catch (e) {
        error =
          e instanceof Error
            ? `${e.message}
${e.stack ?? ''}`
            : String(e);
      }
      inp.playback = null;
      const cur = play();
      return { ok: !error && !nan, error, room: cur?.def.id ?? '', nan, frames: n };
    },
    bot(kind, maxFrames) {
      const sc = SCENARIOS[kind] ?? bossScenario(kind);
      const p = sc.setup(game);
      const ctl = sc.ctl();
      const masks: number[] = [];
      const trace: string[] = [];
      const inp = game.input;
      let error = '';
      try {
        for (let i = 0; i < maxFrames; i++) {
          const cur = play() ?? p;
          if (i % 60 === 0) {
            const b = cur.bossActive as unknown as {
              hp: number;
              state: number;
              cx: number;
              cy: number;
            } | null;
            trace.push(
              `${i / 60}s ${cur.def.id} hp${cur.hp} x${Math.round(cur.player.cx)} boss${b ? b.hp + '/st' + b.state + ' d' + Math.round(b.cx - cur.player.cx) + ',' + Math.round(b.cy - cur.player.cy) : '-'}`,
            );
          }
          const m = ctl.step(cur);
          masks.push(m);
          inp.playback = [m];
          inp.playIndex = 0;
          game.update();
          if (i % 20 === 0) game.render(1);
          if (sc.done(cur)) break;
          // в прогоне баланса считаем только первую попытку
          if (kind.startsWith('boss:') && cur.deathT > 0) break;
        }
      } catch (e) {
        error = String(e);
      }
      inp.playback = null;
      const cur = play() ?? p;
      return {
        frames: masks.length,
        hash: stateHash(cur),
        room: cur.def.id,
        done: sc.done(cur),
        hp: cur.hp,
        masks,
        error,
        trace,
      };
    },
    replay(kind, masks) {
      const sc = SCENARIOS[kind] ?? bossScenario(kind);
      const p = sc.setup(game);
      const inp = game.input;
      let error = '';
      let i = 0;
      try {
        for (; i < masks.length; i++) {
          inp.playback = [masks[i]!];
          inp.playIndex = 0;
          game.update();
          if (i % 20 === 0) game.render(1);
        }
      } catch (e) {
        error = String(e);
      }
      inp.playback = null;
      const cur = play() ?? p;
      return {
        frames: i,
        hash: stateHash(cur),
        room: cur.def.id,
        done: sc.done(cur),
        hp: cur.hp,
        masks: [],
        error,
      };
    },
    autoplay(seed) {
      const inp = game.input;
      if (seed === null) {
        inp.playback = null;
        return;
      }
      let r = seed >>> 0 || 1;
      const masks = new Uint16Array(60 * 600);
      let m = 0;
      for (let i = 0; i < masks.length; i++) {
        if (i % 10 === 0) {
          r = (r * 1664525 + 1013904223) >>> 0;
          m = r & 0x1f3;
          // чаще бежать в одну сторону, чтобы двигалась камера
          if ((r >>> 20) % 3 === 0) m = (m & ~3) | 2;
        }
        masks[i] = m;
      }
      inp.playback = masks;
      inp.playIndex = 0;
    },
    perf(n) {
      const l = (window as unknown as { __loop: Loop }).__loop;
      const p = play();
      return { ...workStats(l, n), ents: p?.ents.length ?? 0, parts: p?.parts.count ?? 0 };
    },
    renderStats() {
      return capturePerformance(game);
    },
    audio() {
      return sound instanceof WebAudioSound
        ? audioLevel(sound)
        : { rms: 0, peak: 0, state: 'none', notes: 0 };
    },
    music(id) {
      sound.intensity(id ? 1 : 0);
      sound.music(id, true);
    },
    async renderMusic(id, sec, solo, wav) {
      const b = await renderSong(id, sec, solo);
      if (!b) return { rms: 0, peak: 0 };
      const L = b.getChannelData(0);
      const R = b.getChannelData(1);
      let s2 = 0;
      let pk = 0;
      for (let i = 0; i < L.length; i++) {
        s2 += L[i]! * L[i]! + R[i]! * R[i]!;
        pk = Math.max(pk, Math.abs(L[i]!), Math.abs(R[i]!));
      }
      const res: { rms: number; peak: number; wav?: string } = {
        rms: Math.sqrt(s2 / (2 * L.length)),
        peak: pk,
      };
      if (wav) {
        const n = L.length;
        const buf = new DataView(new ArrayBuffer(44 + n * 4));
        const str = (o: number, t: string): void =>
          [...t].forEach((ch, i) => buf.setUint8(o + i, ch.charCodeAt(0)));
        str(0, 'RIFF');
        buf.setUint32(4, 36 + n * 4, true);
        str(8, 'WAVEfmt ');
        buf.setUint32(16, 16, true);
        buf.setUint16(20, 1, true);
        buf.setUint16(22, 2, true);
        buf.setUint32(24, b.sampleRate, true);
        buf.setUint32(28, b.sampleRate * 4, true);
        buf.setUint16(32, 4, true);
        buf.setUint16(34, 16, true);
        str(36, 'data');
        buf.setUint32(40, n * 4, true);
        // как в игре: мягкий лимитер вместо компрессора
        const lim = (v: number): number => Math.round(Math.tanh(v * 3) * 31000);
        for (let i = 0; i < n; i++) {
          buf.setInt16(44 + i * 4, lim(L[i]!), true);
          buf.setInt16(46 + i * 4, lim(R[i]!), true);
        }
        const bytes = new Uint8Array(buf.buffer);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000)
          bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        res.wav = btoa(bin);
      }
      return res;
    },
    async story(slot = 0) {
      const out: StoryStep[] = [];
      const s = botSave();
      game.setScene(new Play(game, s, slot));
      const inp = game.input;
      const yieldNow = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
      // настоящий цикл на время прохода стоит: иначе в паузах он делает шаги без ввода бота
      const loop = (window as unknown as { __loop?: Loop }).__loop;
      loop?.stop();
      let p: Play;
      /** Один тик с маской; окна (способность, диалог) закрываем подтверждением. */
      const tick = (mask: number, i: number): void => {
        const cur = play();
        if (cur?.modal) mask = i % 2 === 0 ? BIT.confirm : 0;
        inp.playback = [mask];
        inp.playIndex = 0;
        game.update();
        if (i % 30 === 0) game.render(1);
      };
      let frame = 0;
      for (const [ci, ch] of STORY.entries()) {
        p = play()!;
        // сердца, которые к этому стражу лежат в пройденных зонах (игрок, который заглядывает в закоулки)
        s.maxHp = 5 + [1, 1, 3, 4, 5, 6, 8, 8][ci]!;
        s.lightMax = 3 + Math.floor(ci / 2);
        if (ch.shrine && ch.ability) {
          const def = getRoom(ch.shrine)!;
          const sh = parseRoom(def).ents.find((e) => e.type === 'shrine')!;
          api.tp(ch.shrine, sh.x + 1, sh.y);
          const t0 = frame;
          while (!p.has(ch.ability) && frame - t0 < 600) {
            tick(BIT.left, frame++);
            if (frame % 200 === 0) await yieldNow();
          }
          for (let i = 0; i < 90; i++) tick(0, frame++); // закрыть карточку способности
          await yieldNow();
          for (let i = 0; i < 30; i++) tick(0, frame++);
          out.push({
            step: `святилище ${ch.shrine}: ${ch.ability}`,
            ok: p.has(ch.ability),
            attempts: 1,
            seconds: Math.round((frame - t0) / 60),
            hpLeft: p.hp,
            note: '',
          });
        }
        if (ch.boss) {
          const def = getRoom(ch.boss)!;
          const flag = 'boss:' + def.boss;
          const t0 = frame;
          let attempts = 0;
          let hpLeft = 0;
          // бот слабее человека и зависит от случая: даём запас попыток, а не подкручиваем стражей
          while (!s.flags[flag] && attempts < 10) {
            attempts++;
            p = play()!;
            p.modal = null;
            p.loadRoom(ch.boss, arenaEntry(ch.boss));
            p.hp = s.maxHp;
            p.light = s.lightMax;
            const bot = new BossBot();
            const a0 = frame;
            while (!s.flags[flag] && frame - a0 < 60 * 150) {
              const cur = play();
              if (!cur || cur.deathT > 0) break;
              tick(bot.step(cur), frame++);
              if (frame % 300 === 0) await yieldNow();
            }
            hpLeft = play()?.hp ?? 0;
            // дождаться возрождения, если пали
            for (let i = 0; i < 240 && (play()?.deathT ?? 0) > 0; i++) tick(0, frame++);
            await yieldNow();
          }
          out.push({
            step: `страж ${ch.boss}`,
            ok: !!s.flags[flag],
            attempts,
            seconds: Math.round((frame - t0) / 60),
            hpLeft,
            note: `сердец ${s.maxHp}`,
          });
        }
      }
      // финал: титры
      const t0 = frame;
      for (let i = 0; i < 900 && game.scene?.id !== 'Ending'; i++) {
        tick(0, frame++);
        if (i % 30 === 0) await yieldNow();
      }
      out.push({
        step: 'титры',
        ok: game.scene?.id === 'Ending',
        attempts: 1,
        seconds: Math.round((frame - t0) / 60),
        hpLeft: 0,
        note: s.ending ?? '',
      });
      inp.playback = null;
      loop?.start();
      return out;
    },
    checkUpdate: () => checkUpdate(5000),
    updateReady,
    drive(steps) {
      const out: DriveFrame[] = [];
      const inp = game.input;
      for (const [keys, n] of steps) {
        let mask = 0;
        for (const k of keys.split('+')) if (k) mask |= BIT[k as Action];
        for (let i = 0; i < n; i++) {
          inp.playback = [mask];
          inp.playIndex = 0;
          game.update();
          const p = play();
          if (!p) continue;
          const pl = p.player;
          out.push({
            room: p.def.id,
            x: pl.x,
            y: pl.y,
            vx: pl.body.vx,
            vy: pl.body.vy,
            state: pl.state,
            hp: p.hp,
            wall: pl.wallDir,
            water: pl.inWater,
            lit: p.lighting,
            light: p.light,
            ents: p.ents.length,
            modal: p.modal ? (p.modal.constructor as { name: string }).name || 'modal' : '',
          });
        }
      }
      inp.playback = null;
      return out;
    },
    skip(frames) {
      for (let i = 0; i < frames; i++) game.scene?.update();
    },
  };
  (window as unknown as { __dev: DevApi }).__dev = api;
  (window as unknown as { __BossBot: typeof BossBot }).__BossBot = BossBot;
  installPerfPanel(() => api.renderStats());
  return api;
}

/** Применить параметры адресной строки: ?room=id&tx=&ty=&ab=dash,wall|all&diff=easy|normal|hard|hardcore */
export function applyQuery(api: DevApi): void {
  const q = new URLSearchParams(location.search);
  const diff = q.get('diff');
  const sv = (api.play() as { save: SaveData } | null)?.save;
  if (sv && (diff === 'easy' || diff === 'normal' || diff === 'hard' || diff === 'hardcore'))
    sv.difficulty = diff;
  if (import.meta.env.DEV && sv && q.get('pack') === 'draft') {
    for (const flag of q.get('flags')?.split(',') ?? []) {
      if (/^[a-zA-Z0-9:_-]{1,100}$/.test(flag) && !Object.hasOwn(Object.prototype, flag)) sv.flags[flag] = 1;
    }
  }
  const ab = q.get('ab');
  if (ab) api.give(...ab.split(','));
  // ?skin=hoodie — облик без проверки, открыт ли он (для снимков и тестов)
  const skin = q.get('skin');
  if (skin) setHeroSkin(skin as SkinId);
  const room = q.get('room');
  if (room) {
    const tx = q.get('tx');
    const ty = q.get('ty');
    api.tp(room, tx ? Number(tx) : undefined, ty ? Number(ty) : undefined);
  }
  // ?open=talk:r1 — сразу показать разговор, фреску, концовку (предпросмотр из редактора сюжета)
  const open = q.get('open');
  if (open) setTimeout(() => api.open(open), 700);
}
