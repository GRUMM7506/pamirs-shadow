/**
 * Настройка врагов числами: во сколько раз вид крепче и богаче задуманного.
 * Единица — как в коде врага. Правится набором игры (`mod/values.ts`), читается при появлении врага.
 */
export interface EnemyTune {
  /** Имя вида — для редактора. */
  name: string;
  /** Множитель здоровья. */
  hp: number;
  /** Множитель монет за победу. */
  coins: number;
}

const t = (name: string): EnemyTune => ({ name, hp: 1, coins: 1 });

/** Все виды врагов (ключи — как в ENEMY_TYPES и в данных комнат). */
export const ENEMY_TUNE: Record<string, EnemyTune> = {
  crawler: t('Ползун'),
  drone: t('Дрон'),
  spitter: t('Плевун'),
  hopper: t('Прыгун'),
  bat: t('Летучая мышь'),
  shield: t('Щитоносец'),
  fish: t('Рыба'),
  jelly: t('Медуза'),
  crab: t('Краб'),
  guardian: t('Каменный страж'),
  turret: t('Турель'),
  swarm: t('Рой'),
  lurker: t('Затаившийся'),
  cbug: t('Кристальный жук'),
  wisp: t('Блуждающий огонёк'),
  wolf: t('Волк'),
  eagle: t('Орёл'),
  golem: t('Голем'),
  knight: t('Бронзовый рыцарь'),
  static: t('Помеха'),
  echo: t('Эхо'),
  pixel: t('Битый пиксель'),
  ram: t('Кочкор'),
  // полубоссы, по одному на локацию
  sweeper: t('Ржавый дворник'),
  rockmaw: t('Камнегрыз'),
  heron: t('Цапля-тень'),
  scorpion: t('Соляной скорпион'),
  elephant: t('Глиняный слон'),
  digger: t('Слепой копатель'),
  frame: t('Битый кадр'),
  varan: t('Камышовый варан'),
  wildman: t('Снежный дикарь'),
  hollow: t('Пустой латник'),
};

/** Применить настройку вида к только что созданному врагу. */
export function tuneEnemy<E extends { hp: number; maxHp: number; coins: number }>(kind: string, e: E): E {
  const k = ENEMY_TUNE[kind];
  if (!k) return e;
  if (k.hp !== 1) e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * k.hp));
  if (k.coins !== 1) e.coins = Math.max(0, Math.round(e.coins * k.coins));
  return e;
}

/**
 * Запас здоровья стражей с тех пор, как у героя есть вдох света (лечение):
 * без него бой кончался раньше, чем начинался. Подобран на боте прохождения.
 */
export const BOSS_HP: Record<string, number> = { serpent: 1.3, dev: 1.7, nahang: 1.3, bronze: 1.7, dark: 1.7, leopard: 1.7, shadow: 1.35, boar: 1, albasty: 1, khurshed: 1, tigran: 1 };
