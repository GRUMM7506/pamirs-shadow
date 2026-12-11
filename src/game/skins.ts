/**
 * Облики героя: открываются достижениями и общие для всех слотов (как и сами достижения).
 * У каждого, кроме рабочей куртки, своя плюшка: бег, прыжок, монеты, лишний прыжок в воздухе или перенос вместо рывка.
 */
import { heroSkin, setHeroSkin, type SkinId } from '../gfx/hero';
import { storage, STORE } from './save';

export interface SkinDef {
  id: SkinId;
  name: string;
  desc: string;
  /** Плюшка одной строкой: что облик меняет в игре. */
  perk?: string;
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
  { id: 'postman', name: 'Почтальон', desc: 'Форма с кантом и сумка, из которой торчит письмо.', perk: 'Бег ×1,5', how: 'Разнеси все письма из сумки Рафика.', ach: 'postman' },
  { id: 'lamb', name: 'Чабан', desc: 'Чапан, тюбетейка и барашек за спиной. Барашек не против.', perk: 'Прыжок ×1,5', how: '', ach: 'khurshed', hidden: true },
  { id: 'gold', name: 'Золотой', desc: 'Весь из золота. Даже шнурки.', perk: 'Монеты ×2', how: 'Пройди игру на 100%.', ach: 'hundred' },
  { id: 'star', name: 'Звёздный', desc: 'Чароғ горит всегда. +1 свет за 5 с. Двойной прыжок; с умением — тройной.', perk: 'Бег и высота прыжка ×1,2', how: '', ach: 'allstars', secret: true },
  { id: 'hoodie', name: 'Чёрное худи', desc: 'Капюшон, тишина и шаг сквозь пустоту. Чуть дальше обычного рывка.', perk: 'Перенос вместо рывка', how: '', ach: 'tigran', secret: true },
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

/** Плюшки обликов в числах. */
export const SKIN_PERK = {
  /** Почтальон: во столько раз быстрее бег. */
  speed: 1.5,
  /** Чабан: во столько раз выше прыжок. */
  jump: 1.5,
  /** Золотой: во столько раз больше монет выпадает. */
  coins: 2,
} as const;

/** Плюшки, которые даёт не амулет, а облик: id для Player.perk → облик. */
const PERK_SKIN: Record<string, SkinId> = { blink: 'hoodie', swift: 'postman', leap: 'lamb', starjump: 'star' };

/** Плюшка облика сейчас в деле? null — такой плюшки у обликов нет (спрашивай амулеты). */
export function skinPerk(id: string): boolean | null {
  const skin = PERK_SKIN[id];
  return skin ? heroSkin() === skin : null;
}

/** Сейчас надето худи: рывок заменён переносом. */
export function blinkOn(): boolean {
  return heroSkin() === 'hoodie';
}

/** Множитель выпадающих монет: золотому везёт вдвое. */
export function coinLuck(): number {
  return heroSkin() === 'gold' ? SKIN_PERK.coins : 1;
}
