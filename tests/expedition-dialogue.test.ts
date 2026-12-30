import { test, describe, expect, it, vi } from 'vitest';
vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.mock('../src/ui/frame', () => ({ drawFrame: vi.fn(), UI: {} }));
import { newSave } from '../src/game/save';
import { Npc, pickTalk } from '../src/game/entities/npcs';
import type { Play } from '../src/game/play';
import { cityQuote, expeditionConversation, expeditionQuestLines } from '../src/story/expedition-dialogue';
import { lineFour } from '../src/story/line-four';
import { npcPlace, rafikRoom } from '../src/game/lore';
import { getRoom } from '../src/world/world';

describe('Цена света: городские собеседники', () => {
  it('завершает Первый рейс в Сомоне после Дева, не заслоняя признание Сафара', () => {
    const s = newSave();
    const p = { save: s, def: { id: 'c_teahouse' } } as Play;
    Object.assign(s.flags, {
      'boss:serpent': 1, 'boss:dev': 1, 'talk:q_let_bobo': 1, 'talk:line4:firstBus': 1, 'song:water': 1,
    });
    expect(pickTalk(p, 'bobo').key).toBe('talk:b_past');
    s.flags['talk:b_past'] = 1;
    const close = pickTalk(p, 'bobo');
    expect(close.key).toBe('talk:expedition:fare');
    expect(close.gift).toBeUndefined();
    s.flags['talk:expedition:fare'] = 1;
    expect(pickTalk(p, 'bobo')).toMatchObject({ lines: close.lines, key: null });
    expect(expeditionConversation(s, 'bobo', 'ru', 'h_gate')).toBeNull();
  });

  it.each([
    ['ru', /Грот.*налево.*Пещеру пловца.*правой сухой полке.*нырять не нужно/u],
    ['tg', /Ғорча.*ба чап.*Ғори шиновар.*рафи хушки рост.*ғӯта задан лозим нест/u],
    ['en', /Grotto.*left.*Swimmer’s Cave.*dry ledge to the right.*No need to dive/u],
  ] as const)('Ситора объясняет сухой путь к чаше: %s', (lang, expected) => {
    const s = newSave();
    s.flags.l_lantern_lit = 1;
    expect(expeditionConversation(s, 'sitora', lang, 'l_pier')?.lines.at(-1)?.[1]).toMatch(expected);
  });

  it('оставляет перевёрнутую пиалу у окна только в чайхане после знакомства', () => {
    const s = newSave();
    const p = { save: s, def: { id: 'c_teahouse' } } as Play;
    const npc = { id: 'bobo', drawFigure: vi.fn(), drawMarks: vi.fn() } as unknown as Npc;
    const rect = vi.fn();
    const ctx = { fillRect: rect, fillStyle: '' } as unknown as CanvasRenderingContext2D;
    Npc.prototype.render.call(npc, ctx, p, 20, 40);
    expect(rect).not.toHaveBeenCalled();
    s.flags['talk:b1'] = 1;
    Npc.prototype.render.call(npc, ctx, p, 20, 40);
    expect(rect).toHaveBeenCalled();
    const picture = rect.mock.calls.length;
    p.def.id = 'h_gate';
    Npc.prototype.render.call(npc, ctx, p, 20, 40);
    expect(rect.mock.calls).toHaveLength(picture);
  });
  it('не раскрывает путника и сохраняет точную сцену второй пиалы', () => {
    const s = newSave();
    expect(expeditionConversation(s, 'bobo')!.lines.flat().join(' ')).not.toMatch(
      /сорок лет|Фонарь|обещал вернуться/i,
    );
    s.flags['talk:b1'] = 1;
    const tea = expeditionConversation(s, 'bobo')!;
    expect(tea.key).toBe('talk:somon.tea');
    expect(tea.lines.map((r) => r[1])).toEqual([
      'У вас там кто-то сидит?',
      'Где?',
      'Я просто хотел сумку поставить.',
      'У меня за спиной поставь. Там свет загородишь.',
    ]);
    s.flags['talk:somon.tea'] = 1;
    expect(expeditionConversation(s, 'bobo')!.key).toBeNull();
  });

  it('после Змея и вручения письма выбирает разные разговоры', () => {
    const s = newSave();
    s.flags['boss:serpent'] = 1;
    for (const npc of ['rafik', 'bobo']) {
      const after = expeditionConversation(s, npc)!;
      expect(after.lines.flat().join(' ')).not.toMatch(/Телебашн|Насиб/);
      s.flags['talk:q_let_bobo'] = 1;
      expect(expeditionConversation(s, npc)!.lines).not.toEqual(after.lines);
      delete s.flags['talk:q_let_bobo'];
    }
    expect(expeditionConversation(s, 'bobo')!.key).toBe('talk:b2');
  });

  it('не начинает горную цепочку после Змея и не теряет песни импортированного сохранения', () => {
    const s = newSave();
    const tea = getRoom('c_teahouse')!;
    expect(tea.ents?.some(e => e.type === 'npc' && e.id === 'bobo')).toBe(true);
    s.room = tea.id;
    s.visited.push(tea.id);
    const p = { save: s, def: tea, game: { settings: { lang: 'ru' } } } as Play;
    s.bosses.push('serpent');
    s.flags['boss:serpent'] = 1;
    s.flags['talk:b1'] = 1;
    s.flags['talk:somon.tea'] = 1;
    expect(pickTalk(p, 'bobo').key).toBe('talk:b2');
    s.flags['song:water'] = 1;
    expect(pickTalk(p, 'bobo').key).toBe('talk:b_past');
    s.flags['talk:b_past'] = 1;
    for (const boss of ['dev', 'nahang', 'bronze', 'dark', 'leopard']) {
      s.bosses.push(boss);
      s.flags['boss:' + boss] = 1;
    }
    // The six guardian receipt relocates Bobo to the real Hisor gate.
    const destination = npcPlace(s, 'bobo');
    expect(destination?.room).toBe('h_gate');
    p.def = getRoom(destination!.room)!;
    s.room = p.def.id;
    s.visited.push(p.def.id);
    expect(pickTalk(p, 'bobo').gift).toEqual({ song: 'last' });
  });

  it('реальный селектор сохраняет приоритет поручения и его награду', () => {
    const s = newSave();
    const market = getRoom('c_bazaar')!;
    expect(rafikRoom(s)).toBe(market.id);
    expect(market.ents?.some(e => e.type === 'npc' && e.id === 'rafik')).toBe(true);
    s.room = market.id;
    s.visited.push(market.id);
    const p = { save: s, def: market, game: { settings: { lang: 'en' } } } as Play;
    expect(pickTalk(p, 'rafik').key).toBe('talk:r1');
    s.flags['talk:r1'] = 1;
    const letters = pickTalk(p, 'rafik');
    expect(letters.key).toBe('talk:q_letters');
    expect(letters.gift).toEqual({ quest: 'letters' });
    expect(letters.lines.flat().join(' ')).toContain('Eight letters');
    s.flags['talk:q_letters'] = 1;
    s.flags['q:letters'] = 1;
    s.flags.c_dispatch_done = 1;
    expect(pickTalk(p, 'rafik').key).toBe('talk:expedition:restored');
    s.flags['qi:let_bobo'] = 1;
    const tea = getRoom('c_teahouse')!;
    expect(tea.ents?.some(e => e.type === 'npc' && e.id === 'bobo')).toBe(true);
    p.def = tea;
    s.room = tea.id;
    s.visited.push(tea.id);
    const delivery = pickTalk(p, 'bobo');
    expect(delivery.key).toBe('talk:q_let_bobo');
    expect(delivery.gift).toBeDefined();
    expect(delivery.lines.flat().join(' ')).toContain('signature must be mine');
  });
  it('сохраняет ключ первого разговора Рафика для поручения писем', () => {
    const s = newSave();
    const talk = expeditionConversation(s, 'rafik')!;
    expect(talk.key).toBe('talk:r1');
    expect(talk.lines.flat().join(' ')).toContain('Четвёртая линия');
    expect(talk.lines.flat().join(' ')).not.toContain('Лежала на крыше');
    expect(s.flags['talk:r1']).toBeUndefined();
    s.flags['talk:r1'] = 1;
    expect(expeditionConversation(s, 'rafik')!.key).toBeNull();
  });

  it('вспоминает обрыв вызова до адреса, а не просьбу постучать в трубку', () => {
    const s = newSave();
    for (const [lang, lost, address] of [
      ['ru', /связь оборвалась|в трубке затрещало/i, /адрес/i],
      ['tg', /алоқа канда шуд|хиширрос омад/i, /суроға/i],
      ['en', /line cut out|static/i, /address/i],
    ] as const) {
      const toRafik = expeditionConversation(s, 'rafik', lang)!.lines.find(([who]) => who === 'hero')![1];
      const toSeda = lineFour('desk', lang).find(({ who }) => who === 'hero')!.text;
      for (const courier of [toRafik, toSeda]) {
        expect(courier).toMatch(lost);
        expect(courier).toMatch(address);
        expect(courier).not.toMatch(/стук|тақ-тақ|knock/i);
      }
    }
  });

  it('отличает вызов, исправную линию и выслушанного человека', () => {
    const s = newSave();
    s.flags.c_dispatch_called = 1;
    expect(expeditionConversation(s, 'rafik')!.key).toBe('talk:expedition:called');
    s.flags.c_dispatch_done = 1;
    const restored = expeditionConversation(s, 'rafik')!;
    expect(restored.key).toBe('talk:expedition:restored');
    expect(restored.lines.flat().join(' ')).toContain('пока никто не выслушал');
    s.flags.c_caller_met = 1;
    expect(expeditionConversation(s, 'rafik')!.key).toBe('talk:expedition:met');
    expect(expeditionConversation(s, 'bobo')!.key).toBe('talk:expedition:tea_return');
    s.flags['boss:serpent'] = 1;
    expect(expeditionConversation(s, 'bobo')!.key).toBe('talk:b2');
    expect(expeditionConversation(s, 'bobo')!.lines.flat().join(' ')).toContain('Манижа');
  });

  it('не возвращает старые непрочитанные этапы после позднего визита', () => {
    const s = newSave();
    s.flags.c_caller_met = 1;
    s.flags['talk:expedition:met'] = 1;
    expect(expeditionConversation(s, 'rafik')!.key).toBeNull();
    expect(expeditionConversation(s, 'rafik')!.lines.flat().join(' ')).toContain('Хорошо, что ты дошёл');
  });

  it('оставляет дальнейшие награды, песни и других персонажей основному селектору', () => {
    const s = newSave();
    expect(expeditionConversation(s, 'seda')).toBeNull();
    s.flags['boss:dev'] = 1;
    expect(expeditionConversation(s, 'bobo')).toBeNull();
    expect(expeditionConversation(s, 'rafik')).toBeNull();
    expect(expeditionQuestLines('q_chain')).toBeNull();
  });

  it.each(['ru', 'tg', 'en'])('все этапы и почта доступны на языке %s', (lang) => {
    const s = newSave();
    const stages = [
      {},
      { c_dispatch_called: 1 },
      { c_dispatch_done: 1 },
      { c_caller_met: 1 },
      { 'boss:serpent': 1 },
    ];
    for (const flags of stages) {
      Object.assign(s.flags, flags);
      for (const npc of ['rafik', 'bobo']) {
        const talk = expeditionConversation(s, npc, lang)!;
        expect(talk.lines.length).toBeGreaterThan(1);
        for (const [who, text] of talk.lines) {
          expect(['hero', npc]).toContain(who);
          expect(text.length).toBeGreaterThan(10);
          if (lang === 'en') expect(text).not.toMatch(/[А-Яа-яЁё]/);
        }
      }
    }
    for (const key of ['q_letters', 'q_let_bobo'])
      expect(expeditionQuestLines(key, lang)!.length).toBeGreaterThan(1);
  });
});

test('journal quotes come from heard dialogue, including the switchboard and the shutter', () => {
  const s = newSave();
  for (const who of ['seda', 'signmaker', 'rafik', 'bobo']) expect(cityQuote(s, who, 'ru')).toBe('');
  s.flags['talk:b1'] = 1;
  s.flags['talk:somon.tea'] = 1;
  s.flags['talk:r1'] = 1;
  s.flags['talk:line4:desk'] = 1;
  expect(cityQuote(s, 'bobo', 'ru')).toContain('свет загородишь');
  expect(cityQuote(s, 'rafik', 'ru')).toContain('знак ветра');
  expect(cityQuote(s, 'seda', 'ru')).toContain('на крыше');
  s.flags.c_caller_shutter = 1;
  expect(cityQuote(s, 'signmaker', 'ru')).toBe('Подожди. Ногу переставлю.');
  s.flags.c_caller_met = 1;
  s.flags.c_dispatch_done = 1;
  const checkpoint = structuredClone(s);
  expect(cityQuote(s, 'signmaker', 'ru')).toContain('Пальцы');
  expect(cityQuote(s, 'seda', 'en')).toContain('sign');
  expect(cityQuote(s, 'seda', 'tg')).not.toBe(cityQuote(s, 'seda', 'ru'));
  expect(s).toEqual(checkpoint);
});
