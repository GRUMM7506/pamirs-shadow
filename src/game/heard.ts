/**
 * Что игрок уже слышал: записи для магнитофона. В списке — только услышанное, поэтому о том,
 * чего игрок ещё не нашёл, магнитофон молчит.
 */
import { TRACKS } from '../audio/music';
import { BOSS_NAMES } from '../story/bosses';
import { ZONES } from '../world/zones';
import { allRooms, getRoom } from '../world/world';
import { isBrightEnding } from './price-ending';
import { loadSlot, SLOTS, storage, STORE } from './save';

export interface Cassette {
  /** id трека, с которого начинается запись. */
  id: string;
  name: string;
  /** Откуда запись: дорога, бой… */
  sub: string;
}

/** Записи, которые есть у всех с самого начала. */
const ALWAYS: Cassette[] = [
  { id: 'title', name: 'Тень Памира', sub: 'заставка' },
  { id: 'chay', name: 'Самовар не остывает', sub: 'чайхана' },
];
const LATE: Cassette[] = [
  { id: 'ending', name: 'Дорога домой', sub: 'титры' },
  { id: 'ending_true', name: 'Рассвет', sub: 'титры' },
];
/** Бои, у которых трек задан в коде, а не в комнате: вторая половина боя. */
const CODE_FIGHTS: Record<string, string> = { boss11: 'tigran' };
/** Подпись такой записи в списке. */
const SECOND_HALF = 'бой, вторая половина';

function stored(): Set<string> {
  try {
    return new Set(JSON.parse(storage()?.getItem(STORE.heard) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Запомнить, что запись прозвучала. */
export function markHeard(id: string): void {
  if (id === 'title' || !TRACKS[id]) return;
  const set = stored();
  if (set.has(id)) return;
  set.add(id);
  try {
    storage()?.setItem(STORE.heard, JSON.stringify([...set]));
  } catch {
    /* ignore */
  }
}

/** Услышанное: записанное плюс то, что ясно из сохранений и достижений (игра началась до магнитофона). */
export function heardSet(): Set<string> {
  const set = stored();
  let ach: string[] = [];
  try {
    ach = JSON.parse(storage()?.getItem(STORE.ach) ?? '[]') as string[];
  } catch {
    /* нет достижений */
  }
  for (const r of allRooms()) if (r.boss && r.music && ach.includes(r.boss)) set.add(r.music);
  for (const [track, boss] of Object.entries(CODE_FIGHTS)) if (ach.includes(boss)) set.add(track);
  for (let i = 0; i < SLOTS; i++) {
    const s = loadSlot(i);
    if (!s) continue;
    for (const id of s.visited) {
      const def = getRoom(id);
      if (def) set.add(ZONES[def.zone].music);
    }
    if (s.ending) set.add(isBrightEnding(s) ? 'ending_true' : 'ending');
  }
  return set;
}

/** Кассеты магнитофона — в порядке путешествия. */
export function cassettes(heard: Set<string> = heardSet()): Cassette[] {
  const out = [...ALWAYS];
  for (const z of Object.values(ZONES)) if (heard.has(z.music) && !out.some((c) => c.id === z.music)) out.push({ id: z.music, name: z.name, sub: 'дорога' });
  const fights = new Map<string, string>();
  for (const r of allRooms()) if (r.boss && r.music) fights.set(r.music, r.boss);
  for (const [track, boss] of Object.entries(CODE_FIGHTS)) fights.set(track, boss);
  for (const [track, boss] of fights) if (heard.has(track) && TRACKS[track]) out.push({ id: track, name: BOSS_NAMES[boss] ?? boss, sub: CODE_FIGHTS[track] ? SECOND_HALF : 'бой' });
  for (const c of LATE) if (heard.has(c.id)) out.push(c);
  return out;
}
