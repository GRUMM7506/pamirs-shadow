/** Сюжет как данные: язык условий, каталог текстов, набор сюжета из редактора. */
import { afterEach, describe, expect, it } from 'vitest';
import { ENDING, FRESCOES, NPCS } from '../src/game/lore';
import { QUEST_TALKS, QUESTS } from '../src/game/quests';
import { newSave, type SaveData } from '../src/game/save';
import { talkEntries, textEntries } from '../src/story/catalog';
import { checkCond, condRefs, describeCond, test as cond } from '../src/story/cond';
import { applyPack, checkPack, emptyPack, packSize, readPack, textIssues, type StoryPack } from '../src/story/pack';
import shipped from '../src/story/story.json';
import { allRooms } from '../src/world/world';

const save = (f: (s: SaveData) => void = () => undefined): SaveData => {
  const s = newSave();
  f(s);
  return s;
};

describe('язык условий', () => {
  it('атомы читают сохранение', () => {
    const s = save((x) => {
      x.abilities.push('dash');
      x.flags['boss:dev'] = 1;
      x.flags['talk:r1'] = 1;
      x.flags['qi:thermos'] = 1;
      x.flags['q:letters'] = 1;
      x.flags['q:bread'] = 2;
      x.flags['song:water'] = 1;
      x.flags['story:met'] = 1;
      x.frescoes.push('pamir_star');
      x.visited.push('c_roof');
      x.bosses.push('dev');
      x.coins = 40;
    });
    for (const ok of ['always', 'has:dash', 'boss:dev', 'talk:r1', 'item:thermos', 'song:water', 'fresco:pamir_star', 'room:c_roof', 'flag:story:met', 'quest:letters', 'quest:letters=active', 'quest:bread=done', 'quest:hunt=none', 'bosses = 1', 'bosses >= 1', 'coins > 39', 'coins != 0', 'frescoes']) {
      expect(cond(ok, s), ok).toBe(true);
    }
    for (const no of ['has:hook', 'boss:nahang', 'talk:r2', 'item:float', 'quest:letters=done', 'quest:hunt', 'bosses > 1', 'coins < 40', 'flag:story:other', 'secrets']) {
      expect(cond(no, s), no).toBe(false);
    }
  });

  it('связки и скобки: «не» сильнее «и», «и» сильнее «или»', () => {
    const s = save((x) => x.abilities.push('dash'));
    expect(cond('has:dash & !boss:dev', s)).toBe(true);
    expect(cond('!has:dash & !boss:dev', s)).toBe(false);
    expect(cond('has:hook | has:dash & !boss:dev', s)).toBe(true);
    expect(cond('(has:hook | has:dash) & boss:dev', s)).toBe(false);
    expect(cond('!(has:hook | boss:dev)', s)).toBe(true);
    expect(cond('!!has:dash', s)).toBe(true);
  });

  it('ошибки объясняются по-русски', () => {
    expect(checkCond('has:dash & !boss:dev')).toBeNull();
    for (const bad of ['', 'has:', 'has:dash &', '(has:dash', 'nope', 'bosses >=', 'quest:letters=soon', 'who:rafik', 'has:dash boss:dev']) {
      const e = checkCond(bad);
      expect(e, bad).toBeTypeOf('string');
      expect(e, bad).toMatch(/[а-яё]/);
    }
  });

  it('пересказ для редактора', () => {
    expect(describeCond('always')).toBe('всегда');
    expect(describeCond('has:dash & !boss:dev', { ability: { dash: 'Рывок' }, boss: { dev: 'Дев моста' } })).toBe('есть способность «Рывок» и ещё не побеждён Дев моста');
    expect(describeCond('bosses >= 4')).toBe('побеждено стражей: не меньше 4');
    expect(describeCond('!(has:hook | boss:dev)')).toBe('нет способности «hook» и ещё не побеждён dev');
    expect(describeCond('quest:letters=none', { quest: { letters: 'Сумка Рафика' } })).toBe('поручение «Сумка Рафика» ещё не взято');
  });

  it('ссылки условия — чтобы поймать опечатку в наборе', () => {
    expect(condRefs('has:dash & (boss:dev | !talk:r1) & bosses >= 2')).toEqual([
      { kind: 'has', id: 'dash' },
      { kind: 'boss', id: 'dev' },
      { kind: 'talk', id: 'r1' },
    ]);
  });

  it('все условия встроенного сюжета разбираются и ссылаются на существующее', () => {
    const p = emptyPack();
    // «изменить» каждое условие на само себя — проверка набора пройдётся по всем
    for (const t of talkEntries()) p.talks[t.id] = { when: t.def.when };
    expect(checkPack(p).filter((i) => i.level === 'error')).toEqual([]);
  });

  it('встроенный сюжет ведёт себя как раньше', () => {
    const fits = (npc: string, id: string, s: SaveData): boolean => cond(NPCS[npc]!.talks.find((t) => t.id === id)!.when, s);
    const s = save();
    expect(fits('rafik', 'r1', s)).toBe(true);
    expect(fits('rafik', 'r2', s)).toBe(false);
    s.abilities.push('dash');
    expect(fits('rafik', 'r1', s)).toBe(false);
    expect(fits('rafik', 'r2', s)).toBe(true);
    s.flags['boss:dev'] = 1;
    expect(fits('rafik', 'r2', s)).toBe(false);
    expect(fits('rafik', 'r3', s)).toBe(true);
    // поручение Рафика: после первого разговора, пока не закрыто
    const q = QUEST_TALKS.rafik!.find((t) => t.id === 'q_letters')!;
    expect(cond(q.when, s)).toBe(false);
    s.flags['talk:r1'] = 1;
    expect(cond(q.when, s)).toBe(true);
    s.flags['q:letters'] = 2;
    expect(cond(q.when, s)).toBe(false);
    // письмо на руках у адресата
    const let1 = QUEST_TALKS.kampir!.find((t) => t.id === 'q_let_kampir')!;
    expect(cond(let1.when, s)).toBe(false);
    s.flags['qi:let_kampir'] = 1;
    expect(cond(let1.when, s)).toBe(true);
  });
});

describe('каталог сюжета', () => {
  it('ключи текстов не повторяются, id разговоров — тоже', () => {
    const keys = textEntries().map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    const ids = talkEntries().map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('в каталоге есть всё, из чего сложен сюжет', () => {
    const keys = new Set(textEntries().map((e) => e.key));
    for (const k of ['npc.rafik.name', 'quest.letters.name', 'fresco.pamir_star.text', 'song.water', 'zone.city.name', 'zone.city.sub', 'room.c_roof.name', 'ending.plain.0', 'ending.true.0', 'ending.song', 'ability.dash.hint', 'item.thermos', 'letter.kampir.who']) {
      expect(keys.has(k), k).toBe(true);
    }
    // каждая табличка и подсказка из комнат
    const signs = allRooms().flatMap((r) => [...(r.ents ?? []), ...Object.values(r.legend ?? {})].filter((e) => (e.type === 'sign' || e.type === 'hint') && typeof e.text === 'string'));
    expect(textEntries().filter((e) => e.group === 'sign' || e.group === 'hint').length).toBe(signs.length);
    expect(talkEntries().length).toBeGreaterThan(60);
  });

  it('встроенные тексты помещаются в свои окна и набраны знаками шрифта игры', () => {
    const bad = textEntries()
      .flatMap((e) => textIssues(e.get(), undefined, e.keys).map((t) => `${e.key}: ${t}`))
      .filter((t) => t.includes('в шрифте'));
    expect(bad).toEqual([]);
  });
});

describe('набор сюжета', () => {
  // набор меняет данные игры на месте — после каждого теста возвращаем как было
  const texts = new Map(textEntries().map((e) => [e.key, e.get()]));
  const talks = talkEntries().map((t) => ({ t, when: t.def.when, lines: t.def.lines }));
  const lists = Object.entries(NPCS).map(([id, d]) => ({ id, talks: [...d.talks], idle: d.idle }));
  afterEach(() => {
    for (const e of textEntries()) e.set(texts.get(e.key)!);
    for (const { t, when, lines } of talks) {
      t.def.when = when;
      t.def.lines = lines;
    }
    for (const l of lists) {
      NPCS[l.id]!.talks = [...l.talks];
      NPCS[l.id]!.idle = l.idle;
    }
  });

  const pack = (f: (p: StoryPack) => void): StoryPack => {
    const p = emptyPack();
    p.title = 'Проба';
    f(p);
    return p;
  };

  it('файл сюжета в сборке (`src/story/story.json`) — без ошибок: с ошибками игра его не примет', () => {
    const p = readPack(shipped)!;
    expect(p).not.toBeNull();
    expect(checkPack(p).filter((i) => i.level === 'error')).toEqual([]);
    expect(packSize(emptyPack())).toBe(0);
  });

  it('тексты: имя, фреска, зона, концовка, табличка', () => {
    const sign = textEntries().find((e) => e.group === 'sign')!;
    const issues = applyPack(
      pack((p) => {
        p.texts['npc.rafik.name'] = 'Рустам';
        p.texts['fresco.pamir_star.text'] = 'Над горами девять огней.';
        p.texts['zone.city.sub'] = 'Город не спит.';
        p.texts['ending.plain.0'] = 'Тень ушла.';
        p.texts['quest.letters.name'] = 'Почта';
        p.texts[sign.key] = 'Сюда нельзя.';
      }),
    );
    expect(issues).toEqual([]);
    expect(NPCS.rafik!.name).toBe('Рустам');
    expect(FRESCOES.pamir_star!.text).toBe('Над горами девять огней.');
    expect(ENDING.plain[0]).toBe('Тень ушла.');
    expect(QUESTS.find((q) => q.id === 'letters')!.name).toBe('Почта');
    expect(sign.get()).toBe('Сюда нельзя.');
  });

  it('разговор: новые реплики и новое условие; дежурные фразы', () => {
    applyPack(
      pack((p) => {
        p.talks.r1 = { lines: [['rafik', 'Привет.'], ['hero', 'Привет.']], when: 'always' };
        p.idle.rafik = ['Ну?'];
      }),
    );
    const r1 = NPCS.rafik!.talks.find((t) => t.id === 'r1')!;
    expect(r1.lines).toEqual([['rafik', 'Привет.'], ['hero', 'Привет.']]);
    expect(cond(r1.when, save((s) => s.abilities.push('dash')))).toBe(true);
    expect(NPCS.rafik!.idle).toEqual(['Ну?']);
  });

  it('новый разговор встаёт в очередь персонажа и дарит', () => {
    const issues = applyPack(
      pack((p) => {
        p.extra.push({ npc: 'rafik', id: 'rafik_tea', when: 'talk:r1 & !boss:dev', lines: [['rafik', 'Чаю?'], ['hero', 'Давай.']], before: 'r2', coins: 5, flag: 'story:tea' });
        p.extra.push({ npc: 'rafik', id: 'rafik_after', when: 'flag:story:tea', lines: [['rafik', 'Ещё чаю?']] });
      }),
    );
    expect(issues).toEqual([]);
    const ids = NPCS.rafik!.talks.map((t) => t.id);
    expect(ids.indexOf('rafik_tea')).toBe(ids.indexOf('r2') - 1);
    expect(ids.at(-1)).toBe('rafik_after');
    expect(NPCS.rafik!.talks.find((t) => t.id === 'rafik_tea')!.gift).toEqual({ coins: 5, flag: 'story:tea' });
    // новые разговоры видны каталогу (предпросмотр в игре ищет их там)
    expect(talkEntries().some((t) => t.id === 'rafik_after')).toBe(true);
  });

  it('ошибки не дают набору примениться вовсе', () => {
    const cases: [string, (p: StoryPack) => void][] = [
      ['кривое условие', (p) => (p.talks.r1 = { when: 'has:dash &' })],
      ['неизвестный говорящий', (p) => (p.talks.r1 = { lines: [['nobody', 'Эй.']] })],
      ['пустой разговор', (p) => (p.talks.r1 = { lines: [] })],
      ['условие про несуществующего стража', (p) => (p.talks.r1 = { when: 'boss:dragon' })],
      ['условие про несуществующий разговор', (p) => p.extra.push({ npc: 'rafik', id: 'x1', when: 'talk:zzz', lines: [['rafik', 'А.']] })],
      ['занятый id', (p) => p.extra.push({ npc: 'rafik', id: 'r1', when: 'always', lines: [['rafik', 'А.']] })],
      ['id не латиницей', (p) => p.extra.push({ npc: 'rafik', id: 'чай', when: 'always', lines: [['rafik', 'А.']] })],
      ['нет персонажа', (p) => p.extra.push({ npc: 'nobody', id: 'x2', when: 'always', lines: [['rafik', 'А.']] })],
      ['чужая отметка', (p) => p.extra.push({ npc: 'rafik', id: 'x3', when: 'always', lines: [['rafik', 'А.']], flag: 'boss:shadow' })],
      ['чужой формат', (p) => (p.format = 99)],
    ];
    for (const [name, f] of cases) {
      const issues = applyPack(
        pack((p) => {
          p.texts['npc.rafik.name'] = 'Рустам';
          f(p);
        }),
      );
      expect(issues.some((i) => i.level === 'error'), name).toBe(true);
      expect(NPCS.rafik!.name, name).toBe('Рафик');
    }
  });

  it('предупреждения: устаревший ключ, длинная реплика, знак не из шрифта, условие у разговора с наградой', () => {
    const issues = applyPack(
      pack((p) => {
        p.texts['npc.ghost.name'] = 'Призрак';
        p.talks.r1 = { lines: [['rafik', 'слово '.repeat(90)], ['rafik', 'Привет ☃']] };
        p.talks.q_letters = { when: 'always' };
        p.talks.gone = { lines: [['rafik', 'А.']] };
      }),
    );
    expect(issues.every((i) => i.level === 'warn')).toBe(true);
    const text = issues.map((i) => `${i.at}: ${i.text}`).join('\n');
    expect(text).toContain('npc.ghost.name: в игре нет такого текста');
    expect(text).toMatch(/r1: реплика 1: длинно/);
    expect(text).toMatch(/r1: реплика 2: в шрифте игры нет знаков: ☃/);
    expect(text).toContain('q_letters: условие изменено у разговора');
    expect(text).toContain('gone: в игре нет такого разговора');
    // остальное применилось
    expect(NPCS.rafik!.talks.find((t) => t.id === 'r1')!.lines[1]![1]).toBe('Привет ☃');
  });

  it('чтение файла: мусор — не набор, лишнее отбрасывается', () => {
    expect(readPack(null)).toBeNull();
    expect(readPack('story')).toBeNull();
    expect(readPack({ title: 'без формата' })).toBeNull();
    const p = readPack({ format: 1, title: 'Т', texts: { a: 'б', n: 5 }, talks: { r1: { lines: [['rafik', 'А.'], ['x']] }, r2: { when: 'always', lines: [['rafik', 'Б.']] } }, extra: [{ npc: 'rafik' }, { npc: 'rafik', id: 'ok', lines: [['rafik', 'В.']], coins: 3.7 }], idle: { rafik: ['а', 1] } })!;
    expect(p.texts).toEqual({ a: 'б' });
    expect(p.talks.r1).toEqual({});
    expect(p.talks.r2).toEqual({ when: 'always', lines: [['rafik', 'Б.']] });
    expect(p.extra).toEqual([{ npc: 'rafik', id: 'ok', when: 'always', lines: [['rafik', 'В.']], coins: 3 }]);
    expect(p.idle).toEqual({ rafik: ['а'] });
  });
});
