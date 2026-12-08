/**
 * Каталог сюжета: всё, что в игре можно переписать, не трогая код.
 * Одиночные строки (имена, таблички, фрески, концовки…) — с ключом, чтением и записью;
 * разговоры — списком, по персонажам. Каталогом пользуются набор сюжета (`pack.ts`) и редактор.
 */
import { ABILITY_INFO } from './abilities';
import { ENDING, FRESCOES, NPCS, SONG, type Gift, type Talk } from '../game/lore';
import { ITEM_NAMES, LETTERS, QUEST_TALKS, QUESTS } from '../game/quests';
import { allRooms } from '../world/world';
import { ZONES, type ZoneId } from '../world/zones';

export type Group = 'npc' | 'quest' | 'fresco' | 'song' | 'zone' | 'room' | 'sign' | 'hint' | 'ending' | 'ability' | 'item';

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
}

export interface TalkEntry {
  id: string;
  npc: string;
  /** story — по ходу сюжета; quest — реплика поручения (идёт вперёд сюжетных). */
  kind: 'story' | 'quest';
  def: { id: string; when: string; lines: Talk; gift?: Gift; repeat?: boolean };
}

const zoneOf = (id: ZoneId): string => ZONES[id].name;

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
  for (const r of allRooms()) {
    if (r.name !== undefined) add(`room.${r.id}.name`, 'room', `Название комнаты (${zoneOf(r.zone)}, ${r.id})`, () => r.name ?? '', (v) => (r.name = v), { w: 150, lines: 1 });
    const texts: [string, { text?: unknown; type?: unknown }][] = [];
    for (const e of r.ents ?? []) texts.push([`${e.x}.${e.y}`, e]);
    for (const [ch, e] of Object.entries(r.legend ?? {})) texts.push([ch, e]);
    for (const [at, e] of texts) {
      if (typeof e.text !== 'string') continue;
      const where = `${zoneOf(r.zone)} · ${r.name ?? r.id}`;
      if (e.type === 'sign') add(`sign.${r.id}.${at}`, 'sign', `Табличка: ${where}`, () => e.text as string, (v) => (e.text = v), { w: 170, lines: 4 });
      else if (e.type === 'hint') add(`hint.${r.id}.${at}`, 'hint', `Подсказка: ${where}`, () => e.text as string, (v) => (e.text = v), { w: 300, lines: 2 }, true);
    }
  }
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
  for (const id of Object.keys(ITEM_NAMES)) add(`item.${id}`, 'item', `Предмет поручения (${id})`, () => ITEM_NAMES[id]!, (v) => (ITEM_NAMES[id] = v), { w: 150, lines: 1 });
  for (const l of LETTERS) {
    add(`letter.${l.to}.who`, 'item', `Письмо: адресат (для ${NPCS[l.to]?.name ?? l.to})`, () => l.who, (v) => (l.who = v), { w: 220, lines: 1 });
    add(`letter.${l.to}.from`, 'item', `Письмо для ${NPCS[l.to]?.name ?? l.to}: от кого`, () => l.from, (v) => (l.from = v), { w: 220, lines: 1 });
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
