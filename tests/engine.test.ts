import { describe, expect, it } from 'vitest';
import { Input } from '../src/engine/input';
import { Pace } from '../src/engine/loop';
import { Rng } from '../src/engine/rng';
import { Body, T } from '../src/engine/tilemap';
import { mapFrom } from './helpers';

describe('Rng', () => {
  it('детерминирован', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it('в диапазоне', () => {
    const r = new Rng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
    }
  });
});

describe('Коллизии тайлов', () => {
  const m = mapFrom(['..........', '..........', '....#.....', '..........', '##########']);
  it('тело падает и встаёт на пол', () => {
    const b = new Body(10, 20);
    b.x = 10;
    b.y = 0;
    for (let i = 0; i < 60; i++) {
      b.vy = Math.min(b.vy + 0.4, 6);
      if (b.moveY(m, b.vy)) b.vy = 0;
    }
    expect(b.y + b.h).toBe(64);
    expect(b.onGround(m)).toBe(true);
  });
  it('стена останавливает по X', () => {
    const b = new Body(10, 14);
    b.x = 40;
    b.y = 33;
    const hit = b.moveX(m, 40);
    expect(hit).toBe(true);
    expect(b.x + b.w).toBe(64);
  });
  it('односторонняя платформа держит сверху и пропускает снизу', () => {
    const p = mapFrom(['.....', '.....', '=====', '.....', '.....', '#####']);
    const b = new Body(10, 10);
    b.x = 20;
    b.y = 0;
    b.moveY(p, 40);
    expect(b.y + b.h).toBe(32);
    const c = new Body(10, 10);
    c.x = 20;
    c.y = 60;
    c.moveY(p, -40);
    expect(c.y).toBe(20);
    // сброс сквозь платформу
    b.moveY(p, 4, true);
    expect(b.y + b.h).toBeGreaterThan(32);
  });
  it('за краем комнаты тайлы продолжаются', () => {
    const p = mapFrom(['#...', '#...', '....', '####']);
    expect(p.get(-1, 0)).toBe(T.SOLID);
    expect(p.get(-1, 2)).toBe(T.EMPTY);
    expect(p.get(10, 3)).toBe(T.SOLID);
  });
  it('шипы ранят только по центру тайла', () => {
    const p = mapFrom(['....', '....', '.^..', '####']);
    expect(p.spikeHit(16, 32, 16, 16)).toBe(true);
    expect(p.spikeHit(0, 0, 10, 10)).toBe(false);
  });
});

describe('Клавиатура', () => {
  /** Окно-заглушка: запоминает обработчики и даёт их дёрнуть. */
  function rig(): { inp: Input; key: (type: 'keydown' | 'keyup', code: string, repeat?: boolean) => void } {
    const on: Record<string, (e: unknown) => void> = {};
    const inp = new Input();
    inp.attach({ addEventListener: (t: string, f: (e: unknown) => void) => (on[t] = f) } as unknown as Window);
    return { inp, key: (type, code, repeat = false) => on[type]!({ code, repeat, preventDefault: () => undefined }) };
  }
  it('короткое нажатие между тиками не теряется', () => {
    const { inp, key } = rig();
    key('keydown', 'Enter');
    key('keyup', 'Enter');
    inp.poll();
    expect(inp.pressed('confirm')).toBe(true);
    inp.poll();
    expect(inp.pressed('confirm')).toBe(false);
  });
  it('автоповтор клавиши, нажатой в текстовом поле, — не нажатие', () => {
    const { inp, key } = rig();
    // само нажатие ушло в поле и до игры не дошло; поле закрылось, клавиша ещё зажата — летят повторы
    key('keydown', 'Enter', true);
    inp.poll();
    expect(inp.pressed('confirm')).toBe(false);
    expect(inp.down('confirm')).toBe(false);
    // отпустил и нажал заново — обычное нажатие
    key('keyup', 'Enter');
    key('keydown', 'Enter');
    inp.poll();
    expect(inp.pressed('confirm')).toBe(true);
    // а повторы честно зажатой клавиши её держат
    key('keydown', 'Enter', true);
    inp.poll();
    expect(inp.down('confirm')).toBe(true);
  });
});

describe('Падающее с потолка', () => {
  it('рождается под ближайшей скалой, а не в ней', () => {
    const m = mapFrom(['##########', '##########', '##.....###', '#........#', '#........#', '##########']);
    // под толстым потолком — нижняя грань скалы (строка 1 → y = 32)
    expect(m.ceilingAbove(40, 10, 70)).toBe(32);
    expect(m.solidRect(40, 32, 10, 10)).toBe(false);
    // над открытым небом — чуть выше комнаты
    const sky = mapFrom(['#........#', '#........#', '##########']);
    expect(sky.ceilingAbove(40, 10, 20, -10)).toBe(-10);
    // не в боковой стене
    expect(m.clampX(-30, 10)).toBe(16);
    expect(m.clampX(500, 10)).toBe(160 - 16 - 10);
  });
  it('в залах стражей камни и искры не застревают в потолке', async () => {
    const { parseRoom } = await import('../src/world/room');
    const { allRooms } = await import('../src/world/world');
    for (const id of ['v_bridge', 't_den', 'h_throne', 'p_peak']) {
      const map = parseRoom(allRooms().find((r) => r.id === id)!).map;
      for (let x = 16; x < map.pw - 32; x += 8) {
        // герой стоит на нижнем полу под x (сверху вниз: последняя пустая клетка над скалой)
        let y = map.ph - 1;
        while (y > 0 && map.solidRect(x, y, 10, 1)) y--;
        if (y < 40 || map.solidRect(x, y - 24, 10, 24)) continue;
        const top = map.ceilingAbove(map.clampX(x, 10), 10, y - 24, -10);
        expect(map.solidRect(map.clampX(x, 10), Math.max(0, top), 10, 10), `${id} x=${x}`).toBe(false);
      }
    }
  });
});

describe('Выход из ямы вверх', () => {
  it('встаёт на край у проёма, в ту сторону, куда смотрит', async () => {
    const { ledgeOnMap } = await import('../src/world/ledge');
    const m = mapFrom(['#..........#', '#..........#', '#..........#', '#..........#', '####....####', '####....####']);
    // влетел снизу в проём (столбец 5), низ хитбокса у нижнего края комнаты
    const y = 6 * 16 - 20 - 2;
    const r = ledgeOnMap(m, 5 * 16 + 3, y, 10, 20, 1)!;
    expect(Math.floor((r.x + 5) / 16)).toBe(8);
    expect(r.y).toBe(4 * 16 - 20);
    const l = ledgeOnMap(m, 5 * 16 + 3, y, 10, 20, -1)!;
    expect(Math.floor((l.x + 5) / 16)).toBe(3);
  });
  it('шахта без края и вода — летит как раньше', async () => {
    const { ledgeOnMap } = await import('../src/world/ledge');
    const shaft = mapFrom(['###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###']);
    expect(ledgeOnMap(shaft, 3 * 16 + 3, 10 * 16 - 22, 10, 20, 1)).toBeNull();
    const water = mapFrom(['#......#', '#~~~~~~#', '#~~~~~~#', '###~~###', '###~~###']);
    expect(ledgeOnMap(water, 3 * 16 + 3, 5 * 16 - 22, 10, 20, 1)).toBeNull();
  });
  it('над проёмом настил — встаёт на него', async () => {
    const { ledgeOnMap } = await import('../src/world/ledge');
    const m = mapFrom(['#......#', '#......#', '#......#', '###==###', '###..###', '###..###']);
    const r = ledgeOnMap(m, 3 * 16 + 3, 6 * 16 - 22, 10, 20, 1)!;
    expect(r.y).toBe(3 * 16 - 20);
    expect(Math.floor((r.x + 5) / 16)).toBe(3);
  });
});

describe('темп отрисовки на быстрых экранах', () => {
  const run = (pace: Pace, frames: number, dt: number, work: number): void => {
    for (let i = 0; i < frames; i++) pace.feed(dt, work, !pace.half || i % 2 === 0);
  };
  it('обычный экран 60 Гц: рисуем каждый кадр, как бы тяжело ни было', () => {
    const p = new Pace();
    run(p, 600, 16.7, 15);
    expect(p.half).toBe(false);
  });
  it('120 Гц и лёгкий кадр: полная частота', () => {
    const p = new Pace();
    run(p, 600, 8.33, 2);
    expect(p.half).toBe(false);
    expect(p.interval).toBeLessThan(9);
  });
  it('120 Гц и тяжёлый кадр: рисуем только после шага логики', () => {
    const p = new Pace();
    run(p, 600, 8.33, 6);
    expect(p.half).toBe(true);
  });
  it('120 Гц, работа мала, но кадры опаздывают (упёрлись в видеокарту): тоже вдвое реже', () => {
    const p = new Pace();
    run(p, 120, 8.33, 1);
    for (let i = 0; i < 600; i++) p.feed(i % 2 ? 16.7 : 8.33, 1, true);
    expect(p.half).toBe(true);
  });
  it('стало легко — возвращаемся к полной частоте, но не сразу', () => {
    const p = new Pace();
    run(p, 600, 8.33, 6);
    expect(p.half).toBe(true);
    run(p, 120, 8.33, 1);
    expect(p.half).toBe(true);
    run(p, 900, 8.33, 1);
    expect(p.half).toBe(false);
  });
});
