/** Амулеты: пассивные эффекты, ограниченные слоты, продаются торговцем. */
import type { Play } from './play';

export interface AmuletDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  slots: number;
  color: string;
}

export const AMULETS: AmuletDef[] = [
  { id: 'blade', name: 'Клинок Зарафшана', desc: 'Удар сильнее на 1.', cost: 120, slots: 2, color: '#ff7a5a' },
  { id: 'quick', name: 'Перо удода', desc: 'Бьёшь чаще.', cost: 90, slots: 1, color: '#ffd46b' },
  { id: 'long', name: 'Длинный рукав', desc: 'Удар достаёт дальше.', cost: 70, slots: 1, color: '#c8a0ff' },
  { id: 'moth', name: 'Мотылёк', desc: 'Удары дают больше света.', cost: 60, slots: 1, color: '#fff3c4' },
  { id: 'lens', name: 'Хрустальная линза', desc: 'Луч стоит дешевле.', cost: 80, slots: 1, color: '#9ae8ff' },
  { id: 'wick', name: 'Вечный фитиль', desc: 'Свет ярче и дольше.', cost: 100, slots: 2, color: '#ffb05a' },
  { id: 'shell', name: 'Раковина озера', desc: 'Иногда урон проходит мимо.', cost: 110, slots: 2, color: '#5ef0e0' },
  { id: 'magnet', name: 'Магнит курьера', desc: 'Монеты летят к тебе сами.', cost: 50, slots: 1, color: '#ff3d8b' },
  { id: 'anchor', name: 'Тяжёлые ботинки', desc: 'Ветер почти не сносит.', cost: 70, slots: 1, color: '#8aa0c8' },
  { id: 'pomegranate', name: 'Зерно граната', desc: '+1 сердце, пока надето.', cost: 150, slots: 2, color: '#ff2a4a' },
];

export function amuletOn(p: Play, id: string): boolean {
  return p.save.equipped.includes(id);
}

export function usedSlots(equipped: readonly string[]): number {
  let n = 0;
  for (const id of equipped) n += AMULETS.find((a) => a.id === id)?.slots ?? 0;
  return n;
}
