/**
 * Правила «боя со стражами»: с кем, на какой сложности, сколько сердец и какие амулеты.
 * Здесь только данные и проверки — без экрана (его рисует ui/bossrush).
 */
import { AMULETS, usedSlots } from './amulets';
import type { Difficulty } from './difficulty';
import { storage, STORE } from './save';

/** Противники: семь сюжетных стражей и те, кого ещё довелось одолеть. minX — левее героя не ставить (ворота, рычаги). */
export interface Foe {
  id: string;
  room: string;
  minX: number;
  /** Не входит в семёрку: в списке появляется, только когда побеждён в игре (по достижению). */
  extra?: boolean;
}
export const FOES: readonly Foe[] = [
  { id: 'serpent', room: 'c_boss', minX: 7 },
  { id: 'dev', room: 'v_bridge', minX: 3 },
  { id: 'nahang', room: 'l_deep', minX: 3 },
  { id: 'bronze', room: 'r_boss', minX: 3 },
  { id: 'dark', room: 'k_boss', minX: 3 },
  { id: 'leopard', room: 'p_peak', minX: 3 },
  { id: 'shadow', room: 'h_throne', minX: 3 },
  { id: 'boar', room: 't_den', minX: 10, extra: true },
  { id: 'albasty', room: 't_heart', minX: 3, extra: true },
  { id: 'khurshed', room: 'a_fold', minX: 10, extra: true },
  { id: 'tigran', room: 'x_stage', minX: 3, extra: true },
];
export const SEVEN = FOES.filter((f) => !f.extra);
export const RUSH_ARENAS = SEVEN.map((f) => f.room);

/** Правила боя: с кем, на какой сложности, сколько сердец и какие амулеты надеты. */
export interface RushConfig {
  /** 'all' — семеро подряд, иначе id стража. */
  foe: string;
  diff: Difficulty;
  hp: number;
  amulets: string[];
}
/** Надеть можно что угодно и сколько угодно. В зачёт — не больше ячеек, чем бывает в самой игре (3 и четыре шнурка). */
export const RUSH_FAIR_SLOTS = 7;
export const RUSH_HP = [3, 12] as const;
/** Амулеты, от которых на арене есть толк (монет и тайников там нет). */
export const RUSH_AMULETS = AMULETS.filter((a) => !['magnet', 'purse', 'sense'].includes(a.id));
export const RUSH_DIFFS: Difficulty[] = ['easy', 'normal', 'hard'];
export const defaultRush = (): RushConfig => ({ foe: 'all', diff: 'normal', hp: 7, amulets: ['blade', 'quick'] });

/** Противники, доступные игроку сейчас. */
export function foesOpen(): Foe[] {
  let have = new Set<string>();
  try {
    have = new Set(JSON.parse(storage()?.getItem(STORE.ach) ?? '[]') as string[]);
  } catch {
    /* нет достижений — только семеро */
  }
  return FOES.filter((f) => !f.extra || have.has(f.id));
}

/** Привести правила к допустимым (сохранённые могли устареть или быть испорчены). */
export function cleanRush(c: Partial<RushConfig> | null): RushConfig {
  const d = defaultRush();
  if (!c) return d;
  const foe = c.foe === 'all' || foesOpen().some((f) => f.id === c.foe) ? c.foe! : d.foe;
  const diff = RUSH_DIFFS.includes(c.diff as Difficulty) ? c.diff! : d.diff;
  const hp = Math.max(RUSH_HP[0], Math.min(RUSH_HP[1], Math.round(Number(c.hp) || d.hp)));
  const amulets: string[] = [];
  for (const id of Array.isArray(c.amulets) ? c.amulets : d.amulets)
    if (RUSH_AMULETS.some((a) => a.id === id) && !amulets.includes(id)) amulets.push(id);
  return { foe, diff, hp, amulets };
}
export function loadRush(): RushConfig {
  try {
    return cleanRush(JSON.parse(storage()?.getItem(STORE.rushCfg) ?? 'null') as Partial<RushConfig> | null);
  } catch {
    return defaultRush();
  }
}
export function saveRush(c: RushConfig): void {
  try {
    storage()?.setItem(STORE.rushCfg, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}

/** Зачёт (рекорд и «Семь печатей»): все семеро, не легче нормальной сложности, не больше семи сердец и семи ячеек. */
export function rushOfficial(c: RushConfig): boolean {
  return c.foe === 'all' && c.diff !== 'easy' && c.hp <= 7 && usedSlots(c.amulets) <= RUSH_FAIR_SLOTS;
}

