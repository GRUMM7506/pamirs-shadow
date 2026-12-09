/** Находки ревью по миру: валидатор проходимости, арены стражей, разбор комнат. */
import { describe, expect, it } from 'vitest';
import { MOVE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { arenaReach } from '../src/world/arenareach';
import { parseRoom, type EntDef, type RoomDef } from '../src/world/room';
import { templatesFor, validateWorld } from '../src/world/validator';

const W = '#'.repeat(30);
const E = '#' + '.'.repeat(28) + '#';
/** Сетка 30×17: потолок, стены по бокам, пол в строке 16; `lines` — свои строки поверх. */
function grid(lines: Record<number, string> = {}): string[] {
  return Array.from({ length: 17 }, (_, y) => lines[y] ?? (y === 0 || y === 16 ? W : E));
}
function room(id: string, x: number, rows: string[], ents: EntDef[] = [], extra: Partial<RoomDef> = {}): RoomDef {
  return { id, zone: 'city', x, y: 0, w: 1, h: 1, rows, ents, ...extra };
}
/** Заменить знак в строке. */
const put = (row: string, x: number, ch: string): string => row.slice(0, x) + ch + row.slice(x + 1);

describe('Валидатор: светильники', () => {
  // стена в столбце 15 до потолка, проём в строках 12–15 закрыт воротами «q:open»
  const wall = (): string[] => grid(Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i + 1, put(E, 15, '#')])));
  const base = (need: number, second: EntDef[]): RoomDef =>
    room('t', 0, wall(), [
      { type: 'start', x: 3, y: 15 },
      { type: 'shrine', x: 4, y: 15, ability: 'light' },
      { type: 'lamp', x: 6, y: 15, flag: 'q', need },
      { type: 'gate', x: 15, y: 12, h: 4, flag: 'q:open' },
      ...second,
    ]);

  it('замок на два светильника не открывается одним: второй за воротами — ошибка', () => {
    const rep = validateWorld([base(2, [{ type: 'lamp', x: 20, y: 15, flag: 'q', need: 2 }])], { start: 't' });
    expect(rep.order.some((o) => o.startsWith('flag:q:open'))).toBe(false);
    expect(rep.errors.join(' | ')).toContain('Ключ недостижим: flag:q:open');
  });
  it('оба светильника по эту сторону — замок открыт, рычаг за воротами достижим', () => {
    const rep = validateWorld([base(2, [{ type: 'lamp', x: 9, y: 15, flag: 'q', need: 2 }, { type: 'lever', x: 20, y: 15, flag: 'goal' }])], { start: 't' });
    expect(rep.errors).toEqual([]);
    expect(rep.order.map((o) => o.split(' ')[0])).toEqual(['ab:light', 'flag:q:open', 'flag:goal']);
  });
  it('одного светильника хватает, когда нужен один', () => {
    const rep = validateWorld([base(1, [{ type: 'lever', x: 20, y: 15, flag: 'goal' }])], { start: 't' });
    expect(rep.errors).toEqual([]);
    expect(rep.order.some((o) => o.startsWith('flag:goal'))).toBe(true);
  });
});

describe('Валидатор: ворота в крайнем столбце соседней комнаты', () => {
  // проём между комнатами — строки 12–15 у общей стены
  const open = (side: 'l' | 'r'): string[] => grid(Object.fromEntries([12, 13, 14, 15].map((y) => [y, put(E, side === 'l' ? 0 : 29, '.')])));
  const world = (gate: EntDef[]): RoomDef[] => [
    room('a', 0, open('r'), [{ type: 'start', x: 3, y: 15 }]),
    room('b', 1, open('l'), [...gate, { type: 'lever', x: 5, y: 15, flag: 'lv' }]),
  ];

  it('закрытые ворота на входе не пускают: рычаг за ними недостижим', () => {
    const rep = validateWorld(world([{ type: 'gate', x: 0, y: 12, h: 4, flag: 'lv' }]), { start: 'a' });
    expect(rep.order.some((o) => o.startsWith('flag:lv'))).toBe(false);
    expect(rep.errors.join(' | ')).toContain('Ключ недостижим: flag:lv');
  });
  it('без ворот тот же проход открыт', () => {
    const rep = validateWorld(world([]), { start: 'a' });
    expect(rep.errors).toEqual([]);
    expect(rep.order.some((o) => o.startsWith('flag:lv'))).toBe(true);
  });
});

describe('Валидатор: кривой ввод — отчёт с ошибкой, а не исключение', () => {
  it('пустой мир', () => {
    const rep = validateWorld([]);
    expect(rep.errors.length).toBe(1);
    expect(rep.totalRooms).toBe(0);
  });
  it('старт висит в воздухе или стоит в стене', () => {
    for (const y of [8, 16]) {
      const rep = validateWorld([room('t', 0, grid(), [{ type: 'start', x: 3, y }])], { start: 't' });
      expect(rep.errors.join(' | '), `y=${y}`).toContain('не стоит на полу');
    }
  });
  it('чайхана вместо старта — тоже без исключения', () => {
    const rep = validateWorld([room('t', 0, grid(), [{ type: 'save', x: 3, y: 8 }])], { start: 't' });
    expect(rep.errors.join(' | ')).toContain('не стоит на полу');
  });
});

describe('Валидатор: сообщение о софтлоке', () => {
  it('ключи в сообщении — те, с которыми строился граф, без найденных на этом же шаге', () => {
    // высокий уступ слева, спрыгнуть с него можно, а вернуться нельзя; рычаг — у старта
    const ledge = '#' + '#'.repeat(9) + '.'.repeat(19) + '#';
    const rows = grid(Object.fromEntries([10, 11, 12, 13, 14, 15].map((y) => [y, ledge])));
    const ents: EntDef[] = [
      { type: 'start', x: 3, y: 9 },
      { type: 'save', x: 4, y: 9 },
      { type: 'lever', x: 5, y: 9, flag: 'lv' },
    ];
    const rep = validateWorld([room('t', 0, rows, ents)], { start: 't' });
    const first = rep.errors.find((e) => e.startsWith('Софтлок [итерация 0]'));
    expect(first, rep.errors.join(' | ')).toBeDefined();
    expect(first).toContain('(ключи: нет)');
    expect(rep.errors.find((e) => e.startsWith('Софтлок [итерация 1]'))).toContain('(ключи: flag:lv)');
  });
});

describe('Валидатор: возврат после шипов не «спасает» чужую опору', () => {
  // слева высокий уступ с чайханой, под ним яма: глубокая вода и низкий берег, с которого наверх не выбраться
  const pit = (spikes: boolean): RoomDef => {
    const lines: Record<number, string> = {};
    for (let y = 8; y <= 15; y++) lines[y] = '#' + '#'.repeat(9) + '.'.repeat(19) + '#';
    if (spikes) lines[11] = '#' + '#'.repeat(9) + '..' + '^'.repeat(9) + '.'.repeat(8) + '#';
    lines[13] = '#' + '#'.repeat(9) + '~'.repeat(11) + '.'.repeat(8) + '#';
    for (const y of [14, 15]) lines[y] = '#' + '#'.repeat(9) + '~'.repeat(11) + '#'.repeat(8) + '#';
    return room('t', 0, grid(lines), [
      { type: 'start', x: 3, y: 7 },
      { type: 'save', x: 4, y: 7 },
      { type: 'shrine', x: 5, y: 7, ability: 'swim' },
    ]);
  };
  const soft = (r: RoomDef): string[] => validateWorld([r], { start: 't' }).errors.filter((e) => e.startsWith('Софтлок'));

  it('яма без шипов — софтлок', () => {
    expect(soft(pit(false)).length).toBeGreaterThan(0);
  });
  it('шипы над водой его не прячут: с берега в яме они вернут на тот же берег, а не к чайхане', () => {
    const errs = soft(pit(true));
    expect(errs.length).toBeGreaterThan(0);
    expect(errs.join(' | ')).toMatch(/t \(2\d,13\) \[g\]/);
  });
  it('а опасность, из которой возвращает на хорошую опору, — не софтлок', () => {
    // тот же бассейн без берега, шипы над водой: из воды только в шипы — и обратно на уступ к чайхане
    const lines: Record<number, string> = {};
    for (let y = 8; y <= 15; y++) lines[y] = '#' + '#'.repeat(9) + '.'.repeat(19) + '#';
    lines[11] = '#' + '#'.repeat(9) + '..' + '^'.repeat(17) + '#';
    for (const y of [13, 14, 15]) lines[y] = '#' + '#'.repeat(9) + '~'.repeat(19) + '#';
    const r = room('t', 0, grid(lines), [
      { type: 'start', x: 3, y: 7 },
      { type: 'save', x: 4, y: 7 },
      { type: 'shrine', x: 5, y: 7, ability: 'swim' },
    ]);
    expect(soft(r)).toEqual([]);
  });
});

describe('Арены стражей: достижимость опор', () => {
  const check = (rooms: RoomDef[]): Map<string, string[]> => {
    const a = arenaReach(rooms);
    validateWorld(rooms, { start: 't', onReach: a.onReach });
    return a.result();
  };

  it('страж, поставленный буквой из легенды комнаты, тоже делает её ареной', () => {
    // уступ в строке 6 слишком высок для простого прыжка
    const rows = grid({ 6: '#' + '.'.repeat(11) + '###' + '.'.repeat(14) + '#', 15: put(E, 20, 'B') });
    const res = check([room('t', 0, rows, [{ type: 'start', x: 3, y: 15 }], { legend: { B: { type: 'boss', boss: 'zz' } } })]);
    expect([...res.keys()]).toEqual(['t']);
    expect(res.get('t')).toEqual(['12–14, строка 6']);
  });
  it('дно под лавой и под глубокой водой — не опора, а брод в один тайл — опора', () => {
    const solid = (holes: Record<number, string>): string => Array.from({ length: 30 }, (_, x) => holes[x] ?? '#').join('');
    const lava = { 10: 'L', 11: 'L', 12: 'L' };
    const deep = { 20: '~', 21: '~', 22: '~' };
    const rows = grid({ 14: solid(deep), 15: solid({ ...lava, ...deep, 5: '~', 6: '~' }) });
    const res = check([room('t', 0, rows, [{ type: 'start', x: 3, y: 13 }, { type: 'boss', x: 25, y: 13, boss: 'zz' }])]);
    expect(res.get('t')).toEqual([]);
  });
  it('арена, где герой не встал ни на одну опору, в отчёт попадает — со всеми своими опорами', () => {
    const far = room('b', 5, grid(), [{ type: 'boss', x: 20, y: 15, boss: 'zz' }]);
    const res = check([room('t', 0, grid(), [{ type: 'start', x: 3, y: 15 }]), far]);
    expect([...res.keys()]).toEqual(['b']);
    expect(res.get('b')).toEqual(['1–28, строка 16']);
  });
});

describe('Разбор комнаты: буква-сущность в воде', () => {
  const rows = grid({
    12: put(E, 12, 'd'),
    13: '###~####' + 'fj' + '~'.repeat(19) + '#',
    14: '###f####' + '~'.repeat(21) + '#',
    15: W,
  });
  const pr = parseRoom(room('t', 0, rows));
  const at = (x: number, y: number): number => pr.map.data[y * 30 + x]!;

  it('две буквы подряд у берега: дыры не оставляет ни одна', () => {
    expect(at(8, 13)).toBe(T.WATER);
    expect(at(9, 13)).toBe(T.WATER);
  });
  it('вода только сверху (дно колодца) — под буквой тоже вода', () => {
    expect(at(3, 14)).toBe(T.WATER);
  });
  it('буква над поверхностью остаётся в воздухе, сущности на месте', () => {
    expect(at(12, 12)).toBe(T.EMPTY);
    expect(pr.ents.map((e) => `${String(e.kind)}@${e.x},${e.y}`)).toEqual(['drone@12,12', 'fish@8,13', 'jelly@9,13', 'fish@3,14']);
  });
});

describe('Валидатор: размеры героя из набора игры', () => {
  it('шаблоны прыжков снимаются с нынешним хитбоксом, а не с тем, что был при загрузке модуля', () => {
    // так же числа движения правит набор игры (`mod/values.ts`)
    const move = MOVE as { hitboxW: number; hitboxH: number };
    const keep = { w: move.hitboxW, h: move.hitboxH };
    const jump = (): { cy: number; y0: number; y1: number } => templatesFor(new Set()).ground.find((t) => t.name === 'jumpU99')!.steps[0]!;
    const base = templatesFor(new Set());
    const low = jump();
    try {
      // набор сделал героя выше: тот же прыжок с того же пола, центр хитбокса на 5 пикселей выше
      move.hitboxH = keep.h + 10;
      expect(templatesFor(new Set())).not.toBe(base);
      const tall = jump();
      expect(tall.cy).toBeCloseTo(low.cy - 5, 5);
      expect(tall.y1).toBe(low.y1);
      // шире — тоже другие шаблоны
      move.hitboxH = keep.h;
      move.hitboxW = 16;
      expect(templatesFor(new Set())).not.toBe(base);
    } finally {
      move.hitboxW = keep.w;
      move.hitboxH = keep.h;
    }
    // числа вернулись — вернулись и прежние шаблоны
    expect(templatesFor(new Set())).toBe(base);
  });
});
