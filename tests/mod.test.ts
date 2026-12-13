/** Набор игры: комнаты, значения, новые жители — проверка, применение, закрытость от игроков. */
import { beforeAll, describe, expect, it } from 'vitest';
import { MOVE } from '../src/config';
import { ENEMY_TYPES } from '../src/game/entities/enemies';
import { NPCS } from '../src/game/lore';
import { BOSS_HP, ENEMY_TUNE, tuneEnemy } from '../src/game/tune';
import { LOOKS } from '../src/gfx/looks';
import { addManualScenery, decorationCatalog, decorationIssues, planScenery } from '../src/gfx/scenery';
import { DRAFT_KEY } from '../src/mod/keys';
import { activeStories, loadPack, storyIssues } from '../src/mod/load';
import { applyPack, checkPack, emptyPack, packSize, readPack, readRoom, type GamePack } from '../src/mod/pack';
import { blankRoom, canon, toDef, toModel } from '../src/mod/roommodel';
import { valueEntries, valueIssue } from '../src/mod/values';
import { BOSS_NAMES } from '../src/story/bosses';
import { talkEntries, textEntries } from '../src/story/catalog';
import { parseRoom, type RoomDef } from '../src/world/room';
import { allRooms, getRoom, roomAtCell } from '../src/world/world';
import { ZONES } from '../src/world/zones';

const errors = (p: GamePack): string[] => checkPack(p).filter((i) => i.level === 'error').map((i) => `${i.at}: ${i.text}`);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('комната в редакторе: сетка и список сущностей', () => {
  it('туда и обратно комната не меняется — все комнаты мира', () => {
    for (const r of allRooms()) {
      const a = parseRoom(r);
      const b = parseRoom(toDef(toModel(r)));
      expect([...b.map.data], r.id).toEqual([...a.map.data]);
      expect([...b.back], r.id).toEqual([...a.back]);
      expect(b.ents, r.id).toEqual(a.ents);
    }
  });
  it('свойства комнаты сохраняются, а сетка остаётся нужного размера', () => {
    for (const r of allRooms()) {
      const d = toDef(toModel(r));
      expect(d.rows.length).toBe(r.h * 17);
      expect(d.rows.every((row) => row.length === r.w * 30)).toBe(true);
      for (const k of ['id', 'zone', 'x', 'y', 'w', 'h', 'name', 'dark', 'music', 'boss', 'indoor', 'wind', 'note', 'secret', 'scenerySeed', 'sceneryDensity', 'foreground', 'foregroundOffset'] as const) expect(d[k], `${r.id}.${k}`).toEqual(r[k]);
      // вторая нормализация ничего не меняет: по этому редактор узнаёт «комната как встроенная»
      expect(canon(d)).toBe(canon(r));
    }
  });
});

describe('набор: комнаты', () => {
  const room = (): RoomDef => toDef(toModel(blankRoom('x_test', 'city', 200, 200, 1, 1)));

  it('визуальные параметры комнаты переживают JSON и редактор, включая нули и false', () => {
    const p = emptyPack();
    const r = { ...room(), scenerySeed: 0, sceneryDensity: 0, foreground: false, foregroundOffset: -12 };
    p.rooms.x_test = toDef(toModel(readRoom(JSON.parse(JSON.stringify(r)))!));
    expect(p.rooms.x_test).toEqual(r);
    expect(errors(p)).toEqual([]);
    p.rooms.x_test = { ...r, scenerySeed: -1, sceneryDensity: 3, foregroundOffset: 65 };
    expect(errors(p).join(' ')).toMatch(/scenerySeed.*sceneryDensity.*foregroundOffset/);
  });
  it('визуальная правка Под западными воротами сохраняет кладку и сцену свидетельства', () => {
    const room = getRoom('r_sogd_gate_inside')!;
    const draft = toModel(room);
    draft.def = { ...draft.def, scenerySeed: 103, sceneryDensity: 0.5 };
    const pack = emptyPack();
    pack.rooms[room.id] = toDef(draft);
    const decoded = readPack(clone(pack))!;
    const edited = decoded.rooms[room.id]!;
    expect(errors(decoded)).toEqual([]);
    expect(edited.scenerySeed).toBe(103);
    expect(edited.sceneryDensity).toBe(0.5);
    const before = parseRoom(room);
    const after = parseRoom(edited);
    expect(after.map.data).toEqual(before.map.data);
    expect(after.back).toEqual(before.back);
    expect(after.ents).toEqual(before.ents);
    expect(after.ents.some((e) => e.type === 'sogdEvacuation')).toBe(true);
  });
  it('средний план воспроизводим, обычная плотность не меняется, нулевая отключает предметы', () => {
    const r = parseRoom(room());
    const a = planScenery(r.map, 'city', r.back, 42, []);
    const b = planScenery(r.map, 'city', r.back, 42, [], 1);
    const c = planScenery(r.map, 'city', r.back, 42, [], 0);
    expect(a.items.length).toBeGreaterThan(0);
    expect(b.items).toEqual(a.items);
    expect(c.items).toEqual([]);
  });
  it('ручной декор сохраняется, не меняет тайлы, поддерживает каталог и проверку опоры', () => {
    const r = { ...room(), sceneryDensity: 0, decorations: [{ kind: 'rock', x: 5, y: 15 }, { kind: 'chain_lamp', x: 10, y: 0, far: true }] };
    const decoded = toDef(toModel(readRoom(JSON.parse(JSON.stringify(r)))!));
    expect(decoded.decorations).toEqual(r.decorations);
    expect(decorationIssues(decoded)).toEqual([]);
    const a = parseRoom(room());
    const b = parseRoom(decoded);
    expect([...a.map.data]).toEqual([...b.map.data]);
    const scene = addManualScenery(planScenery(b.map, 'city', b.back, 42, [], 0), decoded.decorations);
    expect(scene.items).toHaveLength(2);
    expect(scene.items[1]?.st.hang).toBe(true);
    expect(decorationCatalog('city').some((d) => d.kind === 'chain_lamp')).toBe(true);
    expect(decorationIssues({ ...r, decorations: [{ kind: 'rock', x: 5, y: 8 }] })).toContainEqual(expect.objectContaining({ level: 'warn' }));
    const p = emptyPack();
    p.rooms.x_test = { ...r, decorations: [{ kind: 'no_such', x: 5, y: 15 }] };
    expect(errors(p).join(' ')).toContain('decorations[0]');
  });
  it('новая комната в свободной клетке принимается', () => {
    const p = emptyPack();
    p.rooms.x_test = room();
    expect(errors(p)).toEqual([]);
    expect(packSize(p)).toBe(1);
  });
  it('комнаты 4.0 сохраняют новые механизмы в наборе без предупреждений о неизвестных сущностях', () => {
    const p = emptyPack();
    for (const id of ['c_address_storehouse', 'l_pier', 'l_pier_caissons', 'l_pier_spillway', 'v_mill_store', 'v_mill_drive', 'v_mill_drying', 'v_mill_bag_chute', 'k_root']) {
      const r = getRoom(id)!;
      expect(r, id).toBeDefined();
      p.rooms[id] = clone(r);
    }
    expect(checkPack(p).filter((i) => i.text.includes('игра не знает такой сущности'))).toEqual([]);
    expect(errors(p)).toEqual([]);
  });
  it('наложение на другую комнату, кривой размер и незнакомая зона — ошибки', () => {
    const over = emptyPack();
    const start = getRoom('c_roof')!;
    over.rooms.x_test = { ...room(), x: start.x, y: start.y };
    expect(errors(over).join(' ')).toContain('наложилась');

    const shape = emptyPack();
    shape.rooms.x_test = { ...room(), rows: room().rows.slice(1) };
    expect(errors(shape).join(' ')).toContain('строк 16, нужно 17');

    const zone = emptyPack();
    zone.rooms.x_test = { ...room(), zone: 'moon' as never };
    expect(errors(zone).join(' ')).toContain('нет зоны');

    const id = emptyPack();
    id.rooms['Плохой id'] = { ...room(), id: 'Плохой id' };
    expect(errors(id).join(' ')).toContain('id комнаты');
  });
  it('сущности сверяются с игрой: житель, враг, страж, способность, фреска', () => {
    const p = emptyPack();
    const r = room();
    r.ents = [
      { type: 'npc', x: 3, y: 14, id: 'nobody' },
      { type: 'enemy', x: 4, y: 14, kind: 'dragon' },
      { type: 'boss', x: 5, y: 14, boss: 'nope' },
      { type: 'shrine', x: 6, y: 14, ability: 'fly' },
      { type: 'fresco', x: 7, y: 14, id: 'none' },
    ];
    p.rooms.x_test = r;
    const e = errors(p).join(' | ');
    for (const word of ['нет жителя «nobody»', 'нет врага «dragon»', 'нет стража «nope»', 'нет способности «fly»', 'нет фрески «none»']) expect(e).toContain(word);
    r.ents = [
      { type: 'npc', x: 3, y: 14, id: 'bobo' },
      { type: 'enemy', x: 4, y: 14, kind: 'wolf' },
      { type: 'ufo', x: 99, y: 14 },
    ];
    expect(errors(p)).toEqual([]);
    const warns = checkPack(p).map((i) => i.text).join(' | ');
    expect(warns).toContain('игра не знает такой сущности');
    expect(warns).toContain('за краем комнаты');
  });
  it('встроенные комнаты с любым врагом игры принимаются как есть (баран Ашта тоже)', () => {
    const p = emptyPack();
    for (const id of ['a_pasture', 'a_orchard']) p.rooms[id] = toDef(toModel(getRoom(id)!));
    expect(Object.values(p.rooms).some((r) => r.ents!.some((e) => e.type === 'enemy' && e.kind === 'ram'))).toBe(true);
    expect(errors(p)).toEqual([]);
    // и весь мир целиком: набор, пересобравший каждую комнату, не должен спотыкаться о данные самой игры
    const all = emptyPack();
    for (const r of allRooms()) all.rooms[r.id] = toDef(toModel(r));
    expect(errors(all)).toEqual([]);
  });
  it('враг без вида — ползун, как его ставит игра; вид не строкой — ошибка', () => {
    const p = emptyPack();
    const r = room();
    r.ents = [{ type: 'enemy', x: 4, y: 14 }];
    p.rooms.x_test = r;
    expect(errors(p)).toEqual([]);
    r.ents = [{ type: 'enemy', x: 4, y: 14, kind: 5 }];
    expect(errors(p).join(' ')).toContain('нет врага «5»');
  });
  it('музыка, страж и темнота комнаты сверяются с игрой', () => {
    const p = emptyPack();
    p.rooms.x_test = { ...room(), music: 'boss1', boss: 'serpent', dark: 0.9 };
    expect(errors(p)).toEqual([]);
    p.rooms.x_test = { ...room(), music: 'dombra', boss: 'dragon', dark: 1.5 };
    const e = errors(p).join(' | ');
    for (const word of ['нет музыки «dombra»', 'стража «dragon»', 'темнота комнаты']) expect(e).toContain(word);
    p.rooms.x_test = { ...room(), dark: -0.1 };
    expect(errors(p).join(' ')).toContain('темнота комнаты');
    p.rooms.x_test = { ...room(), dark: 0 };
    expect(errors(p)).toEqual([]);
  });
  it('имена, которые есть у любого объекта (constructor, toString…), — не жители, не враги и не зоны', () => {
    const p = emptyPack();
    const r = room();
    r.zone = 'constructor' as never;
    r.music = 'toString';
    r.boss = 'valueOf';
    r.ents = [
      { type: 'npc', x: 3, y: 14, id: 'toString' },
      { type: 'enemy', x: 4, y: 14, kind: 'constructor' },
      { type: 'boss', x: 5, y: 14, boss: 'valueOf' },
      { type: 'shrine', x: 6, y: 14, ability: 'hasOwnProperty' },
      { type: 'fresco', x: 7, y: 14, id: 'toString' },
    ];
    p.rooms.x_test = r;
    // имена — переменными: для TypeScript `p.cast.constructor` — это функция-конструктор, а не запись набора
    const [ctor, str]: string[] = ['constructor', 'toString'];
    p.cast[ctor!] = { like: 'bobo' };
    p.cast.usto_x = { like: 'constructor' };
    p.idle[str!] = ['Привет.'];
    p.extra = [
      { npc: 'toString', id: 'x_proto', when: 'has:constructor & boss:toString & fresco:valueOf', lines: [['constructor', 'Меня нет.']] },
      { npc: 'bobo', id: 'x_count', when: 'constructor > 0', lines: [['bobo', 'Считаю.']] },
    ];
    const e = errors(p).join(' | ');
    for (const word of [
      'нет зоны «constructor»',
      'нет музыки «toString»',
      'стража «valueOf»',
      'нет жителя «toString»',
      'нет врага «constructor»',
      'нет стража «valueOf»',
      'нет способности «hasOwnProperty»',
      'нет фрески «toString»',
      'cast.constructor: такой id занят',
      'нет жителя «constructor»',
      'нет персонажа «toString»',
      '«has:constructor»',
      '«boss:toString»',
      '«fresco:valueOf»',
      // несуществующий счётчик теперь отвергает сам разборщик условий: «не знаю «constructor» (счётчики: …)»
      'не знаю «constructor»',
    ])
      expect(e, word).toContain(word);
    expect(checkPack(p).find((i) => i.at === 'idle.toString')?.level).toBe('warn');
    // и применение такого набора игру не роняет: он просто не применяется
    expect(() => applyPack(clone(p))).not.toThrow();
    expect(NPCS.usto_x).toBeUndefined();
    expect(Object.hasOwn(NPCS, 'constructor')).toBe(false);
  });
  it('первая комната без старта — ошибка', () => {
    const p = emptyPack();
    const m = toModel(getRoom('c_roof')!);
    m.ents = m.ents.filter((e) => e.type !== 'start');
    p.rooms.c_roof = toDef(m);
    expect(errors(p).join(' ')).toContain('нет места старта');
  });
  it('из JSON комната читается только с правильными полями', () => {
    expect(readRoom({ id: 'a', zone: 'city' })).toBeNull();
    const r = readRoom({ ...room(), ents: [{ type: 'coins', x: 1, y: 2, amount: 9, deep: { no: 1 } }, { x: 1 }], junk: 5 })!;
    expect(r.ents).toEqual([{ type: 'coins', x: 1, y: 2, amount: 9 }]);
    expect('junk' in r).toBe(false);
  });
});

describe('набор: значения', () => {
  it('у каждого значения свой ключ, а нынешнее значение проходит собственную проверку', () => {
    const list = valueEntries();
    expect(new Set(list.map((e) => e.key)).size).toBe(list.length);
    for (const e of list) expect(valueIssue(e, e.get()), e.key).toBe('');
    expect(list.length).toBeGreaterThan(900);
  });
  it('тип и границы проверяются; незнакомый ключ — только замечание', () => {
    const p = emptyPack();
    p.values = { 'move.jumpVel': 'высоко', 'zone.city.fog': 'красный', 'zone.city.weather': 'cats', 'rules.easy.heavy': 1, 'move.runMax': 99, 'no.such': 1 };
    const e = errors(p).join(' | ');
    for (const word of ['move.jumpVel: нужно число', 'zone.city.fog: цвет пишется', 'zone.city.weather: нет такого варианта', 'rules.easy.heavy: нужно да или нет', 'move.runMax: больше']) expect(e).toContain(word);
    expect(checkPack(p).find((i) => i.at === 'no.such')?.level).toBe('warn');
  });
  it('враги: все виды игры есть в таблице настройки, множители работают', async () => {
    // виды Изнанки и баран Ашта живут в своих файлах и добавляют себя в общий список при загрузке
    await import('../src/game/entities/under');
    await import('../src/game/entities/flock');
    expect(Object.keys(ENEMY_TUNE).sort()).toEqual(Object.keys(ENEMY_TYPES).sort());
    expect(Object.keys(BOSS_HP).sort()).toEqual(Object.keys(BOSS_NAMES).sort());
    const e = { hp: 4, maxHp: 4, coins: 3 };
    ENEMY_TUNE.wolf!.hp = 2.5;
    ENEMY_TUNE.wolf!.coins = 0;
    expect(tuneEnemy('wolf', e)).toEqual({ hp: 10, maxHp: 10, coins: 0 });
    ENEMY_TUNE.wolf!.hp = 1;
    ENEMY_TUNE.wolf!.coins = 1;
    expect(tuneEnemy('wolf', { hp: 4, maxHp: 4, coins: 3 })).toEqual({ hp: 4, maxHp: 4, coins: 3 });
  });
});

describe('набор применяется целиком: житель, комната, значения, тексты', () => {
  const p = emptyPack();
  const keep = { jump: MOVE.jumpVel, fog: ZONES.city.fog, rooms: allRooms().length, serpent: BOSS_HP.serpent };
  beforeAll(() => {
    p.title = 'Проба';
    p.cast.usto = { like: 'bobo' };
    const r = toDef(toModel(blankRoom('x_yard', 'city', 300, 300, 1, 1)));
    r.name = 'Двор';
    r.ents = [
      { type: 'npc', x: 5, y: 14, id: 'usto' },
      { type: 'sign', x: 8, y: 14, text: 'Тише: мастер думает.' },
    ];
    p.rooms.x_yard = r;
    p.values = { 'move.jumpVel': 6.1, 'zone.city.fog': '#112233', 'boss.serpent.hp': 2, 'npc.usto.face.hat': 'turban', 'npc.usto.look.prop': 'brush', 'npc.bobo.face.glasses': true };
    p.texts = { 'npc.usto.name': 'Усто Карим', 'sign.x_yard.8.14': 'Тише. Мастер думает.', 'room.x_yard.name': 'Двор мастера' };
    p.idle = { usto: ['Не мешай.'] };
    p.extra = [{ npc: 'usto', id: 'usto_hello', when: 'room:x_yard', lines: [['usto', 'Заходи, раз пришёл.'], ['hero', 'Я ненадолго.']] }];
  });

  it('проверка без ошибок, применение меняет игру', () => {
    expect(errors(p)).toEqual([]);
    const issues = applyPack(clone(p));
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    // житель: облик списан с образца, потом поправлен значениями; образец — своими
    expect(NPCS.usto?.name).toBe('Усто Карим');
    expect(NPCS.usto?.aside).toBe(true);
    expect(NPCS.usto?.face.hat).toBe('turban');
    expect(NPCS.usto?.face.glasses).toBeFalsy();
    expect(NPCS.bobo!.face.glasses).toBe(true);
    expect(NPCS.bobo!.face.hat).toBe('tubeteika');
    expect(LOOKS.usto?.prop).toBe('brush');
    expect(LOOKS.bobo?.prop).toBe('piala');
    expect(NPCS.usto?.idle).toEqual(['Не мешай.']);
    expect(NPCS.usto?.talks.map((t) => t.id)).toEqual(['usto_hello']);
    // комната: в мире, на своей клетке, тексты поверх
    expect(allRooms().length).toBe(keep.rooms + 1);
    expect(roomAtCell(300, 300)?.id).toBe('x_yard');
    expect(getRoom('x_yard')?.name).toBe('Двор мастера');
    expect(parseRoom(getRoom('x_yard')!).ents.find((e) => e.type === 'sign')?.text).toBe('Тише. Мастер думает.');
    expect(textEntries().some((e) => e.key === 'sign.x_yard.8.14')).toBe(true);
    // числа
    expect(MOVE.jumpVel).toBe(6.1);
    expect(ZONES.city.fog).toBe('#112233');
    expect(BOSS_HP.serpent).toBe(2);
  });
  it('повторная проверка того же набора не считает своё же «занятым»', () => {
    expect(errors(p)).toEqual([]);
  });
  it('набор с ошибкой не применяется вовсе', () => {
    const bad = clone(p);
    bad.values['move.jumpVel'] = 3;
    bad.rooms.x_yard!.zone = 'moon' as never;
    const before = MOVE.jumpVel;
    expect(applyPack(bad).some((i) => i.level === 'error')).toBe(true);
    expect(MOVE.jumpVel).toBe(before);
  });
  it('возвращаем числа на место (остальные тесты идут своим процессом)', () => {
    const back = emptyPack();
    back.values = { 'move.jumpVel': keep.jump, 'zone.city.fog': keep.fog, 'boss.serpent.hp': keep.serpent! };
    expect(applyPack(back).filter((i) => i.level === 'error')).toEqual([]);
    expect(MOVE.jumpVel).toBe(keep.jump);
  });
});

describe('набор: условия и новые разговоры', () => {
  const talk = (id: string, when: string, npc = 'bobo', before?: string): GamePack['extra'][number] => ({ npc, id, when, lines: [[npc, 'Чай стынет.']], ...(before ? { before } : {}) });
  const warns = (p: GamePack): string[] => checkPack(p).filter((i) => i.level === 'warn').map((i) => `${i.at}: ${i.text}`);

  it('условия встроенной игры проверку проходят все до одного', () => {
    const p = emptyPack();
    for (const t of talkEntries()) p.talks[t.id] = { when: t.def.when };
    expect(errors(p)).toEqual([]);
  });
  it('фреска, строка песни и предмет в условии сверяются с игрой: опечатка — ошибка', () => {
    const ok = emptyPack();
    ok.extra = ['fresco:varzob_river', 'song:water', 'song:all', 'item:float', 'item:thermos', 'item:let_bobo', 'item:flag_antenna', '!item:path | frescoes >= 2'].map((w, i) => talk('x_ok' + i, w));
    expect(errors(ok)).toEqual([]);
    const bad = emptyPack();
    bad.extra = ['fresco:varzob_rivr', 'song:watter', 'item:flaot', 'item:let_nobody', 'item:flag_moon'].map((w, i) => talk('x_bad' + i, w));
    const e = errors(bad);
    expect(e.length).toBe(5);
    for (const word of ['«fresco:varzob_rivr»', '«song:watter»', '«item:flaot»', '«item:let_nobody»', '«item:flag_moon»']) expect(e.join(' | ')).toContain(word);
  });
  it('предмет из комнаты набора в условии тоже известен', () => {
    const p = emptyPack();
    const r = toDef(toModel(blankRoom('x_item', 'city', 210, 210, 1, 1)));
    r.ents = [
      { type: 'qitem', x: 5, y: 14, id: 'teapot' },
      { type: 'flagspot', x: 8, y: 14, id: 'roof' },
    ];
    p.rooms.x_item = r;
    p.extra = [talk('x_teapot', 'item:teapot & item:flag_roof')];
    expect(errors(p)).toEqual([]);
  });
  it('«перед разговором»: годится сюжетный разговор жителя или новый, что стоит в наборе раньше', () => {
    const p = emptyPack();
    p.extra = [talk('x_a', 'always', 'bobo', 'b2'), talk('x_b', 'always', 'bobo', 'x_a')];
    expect(warns(p)).toEqual([]);
    // реплика поручения в очереди сюжета не стоит; чужой разговор и разговор, что в наборе ниже, — тоже
    const off = emptyPack();
    off.extra = [talk('x_q', 'always', 'bobo', 'q_let_bobo'), talk('x_k', 'always', 'bobo', 'k1'), talk('x_late', 'always', 'bobo', 'x_last'), talk('x_last', 'always')];
    expect(warns(off).filter((w) => w.includes('встанет в конец')).map((w) => w.split(':')[0])).toEqual(['x_q', 'x_k', 'x_late']);
  });
  it('повторное применение: прежние новые разговоры снимаются, порядок — как обещала проверка', () => {
    const story = NPCS.bobo!.talks.map((t) => t.id);
    const kampir = NPCS.kampir!.talks.map((t) => t.id);
    const a = emptyPack();
    a.extra = [talk('x_a', 'always', 'bobo', 'b2'), talk('x_b', 'always', 'bobo', 'x_a'), talk('x_c', 'always')];
    expect(applyPack(clone(a)).filter((i) => i.level === 'error')).toEqual([]);
    const withA = [...story];
    withA.splice(withA.indexOf('b2'), 0, 'x_b', 'x_a');
    expect(NPCS.bobo!.talks.map((t) => t.id)).toEqual([...withA, 'x_c']);
    // тот же набор ещё раз — ничего не двоится
    expect(errors(a)).toEqual([]);
    applyPack(clone(a));
    expect(NPCS.bobo!.talks.map((t) => t.id)).toEqual([...withA, 'x_c']);
    // x_a переехал к Бибигул, x_b и x_c из набора убраны
    const b = emptyPack();
    b.extra = [talk('x_a', 'always', 'kampir')];
    expect(applyPack(clone(b)).filter((i) => i.level === 'error')).toEqual([]);
    expect(NPCS.bobo!.talks.map((t) => t.id)).toEqual(story);
    expect(NPCS.kampir!.talks.map((t) => t.id)).toEqual([...kampir, 'x_a']);
    // набор без новых разговоров возвращает очереди как были
    const none = emptyPack();
    none.title = 'Пусто';
    applyPack(none);
    expect(NPCS.kampir!.talks.map((t) => t.id)).toEqual(kampir);
    expect(talkEntries().some((t) => t.id.startsWith('x_'))).toBe(false);
  });
});

describe('редактор закрыт от игроков', () => {
  const store = new Map<string, string>();
  beforeAll(() => {
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const draft = emptyPack();
    draft.title = 'Черновик';
    draft.texts['zone.city.sub'] = 'Черновик виден.';
    store.set(DRAFT_KEY, JSON.stringify(draft));
  });
  it('в опубликованной игре черновик из браузера не читается, с каким адресом ни открой', () => {
    for (const q of ['', '?pack=draft', '?story=draft']) {
      activeStories.length = 0;
      loadPack(q, false);
      expect(activeStories.some((s) => s.source === 'draft')).toBe(false);
      expect(ZONES.city.sub).not.toBe('Черновик виден.');
    }
  });
  it('при разработке ?pack=draft берёт черновик (так редактор показывает правки в игре)', () => {
    activeStories.length = 0;
    loadPack('?pack=draft', true);
    expect(activeStories.map((s) => s.source)).toEqual(['draft']);
    expect(ZONES.city.sub).toBe('Черновик виден.');
  });
  it('набор, на котором применение споткнулось, игру не роняет: запуск продолжается, причина записана', () => {
    const draft = emptyPack();
    draft.title = 'Сбой';
    draft.idle.bobo = ['Чай?'];
    store.set(DRAFT_KEY, JSON.stringify(draft));
    expect(errors(readPack(JSON.parse(store.get(DRAFT_KEY)!))!)).toEqual([]);
    // проверку набор прошёл, а данные игры на нём ломаются — как при несовпадении версий
    const idle = NPCS.bobo!.idle;
    Object.defineProperty(NPCS.bobo, 'idle', { configurable: true, get: () => idle, set: () => { throw new Error('бум'); } });
    try {
      activeStories.length = 0;
      storyIssues.length = 0;
      expect(() => loadPack('?pack=draft', true)).not.toThrow();
      expect(activeStories).toEqual([]);
      expect(storyIssues.map((i) => `${i.level}: ${i.text}`)).toEqual(['error: сбой при применении: бум']);
    } finally {
      Object.defineProperty(NPCS.bobo, 'idle', { configurable: true, writable: true, enumerable: true, value: idle });
    }
  });
});
