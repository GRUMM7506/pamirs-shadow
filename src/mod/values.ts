/**
 * Каталог значений игры: числа, цвета, выбор из списка и галочки, которые можно править без кода.
 * Движение героя, сложность, стражи, враги, амулеты, зоны (палитра, небо, погода, музыка), облик жителей.
 * У каждого значения постоянный ключ (`move.jumpVel`, `zone.city.sky.0`, `npc.bobo.face.hat`):
 * на ключах держится набор игры (`pack.ts`), по каталогу строит свои страницы редактор.
 */
import { MOVE } from '../config';
import { TRACKS } from '../audio/music';
import { AMULETS } from '../game/amulets';
import { RULES } from '../game/difficulty';
import { NPCS } from '../game/lore';
import { BOSS_HP, ENEMY_TUNE } from '../game/tune';
import { LOOKS, lookOf, type Look } from '../gfx/looks';
import type { FaceDef } from '../gfx/portraits';
import { BOSS_NAMES } from '../story/bosses';
import { ZONES } from '../world/zones';

export type Value = number | string | boolean;
export type VGroup = 'move' | 'rules' | 'boss' | 'enemy' | 'amulet' | 'zone' | 'look';

export const VGROUP_NAMES: Record<VGroup, string> = {
  move: 'Герой: движение',
  rules: 'Сложность',
  boss: 'Стражи',
  enemy: 'Враги',
  amulet: 'Амулеты',
  zone: 'Зоны: цвета, погода, музыка',
  look: 'Жители: облик',
};

export interface ValueEntry {
  key: string;
  group: VGroup;
  /** Подзаголовок внутри группы: зона, персонаж, уровень сложности. */
  sub: string;
  /** id того, к чему относится значение (зона, персонаж) — чтобы редактор показал превью. */
  of?: string;
  label: string;
  kind: 'number' | 'color' | 'choice' | 'bool';
  get: () => Value;
  set: (v: Value) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Только целые: кадры, пиксели, монеты, ячейки. Дробь здесь ломает счётчики и столкновения. */
  whole?: boolean;
  /** Для выбора из списка; пустая строка — «нет». */
  options?: readonly string[];
  /** Цвет можно не задавать (пустая строка). */
  optional?: boolean;
}

const HEX = /^#[0-9a-f]{6}$/i;

/** Что не так со значением (пусто — годится). */
export function valueIssue(e: ValueEntry, v: unknown): string {
  switch (e.kind) {
    case 'number':
      if (typeof v !== 'number' || !Number.isFinite(v)) return 'нужно число';
      if (e.whole && !Number.isInteger(v)) return 'нужно целое число';
      if (e.min !== undefined && v < e.min) return `меньше ${e.min} нельзя`;
      if (e.max !== undefined && v > e.max) return `больше ${e.max} нельзя`;
      return '';
    case 'color':
      if (typeof v !== 'string') return 'нужен цвет';
      if (v === '' && e.optional) return '';
      return HEX.test(v) ? '' : 'цвет пишется как #rrggbb';
    case 'choice':
      return typeof v === 'string' && e.options!.includes(v) ? '' : `нет такого варианта: ${String(v)}`;
    case 'bool':
      return typeof v === 'boolean' ? '' : 'нужно да или нет';
  }
}

/** Подписи к числам движения; чего здесь нет — показывается ключом. */
const MOVE_LABELS: Record<string, [label: string, max: number, step: number]> = {
  runMax: ['Скорость бега', 8, 0.1],
  runAccel: ['Разгон на земле', 2, 0.02],
  runDecel: ['Торможение на земле', 2, 0.02],
  airAccel: ['Разгон в воздухе', 2, 0.02],
  airDecel: ['Торможение в воздухе', 2, 0.02],
  iceAccel: ['Разгон на льду', 1, 0.005],
  iceDecel: ['Торможение на льду', 1, 0.005],
  gravity: ['Тяжесть на взлёте', 2, 0.02],
  fallGravity: ['Тяжесть в падении', 2, 0.02],
  apexGravityMul: ['Тяжесть в верхней точке (доля)', 1, 0.05],
  apexThreshold: ['Верхняя точка: порог скорости', 3, 0.05],
  maxFall: ['Предел скорости падения', 12, 0.1],
  fastFall: ['Быстрое падение (держа вниз)', 14, 0.1],
  jumpVel: ['Сила прыжка', 10, 0.1],
  jumpCut: ['Срез прыжка при отпускании (доля)', 1, 0.02],
  doubleJumpVel: ['Сила второго прыжка', 10, 0.1],
  coyoteFrames: ['«Время койота», кадры', 30, 1],
  dropHoldFrames: ['Спрыгнуть с настила: держать вниз, кадры', 60, 1],
  jumpBufferFrames: ['Запас нажатия прыжка, кадры', 30, 1],
  dashSpeed: ['Скорость рывка', 12, 0.1],
  dashFrames: ['Длина рывка, кадры', 40, 1],
  dashCooldown: ['Пауза между рывками, кадры', 120, 1],
  dashEndSpeed: ['Скорость после рывка', 8, 0.1],
  upDashSpeed: ['Рывок вверх: скорость', 12, 0.1],
  upDashFrames: ['Рывок вверх: кадры', 40, 1],
  upDashEnd: ['Рывок вверх: остаток подъёма', 8, 0.1],
  wallSlideMax: ['Скольжение по стене: предел', 6, 0.1],
  wallJumpVx: ['Прыжок от стены: вбок', 8, 0.1],
  wallJumpVy: ['Прыжок от стены: вверх', 10, 0.1],
  wallJumpLock: ['Прыжок от стены: кадры без управления', 30, 1],
  wallStickFrames: ['Прилипание к стене, кадры', 30, 1],
  wallHopVx: ['Прыжок вдоль стены: вбок', 8, 0.1],
  wallHopLock: ['Прыжок вдоль стены: кадры без управления', 30, 1],
  wallCoyote: ['Оттолкнуться после отрыва от стены, кадры', 30, 1],
  wallMinRise: ['Прыжок от стены: кадры без среза', 40, 1],
  pogoVel: ['Отскок от удара вниз', 10, 0.1],
  knockbackVx: ['Отброс при ранении: вбок', 8, 0.1],
  knockbackVy: ['Отброс при ранении: вверх', 8, 0.1],
  hurtInvuln: ['Неуязвимость после ранения, кадры', 240, 1],
  swimSpeed: ['Скорость в воде', 6, 0.1],
  swimAccel: ['Разгон в воде', 1, 0.01],
  waterGravity: ['Тяжесть в воде', 1, 0.01],
  waterMaxFall: ['Предел погружения', 6, 0.1],
  airMax: ['Запас воздуха, кадры', 3600, 10],
  grappleSpeed: ['Нить света: скорость полёта', 14, 0.1],
  grappleRange: ['Нить света: дальность, пиксели', 300, 1],
  hookPop: ['Нить света: подброс у точки', 10, 0.1],
  hookPopVx: ['Нить света: подброс вбок', 8, 0.1],
  hookSkip: ['Нить света: пауза точки, кадры', 240, 1],
  hitboxW: ['Ширина героя, пиксели', 16, 1],
  hitboxH: ['Высота героя, пиксели', 30, 1],
};

/**
 * Ниже этого игра ломается, а не становится труднее: герой не падает, не прыгает, не сходит с места,
 * зависает в верхней точке или на нити, тонет сразу или не помещается в проход. Чего здесь нет — можно обнулить.
 */
const MOVE_MIN: Record<string, number> = {
  runMax: 0.1,
  runAccel: 0.02,
  airAccel: 0.02,
  iceAccel: 0.005,
  gravity: 0.02,
  fallGravity: 0.02,
  apexGravityMul: 0.05,
  maxFall: 0.1,
  fastFall: 0.1,
  jumpVel: 0.1,
  doubleJumpVel: 0.1,
  swiftRun: 0.1,
  leapVel: 0.1,
  jumpBufferFrames: 1,
  dashSpeed: 0.1,
  dashFrames: 1,
  upDashSpeed: 0.1,
  upDashFrames: 1,
  wallJumpVx: 0.1,
  wallJumpVy: 0.1,
  swimSpeed: 0.1,
  swimAccel: 0.01,
  waterGravity: 0.01,
  waterMaxFall: 0.1,
  airMax: 10,
  grappleSpeed: 0.1,
  grappleRange: 1,
  hitboxW: 4,
  hitboxH: 8,
};
/** Целые числа движения без своей подписи: кадры и пиксели. */
const MOVE_WHOLE = new Set(['blinkDist', 'blinkUp', 'blinkFrames']);

const HATS = ['none', 'cap', 'tubeteika', 'turban', 'hood', 'scarf', 'helmet', 'crown'] as const;
const BEARDS = ['none', 'short', 'long', 'mustache'] as const;
const BUILDS = ['man', 'old', 'woman', 'oldwoman', 'kid', 'stout', 'thin', 'spirit', 'guard'] as const;
const GARMENTS = ['chapan', 'jacket', 'dress', 'overalls', 'coat', 'caftan', 'armor', 'puffer', 'vest'] as const;
const PROPS = ['none', 'piala', 'phone', 'rod', 'bread', 'map', 'coins', 'lamp', 'crook', 'binoculars', 'stick', 'axe', 'telescope', 'spear', 'abacus', 'oar', 'brush', 'scale', 'water'] as const;
const BACKS = ['none', 'thermobox', 'tube', 'rope', 'pack', 'bundle'] as const;
const BACKDROPS = ['tea', 'city', 'river', 'spring', 'lake', 'grid', 'arch', 'cave', 'peaks', 'reeds', 'meadow', 'stars', 'gate', 'bazaar'] as const;
const MATERIALS = ['brick', 'rock', 'sandstone', 'crystal', 'granite', 'adobe', 'pebble'] as const;
const WEATHERS = ['none', 'rain', 'mist', 'embers', 'snow', 'dust', 'fireflies', 'petals'] as const;

/** Русские подписи вариантов (для редактора); чего нет — показывается как есть. */
export const OPTION_NAMES: Record<string, string> = {
  '': '— нет —',
  none: 'нет',
  cap: 'кепка',
  tubeteika: 'тюбетейка',
  turban: 'чалма',
  hood: 'капюшон',
  scarf: 'платок',
  helmet: 'шлем',
  crown: 'венец',
  short: 'короткая',
  long: 'длинная',
  mustache: 'усы',
  man: 'мужчина',
  old: 'старик',
  woman: 'женщина',
  oldwoman: 'старушка',
  kid: 'ребёнок',
  stout: 'плотный',
  thin: 'худой',
  spirit: 'дух',
  guard: 'страж',
  chapan: 'чапан',
  jacket: 'куртка',
  dress: 'платье',
  overalls: 'комбинезон',
  coat: 'пальто',
  caftan: 'кафтан',
  armor: 'доспех',
  puffer: 'пуховик',
  vest: 'жилет',
  piala: 'пиала',
  phone: 'телефон',
  rod: 'удочка',
  bread: 'лепёшка',
  map: 'карта',
  coins: 'монеты',
  lamp: 'лампа',
  crook: 'посох чабана',
  binoculars: 'бинокль',
  stick: 'палка',
  axe: 'топор',
  telescope: 'телескоп',
  spear: 'копьё',
  abacus: 'счёты',
  oar: 'весло',
  brush: 'кисть',
  scale: 'весы',
  water: 'вода',
  thermobox: 'термокороб',
  tube: 'тубус',
  rope: 'верёвка',
  pack: 'рюкзак',
  bundle: 'узел',
  tea: 'чайхана',
  city: 'город',
  river: 'река',
  spring: 'источник',
  lake: 'озеро',
  grid: 'решётка',
  arch: 'арка',
  cave: 'пещера',
  peaks: 'вершины',
  reeds: 'камыши',
  meadow: 'луг',
  stars: 'звёзды',
  gate: 'ворота',
  bazaar: 'базар',
  brick: 'кирпич',
  rock: 'скала',
  sandstone: 'песчаник',
  crystal: 'кристалл',
  granite: 'гранит',
  adobe: 'саман',
  pebble: 'галька',
  rain: 'дождь',
  mist: 'туман и листья',
  embers: 'искры',
  snow: 'снег',
  dust: 'пыль',
  fireflies: 'светлячки',
  petals: 'лепестки',
  thick: 'густые',
  bushy: 'кустистые',
  miner: 'шахтёрская каска',
  fur: 'с мехом',
  back: 'откинут',
  round: 'круглое',
  square: 'квадратное',
  soft: 'мягкое',
  '1': 'вправо',
  '-1': 'влево',
};

type Bag = Record<string, unknown>;

/** Все значения. Вызывать после того, как набор добавил своих персонажей: каталог строится по живым данным. */
export function valueEntries(): ValueEntry[] {
  const out: ValueEntry[] = [];
  const num = (key: string, group: VGroup, sub: string, label: string, o: Bag, k: string, min: number, max: number, step: number, of?: string): void => {
    // шаг в целых (кадры, пиксели, монеты, ячейки) — значит, и само число целое
    out.push({ key, group, sub, of, label, kind: 'number', get: () => o[k] as number, set: (v) => (o[k] = v), min, max, step, whole: Number.isInteger(step) || undefined });
  };
  const color = (key: string, group: VGroup, sub: string, label: string, o: Bag, k: string | number, of?: string, optional = false): void => {
    out.push({
      key,
      group,
      sub,
      of,
      label,
      kind: 'color',
      optional,
      get: () => ((o as Record<string | number, unknown>)[k] as string | undefined) ?? '',
      set: (v) => ((o as Record<string | number, unknown>)[k] = v === '' ? undefined : v),
    });
  };
  const choice = (key: string, group: VGroup, sub: string, label: string, o: Bag, k: string, options: readonly string[], of?: string, dflt = ''): void => {
    out.push({ key, group, sub, of, label, kind: 'choice', options, get: () => String(o[k] ?? dflt), set: (v) => (o[k] = v === '' ? undefined : v) });
  };
  const bool = (key: string, group: VGroup, sub: string, label: string, o: Bag, k: string, of?: string): void => {
    out.push({ key, group, sub, of, label, kind: 'bool', get: () => o[k] === true, set: (v) => (o[k] = v === true) });
  };

  // ── движение героя ──
  const move = MOVE as unknown as Bag;
  for (const k of Object.keys(MOVE)) {
    const [label, max, step] = MOVE_LABELS[k] ?? [k, 1000, 0.01];
    num(`move.${k}`, 'move', '', label, move, k, MOVE_MIN[k] ?? 0, max, MOVE_WHOLE.has(k) ? 1 : step);
  }

  // ── сложность ──
  for (const r of Object.values(RULES)) {
    const o = r as unknown as Bag;
    const sub = r.name;
    num(`rules.${r.id}.bossHp`, 'rules', sub, 'Здоровье стражей, ×', o, 'bossHp', 0.2, 5, 0.05);
    num(`rules.${r.id}.tempo`, 'rules', sub, 'Темп стражей, ×', o, 'tempo', 0.5, 2, 0.01);
    num(`rules.${r.id}.earlyHp`, 'rules', sub, 'Первые три стража: здоровье, ×', o, 'earlyHp', 0.2, 5, 0.05);
    num(`rules.${r.id}.earlyTempo`, 'rules', sub, 'Первые три стража: добавка к темпу', o, 'earlyTempo', 0, 1, 0.01);
    num(`rules.${r.id}.press`, 'rules', sub, 'Удары в упор до отпора: поправка', o, 'press', -3, 5, 1);
    num(`rules.${r.id}.enemyHp`, 'rules', sub, 'Здоровье обычных врагов, ×', o, 'enemyHp', 0.2, 5, 0.05);
    bool(`rules.${r.id}.heavy`, 'rules', sub, 'Тяжёлые удары снимают два сердца', o, 'heavy');
    bool(`rules.${r.id}.fierce`, 'rules', sub, 'Первые три стража злее', o, 'fierce');
    bool(`rules.${r.id}.bossBar`, 'rules', sub, 'Видно здоровье стража', o, 'bossBar');
    bool(`rules.${r.id}.keepCoins`, 'rules', sub, 'Монеты при гибели остаются', o, 'keepCoins');
    bool(`rules.${r.id}.permadeath`, 'rules', sub, 'Одна жизнь', o, 'permadeath');
    color(`rules.${r.id}.color`, 'rules', sub, 'Цвет в меню', o, 'color');
  }

  // ── стражи и враги ──
  for (const id of Object.keys(BOSS_NAMES)) {
    out.push({ key: `boss.${id}.hp`, group: 'boss', sub: '', label: `${BOSS_NAMES[id]!}: запас здоровья, ×`, kind: 'number', get: () => BOSS_HP[id] ?? 1, set: (v) => (BOSS_HP[id] = v as number), min: 0.2, max: 6, step: 0.05 });
  }
  for (const [id, e] of Object.entries(ENEMY_TUNE)) {
    const o = e as unknown as Bag;
    num(`enemy.${id}.hp`, 'enemy', e.name, 'Здоровье, ×', o, 'hp', 0.2, 10, 0.1);
    num(`enemy.${id}.coins`, 'enemy', e.name, 'Монеты за победу, ×', o, 'coins', 0, 10, 0.1);
  }

  // ── амулеты ──
  for (const a of AMULETS) {
    const o = a as unknown as Bag;
    num(`amulet.${a.id}.cost`, 'amulet', a.name, 'Цена, монет', o, 'cost', 0, 999, 5);
    num(`amulet.${a.id}.slots`, 'amulet', a.name, 'Занимает ячеек', o, 'slots', 1, 3, 1);
    color(`amulet.${a.id}.color`, 'amulet', a.name, 'Цвет', o, 'color');
  }

  // ── зоны ──
  const tracks = Object.keys(TRACKS);
  for (const z of Object.values(ZONES)) {
    const o = z as unknown as Bag;
    const sub = z.name;
    const list = (k: 'rock' | 'top' | 'sky' | 'hills', label: string, names: string[]): void => {
      const arr = z[k] as string[];
      arr.forEach((_, i) => color(`zone.${z.id}.${k}.${i}`, 'zone', sub, `${label}: ${names[i] ?? i + 1}`, arr as unknown as Bag, i, z.id));
    };
    list('rock', 'Стены', ['глубокая тень', 'тень', 'основа', 'свет', 'блик']);
    list('top', 'Кромка', ['цвет', 'тень', 'акцент']);
    list('sky', 'Небо', ['верх', 'середина', 'низ']);
    list('hills', 'Горы', ['дальние', 'средние', 'ближние']);
    color(`zone.${z.id}.fog`, 'zone', sub, 'Дымка', o, 'fog', z.id);
    color(`zone.${z.id}.darkTint`, 'zone', sub, 'Цвет темноты', o, 'darkTint', z.id);
    color(`zone.${z.id}.accent`, 'zone', sub, 'Акцент', o, 'accent', z.id);
    color(`zone.${z.id}.accent2`, 'zone', sub, 'Второй акцент', o, 'accent2', z.id);
    color(`zone.${z.id}.water`, 'zone', sub, 'Вода', o, 'water', z.id);
    color(`zone.${z.id}.mapColor`, 'zone', sub, 'Цвет на карте', o, 'mapColor', z.id);
    num(`zone.${z.id}.dark`, 'zone', sub, 'Темнота (0 — светло, 1 — тьма)', o, 'dark', 0, 1, 0.05, z.id);
    choice(`zone.${z.id}.material`, 'zone', sub, 'Материал стен', o, 'material', MATERIALS, z.id);
    choice(`zone.${z.id}.weather`, 'zone', sub, 'Погода', o, 'weather', WEATHERS, z.id);
    choice(`zone.${z.id}.music`, 'zone', sub, 'Музыка', o, 'music', tracks, z.id);
  }

  // ── облик жителей ──
  for (const [id, d] of Object.entries(NPCS)) {
    const sub = d.name;
    const base = d as unknown as Bag;
    color(`npc.${id}.color`, 'look', sub, 'Цвет имени и голоса', base, 'color', id);
    num(`npc.${id}.pitch`, 'look', sub, 'Высота голоса', base, 'pitch', 0.3, 3, 0.05, id);
    const f = d.face as unknown as Bag;
    const fk = <K extends keyof FaceDef>(k: K): string => `npc.${id}.face.${k}`;
    color(fk('skin'), 'look', sub, 'Кожа', f, 'skin', id);
    color(fk('hair'), 'look', sub, 'Волосы', f, 'hair', id);
    color(fk('eyes'), 'look', sub, 'Глаза', f, 'eyes', id, true);
    choice(fk('hat'), 'look', sub, 'Головной убор', f, 'hat', HATS, id, 'none');
    color(fk('hatColor'), 'look', sub, 'Убор: цвет', f, 'hatColor', id, true);
    color(fk('hatColor2'), 'look', sub, 'Убор: второй цвет', f, 'hatColor2', id, true);
    choice(fk('beard'), 'look', sub, 'Борода', f, 'beard', BEARDS, id, 'none');
    color(fk('beardColor'), 'look', sub, 'Борода: цвет', f, 'beardColor', id, true);
    color(fk('cloth'), 'look', sub, 'Одежда', f, 'cloth', id);
    color(fk('cloth2'), 'look', sub, 'Одежда: второй цвет', f, 'cloth2', id, true);
    color(fk('glow'), 'look', sub, 'Свечение', f, 'glow', id, true);
    bool(fk('old'), 'look', sub, 'Пожилой', f, 'old', id);
    bool(fk('glasses'), 'look', sub, 'Очки', f, 'glasses', id);
    bool(fk('smile'), 'look', sub, 'Улыбается', f, 'smile', id);
    bool(fk('shadow'), 'look', sub, 'Тень вместо лица', f, 'shadow', id);
    // облик-подробности: запись создаётся при первой правке (у кого её не было — стоит общий облик)
    const look = new Proxy({} as Bag, {
      get: (_t, k: string) => (lookOf(id) as unknown as Bag)[k],
      set: (_t, k: string, v) => {
        const own = (LOOKS[id] ??= { ...lookOf(id) }) as unknown as Bag;
        own[k] = v;
        return true;
      },
    });
    const lk = <K extends keyof Look>(k: K): string => `npc.${id}.look.${k}`;
    choice(lk('build'), 'look', sub, 'Сложение', look, 'build', BUILDS, id);
    choice(lk('garment'), 'look', sub, 'Одежда: вид', look, 'garment', GARMENTS, id);
    color(lk('stripe'), 'look', sub, 'Полосы или узор', look, 'stripe', id, true);
    color(lk('sash'), 'look', sub, 'Пояс', look, 'sash', id, true);
    color(lk('pants'), 'look', sub, 'Штаны', look, 'pants', id, true);
    color(lk('boots'), 'look', sub, 'Обувь', look, 'boots', id, true);
    color(lk('scarf'), 'look', sub, 'Шейный платок', look, 'scarf', id, true);
    color(lk('earrings'), 'look', sub, 'Серьги', look, 'earrings', id, true);
    choice(lk('prop'), 'look', sub, 'В руках', look, 'prop', PROPS, id);
    choice(lk('back'), 'look', sub, 'За спиной', look, 'back', BACKS, id, 'none');
    choice(lk('helmet'), 'look', sub, 'Каска', look, 'helmet', ['', 'miner', 'guard'], id);
    choice(lk('brows'), 'look', sub, 'Брови', look, 'brows', ['', 'thin', 'thick', 'bushy'], id);
    choice(lk('hood'), 'look', sub, 'Капюшон', look, 'hood', ['', 'fur', 'back'], id);
    choice(lk('face'), 'look', sub, 'Лицо', look, 'face', ['', 'round', 'long', 'square', 'soft'], id);
    choice(lk('bg'), 'look', sub, 'Фон портрета', look, 'bg', BACKDROPS, id);
    num(lk('wrinkles'), 'look', sub, 'Морщины (0–2)', new Proxy(look, { get: (t, k: string) => t[k] ?? 0 }), 'wrinkles', 0, 2, 1, id);
    bool(lk('hairLong'), 'look', sub, 'Длинные волосы', look, 'hairLong', id);
    bool(lk('blush'), 'look', sub, 'Румянец', look, 'blush', id);
    bool(lk('goggles'), 'look', sub, 'Очки-консервы', look, 'goggles', id);
    bool(lk('pencil'), 'look', sub, 'Карандаш за ухом', look, 'pencil', id);
    bool(lk('capBack'), 'look', sub, 'Кепка козырьком назад', look, 'capBack', id);
  }
  return out;
}
