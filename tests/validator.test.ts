import { describe, expect, it } from 'vitest';
import type { RoomDef } from '../src/world/room';
import { validateWorld } from '../src/world/validator';

/** Комната 30×17: старт слева внизу, святилище-цель в точке G. */
function room(rows: string[], extra: Partial<RoomDef> = {}): RoomDef {
  return { id: 't', zone: 'city', x: 0, y: 0, w: 1, h: 1, rows, ...extra };
}

function reachable(rows: string[], abilities: string[] = []): boolean {
  // цель — рычаг 'L' в сетке
  const r = room(rows.map((l) => l.replace('G', '.').replace('P', '.')));
  const ents: RoomDef['ents'] = [];
  rows.forEach((l, y) => {
    const gx = l.indexOf('G');
    if (gx >= 0) ents.push({ type: 'lever', x: gx, y, flag: 'goal' });
    const px = l.indexOf('P');
    if (px >= 0) ents.push({ type: 'start', x: px, y });
  });
  const py = rows.findIndex((l) => l.includes('P'));
  abilities.forEach((a) => ents.push({ type: 'shrine', x: rows[py]!.indexOf('P'), y: py, ability: a }));
  r.ents = ents;
  const rep = validateWorld([r], { start: 't' });
  return rep.order.some((o) => o.startsWith('flag:goal'));
}

const W = '#'.repeat(30);

const E = '#' + '.'.repeat(28) + '#';
function make(lines: Record<number, string>): string[] {
  return Array.from({ length: 17 }, (_, y) => lines[y] ?? E);
}

describe('Валидатор: физика переходов', () => {
  it('уступ в 3 тайла достижим без способностей', () => {
    const rows = make({
      12: '#' + '.'.repeat(18) + 'G' + '.'.repeat(9) + '#',
      13: '#' + '.'.repeat(14) + '#'.repeat(15),
      14: '#' + '.'.repeat(14) + '#'.repeat(15),
      15: '#...P' + '.'.repeat(10) + '#'.repeat(15),
      16: W,
    });
    expect(reachable(rows)).toBe(true);
  });
  it('уступ в 5 тайлов недостижим без двойного прыжка', () => {
    const rows = make({
      10: '#' + '.'.repeat(18) + 'G' + '.'.repeat(9) + '#',
      11: '#' + '.'.repeat(14) + '#'.repeat(15),
      12: '#' + '.'.repeat(14) + '#'.repeat(15),
      13: '#' + '.'.repeat(14) + '#'.repeat(15),
      14: '#' + '.'.repeat(14) + '#'.repeat(15),
      15: '#...P' + '.'.repeat(10) + '#'.repeat(15),
      16: W,
    });
    expect(reachable(rows)).toBe(false);
    expect(reachable(rows, ['double'])).toBe(true);
  });
  it('пропасть в 8 тайлов требует рывка', () => {
    const rows = make({
      12: '#..P' + '.'.repeat(20) + 'G' + '.'.repeat(4) + '#',
      13: '#'.repeat(10) + '^'.repeat(7) + '#'.repeat(13),
      14: W,
      15: W,
      16: W,
    });
    expect(reachable(rows)).toBe(false);
    expect(reachable(rows, ['dash'])).toBe(true);
  });
  it('высокая шахта требует цепких рук', () => {
    const shaft = (mid: string): string => '#'.repeat(12) + mid + '#'.repeat(15);
    const lines: Record<number, string> = {};
    for (let y = 0; y < 17; y++) lines[y] = shaft('...');
    for (let y = 0; y < 4; y++) lines[y] = '#'.repeat(12) + '.'.repeat(17) + '#';
    lines[3] = '#'.repeat(12) + '.'.repeat(5) + 'G' + '.'.repeat(11) + '#';
    lines[15] = shaft('.P.');
    lines[16] = W;
    const rows = make(lines);
    expect(reachable(rows)).toBe(false);
    expect(reachable(rows, ['wall'])).toBe(true);
  });
});
