/**
 * Каталог сюжета: всё, что в игре можно переписать, не трогая код.
 * Одиночные строки (имена, таблички, фрески, концовки…) — с ключом, чтением и записью;
 * разговоры — списком, по персонажам. Каталогом пользуются набор сюжета (`pack.ts`) и редактор.
 */
import { ABILITY_INFO } from './abilities';
import { BOSS_NAMES } from './bosses';
import { AMULETS, SHOPS } from '../game/amulets';
import { ENDING, FRESCOES, NPCS, SONG, type Gift, type Talk } from '../game/lore';
import { ITEM_NAMES, LETTERS, QUEST_TALKS, QUESTS } from '../game/quests';
import type { RoomDef } from '../world/room';
import { allRooms } from '../world/world';
import { ZONES } from '../world/zones';

export type Group = 'npc' | 'quest' | 'fresco' | 'song' | 'zone' | 'room' | 'sign' | 'hint' | 'ending' | 'ability' | 'item' | 'amulet' | 'boss';

export const GROUP_NAMES: Record<Group, string> = {
  npc: 'Имена персонажей',
  quest: 'Поручения',
  fresco: 'Фрески',
  song: 'Забытая песня',
  zone: 'Зоны',
  room: 'Комнаты',
  sign: 'Таблички',
  hint: 'Обучающие подсказки',
  ending: 'Концовки',
  ability: 'Способности',
  item: 'Предметы и письма',
  amulet: 'Амулеты и лавки',
  boss: 'Имена стражей',
};

/** Куда текст должен уместиться: ширина в пикселях кадра и сколько строк — уже перебор. */
export interface Fit {
  w: number;
  lines: number;
}
/** Окно разговора: строка шириной 360, больше четырёх строк читать тяжело. */
export const FIT_TALK: Fit = { w: 360, lines: 4 };

export interface TextEntry {
  key: string;
  group: Group;
  /** Что это и где встречается — подпись в редакторе. */
  where: string;
  get: () => string;
  set: (v: string) => void;
  fit?: Fit;
  /** В тексте работают {клавиши}: {left} {right} {jump} {attack} {dash}… */
  keys?: boolean;
  /** Текст живёт в данных этой комнаты (название, табличка, подсказка). */
  room?: string;
}

export interface TalkEntry {
  id: string;
  npc: string;
  /** story — по ходу сюжета; quest — реплика поручения (идёт вперёд сюжетных). */
  kind: 'story' | 'quest';
  def: { id: string; when: string; lines: Talk; gift?: Gift; repeat?: boolean };
}

/** Все одиночные строки сюжета. Ключи постоянные: на них держатся наборы сюжета. */
export function textEntries(): TextEntry[] {
  const out: TextEntry[] = [];
  const add = (key: string, group: Group, where: string, get: () => string, set: (v: string) => void, fit?: Fit, keys = false): void => {
    out.push({ key, group, where, get, set, fit, keys });
  };
  for (const [id, d] of Object.entries(NPCS)) add(`npc.${id}.name`, 'npc', `Имя над окном разговора (${id})`, () => d.name, (v) => (d.name = v), { w: 110, lines: 1 });
  for (const q of QUESTS) {
    const who = NPCS[q.giver]?.name ?? q.giver;
    add(`quest.${q.id}.name`, 'quest', `Название поручения (просит ${who})`, () => q.name, (v) => (q.name = v), { w: 150, lines: 1 });
    add(`quest.${q.id}.after`, 'quest', `«${q.name}» — чем кончилось (журнал)`, () => q.after, (v) => (q.after = v), { w: 250, lines: 4 });
    add(`quest.${q.id}.reward`, 'quest', `«${q.name}» — награда (журнал)`, () => q.reward, (v) => (q.reward = v), { w: 120, lines: 1 });
  }
  for (const [id, f] of Object.entries(FRESCOES)) {
    add(`fresco.${id}.title`, 'fresco', `Заголовок фрески (${id})`, () => f.title, (v) => (f.title = v), { w: 200, lines: 1 });
    add(`fresco.${id}.text`, 'fresco', `Фреска «${f.title}» — надпись`, () => f.text, (v) => (f.text = v), { w: 250, lines: 5 });
  }
  for (const l of SONG) add(`song.${l.id}`, 'song', `Строка песни — её помнит ${NPCS[l.who]?.name ?? l.who}`, () => l.line, (v) => (l.line = v), { w: 300, lines: 1 });
  for (const z of Object.values(ZONES)) {
    add(`zone.${z.id}.name`, 'zone', `Название зоны — при входе и на карте (${z.id})`, () => z.name, (v) => (z.name = v), { w: 260, lines: 1 });
    add(`zone.${z.id}.sub`, 'zone', `«${z.name}» — строка под названием при входе`, () => z.sub, (v) => (z.sub = v), { w: 300, lines: 1 });
  }
  for (const r of allRooms()) out.push(...roomTextEntries(r));
  const list = (key: string, where: string, arr: string[]): void => arr.forEach((_, i) => add(`${key}.${i}`, 'ending', `${where}, абзац ${i + 1}`, () => arr[i]!, (v) => (arr[i] = v), { w: 360, lines: 4 }));
  list('ending.plain', 'Обычная концовка', ENDING.plain);
  list('ending.true', 'Истинная концовка (все фрески)', ENDING.true);
  add('ending.song', 'ending', 'Эпилог, если песня собрана', () => ENDING.song, (v) => (ENDING.song = v), { w: 360, lines: 4 });
  add('ending.noSong', 'ending', 'Эпилог, если песня не собрана', () => ENDING.noSong, (v) => (ENDING.noSong = v), { w: 360, lines: 4 });
  list('ending.epilogue', 'Эпилог (общий)', ENDING.epilogue);
  for (const [id, a] of Object.entries(ABILITY_INFO)) {
    add(`ability.${id}.name`, 'ability', `Название способности (${id})`, () => a.name, (v) => (a.name = v), { w: 200, lines: 1 });
    add(`ability.${id}.hint`, 'ability', `«${a.name}» — что она даёт (окно получения)`, () => a.hint, (v) => (a.hint = v), { w: 260, lines: 3 });
  }
  for (const a of AMULETS) {
    add(`amulet.${a.id}.name`, 'amulet', `Название амулета (${a.id})`, () => a.name, (v) => (a.name = v), { w: 150, lines: 1 });
    add(`amulet.${a.id}.desc`, 'amulet', `«${a.name}» — что он делает (лавка, чайхана)`, () => a.desc, (v) => (a.desc = v), { w: 200, lines: 3 });
  }
  for (const [id, sh] of Object.entries(SHOPS)) {
    add(`shop.${id}.title`, 'amulet', `Вывеска лавки (${id})`, () => sh.title, (v) => (sh.title = v), { w: 200, lines: 1 });
    sh.greet.forEach((_, i) => add(`shop.${id}.greet.${i}`, 'amulet', `«${sh.title}» — приветствие ${i + 1}`, () => sh.greet[i]!, (v) => (sh.greet[i] = v), { w: 250, lines: 3 }));
    add(`shop.${id}.sold`, 'amulet', `«${sh.title}» — товар уже куплен`, () => sh.sold, (v) => (sh.sold = v), { w: 250, lines: 3 });
    add(`shop.${id}.poor`, 'amulet', `«${sh.title}» — не хватает монет`, () => sh.poor, (v) => (sh.poor = v), { w: 250, lines: 3 });
    add(`shop.${id}.thanks`, 'amulet', `«${sh.title}» — спасибо за покупку`, () => sh.thanks, (v) => (sh.thanks = v), { w: 250, lines: 3 });
  }
  for (const [id, name] of Object.entries(BOSS_NAMES)) add(`boss.${id}.name`, 'boss', `Имя стража в журнале (${id}: ${name})`, () => BOSS_NAMES[id]!, (v) => (BOSS_NAMES[id] = v), { w: 150, lines: 1 });
  for (const id of Object.keys(ITEM_NAMES)) add(`item.${id}`, 'item', `Предмет поручения (${id})`, () => ITEM_NAMES[id]!, (v) => (ITEM_NAMES[id] = v), { w: 150, lines: 1 });
  for (const l of LETTERS) {
    add(`letter.${l.to}.who`, 'item', `Письмо: адресат (для ${NPCS[l.to]?.name ?? l.to})`, () => l.who, (v) => (l.who = v), { w: 220, lines: 1 });
    add(`letter.${l.to}.from`, 'item', `Письмо для ${NPCS[l.to]?.name ?? l.to}: от кого`, () => l.from, (v) => (l.from = v), { w: 220, lines: 1 });
  }
  return out;
}

/** Тексты одной комнаты: название, таблички, подсказки. Ключ таблички — её место (или буква легенды). */
export function roomTextEntries(r: RoomDef): TextEntry[] {
  const out: TextEntry[] = [];
  const where = `${ZONES[r.zone]?.name ?? r.zone} · ${r.name ?? r.id}`;
  if (r.name !== undefined) out.push({ key: `room.${r.id}.name`, group: 'room', where: `Название комнаты (${ZONES[r.zone]?.name ?? r.zone}, ${r.id})`, get: () => r.name ?? '', set: (v) => (r.name = v), fit: { w: 150, lines: 1 }, room: r.id });
  const texts: [string, { text?: unknown; type?: unknown }][] = [];
  for (const e of r.ents ?? []) texts.push([`${e.x}.${e.y}`, e]);
  for (const [ch, e] of Object.entries(r.legend ?? {})) texts.push([ch, e]);
  for (const [at, e] of texts) {
    if (typeof e.text !== 'string') continue;
    if (e.type === 'sign') out.push({ key: `sign.${r.id}.${at}`, group: 'sign', where: `Табличка: ${where}`, get: () => e.text as string, set: (v) => (e.text = v), fit: { w: 170, lines: 4 }, room: r.id });
    else if (e.type === 'hint') out.push({ key: `hint.${r.id}.${at}`, group: 'hint', where: `Подсказка: ${where}`, get: () => e.text as string, set: (v) => (e.text = v), fit: { w: 300, lines: 2 }, keys: true, room: r.id });
  }
  return out;
}

/** Все разговоры: сюжетные (по порядку выбора) и реплики поручений. */
export function talkEntries(): TalkEntry[] {
  const out: TalkEntry[] = [];
  for (const [npc, d] of Object.entries(NPCS)) {
    for (const def of QUEST_TALKS[npc] ?? []) out.push({ id: def.id, npc, kind: 'quest', def });
    for (const def of d.talks) out.push({ id: def.id, npc, kind: 'story', def });
  }
  return out;
}

/** Кто может говорить в разговоре: герой и все персонажи. */
export function speakerIds(): string[] {
  return ['hero', ...Object.keys(NPCS)];
}
