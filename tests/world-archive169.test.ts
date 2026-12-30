import './helpers/archive169';
import { BOSS_IDS, OPTIONAL_BOSSES } from '../src/game/completion';
import { LAMB_IDS, lambCount, NPCS } from '../src/game/lore';
import { ZONE_ORDER } from '../src/world/zones';
import { describe, expect, it } from 'vitest';
import { T } from '../src/engine/tilemap';
import { parseRoom } from '../src/world/room';
import { allRooms, getRoom } from '../src/world/world';
import { known, passKey, roomInfos, travelStops } from '../src/ui/worldmap';
import { newSave } from '../src/game/save';
import type { Play } from '../src/game/play';
import { validateWinds } from '../src/world/validator';
import { whereNext } from '../src/ui/wherenext';
import { arenaReach } from '../src/world/arenareach';
import { test as testCond } from '../src/story/cond';

// один отчёт на весь файл: мир проверяется при каждой силе ветра (сильный порыв, затишье, тяжёлые ботинки)
const arenas = arenaReach(allRooms());
const rep = validateWinds(allRooms(), { start: 'c_roof', final: 'h_throne', onReach: arenas.onReach });

describe('Мир', () => {
  it('на арене стража достижима каждая опора — с теми умениями, что есть к бою', () => {
    const res = arenas.result();
    // арены названы поимённо: комната, выпавшая из проверки, не должна пройти её молча
    expect([...res.keys()].sort()).toEqual(['a_fold', 'c_boss', 'h_throne', 'k_boss', 'l_deep', 'p_peak', 'r_boss', 't_den', 't_heart', 'v_bridge', 'x_stage']);
    expect(allRooms().filter((r) => r.boss).map((r) => r.id).sort()).toEqual([...res.keys()].sort());
    for (const [rid, segs] of res) expect(segs, rid).toEqual([]);
  });
  it('валидатор проходимости: без ошибок', () => {
    expect(rep.errors).toEqual([]);
  });
  it('все комнаты достижимы, их 70+', () => {
    expect(rep.totalRooms).toBeGreaterThanOrEqual(70);
    expect(rep.reachableRooms).toBe(rep.totalRooms);
  });
  it('способности выдаются в задуманном порядке', () => {
    const ab = rep.order.filter((o) => o.startsWith('ab:')).map((o) => o.split(' ')[0]);
    expect(ab).toEqual(['ab:dash', 'ab:pogo', 'ab:wall', 'ab:swim', 'ab:light', 'ab:double', 'ab:hook']);
  });
  it('в основном маршруте свет и оба свидетельства предшествуют выходу из Зала имён', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const light = at('ab:light');
    const bronze = at('flag:boss:bronze');
    const edict = at('flag:sogd_edict:open');
    const cloth = at('flag:sogd_cloth:open');
    const names = at('flag:sogd_public:open');
    expect(light).toBeGreaterThanOrEqual(0);
    expect(bronze).toBeGreaterThan(light);
    expect(Math.min(edict, cloth)).toBeGreaterThan(bronze);
    expect(names).toBeGreaterThan(Math.max(edict, cloth));
    expect(at('ab:double')).toBeGreaterThan(names);
  });
  it('адресат пещерного отзвука обязателен между двойным прыжком и Стражем', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const double = at('ab:double');
    const echo = at('flag:fann_echo_addressed');
    expect(double).toBeGreaterThanOrEqual(0);
    expect(echo).toBeGreaterThan(double);
    expect(at('flag:boss:dark')).toBeGreaterThan(echo);
  });
  it('путь от Наҳанга к чароғу проходит через двор и помощь смотрителю', () => {
    const route = ['flag:boss:nahang', 'flag:r_threshold_lifted', 'flag:r_threshold_witnessed', 'ab:light'];
    const order = route.map((key) => rep.order.findIndex((row) => row.startsWith(key + ' ')));
    expect(order[0]).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]!);
  });
  it('страховка и подъём дозорного предшествуют выходу на Пик', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const hook = at('ab:hook');
    const rope = at('flag:pamir_rope_set');
    const rescue = at('flag:pamir_relief_done');
    expect(hook).toBeGreaterThanOrEqual(0);
    expect(rope).toBeGreaterThan(hook);
    expect(rescue).toBeGreaterThan(rope);
    const raised = at('flag:p_return_vane_raised');
    const report = at('flag:p_return_report_sent');
    expect(raised).toBeGreaterThan(rescue);
    expect(report).toBeGreaterThan(raised);
    expect(at('flag:boss:leopard')).toBeGreaterThan(report);
  });
  it('пробный затвор и смена Сафара предшествуют финальному бою', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const light = at('ab:light');
    const trial = at('flag:hisor_trace_read');
    const watch = at('flag:hisor_watch_kept');
    expect(light).toBeGreaterThanOrEqual(0);
    expect(trial).toBeGreaterThan(light);
    expect(watch).toBeGreaterThan(trial);
    const order = at('flag:h_ledger_order_read');
    const receipt = at('flag:h_ledger_receipt_read');
    const witness = at('flag:h_ledger_witnessed');
    expect(witness).toBeGreaterThan(Math.max(watch, order, receipt));
    expect(at('flag:boss:shadow')).toBeGreaterThan(witness);
  });
  it('вызов с Площади — обязательный участок от обучения рывку до Змея', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const route = ['ab:dash', 'flag:c_dispatch_dash', 'flag:c_dispatch_signal', 'flag:c_dispatch_called', 'flag:c_dispatch_done', 'flag:c_caller_shutter', 'flag:c_caller_met', 'flag:boss:serpent'];
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('Ледяной желоб и пост дежурных предшествуют получению нити света', () => {
    const keys = ['ab:pogo', 'flag:p_watch_route_clear', 'flag:p_watch_route_call', 'flag:p_watch_route_ready', 'ab:hook'];
    const order = keys.map((key) => rep.order.findIndex((row) => row.startsWith(key + ' ')));
    expect(order[0]).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]!);
  });
  it('обсерватория: нить света предшествует ставне и сигнальному огню', () => {
    const keys = ['ab:hook', 'flag:q:observatory', 'flag:p_observatory_shutter', 'flag:p_observatory_beacon'];
    const order = keys.map((key) => rep.order.findIndex((row) => row.startsWith(key + ' ')));
    expect(order[0]).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]!);
  });
  it('Фанский обход открывается после чароға через обе метки', () => {
    const route = ['ab:light', 'flag:q:fann_trail', 'flag:k_trail_chalk', 'flag:k_trail_rim', 'flag:k_trail_aligned', 'flag:k_trail_rope'];
    const at = (key: string) => rep.order.findIndex((o) => o.startsWith(key + ' '));
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('Варзоб: отскок открывает подход к Деву, цепкие руки открывают дорогу к озеру', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const route = ['ab:pogo', 'flag:v_river_sluice', 'flag:v_cliff_tension', 'flag:v_cliff_braced', 'flag:v_river_crossing', 'flag:boss:dev', 'ab:wall', 'flag:v_upper_lantern', 'ab:swim'];
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('плавание и проводник предшествуют выходу к Наҳангу', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const route = ['ab:swim', 'flag:l_guide_line', 'flag:l_guide_bell', 'flag:l_guide_done', 'flag:boss:nahang'];
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('руины: чароғ, жила и противовес предшествуют Бронзовому стражу и свидетельствам', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k));
    const route = ['ab:light', 'flag:r_sogd_rail', 'flag:r_sogd_shutters', 'flag:boss:bronze', 'flag:sogd_public:open'];
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('Согдийский рынок: обе пробы доступны после эталона, повторная проверка — после ремонта', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k + ' '));
    const quest = at('flag:q:market_measure');
    const left = at('flag:r_measure_left');
    const right = at('flag:r_measure_right');
    const pin = at('flag:r_measure_pin');
    expect(quest).toBeGreaterThanOrEqual(0);
    expect(Math.min(left, right)).toBeGreaterThan(quest);
    expect(pin).toBeGreaterThan(Math.max(left, right));
    expect(at('flag:r_measure_verified')).toBeGreaterThan(pin);
  });
  it('Тигровая балка: наблюдения предшествуют метке и не заменяют друг друга', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k + ' '));
    const start = at('flag:q:tugai_survey');
    const observations = ['flag:t_survey_bridge', 'flag:t_survey_reeds'].map(at);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(Math.min(...observations)).toBeGreaterThan(start);
    expect(at('flag:t_survey_route')).toBeGreaterThan(Math.max(...observations));
  });
  it('Ночной двор: проверка Рафика предшествует замеру пандуса', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k + ' '));
    const route = ['ab:dash', 'flag:q:rafik_rating', 'flag:c_rating_report', 'flag:c_rating_gate', 'flag:c_rating_wheel'];
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('Затопленный дом: плавание, ниша, поднятая створка и сухой косяк', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k + ' '));
    const route = ['ab:swim', 'flag:q:flooded_home', 'flag:l_home_kitchen_seen', 'flag:l_home_raft_raised', 'flag:l_home_rubbing'];
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('дневной путь за Змеем предшествует получению удара вниз в Варзобе', () => {
    const at = (k: string) => rep.order.findIndex((o) => o.startsWith(k + ' '));
    const route = ['flag:boss:serpent', 'flag:v_road_brief', 'flag:v_road_crossed', 'flag:v_road_signal', 'flag:v_road_done', 'ab:pogo'];
    expect(at(route[0]!)).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < route.length; i++) expect(at(route[i]!)).toBeGreaterThan(at(route[i - 1]!));
  });
  it('навигация ведёт к Насибе и флажку, но не задерживает старого игрока', () => {
    const s = newSave();
    s.abilities.push('dash');
    expect(whereNext(s).room).toBe('c_boss');
    s.flags['boss:serpent'] = 1;
    expect(whereNext(s).room).toBe('v_foot');
    s.flags.v_road_brief = 1;
    expect(whereNext(s).room).toBe('v_road_transfer');
    s.flags.v_road_signal = 1;
    expect(whereNext(s).room).toBe('v_foot');
    s.flags.v_road_done = 1;
    expect(whereNext(s).room).toBe('v_gorge');
    delete s.flags.v_road_done;
    s.visited.push('v_river');
    expect(whereNext(s).room).toBe('v_gorge');
  });
  it('навигация Варзоба ведёт к заслонке, устоям и подъёму, старой дорогой можно идти сразу', () => {
    const s = newSave();
    s.abilities.push('dash', 'pogo');
    s.flags['boss:serpent'] = 1;
    expect(whereNext(s)).toMatchObject({ room: 'v_gorge', text: expect.stringContaining('заслонке') });
    s.abilities.push('wall'); // NG+: дар не открывает решётку
    expect(whereNext(s).room).toBe('v_gorge');
    s.abilities.pop();
    s.flags.v_river_sluice = 1;
    expect(whereNext(s)).toMatchObject({ room: 'v_cliff', text: expect.stringContaining('скобе') });
    s.flags.v_cliff_braced = 1;
    expect(whereNext(s)).toMatchObject({ room: 'v_cliff', text: expect.stringContaining('поднимайся') });
    s.flags.v_river_crossing = 1;
    expect(whereNext(s)).toMatchObject({ room: 'v_bridge', text: expect.stringContaining('Карниз') });
    delete s.flags.v_cliff_braced;
    delete s.flags.v_river_sluice;
    expect(whereNext(s).room).toBe('v_bridge');
    s.flags['boss:dev'] = 1;
    expect(whereNext(s).room).toBe('v_wall');
    delete s.flags['boss:dev'];
    delete s.flags.v_river_crossing;
    s.bosses.push('dev');
    expect(whereNext(s).room).toBe('v_wall');
  });
  it('мельничный стопор находится после освоения отскока', () => {
    const pogo = rep.order.findIndex((o) => o.startsWith('ab:pogo'));
    const brake = rep.order.findIndex((o) => o.startsWith('flag:mill_brake'));
    expect(brake).toBeGreaterThan(pogo);
    expect(rep.warnings.filter((w) => w.includes('millCargo'))).toEqual([]);
  });
  it('все шесть стражей побеждаются до финала', () => {
    for (const b of ['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow']) expect(rep.order.some((o) => o.startsWith('flag:boss:' + b))).toBe(true);
  });
});

describe('Вода в комнатах', () => {
  it('вся вода лежит в берегах: ни сбоку, ни снизу у неё нет воздуха', () => {
    const bad: string[] = [];
    for (const def of allRooms()) {
      const m = parseRoom(def).map;
      const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= m.w || y >= m.h ? -1 : m.data[y * m.w + x]!);
      const holds = (t: number): boolean => t === -1 || t === T.SOLID || t === T.ICE || t === T.WATER || t === T.BREAK || t === T.FAKE;
      for (let y = 0; y < m.h; y++)
        for (let x = 0; x < m.w; x++) {
          if (at(x, y) !== T.WATER) continue;
          if (!holds(at(x - 1, y)) || !holds(at(x + 1, y)) || !holds(at(x, y + 1))) bad.push(`${def.id}:${x},${y}`);
        }
    }
    expect(bad).toEqual([]);
  });
  it('враг, поставленный в воду, не оставляет в ней дыру', () => {
    const rows = Array.from({ length: 17 }, (_, y) => (y === 14 ? '#~~~~f~~~~j~~~~~~~~~~~~~~~~~~#' : y > 14 ? '#'.repeat(30) : '#' + '.'.repeat(28) + '#'));
    const pr = parseRoom({ id: 't', zone: 'lake', x: 0, y: 0, w: 1, h: 1, rows });
    expect(pr.map.data[14 * 30 + 5]).toBe(T.WATER);
    expect(pr.map.data[14 * 30 + 10]).toBe(T.WATER);
    expect(pr.ents.map((e) => e.kind)).toEqual(['fish', 'jelly']);
  });
});

describe('Тайные ходы', () => {
  const seals = allRooms().flatMap((def) => parseRoom(def).ents.filter((e) => e.type === 'seal').map((e) => ({ def, e })));
  it('печатей три, под каждой — ломкая стена, а со стороны удара свободно', () => {
    expect(seals.length).toBe(3);
    for (const { def, e } of seals) {
      const m = parseRoom(def).map;
      const w = Number(e.w ?? 1);
      const h = Number(e.h ?? 2);
      for (let y = e.y; y < e.y + h; y++) for (let x = e.x; x < e.x + w; x++) expect(m.get(x, y), `${def.id}:${x},${y}`).toBe(T.BREAK);
      const sx = e.side === 'left' ? e.x - 1 : e.side === 'right' ? e.x + w : e.x;
      const front = m.get(sx, e.y + h - 1);
      expect(front === T.EMPTY || front === T.FAKE, def.id).toBe(true);
    }
  });
  it('печать открывается только изнутри: её ключ лежит за ней, и порядок способностей не ломается', () => {
    for (const { def, e } of seals) expect(rep.order.some((o) => o.startsWith(`flag:seal:${def.id}:${e.x},${e.y}`)), def.id).toBe(true);
    // ход Варзоб → Памир не пускает на Памир раньше крыльев
    const at = (k: string): number => rep.order.findIndex((o) => o.startsWith(k));
    expect(at('flag:seal:v_ledge')).toBeGreaterThan(at('ab:double'));
    expect(at('flag:seal:r_well')).toBeGreaterThan(at('ab:hook'));
  });
  it('карта: тайный ход — не дверь, пока им не прошли; тайная комната не видна по карте зоны', () => {
    const info = roomInfos();
    const pairs: [string, string][] = [
      ['v_ledge', 'p_camp'],
      ['p_camp', 'v_ledge'],
      ['r_well', 'h_tower'],
      ['h_tower', 'r_well'],
      ['l_shallows', 'l_aqueduct'],
      ['v_river', 'l_aqueduct'],
    ];
    for (const [a, b] of pairs) {
      expect(info.get(a)!.doors.some((d) => d.to === b), `${a}→${b} открыт`).toBe(false);
      expect(info.get(a)!.hidden.some((d) => d.to === b), `${a}→${b} скрыт`).toBe(true);
    }
    expect(passKey('p_camp', 'v_ledge')).toBe(passKey('v_ledge', 'p_camp'));
    const aq = getRoom('l_aqueduct')!;
    expect(aq.secret).toBe(true);
    const save = newSave();
    save.flags['map:lake'] = 1;
    const p = { save } as unknown as Play;
    expect(known(p, aq)).toBe(null);
    expect(known(p, getRoom('l_shallows')!)).toBe('mapped');
    save.visited.push('l_aqueduct');
    expect(known(p, aq)).toBe('visited');
  });
  it('у каждого «шёпота» есть свой тайник, а у каждой ложной стены на краю — проход с той стороны', () => {
    const keys = new Set(allRooms().flatMap((def) => parseRoom(def).ents.filter((e) => e.type === 'secret').map((e) => `secret:${def.id}:${e.x},${e.y}`)));
    const whispers = allRooms().flatMap((def) => parseRoom(def).ents.filter((e) => e.type === 'whisper'));
    expect(whispers.length).toBe(4);
    for (const w of whispers) expect(keys.has(String(w.key)), String(w.key)).toBe(true);
    for (const [id, i] of roomInfos()) for (const h of i.hidden) {
      const back = roomInfos().get(h.to)!;
      expect([...back.doors, ...back.hidden].some((d) => d.to === id), `${id}→${h.to}`).toBe(true);
    }
  });
});

describe('Тропа чайханщиков', () => {
  it('везёт только к чайханам, где герой уже был, и в порядке карты', () => {
    expect(travelStops([])).toEqual([]);
    expect(travelStops(['c_market', 'v_foot'])).toEqual([]);
    expect(travelStops(['c_teahouse', 'c_market', 'v_camp', 'l_shore']).map((d) => d.id)).toEqual(['l_shore', 'v_camp', 'c_teahouse']);
  });
  it('двенадцать чайхан, включая западный вход над сапожной, по одной на комнату', () => {
    const all = travelStops(allRooms().map((r) => r.id));
    expect(all.map(d => d.id).sort()).toEqual([
      'a_camp', 'c_roof', 'c_teahouse', 'h_gate', 'k_entry', 'k_sharif_arch',
      'l_shore', 'p_camp', 'p_kishlak', 't_camp', 'v_camp', 'x_hall',
    ]);
    for (const d of all) expect(parseRoom(d).ents.filter((e) => e.type === 'save').length, d.id).toBe(1);
  });
});

describe('Тигровая балка', () => {
  const rooms = allRooms().filter((r) => r.zone === 'tugai');
  const ents = (id: string): ReturnType<typeof parseRoom>['ents'] => parseRoom(rooms.find((r) => r.id === id)!).ents;
  it('десять комнат, вход — из подземного перехода', () => {
    expect(rooms.length).toBe(10);
    const edge = rooms.find((r) => r.id === 't_edge')!;
    const under = allRooms().find((r) => r.id === 'c_underpass')!;
    expect(edge.x).toBe(under.x + under.w);
    expect(edge.y).toBe(under.y);
    // проём в правой стене перехода совпадает с проёмом балки
    for (const y of [11, 12, 13, 14]) {
      expect(under.rows[y]!.at(-1)).toBe('.');
      expect(edge.rows[y]![0]).toBe('.');
    }
  });
  it('в балке своя чайхана и егерь, которому есть что сказать', () => {
    expect(ents('t_camp').some((e) => e.type === 'save')).toBe(true);
    expect(ents('t_camp').some((e) => e.type === 'npc' && e.id === 'safar')).toBe(true);
    expect(NPCS.safar!.talks.length).toBeGreaterThanOrEqual(3);
  });
  it('два стража вне песни: в семёрку не входят, награда каждого — за дверью, которую открывает победа', () => {
    expect([...OPTIONAL_BOSSES]).toEqual(['boar', 'albasty', 'khurshed']);
    for (const b of OPTIONAL_BOSSES) expect((BOSS_IDS as readonly string[]).includes(b)).toBe(false);
    for (const [room, boss, prize] of [
      ['t_den', 'boar', 'heart'],
      ['t_heart', 'albasty', 'vessel'],
    ] as const) {
      const es = ents(room);
      expect(rooms.find((r) => r.id === room)!.boss).toBe(boss);
      expect(es.some((e) => e.type === 'boss' && e.boss === boss)).toBe(true);
      expect(es.some((e) => e.type === 'gate' && e.flag === 'boss:' + boss)).toBe(true);
      expect(es.some((e) => e.type === 'gate' && e.flag === 'all:boss:' + boss)).toBe(true);
      expect(es.some((e) => e.type === prize)).toBe(true);
    }
  });
});

describe('Ашт — тайная зона', () => {
  const rooms = allRooms().filter((r) => r.zone === 'asht');
  const ents = (id: string): ReturnType<typeof parseRoom>['ents'] => parseRoom(rooms.find((r) => r.id === id)!).ents;
  it('шесть комнат, все тайные; ни титульный экран, ни карты картографа зону не выдают', () => {
    expect(rooms.length).toBe(6);
    for (const r of rooms) expect(r.secret, r.id).toBe(true);
    expect(ZONE_ORDER.includes('asht')).toBe(false);
    const save = newSave();
    for (const z of ZONE_ORDER) save.flags['map:' + z] = 1;
    const p = { save } as unknown as Play;
    for (const r of rooms) expect(known(p, r), r.id).toBe(null);
  });
  it('вход — ложная стена у пирса: со стороны озера её не видно, со стороны Ашта это обычный проём', () => {
    const pier = allRooms().find((r) => r.id === 'l_pier')!;
    const trail = rooms.find((r) => r.id === 'a_trail')!;
    expect(trail.x + trail.w).toBe(pier.x);
    expect(trail.y).toBe(pier.y);
    for (const y of [9, 10]) {
      expect(pier.rows[y]![0]).toBe('?');
      expect(trail.rows[y]!.at(-1)).toBe('.');
    }
    expect(roomInfos().get('l_pier')!.hidden.some((d) => d.to === 'a_trail')).toBe(true);
    expect(roomInfos().get('l_pier')!.doors.some((d) => d.to === 'a_trail')).toBe(false);
    expect(roomInfos().get('a_trail')!.doors.some((d) => d.to === 'l_pier')).toBe(true);
  });
  it('пять ягнят — по одному на комнату, кроме коша; в коше загон, чайхана и подпасок', () => {
    const lambs = rooms.flatMap((r) => parseRoom(r).ents.filter((e) => e.type === 'lamb').map((e) => ({ room: r.id, id: String(e.id) })));
    expect(lambs.map((l) => l.id).sort()).toEqual([...LAMB_IDS].sort());
    expect(new Set(lambs.map((l) => l.room)).size).toBe(LAMB_IDS.length);
    expect(lambs.some((l) => l.room === 'a_camp')).toBe(false);
    const camp = ents('a_camp');
    for (const t of ['save', 'pen']) expect(camp.some((e) => e.type === t), t).toBe(true);
    expect(camp.some((e) => e.type === 'npc' && e.id === 'umed')).toBe(true);
    const s = newSave();
    expect(lambCount(s)).toBe(0);
    for (const l of LAMB_IDS) s.flags['lamb:' + l] = 1;
    expect(lambCount(s)).toBe(5);
    // награда за отару — сердце, и только когда дома все пятеро
    const gift = NPCS.umed!.talks.find((t) => t.gift?.heart)!;
    expect(testCond(gift.when, s)).toBe(true);
    delete s.flags['lamb:salt'];
    expect(testCond(gift.when, s)).toBe(false);
  });
  it('овцы пасутся во всех комнатах под открытым небом, бараны — на пастбище и в саду', () => {
    for (const id of ['a_trail', 'a_pasture', 'a_orchard', 'a_salt']) expect(ents(id).some((e) => e.type === 'sheep'), id).toBe(true);
    for (const id of ['a_pasture', 'a_orchard']) expect(ents(id).some((e) => e.type === 'enemy' && e.kind === 'ram'), id).toBe(true);
  });
  it('Хуршед: страж вне песни, после боя остаётся собеседником и в «поговорить со всеми» не считается', () => {
    const fold = rooms.find((r) => r.id === 'a_fold')!;
    const es = ents('a_fold');
    expect(fold.boss).toBe('khurshed');
    expect((BOSS_IDS as readonly string[]).includes('khurshed')).toBe(false);
    expect(es.some((e) => e.type === 'boss' && e.boss === 'khurshed')).toBe(true);
    expect(es.some((e) => e.type === 'npc' && e.id === 'khurshed')).toBe(true);
    expect(es.some((e) => e.type === 'gate' && e.flag === 'boss:khurshed')).toBe(true);
    expect(es.some((e) => e.type === 'gate' && e.flag === 'all:boss:khurshed')).toBe(true);
    expect(es.some((e) => e.type === 'heart')).toBe(true);
    expect(NPCS.khurshed!.aside).toBe(true);
    expect(NPCS.umed!.aside).toBe(true);
  });
  it('о дороге в Ашт можно услышать: слух у чабана на Памире и у Бибигул в деревне', () => {
    expect(NPCS.chopon!.idle.some((l) => l.includes('Ашт'))).toBe(true);
    expect(NPCS.kampir!.idle.some((l) => l.includes('пирсом'))).toBe(true);
  });
});
