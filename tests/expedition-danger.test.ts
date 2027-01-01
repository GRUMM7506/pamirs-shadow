import { describe, expect, it } from 'vitest';
import { EXPEDITION } from '../src/world/expedition';
import { DANGER, dangerOn, DEAD_END_PURSES } from '../src/world/expedition-danger';
import { ownsTile, parseRoom, type RoomDef } from '../src/world/room';
import { isSolid, T, type Tilemap } from '../src/engine/tilemap';
import { ENEMY_TUNE } from '../src/game/tune';

const room = (id: string): RoomDef => EXPEDITION.find((r) => r.id === id)!;
/** Закрытая полость, куда герой (1×2 тайла) поместился бы, но ходов внутрь нет. */
function sealedHollows(def: RoomDef, m: Tilemap): string[] {
  // край комнаты бывает и внутри её прямоугольника: вырезанная клетка принадлежит соседу
  const edge = (x: number, y: number): boolean => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([a, b]) =>
    x + a < 0 || y + b < 0 || x + a >= m.w || y + b >= m.h || (!!def.footprint && !ownsTile(def, x + a, y + b)));
  // хрупкая стена — тоже ход: за ней прячут комнаты нарочно
  const clear = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < m.w && y < m.h && (!isSolid(m.raw(x, y)) || m.raw(x, y) === T.BREAK);
  const seen = new Set<number>(), out: string[] = [];
  for (let sy = 0; sy < m.h; sy++) for (let sx = 0; sx < m.w; sx++) {
    if (seen.has(sy * m.w + sx) || !clear(sx, sy)) continue;
    const todo = [[sx, sy] as const];
    let exit = false, fits = false, n = 0;
    seen.add(sy * m.w + sx);
    while (todo.length) {
      const [x, y] = todo.pop()!;
      n++;
      if (edge(x, y)) exit = true;
      if (clear(x, y - 1)) fits = true;
      for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (!clear(a, b) || seen.has(b * m.w + a)) continue;
        seen.add(b * m.w + a);
        todo.push([a, b]);
      }
    }
    if (!exit && fits) out.push(`${sx},${sy} (${n})`);
  }
  return out;
}

describe('Опасность проходов', () => {
  it('выключается только на своей машине, не в опубликованной игре', () => {
    expect(dangerOn({ hostname: 'localhost', search: '?danger=off' })).toBe(false);
    expect(dangerOn({ hostname: 'grumm7506.github.io', search: '?danger=off' })).toBe(true);
    expect(dangerOn({ hostname: 'grumm7506.github.io', search: '' }, undefined, true)).toBe(true);
    expect(dangerOn({ hostname: 'localhost', search: '' }, undefined, true)).toBe(false);
    expect(dangerOn({ hostname: 'localhost', search: '' })).toBe(true);
  });
  it('каждый враг таблицы стоит на полу, в полный рост и не у порога комнаты', () => {
    const wrong: string[] = [];
    for (const [id, foes] of Object.entries(DANGER)) {
      const m = parseRoom(room(id)).map;
      for (const [kind, x, y] of foes) {
        const at = `${id} ${kind} ${x},${y}`;
        if (!ENEMY_TUNE[kind]) wrong.push(at + ': нет такого вида');
        if (!isSolid(m.raw(x, y + 1)) || isSolid(m.raw(x, y)) || isSolid(m.raw(x, y - 1))) wrong.push(at + ': не на полу');
        if (Math.min(x, m.w - 1 - x) < 9) wrong.push(at + ': у самого входа');
      }
    }
    expect(wrong).toEqual([]);
  });
  it('враги таблицы не стоят рядом с испытаниями, жителями и чайханами', () => {
    const calm = /trial|claim|seam|keeper|npc|merchant|save|shrine|ferryman/i;
    const close: string[] = [];
    for (const [id, foes] of Object.entries(DANGER)) for (const e of room(id).ents!) {
      if (calm.test(e.type)) for (const [kind, x, y] of foes) if (Math.abs(e.x - x) < 10 && Math.abs(e.y - y) < 8) close.push(`${id} ${kind} у ${e.type}`);
    }
    expect(close).toEqual([]);
  });
  it('кошели тупиков стоят на опоре и не повторяют чужие ключи', () => {
    const keys = EXPEDITION.flatMap((r) => (r.ents ?? []).filter((e) => e.type === 'coins' && e.key).map((e) => e.key as string));
    expect(new Set(keys).size).toBe(keys.length);
    for (const [id, [x, y]] of Object.entries(DEAD_END_PURSES)) {
      const m = parseRoom(room(id)).map, below = m.raw(x, y + 1);
      expect(isSolid(m.raw(x, y)) || m.raw(x, y) === T.ONEWAY, id).toBe(false);
      expect(isSolid(below) || below === T.ONEWAY, id).toBe(true);
    }
  });
});

describe('Ложные проходы', () => {
  it('замкнутых полостей в рост героя нет нигде, кроме нарисованных нарочно', () => {
    const found: Record<string, string[]> = {};
    for (const r of EXPEDITION) {
      const h = sealedHollows(r, parseRoom(r).map);
      if (h.length) found[r.id] = h;
    }
    // машинный отсек катера, короб вывески, канал под чайханой, вода под створом, арки моста
    expect(Object.keys(found).sort()).toEqual(['l_wreck', 'rim_neon_road', 'rim_river_end', 't_survey_lookout', 'v_bridge']);
  });
});
