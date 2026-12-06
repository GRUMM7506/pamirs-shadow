/** Dev-хуки: телепорт, способности, флаги, состояние. Используются e2e, скриншотами и бенчмарком. */
import { TILE } from './config';
import { T } from './engine/tilemap';
import type { Game } from './game/game';
import { Play } from './game/play';
import { newSave } from './game/save';
import { sound } from './audio/sound';
import { audioLevel, WebAudioSound } from './audio/engine';
import { ABILITIES, type Ability } from './game/player';
import { allRooms, getRoom } from './world/world';
import { parseRoom } from './world/room';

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

export interface DevApi {
  tp(id: string, tx?: number, ty?: number): void;
  give(...ab: string[]): void;
  flag(k: string, v?: number): void;
  rooms(): string[];
  state(): { room: string; x: number; y: number; hp: number; dead: boolean; scene: string; fading: boolean };
  play(): Play | null;
  /** Открыть сцену/окно для скриншотов и тестов. */
  open(what: string): void;
  newGame(slot?: number): void;
  /** Сдвинуть время сцены (кадры). */
  skip(frames: number): void;
  audio(): { rms: number; peak: number; state: string };
  /** Случайный ввод в комнате: кадры игровой логики без ожидания реального времени. */
  fuzz(id: string, frames: number, seed: number): { ok: boolean; error: string; room: string; nan: boolean; frames: number };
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
      if (!p) return { room: '', x: 0, y: 0, hp: 0, dead: false, scene: game.scene?.id ?? '', fading: game.fading };
      return { room: p.def.id, x: p.player.x, y: p.player.y, hp: p.hp, dead: p.deathT > 0, scene: 'Play', fading: game.fading };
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
      } else if (!p) return;
      else if (kind === 'shop') void import('./ui/shop').then((m) => (p.modal = new m.ShopModal()));
      else if (kind === 'fresco')
        void import('./game/entities/npcs').then((m) => import('./game/lore').then((l) => (p.modal = new m.FrescoModal(arg!, l.FRESCOES[arg!]!, true))));
      else if (kind === 'npc') void import('./game/entities/npcs').then((m) => new m.Npc(p, 0, 0, arg!).talk(p));
      else if (kind === 'pause') p.openPause();
      else if (kind === 'map') p.openMap();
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
        error = e instanceof Error ? `${e.message}
${e.stack ?? ''}` : String(e);
      }
      inp.playback = null;
      const cur = play();
      return { ok: !error && !nan, error, room: cur?.def.id ?? '', nan, frames: n };
    },
    audio() {
      return sound instanceof WebAudioSound ? audioLevel(sound) : { rms: 0, peak: 0, state: 'none' };
    },
    skip(frames) {
      for (let i = 0; i < frames; i++) game.scene?.update();
    },
  };
  (window as unknown as { __dev: DevApi }).__dev = api;
  return api;
}

/** Применить параметры адресной строки: ?room=id&tx=&ty=&ab=dash,wall|all */
export function applyQuery(api: DevApi): void {
  const q = new URLSearchParams(location.search);
  const ab = q.get('ab');
  if (ab) api.give(...ab.split(','));
  const room = q.get('room');
  if (room) {
    const tx = q.get('tx');
    const ty = q.get('ty');
    api.tp(room, tx ? Number(tx) : undefined, ty ? Number(ty) : undefined);
  }
}
