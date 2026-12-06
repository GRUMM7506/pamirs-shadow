/** Dev-хуки: телепорт, способности, флаги, состояние. Используются e2e, скриншотами и бенчмарком. */
import { TILE } from './config';
import { T } from './engine/tilemap';
import type { Game } from './game/game';
import { Play } from './game/play';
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
  state(): { room: string; x: number; y: number; hp: number; dead: boolean; scene: string };
  play(): Play | null;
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
      if (!p) return { room: '', x: 0, y: 0, hp: 0, dead: false, scene: game.scene?.constructor.name ?? '' };
      return { room: p.def.id, x: p.player.x, y: p.player.y, hp: p.hp, dead: p.deathT > 0, scene: 'Play' };
    },
    play,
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
