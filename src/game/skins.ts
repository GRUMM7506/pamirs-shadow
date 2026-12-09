/**
 * Облики героя: открываются достижениями и общие для всех слотов (как и сами достижения).
 * Только чёрное худи меняет игру: вместо рывка — перенос, чуть дальше обычного рывка.
 */
import { heroSkin, setHeroSkin, type SkinId } from '../gfx/hero';
import { storage, STORE } from './save';

export interface SkinDef {
  id: SkinId;
  name: string;
  desc: string;
  /** Как получить (видно, пока облик закрыт). */
  how: string;
  /** Достижение, которое открывает облик. */
  ach: string | null;
  /** Пока закрыт — в списке «???» без подсказки. */
  hidden?: boolean;
  /** Пока закрыт — в списке его нет вовсе. */
  secret?: boolean;
}

export const SKINS: SkinDef[] = [
  { id: 'courier', name: 'Курьер', desc: 'Куртка, кепка и короб. Как в первый рабочий день.', how: '', ach: null },
  { id: 'postman', name: 'Почтальон', desc: 'Форма с кантом и сумка, из которой торчит письмо.', how: 'Разнеси все письма из сумки Рафика.', ach: 'postman' },
  { id: 'lamb', name: 'Чабан', desc: 'Чапан, тюбетейка и барашек за спиной. Барашек не против.', how: '', ach: 'khurshed', hidden: true },
  { id: 'gold', name: 'Золотой', desc: 'Весь из золота. Даже шнурки.', how: 'Пройди игру на 100%.', ach: 'hundred' },
  { id: 'hoodie', name: 'Чёрное худи', desc: 'Капюшон, тишина и шаг сквозь пустоту: вместо рывка — перенос, и чуть дальше.', how: '', ach: 'tigran', secret: true },
];

function achSet(): Set<string> {
  try {
    return new Set(JSON.parse(storage()?.getItem(STORE.ach) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

export function skinOwned(id: SkinId, have: Set<string> = achSet()): boolean {
  const d = SKINS.find((s) => s.id === id);
  return !!d && (d.ach === null || have.has(d.ach));
}

/** Облики, которые видно в списке: тайные появляются только открытыми. */
export function skinsShown(): SkinDef[] {
  const have = achSet();
  return SKINS.filter((s) => !s.secret || skinOwned(s.id, have));
}

/** Облик, открытый этим достижением. */
export function skinOfAchievement(ach: string): SkinDef | undefined {
  return SKINS.find((s) => s.ach === ach);
}

/** Выбранный облик (если его уже нет в открытых — обычный). */
export function loadSkin(): SkinId {
  const id = (storage()?.getItem(STORE.skin) ?? 'courier') as SkinId;
  return SKINS.some((s) => s.id === id) && skinOwned(id) ? id : 'courier';
}

export function chooseSkin(id: SkinId): void {
  if (!skinOwned(id)) return;
  try {
    storage()?.setItem(STORE.skin, id);
  } catch {
    /* ignore */
  }
  setHeroSkin(id);
}

/** Сейчас надето худи: рывок заменён переносом. */
export function blinkOn(): boolean {
  return heroSkin() === 'hoodie';
}
