/** Процент прохождения: способности, стражи, улучшения, фрески, комнаты, амулеты. */
import { allRooms } from '../world/world';
import { parseRoom } from '../world/room';
import { AMULETS } from './amulets';
import { FRESCO_IDS } from './lore';
import type { SaveData } from './save';

let upgradesTotal = -1;
function countUpgrades(): number {
  if (upgradesTotal >= 0) return upgradesTotal;
  let n = 0;
  for (const r of allRooms()) for (const e of parseRoom(r).ents) if (e.type === 'heart' || e.type === 'vessel') n++;
  upgradesTotal = n;
  return n;
}

export const BOSS_IDS = ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow'] as const;
export const ABILITY_COUNT = 7;

export function completion(s: SaveData): number {
  const ups = s.collected.filter((k) => k.startsWith('heart:') || k.startsWith('vessel:')).length;
  const rooms = allRooms().length;
  const parts: [number, number, number][] = [
    [s.abilities.length, ABILITY_COUNT, 20],
    [BOSS_IDS.filter((b) => s.flags['boss:' + b]).length, BOSS_IDS.length, 25],
    [ups, Math.max(1, countUpgrades()), 20],
    [s.frescoes.length, FRESCO_IDS.length, 15],
    [Math.min(s.visited.length, rooms), rooms, 10],
    [s.amulets.length, AMULETS.length, 10],
  ];
  let v = 0;
  for (const [a, b, w] of parts) v += (Math.min(a, b) / b) * w;
  return Math.round(v);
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
