import {CAMP_LEDGE_PASSAGE_KEY,isAuthoredPamirCamp} from '../world/pamir-camp-route';
/** Процент прохождения: способности, стражи, улучшения, фрески, комнаты, амулеты, тайники, поручения. */
import { SHARIF } from '../world/rooms/sharif';
import { expedition } from '../world/expedition-mode';
import { isClassic95 } from '../world/classic-profile';
import { retiredRoom } from './classic-checkpoint';
import { allRooms, getRoom, worldRevision } from '../world/world';
import { parseRoom } from '../world/room';
import { amuletCatalog, ownedAmuletCount } from './amulets';
import { FRESCO_IDS } from './lore';
import { questsDone } from './quests';
import type { SaveData } from './save';

let revision = -1;
let upgradesTotal = -1;
let counted: Set<string> | null = null;
function countsInThisWorld(key: string): boolean {
  if (!isClassic95()) return true;
  const id = /^(?:secret|heart|vessel):([^:]+):/.exec(key)?.[1];
  return !id || !retiredRoom(id, { classic95: isClassic95(), lookup: getRoom }) || !!getRoom(id);
}

let secretsTotal = -1;
const activeSecrets = new Set<string>();

function refreshTotals(): void {
  if (revision === worldRevision) return;
  revision = worldRevision;
  counted = null;
  upgradesTotal = secretsTotal = -1;
  activeSecrets.clear();
}

function countUpgrades(): number {
  refreshTotals();
  if (upgradesTotal >= 0) return upgradesTotal;
  let n = 0;
  for (const r of allRooms()) for (const e of parseRoom(r).ents) if (e.type === 'heart' || e.type === 'vessel') n++;
  upgradesTotal = n;
  return n;
}

/** Тайники: найдено и всего. */
export function secretsFound(s: SaveData): [number, number] {
  refreshTotals();
  if (secretsTotal < 0) {
    secretsTotal = 0;
    for (const r of allRooms()) {
      // A hidden route, not a local SecretZone: no marker or light can give it away.
      if(expedition&&isAuthoredPamirCamp(r))activeSecrets.add(CAMP_LEDGE_PASSAGE_KEY);
      for (const e of parseRoom(r).ents) {
        if (e.type !== 'secret') continue;
        secretsTotal++;
        if (expedition) activeSecrets.add(typeof e.key === 'string' && e.key ? e.key : `secret:${r.id}:${e.x},${e.y}`);
      }
    }
  }
  if (expedition) {
    let found = 0;
    for (const key of activeSecrets) if (s.collected.includes(key)) found++;
    return [found, activeSecrets.size];
  }
  return [Math.min(secretsTotal, s.collected.filter((k) => k.startsWith('secret:') && countsInThisWorld(k)).length), secretsTotal];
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
function countedRooms(): Set<string> {
  refreshTotals();
  return (counted ??= new Set(allRooms().filter((r) => !HIDDEN_ZONES.includes(r.zone) && !SHARIF.some(pilot => pilot.id === r.id)).map((r) => r.id)));
}
/** Сколько комнат в счёте и сколько из них герой видел. */
export function roomsSeen(s: SaveData): [number, number] {
  const all = countedRooms();
  return [s.visited.filter((id) => all.has(id)).length, all.size];
}

export function completion(s: SaveData,extraAmulets=false): number {
  const ups = s.collected.filter((k) => (k.startsWith('heart:') || k.startsWith('vessel:')) && countsInThisWorld(k)).length;
  const [seen, rooms] = roomsSeen(s);
  const parts: [number, number, number][] = [
    [s.abilities.length, ABILITY_COUNT, 20],
    [BOSS_IDS.filter((b) => s.flags['boss:' + b]).length, BOSS_IDS.length, 22],
    [ups, Math.max(1, countUpgrades()), 18],
    [s.frescoes.length, FRESCO_IDS.length, 15],
    [seen, rooms, 8],
    [ownedAmuletCount(s,extraAmulets), amuletCatalog(extraAmulets).length, 7],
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
