/** Сложность: выбирается при новой игре и живёт в сохранении. */
import { storage, STORE, storeSet, type SaveData } from './save';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'hardcore';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'hardcore'];

export interface Rules {
  id: Difficulty;
  name: string;
  /** Две-три короткие строки для экрана выбора. */
  desc: string[];
  color: string;
  /** Множитель здоровья стражей. */
  bossHp: number;
  /** Темп стражей: во сколько раз быстрее идёт их время (движение, замахи, паузы). */
  tempo: number;
  /** Первые три стража (Аждаҳо, Дев, Наҳанг) злее остальных: добавка к темпу и множитель здоровья. */
  earlyTempo: number;
  earlyHp: number;
  /** Доли здоровья, на которых стражи переходят во вторую и третью фазу (null — как задумано у стража). */
  phases: [number, number] | null;
  earlyPhases: [number, number] | null;
  /** Тяжёлые удары стражей снимают два сердца. */
  heavy: boolean;
  /** Первые три стража дерутся злее: лишние снаряды, короче передышки, приёмы старших фаз — с первой. */
  fierce: boolean;
  /** Поправка к числу ударов в упор, которые страж терпит до отпора. */
  press: number;
  /** Множитель здоровья обычных врагов. */
  enemyHp: number;
  /** Темп обычных врагов: во сколько раз быстрее идёт их время. */
  mobTempo: number;
  /** Тяжёлые враги (голем, рыцарь, страж руин) снимают два сердца. */
  mobHeavy: boolean;
  /** Видно ли, сколько здоровья осталось у стража. */
  bossBar: boolean;
  /** При гибели монеты остаются при герое. */
  keepCoins: boolean;
  /** Одна жизнь: гибель стирает сохранение. */
  permadeath: boolean;
}

const HARD = {
  bossHp: 1.35,
  tempo: 1.2,
  earlyTempo: 0.1,
  earlyHp: 1.25,
  phases: [0.75, 0.45] as [number, number],
  earlyPhases: [0.8, 0.5] as [number, number],
  heavy: true,
  fierce: true,
  press: -1,
  enemyHp: 1.5,
  mobTempo: 1.25,
  mobHeavy: true,
  bossBar: false,
  keepCoins: false,
};

export const RULES: Record<Difficulty, Rules> = {
  easy: {
    id: 'easy',
    name: 'Лёгкий',
    desc: ['Стражи неторопливы и бьют по одному сердцу.', 'Монеты при гибели остаются при тебе.'],
    color: '#7dffb0',
    bossHp: 1,
    tempo: 1,
    earlyTempo: 0,
    earlyHp: 1,
    phases: null,
    earlyPhases: null,
    heavy: false,
    fierce: false,
    press: 0,
    enemyHp: 1,
    mobTempo: 1,
    mobHeavy: false,
    bossBar: true,
    keepCoins: true,
    permadeath: false,
  },
  normal: {
    id: 'normal',
    name: 'Нормальный',
    desc: ['Все проворнее, здоровье стражей не видно.', 'Тяжёлые удары (красное «!!») снимают два сердца.'],
    color: '#ffd46b',
    bossHp: 1.1,
    tempo: 1.08,
    earlyTempo: 0.1,
    earlyHp: 1.25,
    phases: null,
    earlyPhases: [0.7, 0.4],
    heavy: true,
    fierce: true,
    press: 0,
    enemyHp: 1,
    mobTempo: 1.12,
    mobHeavy: false,
    bossBar: false,
    keepCoins: false,
    permadeath: false,
  },
  hard: {
    id: 'hard',
    name: 'Сложный',
    desc: ['Стражи злые: быстрые, живучие, рано звереют', 'и хуже терпят удары. Враги быстрее и крепче.'],
    color: '#ff7a5a',
    ...HARD,
    permadeath: false,
  },
  hardcore: {
    id: 'hardcore',
    name: 'Хардкор',
    desc: ['Как «Сложный», но жизнь одна на весь путь.', 'Погиб — сохранение стирается. Насовсем.'],
    color: '#ff2a4a',
    ...HARD,
    permadeath: true,
  },
};

/** Первые три стража сюжета. */
export const EARLY_BOSSES = ['serpent', 'dev', 'nahang'];

export function rulesOf(s: Pick<SaveData, 'difficulty'>): Rules {
  return RULES[s.difficulty] ?? RULES.normal;
}

export function bossHpMul(r: Rules, bossId: string): number {
  return r.bossHp * (EARLY_BOSSES.includes(bossId) ? r.earlyHp : 1);
}
export function bossTempo(r: Rules, bossId: string): number {
  return r.tempo + (EARLY_BOSSES.includes(bossId) ? r.earlyTempo : 0);
}
export function bossPhases(r: Rules, bossId: string): [number, number] | null {
  return (EARLY_BOSSES.includes(bossId) ? r.earlyPhases : null) ?? r.phases;
}

const CLEARED_KEY = STORE.cleared;

/** Игра пройдена хотя бы раз (на этом устройстве): открывает хардкор. Переживает стирание слотов. */
export function markCleared(st = storage()): void {
  storeSet(CLEARED_KEY, '1', st);
}
export function hardcoreUnlocked(slots: readonly (SaveData | null)[], st = storage()): boolean {
  return st?.getItem(CLEARED_KEY) === '1' || slots.some((s) => !!s?.flags.cleared);
}
