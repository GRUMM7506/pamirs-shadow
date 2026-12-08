/**
 * Набор сюжета — один JSON-файл с текстами, который ложится поверх встроенного сюжета.
 * Его делает редактор (`editor.html`), а игра подхватывает при запуске (`load.ts`).
 *
 *   texts — одиночные строки по ключам каталога: имена, таблички, фрески, зоны, концовки…
 *   talks — существующие разговоры: новые реплики и (осторожно) новое условие
 *   idle  — дежурные фразы персонажа (список целиком)
 *   extra — новые разговоры: у кого, когда (условие), что говорят, что дают
 *
 * Набор ничего не ломает: неизвестные ключи и разговоры пропускаются с предупреждением,
 * а ошибки (кривое условие, незнакомый говорящий) не дают набору примениться вообще.
 */
import { hasGlyph, wrapText } from '../gfx/font';
import { NPCS, type Talk } from '../game/lore';
import { QUESTS } from '../game/quests';
import { ABILITY_INFO } from './abilities';
import { BOSS_NAMES } from './bosses';
import { FIT_TALK, speakerIds, talkEntries, textEntries, type Fit, type TalkEntry } from './catalog';
import { checkCond, condRefs } from './cond';

export const PACK_FORMAT = 1;

export interface ExtraTalk {
  /** У кого разговор (id персонажа). */
  npc: string;
  /** Свой id: латиница, цифры, подчёркивание. По нему игра помнит, что разговор прочитан. */
  id: string;
  when: string;
  lines: Talk;
  /** Встать перед этим разговором персонажа (иначе — в конец очереди). */
  before?: string;
  /** Подарок: монеты. */
  coins?: number;
  /** Отметка в сохранении после разговора — только `story:…`; на неё можно сослаться условием `flag:story:…`. */
  flag?: string;
}

export interface StoryPack {
  format: number;
  title: string;
  author: string;
  note?: string;
  texts: Record<string, string>;
  talks: Record<string, { when?: string; lines?: Talk }>;
  idle: Record<string, string[]>;
  extra: ExtraTalk[];
}

export const emptyPack = (): StoryPack => ({ format: PACK_FORMAT, title: '', author: '', texts: {}, talks: {}, idle: {}, extra: [] });

/** В наборе есть хоть что-то. */
export function packSize(p: StoryPack): number {
  return Object.keys(p.texts).length + Object.keys(p.talks).length + Object.keys(p.idle).length + p.extra.length;
}

export interface Issue {
  /** error — набор не применится; warn — применится, но стоит посмотреть. */
  level: 'error' | 'warn';
  /** Что именно: ключ текста, id разговора. */
  at: string;
  text: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isTalk = (v: unknown): v is Talk => Array.isArray(v) && v.every((l) => Array.isArray(l) && l.length === 2 && typeof l[0] === 'string' && typeof l[1] === 'string');

/** Привести что угодно (разобранный JSON) к набору; null — это вообще не набор сюжета. */
export function readPack(raw: unknown): StoryPack | null {
  if (!isObj(raw) || typeof raw.format !== 'number') return null;
  const p = emptyPack();
  p.format = raw.format;
  if (typeof raw.title === 'string') p.title = raw.title;
  if (typeof raw.author === 'string') p.author = raw.author;
  if (typeof raw.note === 'string') p.note = raw.note;
  if (isObj(raw.texts)) for (const [k, v] of Object.entries(raw.texts)) if (typeof v === 'string') p.texts[k] = v;
  if (isObj(raw.talks)) {
    for (const [k, v] of Object.entries(raw.talks)) {
      if (!isObj(v)) continue;
      const t: { when?: string; lines?: Talk } = {};
      if (typeof v.when === 'string') t.when = v.when;
      if (isTalk(v.lines)) t.lines = v.lines.map(([w, x]) => [w, x]);
      p.talks[k] = t;
    }
  }
  if (isObj(raw.idle)) for (const [k, v] of Object.entries(raw.idle)) if (Array.isArray(v)) p.idle[k] = v.filter((x): x is string => typeof x === 'string');
  if (Array.isArray(raw.extra)) {
    for (const v of raw.extra) {
      if (!isObj(v) || typeof v.npc !== 'string' || typeof v.id !== 'string' || !isTalk(v.lines)) continue;
      const e: ExtraTalk = { npc: v.npc, id: v.id, when: typeof v.when === 'string' ? v.when : 'always', lines: v.lines.map(([w, x]) => [w, x]) };
      if (typeof v.before === 'string' && v.before) e.before = v.before;
      if (typeof v.coins === 'number' && v.coins > 0) e.coins = Math.floor(v.coins);
      if (typeof v.flag === 'string' && v.flag) e.flag = v.flag;
      p.extra.push(e);
    }
  }
  return p;
}

/** Текст, который не уложится в своё окно, и буквы, которых нет в шрифте игры. */
export function textIssues(text: string, fit: Fit | undefined, keys = false): string[] {
  const out: string[] = [];
  if (!text.trim()) out.push('пусто');
  // {клавиши} в тексте займут место подписи кнопки — меряем с типичной подписью
  const shown = keys ? text.replace(/\{\w+\}/g, 'Пробел') : text;
  const missing = [...new Set([...shown].filter((ch) => ch !== ' ' && ch !== '\n' && !hasGlyph(ch)))];
  if (missing.length) out.push(`в шрифте игры нет знаков: ${missing.join(' ')}`);
  if (fit) {
    const n = wrapText(shown, fit.w).length;
    if (n > fit.lines) out.push(fit.lines === 1 ? 'не помещается в одну строку' : `длинно: ${n} строк вместо ${fit.lines}`);
  }
  return out;
}

const ID_RE = /^[a-z][a-z0-9_]*$/;

/**
 * Проверка набора: ошибки не дают применить, предупреждения — на совести автора.
 * Сверяется с каталогом игры: ключи, говорящие, условия и всё, на что они ссылаются.
 */
export function checkPack(p: StoryPack): Issue[] {
  const out: Issue[] = [];
  const err = (at: string, text: string): void => void out.push({ level: 'error', at, text });
  const warn = (at: string, text: string): void => void out.push({ level: 'warn', at, text });
  if (p.format !== PACK_FORMAT) err('format', `набор формата ${p.format}, а игра понимает формат ${PACK_FORMAT}`);
  const texts = new Map(textEntries().map((e) => [e.key, e]));
  const talks = new Map(talkEntries().map((t) => [t.id, t]));
  const speakers = new Set(speakerIds());
  const extraIds = new Set<string>();

  for (const [key, v] of Object.entries(p.texts)) {
    const e = texts.get(key);
    if (!e) {
      warn(key, 'в игре нет такого текста — строка пропущена (ключ устарел?)');
      continue;
    }
    for (const t of textIssues(v, e.fit, e.keys)) warn(key, t);
  }

  const checkLines = (at: string, lines: Talk): void => {
    if (!lines.length) err(at, 'в разговоре нет ни одной реплики');
    lines.forEach(([who, text], i) => {
      if (!speakers.has(who)) err(at, `реплика ${i + 1}: нет персонажа «${who}»`);
      for (const t of textIssues(text, FIT_TALK)) warn(at, `реплика ${i + 1}: ${t}`);
    });
  };
  const known = (kind: string, id: string): boolean => {
    switch (kind) {
      case 'has':
        return id in ABILITY_INFO;
      case 'boss':
        return id in BOSS_NAMES;
      case 'talk':
        return talks.has(id) || extraIds.has(id);
      case 'quest':
        return QUESTS.some((q) => q.id === id);
      default:
        return true;
    }
  };
  const checkWhen = (at: string, when: string): void => {
    const bad = checkCond(when);
    if (bad) return err(at, bad);
    for (const r of condRefs(when)) if (!known(r.kind, r.id)) err(at, `условие ссылается на «${r.kind}:${r.id}», а такого в игре нет`);
  };

  for (const e of p.extra) extraIds.add(e.id);
  for (const [id, t] of Object.entries(p.talks)) {
    const base = talks.get(id);
    if (!base) {
      warn(id, 'в игре нет такого разговора — пропущен');
      continue;
    }
    if (t.lines) checkLines(id, t.lines);
    if (t.when !== undefined) {
      checkWhen(id, t.when);
      if (base.kind === 'quest' || base.def.gift) warn(id, 'условие изменено у разговора, который выдаёт награду или ведёт поручение: проверь, что поручение всё ещё проходится');
    }
  }
  for (const [npc, list] of Object.entries(p.idle)) {
    if (!NPCS[npc]) {
      warn('idle.' + npc, 'нет такого персонажа — фразы пропущены');
      continue;
    }
    list.forEach((t, i) => textIssues(t, FIT_TALK).forEach((x) => warn('idle.' + npc, `фраза ${i + 1}: ${x}`)));
  }
  const seen = new Set<string>();
  for (const e of p.extra) {
    const at = e.id || '(новый разговор)';
    if (!ID_RE.test(e.id)) err(at, 'id разговора — латинские буквы, цифры и подчёркивание, с буквы: например, bobo_teapot');
    else if (talks.has(e.id)) err(at, 'такой id уже занят встроенным разговором');
    else if (seen.has(e.id)) err(at, 'два новых разговора с одним id');
    seen.add(e.id);
    if (!NPCS[e.npc]) err(at, `нет персонажа «${e.npc}»`);
    if (e.before && talks.get(e.before)?.npc !== e.npc) warn(at, `«перед разговором ${e.before}» — у этого персонажа такого нет, встанет в конец`);
    if (e.flag && !e.flag.startsWith('story:')) err(at, 'отметка должна начинаться со «story:» — чтобы не задеть отметки самой игры');
    checkWhen(at, e.when);
    checkLines(at, e.lines);
  }
  return out;
}

/**
 * Применить набор к данным игры (в памяти, до старта). Возвращает замечания проверки;
 * если среди них есть ошибки — ничего не применено.
 */
export function applyPack(p: StoryPack): Issue[] {
  const issues = checkPack(p);
  if (issues.some((i) => i.level === 'error')) return issues;
  const texts = new Map(textEntries().map((e) => [e.key, e]));
  for (const [key, v] of Object.entries(p.texts)) texts.get(key)?.set(v);
  const talks = new Map<string, TalkEntry>(talkEntries().map((t) => [t.id, t]));
  for (const [id, t] of Object.entries(p.talks)) {
    const base = talks.get(id);
    if (!base) continue;
    if (t.lines) base.def.lines = t.lines.map(([w, x]) => [w, x]);
    if (t.when !== undefined) base.def.when = t.when;
  }
  for (const [npc, list] of Object.entries(p.idle)) if (NPCS[npc] && list.length) NPCS[npc].idle = [...list];
  for (const e of p.extra) {
    const list = NPCS[e.npc]!.talks;
    const def = { id: e.id, when: e.when, lines: e.lines.map(([w, x]) => [w, x] as [string, string]), gift: e.coins || e.flag ? { coins: e.coins, flag: e.flag } : undefined };
    const at = e.before ? list.findIndex((t) => t.id === e.before) : -1;
    if (at >= 0) list.splice(at, 0, def);
    else list.push(def);
  }
  return issues;
}
