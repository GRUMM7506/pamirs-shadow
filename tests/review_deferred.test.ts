/** Шесть находок ревью, отложенных в 3.12.1: позы под водой, край у проёма, ветер, буква b, числа и чтение набора. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player, WIND_ANCHOR, WIND_LULL, WIND_PEAK, windGust } from '../src/game/player';
import { poseEnv } from '../src/gfx/heroanim';
import shipped from '../src/mod/game.json';
import { checkPack, emptyPack, ENT_TYPES, readNotes, readPack } from '../src/mod/pack';
import { valueEntries, valueIssue } from '../src/mod/values';
import { ledgeCell, ledgeOnMap, ledgeSpot, type LedgeCell } from '../src/world/ledge';
import { DEFAULT_LEGEND, type EntDef, type RoomDef } from '../src/world/room';
import { validateWinds, validateWorld, WIND_CHECKS } from '../src/world/validator';
import { mapFrom, run, TestHost } from './helpers';

const W = '#'.repeat(30);
const E = '#' + '.'.repeat(28) + '#';
function grid(lines: Record<number, string> = {}): string[] {
  return Array.from({ length: 17 }, (_, y) => lines[y] ?? (y === 0 || y === 16 ? W : E));
}
function room(id: string, y: number, rows: string[], ents: EntDef[] = [], extra: Partial<RoomDef> = {}): RoomDef {
  return { id, zone: 'city', x: 0, y, w: 1, h: 1, rows, ents, ...extra };
}

describe('Позы героя под водой: удар и парирование выбирают одинаково', () => {
  it('плывёт — позы вплавь, даже касаясь дна; не плывёт — стоя или в воздухе', () => {
    expect(poseEnv({ swimming: true, onGround: true })).toBe(2);
    expect(poseEnv({ swimming: true, onGround: false })).toBe(2);
    expect(poseEnv({ swimming: false, onGround: true })).toBe(0);
    expect(poseEnv({ swimming: false, onGround: false })).toBe(1);
  });
  /** Русло глубиной в три тайла, герой на дне. */
  const deep = (abilities: 'swim'[]): Player => {
    const rows: string[] = [];
    for (let y = 0; y < 20; y++) rows.push(y < 12 ? '.'.repeat(40) : y < 15 ? '#'.repeat(10) + '~'.repeat(20) + '#'.repeat(10) : '#'.repeat(40));
    const h = new TestHost(mapFrom(rows), abilities);
    const p = new Player();
    p.place(300, 15 * 16 - MOVE.hitboxH);
    run(p, h, 10, () => 0);
    return p;
  };
  it('без умения плавать герой на дне стоит: позы обычные, как и сама стойка', () => {
    const p = deep([]);
    expect(p.inWater).toBe(true);
    expect(p.onGround).toBe(true);
    expect(p.swimming).toBe(false);
    expect(p.anim).not.toBe('hero_swim');
    expect(poseEnv(p)).toBe(0);
  });
  it('с умением — плывёт, и позы удара те же, что у остального тела', () => {
    const p = deep(['swim']);
    expect(p.swimming).toBe(true);
    expect(p.anim).toBe('hero_swim');
    expect(poseEnv(p)).toBe(2);
  });
});

describe('Край у проёма: одни правила у игры и у проверки мира', () => {
  it('раскладка клеток: брод пуст, глубокая вода — нет, ломкая стена — скала, пока цела', () => {
    expect(ledgeCell(T.WATER, T.EMPTY, T.SOLID)).toBe(0);
    expect(ledgeCell(T.WATER, T.WATER, T.SOLID)).toBe(3);
    expect(ledgeCell(T.WATER, T.EMPTY, T.WATER)).toBe(3);
    expect(ledgeCell(T.WATER, undefined, undefined)).toBe(0);
    expect(ledgeCell(T.BREAK, T.EMPTY, T.EMPTY)).toBe(1);
    expect(ledgeCell(T.ICE, T.EMPTY, T.EMPTY)).toBe(1);
    expect(ledgeCell(T.LAVA, T.EMPTY, T.EMPTY)).toBe(2);
    expect(ledgeCell(T.ONEWAY, T.EMPTY, T.EMPTY)).toBe(4);
    expect(ledgeCell(T.FAKE, T.EMPTY, T.EMPTY)).toBe(0);
  });
  /** Герой только что влетел снизу в столбец 5; solids — вывески (односторонние опоры). */
  const enter = (rows: string[], solids: { x: number; y: number; w: number; active?: boolean }[] = [], face = -1): { x: number; y: number } | null => {
    const map = mapFrom(rows);
    for (const s of solids) map.solids.push({ x: s.x * TILE, y: s.y * TILE, w: s.w * TILE, h: 6, active: s.active ?? true, oneWay: true, dx: 0, dy: 0 });
    return ledgeOnMap(map, 5 * TILE + 3, map.h * TILE - MOVE.hitboxH - 2, MOVE.hitboxW, MOVE.hitboxH, face);
  };
  /** Позиция хитбокса героя, стоящего в тайле (tx, ty). */
  const at = (tx: number, ty: number): { x: number; y: number } => ({ x: tx * TILE + Math.floor((TILE - MOVE.hitboxW) / 2), y: (ty + 1) * TILE - MOVE.hitboxH });

  // глухая шахта в столбцах 5–6: стены выше, чем герой достаёт (LEDGE_RISE), каменного края рядом нет
  const shaft = ['############', '#..........#', '#..........#', ...Array.from({ length: 11 }, () => '#####..#####')];
  it('игра встаёт на вывеску в шахте — как и считает проверка; раньше вывеску не видела', () => {
    expect(enter(shaft)).toBeNull();
    // вывеска в тайле (6, 10): герой встаёт на неё в строке 9, хотя смотрит в другую сторону
    expect(enter(shaft, [{ x: 6, y: 10, w: 1 }])).toEqual(at(6, 9));
    expect(enter(shaft, [{ x: 6, y: 10, w: 1 }], 1)).toEqual(at(6, 9));
  });
  it('погасшая вывеска опорой не считается', () => {
    expect(enter(shaft, [{ x: 6, y: 10, w: 1, active: false }])).toBeNull();
  });
  it('брод у проёма — тот же пол: герой встаёт в него', () => {
    // слева от проёма в строке 5 вода в один тайл на скале
    const rows = ['############', '#..........#', '#..........#', '#..........#', '#..........#', '#~~~~..~~~~#', '#####..#####', '#####..#####', '#####..#####', '#####..#####'];
    expect(enter(rows)).toEqual(at(4, 5));
    // а глубокая вода краем не считается
    const deep = rows.map((r, y) => (y === 4 ? '#~~~~..~~~~#' : r));
    expect(enter(deep)).toBeNull();
  });
  it('целая ломкая стена — скала: на ней стоят, сквозь неё не идут', () => {
    const cell =
      (rows: string[]) =>
      (x: number, y: number): LedgeCell => {
        const m = mapFrom(rows);
        if (x < 0 || y < 0 || x >= m.w || y >= m.h) return 1;
        return ledgeCell(m.raw(x, y), m.raw(x, y - 1), m.raw(x, y + 1));
      };
    // ломкая стена в столбце 4 (строки 4–5) стоит между проёмом и полом слева
    const rows = ['############', '#..........#', '#..........#', '#..........#', '#...%......#', '#...%......#', '#####..#####', '#####..#####', '#####..#####', '#####..#####'];
    // целая: вбок не пройти, герой встаёт на её макушку
    expect(ledgeSpot(5, 9, -1, 10, cell(rows), () => false)).toEqual({ tx: 4, ty: 3 });
    // разбитая: обычный край пола
    expect(ledgeSpot(5, 9, -1, 10, cell(rows.map((r) => r.replaceAll('%', '.'))), () => false)).toEqual({ tx: 4, ty: 5 });
    // настоящая карта считает так же
    expect(enter(rows)).toEqual(at(4, 3));
  });
  it('проверка мира ставит героя туда же: из ямы — на вывеску в шахте, и дальше по вывескам наверх', () => {
    // нижняя комната: лесенка настилов к проёму в потолке (столбцы 14–15)
    const low: Record<number, string> = { 0: '#'.repeat(14) + '..' + '#'.repeat(14) };
    for (const y of [1, 4, 7, 10, 13]) low[y] = '#' + '.'.repeat(11) + '======' + '.'.repeat(11) + '#';
    // верхняя: глухая шахта до строки 8, каменного края в досягаемости нет — только вывески
    const up: Record<number, string> = {};
    for (let y = 8; y <= 16; y++) up[y] = '#'.repeat(14) + '..' + '#'.repeat(14);
    const upper = (ents: EntDef[]): RoomDef => room('b', 0, grid(up), [{ type: 'lever', x: 3, y: 7, flag: 'goal' }, { type: 'save', x: 5, y: 7 }, ...ents]);
    const lower = room('a', 1, grid(low), [
      { type: 'start', x: 3, y: 15 },
      { type: 'save', x: 4, y: 15 },
    ]);
    const neon = (y: number): EntDef => ({ type: 'neon', x: 14, y, w: 2 });
    const rep = validateWorld([upper([neon(14), neon(11)]), lower], { start: 'a' });
    expect(rep.errors).toEqual([]);
    expect(rep.order.join(' ')).toContain('flag:goal');
    // без вывесок из шахты не выбраться — рычаг недостижим
    expect(validateWorld([upper([]), lower], { start: 'a' }).errors.join(' | ')).toContain('Ключ недостижим: flag:goal');
  });
});

describe('Ветер: мир проверяется не только в сильный порыв', () => {
  it('сила порыва — от затишья до пика, ботинки оставляют четверть', () => {
    let lo = 9;
    let hi = 0;
    for (let t = 0; t < 700; t++) {
      lo = Math.min(lo, windGust(t));
      hi = Math.max(hi, windGust(t));
    }
    expect(lo).toBeGreaterThanOrEqual(WIND_LULL);
    expect(lo).toBeLessThan(WIND_LULL + 0.01);
    expect(hi).toBeLessThanOrEqual(WIND_PEAK);
    expect(hi).toBeGreaterThan(WIND_PEAK - 0.01);
    expect(WIND_CHECKS.map((c) => c.gust)).toEqual([WIND_PEAK, WIND_LULL, WIND_LULL * WIND_ANCHOR]);
  });
  /** Два уступа и яма с шипами между ними шириной gap; ветер дует влево, старт справа, рычаг слева. */
  const gapRoom = (gap: number, wind: number): RoomDef => {
    const left = 8;
    const lines: Record<number, string> = {};
    for (let y = 10; y <= 15; y++) lines[y] = '#' + '#'.repeat(left) + (y === 15 ? '^' : '.').repeat(gap) + '#'.repeat(28 - left - gap) + '#';
    return room(
      't',
      0,
      grid(lines),
      [
        { type: 'start', x: left + gap + 3, y: 9 },
        { type: 'save', x: left + gap + 4, y: 9 },
        { type: 'save', x: 2, y: 9 },
        { type: 'lever', x: 3, y: 9, flag: 'goal' },
      ],
      wind ? { wind } : {},
    );
  };
  const reached = (r: RoomDef, gust?: number): boolean => validateWorld([r], { start: 't', gust }).order.some((k) => k.startsWith('flag:goal'));
  it('прыжок, что берётся лишь с попутным порывом, проходил проверку — теперь это ошибка', () => {
    // самая широкая яма, которую герой берёт в сильный порыв
    let gap = 3;
    while (gap < 16 && reached(gapRoom(gap + 1, -0.35))) gap++;
    expect(gap).toBeGreaterThan(3);
    expect(gap).toBeLessThan(16);
    const r = gapRoom(gap, -0.35);
    expect(reached(r)).toBe(true);
    expect(reached(r, WIND_LULL)).toBe(false);
    expect(validateWorld([r], { start: 't' }).errors).toEqual([]);
    const all = validateWinds([r], { start: 't' });
    expect(all.errors.some((e) => e.startsWith('Ветер, затишье: Ключ недостижим: flag:goal'))).toBe(true);
    // яма, которую герой берёт и без ветра, проходит при любой силе
    let calm = 3;
    while (calm < 16 && reached(gapRoom(calm + 1, 0))) calm++;
    expect(calm).toBeLessThan(gap);
    expect(validateWinds([gapRoom(calm, -0.35)], { start: 't' }).errors).toEqual([]);
  });
  it('в мире без ветра прогон один и отчёт тот же', () => {
    const r = gapRoom(4, 0);
    expect(validateWinds([r], { start: 't' })).toEqual(validateWorld([r], { start: 't' }));
  });
});

describe('Буква b и «скамья»: сущности, которой нет, больше нет и в списках', () => {
  it('в легенде по умолчанию только то, что игра умеет ставить', () => {
    expect(DEFAULT_LEGEND.b).toBeUndefined();
    for (const [ch, e] of Object.entries(DEFAULT_LEGEND)) expect(ENT_TYPES.has(String(e.type)), ch).toBe(true);
  });
  it('список типов набора совпадает с фабрикой игры', () => {
    const made = new Set<string>();
    for (const f of ['src/game/spawn.ts', 'src/game/spawnextra.ts']) for (const m of readFileSync(f, 'utf8').matchAll(/^\s*case '([a-zA-Z]+)':/gm)) made.add(m[1]!);
    expect([...ENT_TYPES].sort()).toEqual([...made].sort());
  });
  it('набор с буквой b или типом bench получает замечание, а не молчание', () => {
    const p = emptyPack();
    const rows = grid({ 15: '#..b' + '.'.repeat(25) + '#' });
    p.rooms.zz_new = { ...room('zz_new', 40, rows, [{ type: 'bench', x: 5, y: 15 }]), x: 40 };
    const warns = checkPack(p).filter((i) => i.at === 'rooms.zz_new' && i.level === 'warn').map((i) => i.text);
    expect(warns.some((t) => t.includes('знаки без смысла') && t.includes('b'))).toBe(true);
    expect(warns.some((t) => t.startsWith('bench (5, 15)') && t.includes('не знает такой сущности'))).toBe(true);
  });
});

describe('Набор: числа', () => {
  const entry = (key: string) => valueEntries().find((e) => e.key === key)!;
  it('кадры, пиксели, монеты и ячейки — только целые', () => {
    const amulet = valueEntries().find((e) => e.key.startsWith('amulet.') && e.key.endsWith('.slots'))!;
    expect(valueIssue(amulet, 1.5)).toBe('нужно целое число');
    expect(valueIssue(amulet, 2)).toBe('');
    expect(valueIssue(entry('move.coyoteFrames'), 2.5)).toBe('нужно целое число');
    expect(valueIssue(entry('move.hitboxW'), 10.5)).toBe('нужно целое число');
    expect(valueIssue(entry('move.blinkFrames'), 7.5)).toBe('нужно целое число');
    expect(valueIssue(valueEntries().find((e) => e.key.endsWith('.cost'))!, 12.5)).toBe('нужно целое число');
    // дробные по смыслу числа остаются дробными
    expect(valueIssue(entry('move.runMax'), 2.35)).toBe('');
    expect(valueIssue(entry('move.gravity'), 0.31)).toBe('');
  });
  it('ноль там, где он ломает игру, не проходит', () => {
    for (const k of ['hitboxW', 'hitboxH', 'airMax', 'gravity', 'fallGravity', 'runMax', 'jumpVel', 'jumpBufferFrames', 'apexGravityMul', 'grappleSpeed', 'swimSpeed']) expect(valueIssue(entry('move.' + k), 0), k).toMatch(/^меньше .+ нельзя$/);
    // а где ноль — просто «выключено», он остаётся
    for (const k of ['coyoteFrames', 'dashCooldown', 'jumpCut', 'knockbackVx']) expect(valueIssue(entry('move.' + k), 0), k).toBe('');
  });
  it('значения самой игры проверку проходят, и набор с дробью не применится', () => {
    for (const e of valueEntries()) expect(valueIssue(e, e.get()), e.key).toBe('');
    const p = emptyPack();
    p.values['move.coyoteFrames'] = 2.5;
    p.values['move.hitboxW'] = 0;
    const errs = checkPack(p).filter((i) => i.level === 'error').map((i) => i.at);
    expect(errs).toEqual(expect.arrayContaining(['move.coyoteFrames', 'move.hitboxW']));
  });
});

describe('Набор: испорченные куски не пропадают молча', () => {
  const notes = (raw: object): string[] => {
    const p = readPack({ format: 1, ...raw })!;
    expect(p).not.toBeNull();
    // замечания чтения видны и в общей проверке набора
    const seen = checkPack(p).filter((i) => i.level === 'warn');
    for (const n of readNotes(p)) expect(seen).toContainEqual(n);
    return readNotes(p).map((i) => `${i.at}: ${i.text}`);
  };
  it('чистый набор и набор из сборки — без замечаний', () => {
    expect(notes({})).toEqual([]);
    expect(notes({ texts: { a: 'б' }, talks: { t: { when: 'always', lines: [['hero', 'Салом']] } }, idle: { n: ['раз'] }, extra: [], cast: {}, rooms: {}, values: { 'move.runMax': 2 } })).toEqual([]);
    expect(readNotes(readPack(shipped)!)).toEqual([]);
  });
  it('разговор с испорченной репликой: условие берётся, а о репликах — замечание', () => {
    const raw = { talks: { t1: { when: 'always', lines: [['hero', 'Салом'], ['hero']] }, t2: 5, t3: { when: 7 } } };
    const p = readPack({ format: 1, ...raw })!;
    expect(p.talks.t1).toEqual({ when: 'always' });
    expect(p.talks.t2).toBeUndefined();
    const n = notes(raw);
    expect(n.find((t) => t.startsWith('talks.t1:'))).toContain('реплики записаны не так');
    expect(n.find((t) => t.startsWith('talks.t2:'))).toContain('не запись');
    expect(n.find((t) => t.startsWith('talks.t3:'))).toContain('условие — не строка');
  });
  it('новый разговор, комната, текст, значение, житель, фразы — о каждом пропуске сказано', () => {
    const good = room('zz_ok', 0, grid());
    const n = notes({
      texts: { a: 5 },
      idle: { n: ['раз', 2], m: 'нет' },
      extra: [{ npc: 'bobo', id: 'x1' }, 'мусор'],
      cast: { c1: {} },
      rooms: { r1: { id: 'r1' }, r2: { ...good, ents: [{ type: 'heart', x: 3, y: 3 }, { x: 1, y: 1 }, { type: 'coins' }], legend: { ab: { type: 'heart' }, q: {} } } },
      values: { v: [1] },
    });
    for (const at of ['texts.a', 'idle.n', 'idle.m', 'extra.0', 'extra.1', 'cast.c1', 'rooms.r1', 'values.v']) expect(n.filter((t) => t.startsWith(at + ':')).length, at).toBe(1);
    expect(n.find((t) => t.startsWith('extra.0:'))).toContain('«x1»');
    expect(n.filter((t) => t.startsWith('rooms.r2:'))).toEqual([
      'rooms.r2: в файле набора сущности без типа или без места (2) — пропущено',
      'rooms.r2: в файле набора знак легенды «ab» (нужен один знак и сущность с типом) — пропущено',
      'rooms.r2: в файле набора знак легенды «q» (нужен один знак и сущность с типом) — пропущено',
    ]);
    for (const t of n) expect(t).toMatch(/в файле набора .+ — пропущено$/);
  });
  it('раздел не того вида — замечание о разделе', () => {
    const n = notes({ talks: [], extra: {}, rooms: 'x' });
    expect(n.map((t) => t.split(':')[0])).toEqual(['talks', 'extra', 'rooms']);
  });
  it('замечания не попадают в сам набор: сохранённый файл остаётся чистым', () => {
    const p = readPack({ format: 1, texts: { a: 5 } })!;
    expect(Object.keys(p).sort()).toEqual(Object.keys(emptyPack()).sort());
    expect(JSON.stringify(p)).not.toContain('пропущено');
  });
});
