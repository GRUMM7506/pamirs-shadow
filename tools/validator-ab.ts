/**
 * Сверка двух реализаций валидатора на ОДНОМ исходнике комнат: результат обязан совпасть полностью.
 *   npx tsx tools/validator-ab.ts                      — повторное использование геометрии против разбора заново
 *   npx tsx tools/validator-ab.ts --base=<коммит>      — текущий валидатор против валидатора из коммита
 *   … --gust=1,0.5,0.125   какие силы ветра проверять (по умолчанию все из WIND_CHECKS)
 *   … --expect-full=292,44,163  требовать ровно столько комнат, этапов и ключей от обоих полных прогонов
 *   … --case=fractional-hooks     быстрый дифференциальный тест импортированного дробного якоря
 *   … --broken             вместо целой карты — намеренно сломанные срезы
 *   … --random=0:40        вместо целой карты — случайно испорченные группы комнат (первый номер : сколько)
 * Каждый прогон — отдельный процесс, поэтому время и память не смешиваются. Сравниваются на каждом шаге:
 * ключи и их порядок, клетки, где герой стоит, и весь граф (узлы, порядок рёбер, точки возврата, урон),
 * а в конце — отчёт целиком. Это инструмент разработчика: в `npm test` и `npm run check` он не входит.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EXPEDITION } from '../src/world/expedition';
import { ownsTile, parseRoom, type EntDef, type RoomDef } from '../src/world/room';
import type { ValidationReport } from '../src/world/validator';

type Options = NonNullable<Parameters<typeof import('../src/world/validator').validateWorld>[1]>;
interface Case { name: string; rooms: RoomDef[]; opts: Options }
interface Result { name: string; ms: number; stages: { keys: string[]; stand: string; graph: string }[]; report: ValidationReport | string }
interface GraphView {
  count: number;
  refs: { room: number; kind: string; x: number; y: number; side: number }[];
  adj: number[][];
  home: number[];
  hurt: boolean[];
  watchPin?: unknown;
  sharifEastOrigins: Set<number>;
}
declare global {
  var __validatorGraph: ((graph: GraphView) => void) | undefined;
}

const self = fileURLToPath(import.meta.url);
const root = join(self, '..', '..');
const arg = (name: string): string | undefined => {
  const i = process.argv.findIndex(a => a === '--' + name || a.startsWith('--' + name + '='));
  if (i < 0) return undefined;
  const a = process.argv[i]!, value = a === '--' + name ? process.argv[i+1] : a.slice(name.length+3);
  if (!value || value.startsWith('--')) throw new Error('Нужно значение --' + name);
  return value;
};

// ───────────────────── Карты ─────────────────────

const START: Options = { start: 'c_roof', final: 'c_last_call' };

/** Комната и ближайшие к ней соседи по карте. */
function around(rooms: RoomDef[], first: RoomDef, size: number): RoomDef[] {
  const got = [first];
  const near = (a: RoomDef, b: RoomDef) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
  for (let i = 0; i < got.length && got.length < size; i++)
    for (const r of rooms) if (got.length < size && !got.includes(r) && near(got[i]!, r)) got.push(r);
  return got;
}

const put = (r: RoomDef, x: number, y: number, c: string): void => {
  r.rows[y] = r.rows[y]!.slice(0, x) + c + r.rows[y]!.slice(x + 1);
};
const swap = (rooms: RoomDef[], from: RegExp, to: string): void => {
  for (const r of rooms) r.rows = r.rows.map((row, y) => [...row].map((c, x) => (from.test(c) && ownsTile(r, x, y) ? to : c)).join(''));
};
const drop = (rooms: RoomDef[], test: (e: EntDef) => boolean): void => {
  for (const r of rooms) if (r.ents) r.ents = r.ents.filter((e) => !test(e));
};
const each = (rooms: RoomDef[], type: string, f: (e: EntDef) => void): void => {
  for (const r of rooms) for (const e of r.ents ?? []) if (e.type === type) f(e);
};

function brokenCases(): Case[] {
  const edits: Record<string, (rooms: RoomDef[]) => void> = {
    'срез без правок': () => {},
    'нет святилища рывка': (rs) => drop(rs, (e) => e.type === 'shrine' && e.ability === 'dash'),
    'нет самоваров': (rs) => drop(rs, (e) => e.type === 'save'),
    'опечатка во флагах рычагов': (rs) => each(rs, 'lever', (e) => (e.flag = String(e.flag) + '_x')),
    'светильников нужно больше, чем есть': (rs) => each(rs, 'lamp', (e) => (e.need = 99)),
    'шипы вместо настилов': (rs) => swap(rs, /=/, '^'),
    'лава вместо воды': (rs) => swap(rs, /[~w]/, 'L'),
    'вода вместо шипов': (rs) => swap(rs, /\^/, '~'),
    'ломкие стены стали скалой': (rs) => swap(rs, /%/, '#'),
    'наложение комнат': (rs) => Object.assign(rs[3]!, { x: rs[2]!.x, y: rs[2]!.y }),
    'повтор id': (rs) => Object.assign(rs[5]!, { id: rs[4]!.id }),
    'обратный порядок комнат': (rs) => rs.reverse(),
    'сущности за краем комнат': (rs) => {
      for (const r of rs.filter((d) => !d.footprint))
        r.ents = [...(r.ents ?? []), { type: 'anchor', x: -1, y: 5 }, { type: 'coins', x: -1, y: 5 }, { type: 'coins', x: r.w * 30, y: 9 },
          { type: 'platform', x: r.w * 30 - 2, y: 10, w: 5 }, { type: 'lever', x: 4, y: -1, flag: 'off_' + r.id }];
    },
  };
  return Object.entries(edits).map(([name, edit]) => {
    const all = structuredClone(EXPEDITION);
    const rooms = around(all, all.find((r) => r.id === START.start)!, 70);
    edit(rooms);
    return { name, rooms, opts: { ...START, gust: 1 } };
  });
}

/** Верхний шов комнаты с вырезом открывает рычаг, а ворота стоят у соседа: в самой комнате ничего не меняется. */
function seamCase(): Case {
  const low = Array.from({ length: 34 }, (_v, y) =>
    Array.from({ length: 60 }, (_u, x) => {
      const inside = y >= 17 ? x > 0 && x < 59 : x > 0 && x < 29;
      if (y === 0 || y === 33 || !inside) return '#';
      if (y === 17) return x < 30 || (x >= 40 && x < 46) ? '.' : '#';
      return (y === 20 && x >= 36 && x < 52) || (y > 20 && y % 3 === 0 && x >= 30 && x < 34) ? '=' : '.';
    }).join(''));
  const top = Array.from({ length: 17 }, (_v, y) =>
    Array.from({ length: 30 }, (_u, x) => (y === 0 || x === 0 || x === 29 || (y === 16 && (x < 10 || x >= 16)) ? '#' : '.')).join(''));
  return {
    name: 'ворота соседа закрывают верхний шов', opts: { start: 'low', gust: 1 },
    rooms: [
      { id: 'low', zone: 'varzob', x: 0, y: 0, w: 2, h: 2, footprint: ['10', '11'], rows: low, ents: [{ type: 'start', x: 5, y: 32 }, { type: 'save', x: 7, y: 32 }, { type: 'lever', x: 12, y: 32, flag: 'hatch' }] },
      { id: 'top', zone: 'varzob', x: 1, y: 0, w: 1, h: 1, rows: top, ents: [{ type: 'gate', x: 10, y: 16, w: 6, h: 1, flag: 'hatch' }] },
    ],
  };
}

/** Regression: these two pop origins alias if encoded as a flat tile index. */
export const fractionalAnchorSample: RoomDef = {
  id: 'sample', zone: 'varzob', x: 0, y: 0, w: 1, h: 1,
  rows: Array.from({ length: 17 }, (_, y) => y === 0 || y === 16 ? '#'.repeat(30) : '#' + '.'.repeat(28) + '#'),
  ents: [{ type: 'start', x: 4, y: 15 }, { type: 'save', x: 6, y: 15 }, { type: 'shrine', ability: 'hook', x: 9, y: 15 },
    { type: 'anchor', x: 4, y: 10.5 }, { type: 'anchor', x: 19, y: 10 }],
};

/** Повторяемая случайность: номер случая полностью задаёт карту. */
function dice(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Несколько соседних комнат со случайными тайлами, ветром, воротами, опорами и порядком способностей. */
function randomCase(n: number): Case {
  const R = dice(n * 7919 + 13);
  const int = (k: number) => Math.floor(R() * k);
  const pick = <X>(list: readonly X[]): X => list[int(list.length)]!;
  const all = structuredClone(EXPEDITION);
  const rooms = around(all, pick(all), 3 + int(7));
  const flag = () => `t${n}_${int(5)}`;
  const ability = () => pick(['dash', 'wall', 'double', 'swim', 'hook', 'light', 'pogo']);
  for (const r of rooms) {
    const w = r.w * 30, h = r.h * 17;
    const ents: EntDef[] = [...(r.ents ?? [])];
    for (let i = R() < 0.3 ? 0 : int(25); i > 0; i--) {
      const x = int(w), y = int(h), c = pick([...'#..==^~~~%L?I']), down = R() < 0.3;
      for (let k = int(6); k >= 0; k--) {
        const u = x + (down ? 0 : k), v = y + (down ? k : 0);
        if (u < w && v < h && ownsTile(r, u, v)) put(r, u, v, c);
      }
    }
    if (R() < 0.2) r.wind = pick([-0.35, 0.2, 0.35]);
    const { map } = parseRoom(r);
    const spots: [number, number][] = [];
    for (let y = 5; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) if (ownsTile(r, x, y) && !map.get(x, y) && !map.get(x, y - 1) && map.get(x, y + 1) === 1) spots.push([x, y]);
    if (!spots.length) continue;
    const add = (type: string, more: Record<string, unknown> = {}, up = 0) => {
      const [x, y] = pick(spots);
      ents.push({ type, x, y: y - up, ...more });
    };
    if (r === rooms[0]) {
      add('start');
      for (let i = 0; i < 6; i++) add('shrine', { ability: ability(), ...(R() < 0.5 ? { need: flag() } : {}) });
      for (let i = 0; i < 4; i++) add('lever', { flag: `t${n}_${i}` });
    }
    if (R() < 0.6) add('save');
    if (R() < 0.3) add('lamp', { flag: 'l' + n, need: 1 + int(3) });
    for (let i = 0; i < 3; i++) {
      if (R() < 0.6) add('shrine', { ability: ability() });
      if (R() < 0.6) add('lever', { flag: flag() });
      if (R() < 0.6) add('gate', { h: 3, flag: flag() }, 2);
      if (R() < 0.4) add('anchor', R() < 0.1 ? { x: -1 } : {}, 5);
      if (R() < 0.4) add(pick(['platform', 'neon']), { w: 4, ...(R() < 0.4 ? { suspended: true, dy: -3 } : {}) }, 3);
      if (R() < 0.4) add('coins');
    }
    r.ents = r.footprint ? ents.filter((e) => ownsTile(r, e.x, e.y)) : ents;
  }
  return { name: 'случай ' + n, rooms, opts: { start: rooms[0]!.id, final: rooms.at(-1)!.id, gust: pick([1, 0.5, 0.125]) } };
}

// ───────────────────── Один прогон (отдельный процесс) ─────────────────────

const sha = (text: string): string => createHash('sha256').update(text).digest('hex');

async function child(module: string, set: string, memo: boolean, out: string): Promise<void> {
  const { validateWorld } = (await import(pathToFileURL(module).href)) as typeof import('../src/world/validator');
  const [kind, a, b] = set.split(':');
  const cases: Case[] = kind === 'fractional-hooks' ? [{ name: 'два якоря, один между тайлами', rooms: [fractionalAnchorSample], opts: { start: 'sample', final: 'sample', gust: 1 } }]
    : kind === 'broken' ? [...brokenCases(), seamCase()]
    : kind === 'random' ? Array.from({ length: Number(b) }, (_v, i) => randomCase(Number(a) + i))
    : [{ name: `вся карта, ветер ${a}`, rooms: EXPEDITION, opts: { ...START, gust: Number(a) } }];
  const results = cases.map(({ name, rooms, opts }): Result => {
    const stages: Result['stages'] = [];
    let graph = '';
    let watching = 0;
    globalThis.__validatorGraph = (g) => {
      const t = performance.now();
      const h = createHash('sha256');
      g.refs.forEach((r, n) => h.update(`${r.room}${r.kind}${r.x},${r.y},${r.side}<${g.home[n]}${g.hurt[n]}>${g.adj[n]!.join()}\n`));
      h.update(JSON.stringify([g.count, g.watchPin ?? null, [...g.sharifEastOrigins]]));
      graph = h.digest('hex');
      watching += performance.now() - t;
    };
    const t0 = performance.now();
    let report: Result['report'];
    try {
      report = validateWorld(rooms, { ...opts, memo, onReach(keys, stand) {
        const t = performance.now();
        stages.push({ keys: [...keys], graph, stand: sha([...stand].map(([id, cells]) => id + ':' + [...cells].join(' ')).join('\n')) });
        watching += performance.now() - t;
      } });
    } catch (e) {
      report = String(e);
    }
    // время самой сверки не относим к валидатору
    return { name, ms: Math.round(performance.now() - t0 - watching), stages, report };
  });
  writeFileSync(out, JSON.stringify({ results, mb: Math.round(process.resourceUsage().maxRSS / 1024) }));
}

// ───────────────────── Сравнение ─────────────────────

/** Comparing two identical failures is not a passing full-world acceptance. */
export function fullRunProblem(run: Pick<Result, 'report' | 'stages'>, rooms: number, exact?: readonly number[]): string | undefined {
  const { report, stages } = run;
  if (typeof report === 'string') return 'исключение: ' + report;
  if (!stages.length || !stages.every(s => /^[0-9a-f]{64}$/.test(s.graph) && /^[0-9a-f]{64}$/.test(s.stand)))
    return 'нет подтверждённых этапов графа и достижимости';
  if (report.errors.length || report.warnings.length) return 'есть ошибки или предупреждения';
  if (report.totalRooms !== rooms || report.reachableRooms !== rooms) return 'достигнуты не все комнаты';
  if (exact && (rooms !== exact[0] || stages.length !== exact[1] || report.order.length !== exact[2])) return 'не совпал эталон комнат, этапов и ключей';
}

function main(): number {
  const base = arg('base');
  const exact = arg('expect-full')?.split(',').map(Number);
  if (exact && (exact.length !== 3 || exact.some(n => !Number.isSafeInteger(n) || n < 1)))
    throw new Error('--expect-full=комнаты,этапы,ключи (три положительных целых числа)');
  if (exact && (process.argv.includes('--broken') || arg('random'))) throw new Error('--expect-full только для полной карты');
  const temp: string[] = [];
  const dir = mkdtempSync(join(tmpdir(), 'validator-ab-'));
  /** Копия рядом с настоящим валидатором (иначе не найдутся его соседи) с одной строкой наблюдения за графом. */
  const observed = (source: string, tag: string): string => {
    const line = '    const starts = graph.startNodes(';
    if (source.split(line).length !== 2) throw new Error('Не нашёл место наблюдения в валидаторе ' + tag);
    const file = join(root, 'src/world', `validator-ab-${process.pid}-${tag}.tmp.ts`);
    writeFileSync(file, source.replace(line, '    globalThis.__validatorGraph?.(graph as never);\n' + line));
    temp.push(file);
    return file;
  };
  try {
    const now = observed(readFileSync(join(root, 'src/world/validator.ts'), 'utf8'), 'now');
    const old = base ? observed(execFileSync('git', ['show', base + ':src/world/validator.ts'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }), 'base') : now;
    const random = arg('random');
    const named = arg('case');
    if (named !== undefined && named !== 'fractional-hooks') throw new Error('Неизвестный случай: ' + named);
    if (named && (random || exact || process.argv.includes('--broken'))) throw new Error('--case отдельно от --random/--expect-full/--broken');
    const sets = named ? [named] : process.argv.includes('--broken') ? ['broken']
      : random ? ['random:' + random]
      : (arg('gust') ?? '1,0.5,0.125').split(',').map((g) => 'full:' + g);
    let bad = 0;
    for (const set of sets) {
      const [a, b] = ([[old, !!base], [now, true]] as const).map(([module, memo], i) => {
        const out = join(dir, `${i}.json`);
        const run = spawnSync(process.execPath, ['--import', 'tsx', self, '--child', module, set, String(memo), out], { cwd: root, stdio: 'inherit' });
        if (run.status !== 0) throw new Error('Прогон не завершился: ' + set);
        return JSON.parse(readFileSync(out, 'utf8')) as { results: Result[]; mb: number };
      }) as [{ results: Result[]; mb: number }, { results: Result[]; mb: number }];
      a.results.forEach((x, i) => {
        const y = b.results[i]!;
        const step = x.stages.findIndex((s, n) => JSON.stringify(s) !== JSON.stringify(y.stages[n]));
        const check = (run: Result) => set.startsWith('full:') ? fullRunProblem(run, EXPEDITION.length, exact)
          : set === 'fractional-hooks' ? fullRunProblem(run, 1, [1, 2, 1]) : undefined;
        const invalid = check(x) ?? check(y);
        if (invalid) console.error('Полная карта не прошла приёмку: ' + invalid);
        const same = !invalid && step < 0 && x.stages.length === y.stages.length && JSON.stringify(x.report) === JSON.stringify(y.report);
        if (!same) bad++;
        const errors = typeof x.report === 'string' ? x.report : `ошибок ${x.report.errors.length}, предупреждений ${x.report.warnings.length}, комнат ${x.report.reachableRooms}/${x.report.totalRooms}, ключей ${x.report.order.length}`;
        console.log(`${same ? '✓' : '✗'} ${x.name}: шагов ${x.stages.length}, ${errors}; ${x.ms} → ${y.ms} мс${same ? '' : `; расхождение на шаге ${step}`}`);
      });
      console.log(`  память процесса: ${a.mb} → ${b.mb} МБ`);
    }
    console.log(bad ? `✗ Различий: ${bad}` : '✓ Полное совпадение');
    return bad ? 1 : 0;
  } finally {
    for (const file of temp) rmSync(file, { force: true });
    rmSync(dir, { recursive: true, force: true });
  }
}

const at = process.argv.indexOf('--child');
if (at > 0) {
  const [module, set, memo, out] = process.argv.slice(at + 1) as [string, string, string, string];
  await child(module, set, memo === 'true', out);
} else if (process.argv[1] && resolve(process.argv[1]) === self) process.exitCode = main();
