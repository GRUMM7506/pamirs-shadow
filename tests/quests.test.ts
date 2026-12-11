import { describe, expect, it } from 'vitest';
import { allRooms } from '../src/world/world';
import { parseRoom } from '../src/world/room';
import { hasGlyph } from '../src/gfx/font';
import { NPCS } from '../src/game/lore';
import { newSave, type SaveData } from '../src/game/save';
import {
  applyQuestGift,
  BREAD_FRAMES,
  breadLeft,
  EDGE_KEY,
  FLAG_SPOTS,
  flagsPlanted,
  HUNT_GOAL,
  ITEM_NAMES,
  LETTERS,
  lettersDelivered,
  lettersFound,
  QUEST_TALKS,
  QUESTS,
  questById,
  questsDone,
  questState,
  questTalk,
} from '../src/game/quests';

const ents = allRooms().flatMap((r) => parseRoom(r).ents.map((e) => ({ ...e, room: r.id }) as { type: string; x: number; y: number; w?: number; h?: number; room: string; id?: unknown }));

/** Поговорить: прочитать реплику поручения и принять подарок. Возвращает id реплики. */
function talk(s: SaveData, npc: string): string | null {
  const t = questTalk(s, npc);
  if (!t) return null;
  s.flags['talk:' + t.id] = 1;
  if (t.gift) applyQuestGift(s, t.gift);
  return t.id;
}
const quest = (id: string) => questById(id)!;

describe('поручения', () => {
  it('двадцать одно поручение, у каждого есть заказчик, и в начале о них не знают', () => {
    expect(QUESTS.length).toBe(21);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
    const s = newSave();
    for (const q of QUESTS) {
      expect(NPCS[q.giver], q.id).toBeDefined();
      expect(questState(s, q), q.id).toBe('unknown');
      expect(q.hint(s).length, q.id).toBeGreaterThan(10);
    }
    expect(questsDone(s)).toEqual([0, 21]);
  });

  it('реплики: говорят только знакомые лица, id не повторяются, все буквы есть в шрифте', () => {
    const ids = new Set<string>();
    const texts: string[] = [];
    for (const [npc, list] of Object.entries(QUEST_TALKS)) {
      expect(NPCS[npc], npc).toBeDefined();
      for (const t of list) {
        expect(t.id.startsWith('q_'), t.id).toBe(true);
        expect(ids.has(t.id), t.id).toBe(false);
        ids.add(t.id);
        for (const [who, text] of t.lines) {
          expect(who === 'hero' || who === npc, `${t.id}: ${who}`).toBe(true);
          texts.push(text);
        }
        if (t.gift?.quest) expect(questById(t.gift.quest), t.id).toBeDefined();
        if (t.gift?.done) expect(questById(t.gift.done), t.id).toBeDefined();
      }
    }
    const s = newSave();
    for (const q of QUESTS) texts.push(q.name, q.hint(s), q.after, q.reward);
    for (const l of LETTERS) texts.push(l.who, l.from);
    texts.push(...Object.values(ITEM_NAMES), ...FLAG_SPOTS.map((f) => f.where));
    for (const text of texts) for (const ch of text) if (ch !== ' ') expect(hasGlyph(ch), `«${ch}» в «${text}»`).toBe(true);
    // ни одна реплика истории не носит id поручения
    for (const d of Object.values(NPCS)) for (const t of d.talks) expect(ids.has(t.id), t.id).toBe(false);
  });

  it('воду для загона Умед просит после знакомства и не вместо награды за ягнят', () => {
    const s = newSave();
    const q = quest('asht_water');
    s.flags['talk:u1'] = 1;
    expect(questTalk(s, 'umed')).toBeUndefined();
    s.abilities.push('swim');
    for (const id of ['trail', 'pasture', 'orchard', 'salt', 'fold']) s.flags['lamb:' + id] = 1;
    expect(questTalk(s, 'umed')).toBeUndefined();
    s.flags['lambs:reward'] = 1;
    expect(talk(s, 'umed')).toBe('q_asht_water_start');
    expect(q.progress?.(s)).toEqual([0, 2]);
    expect(q.hint(s)).toContain('дно');
    s.flags.a_water_pin = 1;
    expect(q.hint(s)).toContain('кран');
    expect(talk(s, 'umed')).toBeNull();
    s.flags.a_water_flowing = 1;
    expect(talk(s, 'umed')).toBe('q_asht_water_done');
    expect(talk(s, 'umed')).toBeNull();
    expect(questState(s, q)).toBe('done');
  });

  it('Огонь для тех, кто внизу: нужен чароғ и нить света, награда выдаётся один раз', () => {
    const s = newSave();
    const q = quest('observatory');
    s.abilities.push('light');
    expect(talk(s, 'astronom')).toBeNull();
    s.abilities.push('hook');
    expect(talk(s, 'astronom')).toBe('q_observatory_start');
    expect(q.progress?.(s)).toEqual([0, 2]);
    expect(talk(s, 'astronom')).toBeNull();
    s.flags.p_observatory_shutter = 1;
    expect(q.hint(s)).toContain('линзе');
    s.flags.p_observatory_beacon = 1;
    expect(q.progress?.(s)).toEqual([2, 2]);
    expect(talk(s, 'astronom')).toBe('q_observatory_done');
    expect(questState(s, q)).toBe('done');
    expect(talk(s, 'astronom')).toBeNull();
  });
  it('Две насечки: только с чароғом, завершение доступно и после переезда Вадима', () => {
    const s = newSave();
    const q = quest('fann_trail');
    expect(talk(s, 'spelunker')).toBeNull();
    s.abilities.push('light');
    expect(talk(s, 'spelunker')).toBe('q_fann_trail_start');
    expect(q.progress?.(s)).toEqual([0, 4]);
    s.flags.k_trail_chalk = s.flags.k_trail_rim = 1;
    expect(q.hint(s)).toContain('двойной насечке');
    s.flags.k_trail_aligned = s.flags.k_trail_rope = 1;
    s.flags['boss:dark'] = 1;
    expect(q.hint(s)).toContain('в Душанбе');
    expect(talk(s, 'spelunker')).toBe('q_fann_trail_done');
    expect(questState(s, q)).toBe('done');
    expect(talk(s, 'spelunker')).toBeNull();
  });
  it('Затопленный дом: воздушная ниша, створка, отметки и оттиск', () => {
    const s = newSave();
    const q = quest('flooded_home');
    s.flags['q:flooded_home'] = 1;
    expect(q.progress?.(s)).toEqual([0, 3]);
    expect(q.hint(s)).toContain('воздушной нише');
    s.flags.l_home_kitchen_seen = 1;
    expect(q.hint(s)).toContain('скобу');
    s.flags.l_home_raft_raised = 1;
    expect(q.hint(s)).toContain('сухой полке');
    s.flags.l_home_rubbing = 1;
    expect(q.progress?.(s)).toEqual([3, 3]);
    expect(q.hint(s)).toContain('Гулчехре');
    expect(questState(s, q)).toBe('active');
    s.flags['q:flooded_home'] = 2;
    expect(questState(s, q)).toBe('done');
  });
  it('Пятый рейтинг: журнал ведёт к турникету, рычагу, колесу и обратно', () => {
    const s = newSave();
    const q = quest('rafik_rating');
    s.flags['q:rafik_rating'] = 1;
    expect(q.progress?.(s)).toEqual([0, 2]);
    expect(q.hint(s)).toContain('турникета');
    s.flags.c_rating_report = 1;
    expect(q.hint(s)).toContain('Рычаг');
    s.flags.c_rating_gate = 1;
    expect(q.hint(s)).toContain('толкай');
    s.flags.c_rating_wheel = 1;
    expect(q.progress?.(s)).toEqual([2, 2]);
    expect(q.hint(s)).toContain('переговорнику');
    expect(questState(s, q)).toBe('active');
    s.flags['q:rafik_rating'] = 2;
    expect(questState(s, q)).toBe('done');
  });
  it('Белое пятно: журнал не теряет наблюдения, сделанные в любом порядке', () => {
    const s = newSave();
    const q = quest('tugai_survey');
    s.flags['q:tugai_survey'] = 1;
    expect(q.progress?.(s)).toEqual([0, 2]);
    s.flags.t_survey_reeds = 1;
    expect(q.hint(s)).toContain('гнёзда');
    s.flags.t_survey_bridge = 1;
    expect(q.progress?.(s)).toEqual([2, 2]);
    expect(q.hint(s)).toContain('без средней опоры');
    expect(q.hint(s)).toContain('гнёзда');
    s.flags.t_survey_route = 1;
    expect(q.hint(s)).toContain('Арзу');
    expect(questState(s, q)).toBe('active');
    s.flags['q:tugai_survey'] = 2;
    expect(questState(s, q)).toBe('done');
  });
  it('Вес слова: отдельное поручение, журнал различает взвешивания, ремонт и проверку', () => {
    const s = newSave();
    const q = quest('market_measure');
    s.flags['q:market_measure'] = 1;
    expect(q.progress?.(s)).toEqual([0, 2]);
    s.flags.r_measure_right = 1;
    expect(q.progress?.(s)).toEqual([1, 2]);
    s.flags.r_measure_left = 1;
    expect(q.hint(s)).toContain('клин');
    s.flags.r_measure_pin = 1;
    expect(q.hint(s)).toContain('ещё раз');
    s.flags.r_measure_verified = 1;
    expect(q.hint(s)).toContain('Заррине');
    expect(questState(s, q)).toBe('active');
    s.flags['q:market_measure'] = 2;
    expect(questState(s, q)).toBe('done');
  });
  it('последний помол: журнал ведёт через муфту и стопор, мешок можно найти до просьбы', () => {
    const s = newSave();
    const q = quest('mill_flour');
    expect(talk(s, 'halim')).toBe('q_mill_start');
    expect(questState(s, q)).toBe('active');
    expect(q.hint(s)).toContain('Шахту противовеса');
    s.flags.mill_clutch = 1;
    expect(q.hint(s)).toContain('стопор');
    s.flags.mill_brake = 1;
    expect(q.hint(s)).toContain('Сушильной галерее');
    s.flags['qi:mill_flour'] = 1;
    expect(q.hint(s)).toContain('Халиму');
    expect(talk(s, 'halim')).toBe('q_mill_return');
    expect(questState(s, q)).toBe('done');
    expect(talk(s, 'halim')).toBe('q_mill_after');
    expect(questTalk(s, 'halim')?.gift?.coins).toBeUndefined();
    const early = newSave();
    early.flags['qi:mill_flour'] = 1;
    expect(questState(early, q)).toBe('active');
    expect(talk(early, 'halim')).toBe('q_mill_return');
    expect(questState(early, q)).toBe('done');
  });

  it('письма: восемь конвертов, каждый в своём тайнике и для своего адресата', () => {
    const items = ents.filter((e) => e.type === 'qitem' && String(e.id).startsWith('let_'));
    expect(items.map((e) => String(e.id)).sort()).toEqual(LETTERS.map((l) => 'let_' + l.to).sort());
    for (const it of items) {
      const sec = ents.find((e) => e.type === 'secret' && e.room === it.room)!;
      expect(sec, it.room).toBeDefined();
      // конверт лежит внутри зоны тайника
      expect(it.x >= sec.x && it.x < sec.x + sec.w! && it.y >= sec.y && it.y < sec.y + sec.h!, it.room).toBe(true);
    }
    for (const l of LETTERS) expect(QUEST_TALKS[l.to]!.some((t) => t.id === 'q_let_' + l.to), l.to).toBe(true);
  });

  it('сумка Рафика: взять, найти, разнести, отчитаться', () => {
    const s = newSave();
    expect(talk(s, 'rafik')).toBeNull(); // сначала знакомство
    s.flags['talk:r1'] = 1;
    expect(talk(s, 'rafik')).toBe('q_letters');
    expect(questState(s, quest('letters'))).toBe('active');
    expect(talk(s, 'rafik')).toBeNull();
    expect(talk(s, 'kampir')).toBeNull(); // письма ещё нет
    for (const l of LETTERS) s.flags['qi:let_' + l.to] = 1;
    expect(lettersFound(s)).toBe(8);
    expect(lettersDelivered(s)).toBe(0);
    for (const l of LETTERS) expect(talk(s, l.to), l.to).toBe('q_let_' + l.to);
    expect(lettersDelivered(s)).toBe(8);
    expect(quest('letters').progress!(s)).toEqual([8, 8]);
    expect(talk(s, 'rafik')).toBe('q_letters_done');
    expect(questState(s, quest('letters'))).toBe('done');
    expect(talk(s, 'rafik')).toBeNull();
  });

  it('письмо, найденное до разговора с Рафиком, всё равно можно отнести', () => {
    const s = newSave();
    s.flags['qi:let_bobo'] = 1;
    expect(questState(s, quest('letters'))).toBe('active');
    expect(talk(s, 'bobo')).toBe('q_let_bobo');
    expect(QUEST_TALKS.bobo!.find((t) => t.id === 'q_let_bobo')!.gift).toEqual({ coins: 25 });
  });

  it('лепёшки: горячие две с половиной минуты, остыли — Бибигул печёт снова', () => {
    const s = newSave();
    s.flags['talk:k2'] = 1;
    expect(talk(s, 'sogdian')).toBeNull();
    expect(talk(s, 'kampir')).toBe('q_bread');
    expect(breadLeft(s)).toBe(BREAD_FRAMES);
    expect(talk(s, 'kampir')).toBeNull(); // пока несёт — добавки нет
    s.time += BREAD_FRAMES; // не успел
    expect(breadLeft(s)).toBe(0);
    expect(talk(s, 'sogdian')).toBeNull();
    expect(quest('bread').hint(s)).toContain('остыли');
    expect(talk(s, 'kampir')).toBe('q_bread_again');
    s.time += BREAD_FRAMES;
    expect(talk(s, 'kampir')).toBe('q_bread_again'); // и ещё раз
    s.time += 60 * 60;
    expect(breadLeft(s)).toBe(BREAD_FRAMES - 3600);
    expect(talk(s, 'sogdian')).toBe('q_bread_done');
    expect(questState(s, quest('bread'))).toBe('done');
    expect(breadLeft(s)).toBe(0);
    expect(talk(s, 'kampir')).toBeNull();
  });

  it('из рук в руки: термос → кристалл → звёздная карта → тропа → награда', () => {
    const s = newSave();
    s.flags['talk:b1'] = 1;
    expect(talk(s, 'bobo')).toBeNull(); // до первого стража не просит
    s.bosses.push('serpent');
    expect(talk(s, 'bobo')).toBe('q_chain');
    const q = quest('chain');
    expect(q.progress!(s)).toEqual([0, 4]);
    expect(talk(s, 'astronom')).toBeNull(); // через голову не прыгнуть
    expect(talk(s, 'spelunker')).toBe('q_chain_1');
    expect(q.hint(s)).toContain('Фарход');
    expect(talk(s, 'astronom')).toBe('q_chain_2');
    expect(talk(s, 'bolo')).toBe('q_chain_3');
    expect(q.progress!(s)).toEqual([3, 4]);
    expect(talk(s, 'bobo')).toBe('q_chain_done');
    expect(q.progress!(s)).toEqual([4, 4]);
    expect(questState(s, q)).toBe('done');
  });

  it('поплавок лежит в тайнике под водой в Камышах, рыбак берёт его и без просьбы', () => {
    const fl = ents.filter((e) => e.type === 'qitem' && e.id === 'float');
    expect(fl.length).toBe(1);
    expect(fl[0]!.room).toBe('l_reeds');
    const s = newSave();
    s.flags['talk:f1'] = 1;
    s.flags['qi:float'] = 1;
    expect(talk(s, 'baliqchi')).toBe('q_float_done');
    expect(questState(s, quest('float'))).toBe('done');
    expect(talk(s, 'baliqchi')).toBeNull(); // просить уже не о чем
  });

  it('охота: егерь ждёт дюжину', () => {
    const s = newSave();
    s.flags['talk:sf1'] = 1;
    expect(talk(s, 'safar')).toBe('q_hunt');
    s.flags['qk:hunt'] = HUNT_GOAL - 1;
    expect(talk(s, 'safar')).toBeNull();
    s.flags['qk:hunt'] = HUNT_GOAL;
    expect(quest('hunt').progress!(s)).toEqual([12, 12]);
    expect(talk(s, 'safar')).toBe('q_hunt_done');
  });

  it('флажки: три тура на трёх высотах', () => {
    const spots = ents.filter((e) => e.type === 'flagspot');
    expect(spots.map((e) => String(e.id)).sort()).toEqual(FLAG_SPOTS.map((f) => f.id).sort());
    expect(new Set(spots.map((e) => e.room)).size).toBe(3);
    const s = newSave();
    // кто пришёл к Мадине уже после барса и первый разговор пропустил — флажки всё равно получит
    const late = newSave();
    late.flags['talk:a3'] = 1;
    expect(talk(late, 'alpinist')).toBe('q_flags');
    s.flags['talk:a2'] = 1;
    expect(talk(s, 'alpinist')).toBe('q_flags');
    for (const f of FLAG_SPOTS.slice(0, 2)) s.flags['qi:flag_' + f.id] = 1;
    expect(flagsPlanted(s)).toBe(2);
    expect(talk(s, 'alpinist')).toBeNull();
    s.flags['qi:flag_' + FLAG_SPOTS[2]!.id] = 1;
    expect(talk(s, 'alpinist')).toBe('q_flags_done');
  });

  it('край света — настоящий тайник на востоке верхней тропы Памира', () => {
    const sec = ents.find((e) => e.type === 'secret' && `secret:${e.room}:${e.x},${e.y}` === EDGE_KEY);
    expect(sec).toBeDefined();
    const edge = allRooms().find((r) => r.id === sec!.room)!;
    expect(edge.id).toBe('p_wind');
    // Служебные комнаты идут на восток по нижней тропе, но не с уступа тайника.
    expect(edge.rows.slice(4, 9).every((row) => row.endsWith('#'))).toBe(true);
    expect(edge.rows[14]?.endsWith('.')).toBe(true);
    const s = newSave();
    s.flags['talk:z1'] = 1;
    expect(talk(s, 'bolo')).toBe('q_edge');
    expect(talk(s, 'bolo')).toBeNull();
    s.collected.push(EDGE_KEY);
    expect(talk(s, 'bolo')).toBe('q_edge_done');
    expect(questState(s, quest('edge'))).toBe('done');
  });

  it('старые дела тоже в журнале: посылка, песня, фрески, ягнята', () => {
    const s = newSave();
    s.flags['talk:r1'] = 1;
    expect(questState(s, quest('parcel'))).toBe('active');
    s.flags['talk:r5'] = 1;
    expect(questState(s, quest('parcel'))).toBe('done');
    s.flags['song:water'] = 1;
    expect(quest('song').progress!(s)).toEqual([1, 7]);
    s.flags['talk:u1'] = 1;
    expect(questState(s, quest('lambs'))).toBe('active');
    s.frescoes.push('varzob_river');
    expect(questState(s, quest('frescoes'))).toBe('active');
  });
});
