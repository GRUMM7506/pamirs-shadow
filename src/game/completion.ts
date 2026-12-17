/** Процент прохождения: способности, стражи, улучшения, фрески, комнаты, амулеты, тайники, поручения. */
import { allRooms, getRoom } from '../world/world';
import { parseRoom } from '../world/room';
import { AMULETS } from './amulets';
import { FRESCO_IDS } from './lore';
import { questsDone } from './quests';
import type { SaveData } from './save';
import { retiredRoom } from './classic-checkpoint';

let upgradesTotal = -1;
function countUpgrades(): number {
  if (upgradesTotal >= 0) return upgradesTotal;
  let n = 0;
  for (const r of allRooms()) for (const e of parseRoom(r).ents) if (e.type === 'heart' || e.type === 'vessel') n++;
  upgradesTotal = n;
  return n;
}

// Coordinates and raw inventory are preserved; only the classic statistic excludes retired room items.
function classicItem(k: string): boolean {
  const room = /^(?:secret|heart|vessel):([^:]+):/.exec(k)?.[1];
  return !room || !retiredRoom(room) || !!getRoom(room);
}

let secretsTotal = -1;
/** Тайники: найдено и всего. */
export function secretsFound(s: SaveData): [number, number] {
  if (secretsTotal < 0) {
    secretsTotal = 0;
    for (const r of allRooms()) for (const e of parseRoom(r).ents) if (e.type === 'secret') secretsTotal++;
  }
  return [Math.min(secretsTotal, s.collected.filter((k) => k.startsWith('secret:') && classicItem(k)).length), secretsTotal];
}

export const BOSS_IDS = ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow'] as const;
/** Стражи вне песни: для концовки не нужны, в проценты не входят. */
export const OPTIONAL_BOSSES = ['boar', 'albasty', 'khurshed'] as const;
/** Тот, о ком не говорят: в журнале появляется только после победы. */
export const HIDDEN_BOSSES = ['tigran'] as const;
/** И место, где он стоит: в проценты и в «все комнаты» оно не входит. */
export const HIDDEN_ZONES: readonly string[] = ['under'];
export const ABILITY_COUNT = 7;

/** Комнаты, которые идут в счёт: то, чего нет на карте, не считается. */
let counted: Set<string> | null = null;
function countedRooms(): Set<string> {
  return (counted ??= new Set(allRooms().filter((r) => !HIDDEN_ZONES.includes(r.zone)).map((r) => r.id)));
}
/** Сколько комнат в счёте и сколько из них герой видел. */
export function roomsSeen(s: SaveData): [number, number] {
  const all = countedRooms();
  return [s.visited.filter((id) => all.has(id)).length, all.size];
}

export function completion(s: SaveData): number {
  const ups = s.collected.filter((k) => (k.startsWith('heart:') || k.startsWith('vessel:')) && classicItem(k)).length;
  const [seen, rooms] = roomsSeen(s);
  const parts: [number, number, number][] = [
    [s.abilities.length, ABILITY_COUNT, 20],
    [BOSS_IDS.filter((b) => s.flags['boss:' + b]).length, BOSS_IDS.length, 22],
    [ups, Math.max(1, countUpgrades()), 18],
    [s.frescoes.length, FRESCO_IDS.length, 15],
    [seen, rooms, 8],
    [s.amulets.length, AMULETS.length, 7],
    [secretsFound(s)[0], Math.max(1, secretsFound(s)[1]), 5],
    [questsDone(s)[0], questsDone(s)[1], 5],
  ];
  // До 100% нельзя округлять: последнее поручение или комната могут весить меньше половины процента.
  if (parts.every(([done, total]) => done >= total)) return 100;
  let v = 0;
  for (const [a, b, w] of parts) v += (Math.min(a, b) / b) * w;
  return Math.min(99, Math.round(v));
}

export function formatTime(frames: number): string {
  const sec = Math.floor(frames / 60);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

/**
 * «Полное небо»: открыты все достижения, кроме него самого и тех, что лежат за скрытыми стражами, —
 * иначе награда за «всё» указывала бы на то, о чём игра молчит.
 */
export function fullSky(all: readonly string[], have: ReadonlySet<string>): boolean {
  return all.every((id) => id === 'allstars' || (HIDDEN_BOSSES as readonly string[]).includes(id) || have.has(id));
}
