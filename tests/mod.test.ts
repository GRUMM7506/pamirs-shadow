/** Набор игры: комнаты, значения, новые жители — проверка, применение, закрытость от игроков. */
import { beforeAll, describe, expect, it } from 'vitest';
import { MOVE } from '../src/config';
import { ENEMY_TYPES } from '../src/game/entities/enemies';
import { NPCS } from '../src/game/lore';
import { BOSS_HP, ENEMY_TUNE, tuneEnemy } from '../src/game/tune';
import { LOOKS } from '../src/gfx/looks';
import { DRAFT_KEY } from '../src/mod/keys';
import { activeStories, loadPack } from '../src/mod/load';
import { applyPack, checkPack, emptyPack, packSize, readRoom, type GamePack } from '../src/mod/pack';
import { blankRoom, canon, toDef, toModel } from '../src/mod/roommodel';
import { valueEntries, valueIssue } from '../src/mod/values';
import { BOSS_NAMES } from '../src/story/bosses';
import { textEntries } from '../src/story/catalog';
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
      for (const k of ['id', 'zone', 'x', 'y', 'w', 'h', 'name', 'dark', 'music', 'boss', 'indoor', 'wind', 'note', 'secret'] as const) expect(d[k], `${r.id}.${k}`).toEqual(r[k]);
      // вторая нормализация ничего не меняет: по этому редактор узнаёт «комната как встроенная»
      expect(canon(d)).toBe(canon(r));
    }
  });
});

describe('набор: комнаты', () => {
  const room = (): RoomDef => toDef(toModel(blankRoom('x_test', 'city', 200, 200, 1, 1)));

  it('новая комната в свободной клетке принимается', () => {
    const p = emptyPack();
    p.rooms.x_test = room();
    expect(errors(p)).toEqual([]);
    expect(packSize(p)).toBe(1);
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
    // виды Изнанки живут в своём файле и добавляют себя в общий список при загрузке
    await import('../src/game/entities/under');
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
});
