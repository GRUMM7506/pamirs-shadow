/**
 * Условия сюжета — короткие строки вместо кода: когда персонаж говорит эту реплику.
 *
 *   has:dash & !boss:dev          есть рывок и Дев ещё не побеждён
 *   talk:r1 & quest:letters=none  разговор r1 прочитан, поручение «letters» ещё не взято
 *   bosses >= 4 | frescoes = 9    четыре стража или все фрески
 *
 * Атомы: always · has:<способность> · boss:<страж> · talk:<id разговора> · item:<предмет> · song:<строка песни>
 *        fresco:<id> · room:<id комнаты> · quest:<id>[=none|active|done] · flag:<имя>[ сравнение число]
 *        <счётчик>[ сравнение число] — счётчики регистрируют модули игры (bosses, frescoes, letters…).
 * Связки: !  &  |  и скобки. Сравнения: =  !=  <  <=  >  >=.
 * Один язык и для встроенного сюжета (`game/lore.ts`, `game/quests.ts`), и для набора сюжета из редактора.
 */
import type { SaveData } from '../game/save';

export type Cond = (s: SaveData) => boolean;
type Op = '=' | '!=' | '<' | '<=' | '>' | '>=';
export type Node =
  | { k: 'always' }
  | { k: 'not'; a: Node }
  | { k: 'and' | 'or'; a: Node; b: Node }
  | { k: 'has' | 'boss' | 'talk' | 'item' | 'song' | 'fresco' | 'room'; id: string }
  | { k: 'quest'; id: string; state: 'known' | 'none' | 'active' | 'done' }
  | { k: 'num'; src: 'flag' | 'counter'; id: string; op: Op; n: number };

export interface CounterDef {
  get: (s: SaveData) => number;
  /** Как назвать в редакторе: «побеждено стражей». */
  label: string;
}
/** Счётчики: число из сохранения, которое можно сравнить (или спросить «больше нуля?»). */
export const COUNTERS: Record<string, CounterDef> = {
  bosses: { get: (s) => s.bosses.length, label: 'побеждено стражей' },
  frescoes: { get: (s) => s.frescoes.length, label: 'найдено фресок' },
  secrets: { get: (s) => s.collected.filter((k) => k.startsWith('secret:')).length, label: 'найдено тайников' },
  coins: { get: (s) => s.coins, label: 'монет' },
  hearts: { get: (s) => s.maxHp, label: 'сердец' },
  rooms: { get: (s) => s.visited.length, label: 'комнат пройдено' },
  ng: { get: (s) => s.ngPlus, label: 'номер «Новой игры+»' },
};
/** Модули игры добавляют свои счётчики (письма, ягнята, флажки…). */
export function registerCounter(id: string, label: string, get: (s: SaveData) => number): void {
  COUNTERS[id] = { get, label };
}

const QUEST_STATES = { none: 0, active: 1, done: 2 } as const;
const PREFIXES = ['has', 'boss', 'talk', 'item', 'song', 'fresco', 'room'] as const;

class Parser {
  private i = 0;
  constructor(private readonly src: string) {}

  parse(): Node {
    const n = this.or();
    this.ws();
    if (this.i < this.src.length) throw this.err(`лишнее «${this.src.slice(this.i)}»`);
    return n;
  }
  private err(msg: string): Error {
    return new Error(`Условие «${this.src}»: ${msg}`);
  }
  private ws(): void {
    while (this.src[this.i] === ' ') this.i++;
  }
  private eat(ch: string): boolean {
    this.ws();
    if (!this.src.startsWith(ch, this.i)) return false;
    this.i += ch.length;
    return true;
  }
  private or(): Node {
    let a = this.and();
    while (this.eat('|')) a = { k: 'or', a, b: this.and() };
    return a;
  }
  private and(): Node {
    let a = this.not();
    while (this.eat('&')) a = { k: 'and', a, b: this.not() };
    return a;
  }
  private not(): Node {
    this.ws();
    // «!=» — сравнение, а не отрицание
    if (this.src[this.i] === '!' && this.src[this.i + 1] !== '=') {
      this.i++;
      return { k: 'not', a: this.not() };
    }
    return this.atom();
  }
  private word(): string {
    this.ws();
    const m = /^[\wа-яёА-ЯЁ.,-]+(?::[\wа-яёА-ЯЁ.,-]+)*/.exec(this.src.slice(this.i));
    if (!m) throw this.err(this.i >= this.src.length ? 'оборвано на полуслове' : `не понимаю «${this.src.slice(this.i)}»`);
    this.i += m[0].length;
    if (this.src[this.i] === ':') throw this.err(`после «${m[0]}:» нужно имя`);
    return m[0];
  }
  private op(): Op | null {
    this.ws();
    for (const o of ['>=', '<=', '!=', '=', '>', '<'] as const) {
      if (this.src.startsWith(o, this.i)) {
        this.i += o.length;
        return o;
      }
    }
    return null;
  }
  private number(): number {
    this.ws();
    const m = /^-?\d+/.exec(this.src.slice(this.i));
    if (!m) throw this.err('после сравнения нужно число');
    this.i += m[0].length;
    return Number(m[0]);
  }
  private atom(): Node {
    if (this.eat('(')) {
      const n = this.or();
      if (!this.eat(')')) throw this.err('не закрыта скобка');
      return n;
    }
    const w = this.word();
    if (w === 'always') return { k: 'always' };
    const c = w.indexOf(':');
    const head = c < 0 ? w : w.slice(0, c);
    const id = c < 0 ? '' : w.slice(c + 1);
    if (head === 'quest' && c >= 0) {
      if (!this.eat('=')) return { k: 'quest', id, state: 'known' };
      const st = this.word();
      if (!Object.hasOwn(QUEST_STATES, st)) throw this.err(`состояние поручения — none, active или done, а не «${st}»`);
      return { k: 'quest', id, state: st as 'none' | 'active' | 'done' };
    }
    if (head === 'flag' && c >= 0) {
      const op = this.op();
      return op ? { k: 'num', src: 'flag', id, op, n: this.number() } : { k: 'num', src: 'flag', id, op: '>', n: 0 };
    }
    if (c >= 0) {
      if (!(PREFIXES as readonly string[]).includes(head)) throw this.err(`не знаю «${head}:» (есть has, boss, talk, item, song, fresco, room, quest, flag)`);
      return { k: head as (typeof PREFIXES)[number], id };
    }
    if (!Object.hasOwn(COUNTERS, w)) throw this.err(`не знаю «${w}» (счётчики: ${Object.keys(COUNTERS).join(', ')})`);
    const op = this.op();
    return op ? { k: 'num', src: 'counter', id: w, op, n: this.number() } : { k: 'num', src: 'counter', id: w, op: '>', n: 0 };
  }
}

/** Разобрать условие в дерево. Бросает ошибку с понятным русским текстом. */
export function parseCond(src: string): Node {
  if (!src.trim()) throw new Error('Условие пустое. Если реплика годится всегда — напиши always.');
  return new Parser(src.trim()).parse();
}

/** null — условие в порядке, иначе текст ошибки. */
export function checkCond(src: string): string | null {
  try {
    parseCond(src);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

const cmp = (a: number, op: Op, b: number): boolean => (op === '=' ? a === b : op === '!=' ? a !== b : op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b);

function run(n: Node, s: SaveData): boolean {
  switch (n.k) {
    case 'always':
      return true;
    case 'not':
      return !run(n.a, s);
    case 'and':
      return run(n.a, s) && run(n.b, s);
    case 'or':
      return run(n.a, s) || run(n.b, s);
    case 'has':
      return (s.abilities as string[]).includes(n.id);
    case 'boss':
      return !!s.flags['boss:' + n.id];
    case 'talk':
      return !!s.flags['talk:' + n.id];
    case 'item':
      return !!s.flags['qi:' + n.id];
    case 'song':
      return !!s.flags['song:' + n.id];
    case 'fresco':
      return s.frescoes.includes(n.id);
    case 'room':
      return s.visited.includes(n.id);
    case 'quest': {
      const v = s.flags['q:' + n.id] ?? 0;
      return n.state === 'known' ? v > 0 : v === QUEST_STATES[n.state];
    }
    case 'num':
      return cmp(n.src === 'flag' ? (s.flags[n.id] ?? 0) : COUNTERS[n.id]!.get(s), n.op, n.n);
  }
}

const cache = new Map<string, Cond>();
/** Условие-строка → функция (разбор один раз). */
export function compileCond(src: string): Cond {
  let f = cache.get(src);
  if (!f) {
    const tree = parseCond(src);
    f = (s) => run(tree, s);
    cache.set(src, f);
  }
  return f;
}

/** Выполняется ли условие для этого сохранения. */
export function test(src: string, s: SaveData): boolean {
  return compileCond(src)(s);
}

/** Имена для пересказа условия по-русски (редактор передаёт настоящие названия из игры). */
export interface CondNames {
  ability?: Record<string, string>;
  boss?: Record<string, string>;
  quest?: Record<string, string>;
  talk?: Record<string, string>;
  item?: Record<string, string>;
  fresco?: Record<string, string>;
  room?: Record<string, string>;
  song?: Record<string, string>;
}

/** Пересказ условия по-русски: «есть «Рывок» и не побеждён Дев моста». */
export function describeCond(src: string, names: CondNames = {}): string {
  const q = (t: string): string => `«${t}»`;
  const go = (n: Node, neg: boolean, inner: boolean): string => {
    switch (n.k) {
      case 'always':
        return neg ? 'никогда' : 'всегда';
      case 'not':
        return go(n.a, !neg, inner);
      case 'and':
      case 'or': {
        // отрицание уходит внутрь: не (а и б) = не а или не б
        const and = (n.k === 'and') !== neg;
        const t = `${go(n.a, neg, true)} ${and ? 'и' : 'или'} ${go(n.b, neg, true)}`;
        return inner && !and ? `(${t})` : t;
      }
      case 'has':
        return `${neg ? 'нет способности' : 'есть способность'} ${q(names.ability?.[n.id] ?? n.id)}`;
      case 'boss':
        return `${neg ? 'ещё не побеждён' : 'побеждён'} ${names.boss?.[n.id] ?? n.id}`;
      case 'talk':
        return `разговор ${q(names.talk?.[n.id] ?? n.id)} ${neg ? 'ещё не' : 'уже'} состоялся`;
      case 'item':
        return `${neg ? 'нет' : 'на руках'} ${q(names.item?.[n.id] ?? n.id)}`;
      case 'song':
        return `строка песни ${q(names.song?.[n.id] ?? n.id)} ${neg ? 'ещё не' : 'уже'} услышана`;
      case 'fresco':
        return `фреска ${q(names.fresco?.[n.id] ?? n.id)} ${neg ? 'не' : ''} найдена`.replace('  ', ' ');
      case 'room':
        return `герой ${neg ? 'ещё не' : 'уже'} был в комнате ${q(names.room?.[n.id] ?? n.id)}`;
      case 'quest': {
        const name = q(names.quest?.[n.id] ?? n.id);
        const st = { known: ['взято', 'не взято'], none: ['ещё не взято', 'уже взято'], active: ['выполняется', 'не выполняется'], done: ['выполнено', 'не выполнено'] }[n.state];
        return `поручение ${name} ${st[neg ? 1 : 0]}`;
      }
      case 'num': {
        const what = n.src === 'flag' ? `отметка ${q(n.id)}` : (COUNTERS[n.id]?.label ?? n.id);
        const flip: Record<Op, Op> = { '=': '!=', '!=': '=', '<': '>=', '<=': '>', '>': '<=', '>=': '<' };
        const op = neg ? flip[n.op] : n.op;
        if (op === '>' && n.n === 0) return n.src === 'flag' ? `стоит ${what}` : `${what}: есть`;
        if ((op === '<=' || op === '=') && n.n === 0) return n.src === 'flag' ? `не стоит ${what}` : `${what}: нет`;
        const word = { '=': 'ровно', '!=': 'не', '<': 'меньше', '<=': 'не больше', '>': 'больше', '>=': 'не меньше' }[op];
        return `${what}: ${word} ${n.n}`;
      }
    }
  };
  return go(parseCond(src), false, false);
}

/** Все имена, на которые ссылается условие (для проверки набора сюжета: нет ли опечаток). */
export function condRefs(src: string): { kind: Node['k']; id: string }[] {
  const out: { kind: Node['k']; id: string }[] = [];
  const go = (n: Node): void => {
    if ('a' in n) {
      go(n.a);
      if ('b' in n) go(n.b);
    } else if (n.k !== 'always' && n.k !== 'num') out.push({ kind: n.k, id: n.id });
  };
  go(parseCond(src));
  return out;
}
