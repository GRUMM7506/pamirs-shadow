import './helpers/archive169';
import { setLang } from '../src/ui/i18n';
import { OBSERVATORY as O } from '../src/world/observatory';
import { describe, expect, it } from 'vitest';
import { allRooms } from '../src/world/world';
import { parseRoom } from '../src/world/room';
import { NPCS } from '../src/game/lore';
import { newSave, type SaveData } from '../src/game/save';
import { applyQuestGift, EDGE_KEY, QUESTS, questById, questsDone, questsForJournal, questState, questTalk } from '../src/game/quests';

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

describe('Исторический мир · 169 комнат', () => {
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
});


it('keeps the former 21-errand Classic roster and its Observatory title and shutter hint on the genuine 169-room registry', () => {
  expect(allRooms()).toHaveLength(169);
  expect(questsForJournal()).toBe(QUESTS);
  expect(questsDone(newSave())).toEqual([0, 21]);
  setLang('en');
  try {
    const q=questsForJournal().find(q=>q.id==='observatory');
    expect(q).toBe(questById('observatory'));
    expect(q?.name).toBe('Огонь для тех, кто внизу');
    const s=newSave();s.flags[O.shutter]=1;
    expect(q?.hint(s)).toContain('Поднимись к линзе за ставней');
  } finally { setLang('ru'); }
});
