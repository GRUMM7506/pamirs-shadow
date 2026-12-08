import { describe, expect, it } from 'vitest';
import { MOVE } from '../src/config';
import { Player } from '../src/game/player';
import { parseRoom } from '../src/world/room';
import { allRooms } from '../src/world/world';
import { mapFrom, mask, run, TestHost } from './helpers';

function flat(w = 80, h = 30): string[] {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) rows.push(y >= h - 2 ? '#'.repeat(w) : '.'.repeat(w));
  return rows;
}

function setup(abilities: Parameters<typeof TestHost.prototype.has>[0][] = []): { p: Player; h: TestHost; floor: number } {
  const map = mapFrom(flat());
  const h = new TestHost(map, abilities);
  const p = new Player();
  const floor = (30 - 2) * 16;
  p.place(200, floor - MOVE.hitboxH);
  run(p, h, 5, () => 0);
  return { p, h, floor };
}

function apex(p: Player, h: TestHost, frames: number, inp: (f: number) => number): number {
  let minY = p.y;
  for (let f = 0; f < frames; f++) {
    h.input.feed(inp(f));
    p.update(h);
    minY = Math.min(minY, p.y);
  }
  return minY;
}

describe('Физика прыжка', () => {
  it('полный прыжок ≈ 3.3 тайла', () => {
    const { p, h, floor } = setup();
    const top = apex(p, h, 60, () => mask('jump'));
    const height = floor - MOVE.hitboxH - top;
    expect(height).toBeGreaterThan(48);
    expect(height).toBeLessThan(64);
  });
  it('короткий прыжок ниже полного (переменная высота)', () => {
    const { p, h, floor } = setup();
    const top = apex(p, h, 60, (f) => (f < 4 ? mask('jump') : 0));
    const height = floor - MOVE.hitboxH - top;
    expect(height).toBeLessThan(30);
    expect(height).toBeGreaterThan(8);
  });
  it('двойной прыжок выше', () => {
    const { p, h, floor } = setup(['double']);
    const top = apex(p, h, 80, (f) => (f < 18 ? mask('jump') : f < 20 ? 0 : mask('jump')));
    const height = floor - MOVE.hitboxH - top;
    expect(height).toBeGreaterThan(80);
  });
  it('дальность прыжка с разбега ≥ 4 тайлов', () => {
    const { p, h, floor } = setup();
    run(p, h, 30, () => mask('right'));
    const x0 = p.x;
    run(p, h, 1, () => mask('right', 'jump'));
    let f = 0;
    while (f < 120) {
      h.input.feed(mask('right', 'jump'));
      p.update(h);
      f++;
      if (p.onGround && f > 5) break;
    }
    expect(p.bottom).toBe(floor);
    expect(p.x - x0).toBeGreaterThan(64);
  });
  it('койот-тайм: прыжок через несколько кадров после края', () => {
    const rows = flat();
    // яма справа от x=240
    for (let y = 28; y < 30; y++) rows[y] = '#'.repeat(15) + '.'.repeat(65);
    const map = mapFrom(rows);
    const h = new TestHost(map);
    const p = new Player();
    p.place(200, 28 * 16 - MOVE.hitboxH);
    run(p, h, 3, () => 0);
    let jumped = false;
    let wasOff = 0;
    for (let f = 0; f < 80; f++) {
      const off = !p.onGround;
      if (off) wasOff++;
      const press = wasOff === 3 && !jumped;
      h.input.feed(press ? mask('right', 'jump') : mask('right'));
      p.update(h);
      if (press) jumped = true;
      if (jumped && p.body.vy < -3) {
        expect(true).toBe(true);
        return;
      }
    }
    throw new Error('Койот-прыжок не сработал');
  });
  it('буфер прыжка: нажал до приземления — прыгнул', () => {
    const { p, h, floor } = setup();
    run(p, h, 30, () => mask('jump'));
    // падаем; нажимаем прыжок за 4 кадра до земли
    let pressed = false;
    let jumpedAgain = false;
    for (let f = 0; f < 100; f++) {
      let m = 0;
      if (!pressed && !p.onGround && p.body.vy > 2 && floor - p.bottom < 14) {
        m = mask('jump');
        pressed = true;
      } else if (pressed) m = mask('jump');
      h.input.feed(m);
      const prevVy = p.body.vy;
      p.update(h);
      if (pressed && p.body.vy < -3) jumpedAgain = true;
      void prevVy;
      if (jumpedAgain) break;
    }
    expect(jumpedAgain).toBe(true);
  });
  it('рывок сдвигает на ~3–5 тайлов', () => {
    const { p, h } = setup(['dash']);
    const x0 = p.x;
    run(p, h, 1, () => mask('dash'));
    run(p, h, 20, () => 0);
    const d = p.x - x0;
    expect(d).toBeGreaterThan(50);
    expect(d).toBeLessThan(90);
  });
  it('без способности рывок не работает', () => {
    const { p, h } = setup();
    const x0 = p.x;
    run(p, h, 1, () => mask('dash'));
    run(p, h, 20, () => 0);
    expect(Math.abs(p.x - x0)).toBeLessThan(2);
  });
});

describe('Цепкие руки и настил', () => {
  /** Колодец: стена слева, пол внизу. */
  function well(gap: number): { p: Player; h: TestHost; y0: number } {
    const H = 60;
    const rows: string[] = [];
    for (let y = 0; y < H; y++) rows.push(y >= H - 2 ? '#'.repeat(30) : '#'.repeat(10) + '.'.repeat(gap) + (gap < 20 ? '#'.repeat(20 - gap) : ''));
    const h = new TestHost(mapFrom(rows), ['wall']);
    const p = new Player();
    p.place(10 * 16, (H - 2) * 16 - MOVE.hitboxH);
    run(p, h, 3, () => 0);
    return { p, h, y0: p.y };
  }
  it('по одной стене можно лезть короткими нажатиями прыжка', () => {
    for (const every of [10, 14, 18, 24]) {
      const { p, h, y0 } = well(20);
      // держим «к стене» и тапаем прыжок по 3 кадра
      const top = apex(p, h, 240, (f) => mask('left') | (f % every < 3 ? mask('jump') : 0));
      expect((y0 - top) / 16, `тап каждые ${every}`).toBeGreaterThan(12);
    }
  });
  it('в узкой шахте работает зигзаг от стены к стене', () => {
    const { p, h, y0 } = well(4);
    let dir = -1;
    let hold = 0;
    const top = apex(p, h, 300, (f) => {
      let m = dir > 0 ? mask('right') : mask('left');
      if (f === 1) return m | mask('jump');
      if (hold > 0) {
        hold--;
        return m | mask('jump');
      }
      if (p.wallDir !== 0 && !p.onGround) {
        dir = -p.wallDir;
        m = (dir > 0 ? mask('right') : mask('left')) | mask('jump');
        hold = 5;
      }
      return m;
    });
    expect((y0 - top) / 16).toBeGreaterThan(12);
  });
  it('«койот» стены: прыжок через пару кадров после отрыва всё ещё от стены', () => {
    const { p, h } = well(20);
    run(p, h, 20, (f) => mask('left') | (f < 12 ? mask('jump') : 0)); // прыгнули у стены
    run(p, h, 12, () => mask('left')); // висим на стене
    expect(p.wallDir).toBe(-1);
    run(p, h, 3, () => mask('right')); // отпустили стену
    const vy0 = p.body.vy;
    run(p, h, 1, () => mask('right', 'jump'));
    expect(p.body.vy).toBeLessThan(vy0 - 3);
    expect(p.body.vx).toBeGreaterThan(1.5);
  });
  it('сквозь настил: подержать «вниз» — и герой спрыгивает', () => {
    const rows: string[] = [];
    for (let y = 0; y < 20; y++) rows.push(y === 10 ? '....======....' : y >= 18 ? '#'.repeat(14) : '.'.repeat(14));
    const h = new TestHost(mapFrom(rows), []);
    const p = new Player();
    p.place(6 * 16, 10 * 16 - MOVE.hitboxH);
    run(p, h, 5, () => 0);
    expect(p.onGround).toBe(true);
    const y0 = p.y;
    run(p, h, MOVE.dropHoldFrames - 4, () => mask('down'));
    expect(p.y).toBe(y0); // ещё стоит
    run(p, h, 20, () => mask('down'));
    expect(p.y).toBeGreaterThan(y0 + 16);
  });
  it('приземлился с зажатым «вниз» (после удара вниз) — сквозь настил не проваливается', () => {
    const rows: string[] = [];
    for (let y = 0; y < 20; y++) rows.push(y === 10 ? '....======....' : y >= 18 ? '#'.repeat(14) : '.'.repeat(14));
    const h = new TestHost(mapFrom(rows), []);
    const p = new Player();
    p.place(6 * 16, 7 * 16);
    run(p, h, 60, () => mask('down'));
    expect(p.onGround).toBe(true);
    expect(p.bottom).toBe(10 * 16);
  });
});


describe('Вода', () => {
  /** Ровная земля с руслом: вода в `depth` тайлов, тайлы 10..29. */
  function pool(depth: number, abilities: Parameters<typeof TestHost.prototype.has>[0][]): { p: Player; h: TestHost; bed: number } {
    const rows: string[] = [];
    const H = 20;
    const ground = 12;
    for (let y = 0; y < H; y++) {
      if (y < ground) rows.push('.'.repeat(40));
      else if (y < ground + depth) rows.push('#'.repeat(10) + '~'.repeat(20) + '#'.repeat(10));
      else rows.push('#'.repeat(40));
    }
    const h = new TestHost(mapFrom(rows), abilities);
    const p = new Player();
    const bed = (ground + depth) * 16;
    p.place(300, bed - MOVE.hitboxH);
    run(p, h, 10, () => 0);
    return { p, h, bed };
  }

  it('брод: в воде глубиной в тайл герой ходит, а не плавает, даже умея плавать', () => {
    const { p, h, bed } = pool(1, ['swim']);
    expect(p.wading).toBe(true);
    expect(p.onGround).toBe(true);
    run(p, h, 40, () => mask('right'));
    expect(p.onGround).toBe(true);
    expect(p.y + MOVE.hitboxH).toBe(bed);
    expect(p.anim).not.toBe('hero_swim');
    expect(h.events).toContain('wade');
  });
  it('из брода выпрыгивают обычным прыжком на берег', () => {
    const { p, h, bed } = pool(1, []);
    const top = apex(p, h, 60, () => mask('jump'));
    expect(bed - MOVE.hitboxH - top).toBeGreaterThan(48);
  });
  it('глубокая вода: с умением — плывёт вверх, без умения — опасность', () => {
    const a = pool(3, ['swim']);
    expect(a.p.wading).toBe(false);
    run(a.p, a.h, 90, () => mask('up'));
    expect(a.p.y).toBeLessThan(a.bed - 16 * 3 + 8);
    expect(a.h.events).not.toContain('deep');
    const b = pool(3, []);
    expect(b.h.events).toContain('deep');
  });
  it('течение сносит стоящего и тормозит идущего против него', () => {
    const still = pool(1, []);
    still.h.flow = -0.9;
    const x0 = still.p.x;
    run(still.p, still.h, 60, () => 0);
    expect(x0 - still.p.x).toBeGreaterThan(20);
    expect(x0 - still.p.x).toBeLessThan(45);
    const calm = pool(1, []);
    run(calm.p, calm.h, 40, () => mask('right'));
    const against = pool(1, []);
    against.h.flow = -0.9;
    run(against.p, against.h, 40, () => mask('right'));
    expect(against.p.x).toBeLessThan(calm.p.x - 10);
    expect(against.p.x).toBeGreaterThan(300 + 30);
  });
});

describe('Крюк', () => {
  /** Настоящая «Пропасть» с Памира: три точки над шипами и настил под шахтой. */
  function chasm(): { p: Player; h: TestHost } {
    const pr = parseRoom(allRooms().find((r) => r.id === 'p_bridge')!);
    const anchors = pr.ents.filter((e) => e.type === 'anchor').map((e) => ({ x: e.x * 16 + 8, y: e.y * 16 + 8, active: true }));
    expect(anchors.length).toBe(3);
    const h = new TestHost(pr.map, ['dash', 'hook']);
    h.anchors = () => anchors;
    const p = new Player();
    p.place(40, 15 * 16 - MOVE.hitboxH);
    run(p, h, 5, () => 0);
    return { p, h };
  }
  const plans: [string, (f: number) => number][] = [
    ['частые нажатия', (f) => (f % 8 === 0 ? mask('dash') : 0)],
    ['редкие нажатия', (f) => (f % 30 === 0 ? mask('dash') : 0)],
    ['нажатия с зажатым «вправо»', (f) => mask('right') | (f % 14 === 0 ? mask('dash') : 0)],
    ['нажатия с зажатым «вверх»', (f) => mask('up') | (f % 11 === 0 ? mask('dash') : 0)],
  ];
  for (const [name, plan] of plans) {
    it(`три точки подряд проходятся одной кнопкой: ${name}`, () => {
      const { p, h } = chasm();
      let landed = false;
      for (let f = 0; f < 240 && !landed; f++) {
        h.input.feed(plan(f));
        p.update(h);
        expect(h.events).not.toContain('hazard');
        landed = p.onGround && p.y + MOVE.hitboxH <= 4 * 16;
      }
      expect(landed).toBe(true);
      // ровно три броска: ни одна точка не цепляется дважды
      expect(h.events.filter((e) => e === 'hook').length).toBe(3);
    });
  }
});

describe('Рывок вверх', () => {
  it('с амулетом «вверх + рывок» поднимает на 2.5–3.5 тайла и тратится до приземления', () => {
    const { p, h, floor } = setup(['dash']);
    h.perks = ['updash'];
    const top = apex(p, h, 40, (f) => mask('up') | (f === 0 || f === 12 ? mask('dash') : 0));
    const height = floor - MOVE.hitboxH - top;
    expect(height).toBeGreaterThan(40);
    expect(height).toBeLessThan(56);
    expect(h.events.filter((e) => e === 'dash').length).toBe(1);
  });
  it('прыжок и рывок вверх вместе — выше шести тайлов', () => {
    const { p, h, floor } = setup(['dash']);
    h.perks = ['updash'];
    const top = apex(p, h, 60, (f) => mask('jump', 'up') | (f === 14 ? mask('dash') : 0));
    expect(floor - MOVE.hitboxH - top).toBeGreaterThan(96);
  });
  it('без амулета «вверх + рывок» — обычный рывок вбок', () => {
    const { p, h, floor } = setup(['dash']);
    const x0 = p.x;
    const top = apex(p, h, 30, (f) => mask('up') | (f === 0 ? mask('dash') : 0));
    expect(floor - MOVE.hitboxH - top).toBe(0);
    expect(Math.abs(p.x - x0)).toBeGreaterThan(40);
  });
});

describe('Ветер', () => {
  it('сносит стоящего и прыгающего, а не гаснет за кадр', () => {
    const calm = setup();
    const still = setup();
    still.h.blow = -0.35;
    run(calm.p, calm.h, 60, () => 0);
    run(still.p, still.h, 60, () => 0);
    expect(calm.p.x).toBe(200);
    // на земле — заметно, но не сбивает с ног
    expect(200 - still.p.x).toBeGreaterThan(10);
    expect(200 - still.p.x).toBeLessThan(25);
    // в прыжке сносит сильнее
    const jump = setup();
    jump.h.blow = -0.35;
    const x0 = jump.p.x;
    run(jump.p, jump.h, 40, () => mask('jump'));
    expect(x0 - jump.p.x).toBeGreaterThan(15);
  });
  it('против ветра идти медленнее, по ветру — быстрее, но против всё равно можно', () => {
    const go = (blow: number, dir: 'left' | 'right'): number => {
      const s = setup();
      s.h.blow = blow;
      const x0 = s.p.x;
      run(s.p, s.h, 60, () => mask(dir));
      return Math.abs(s.p.x - x0);
    };
    const calm = go(0, 'right');
    const against = go(-0.35, 'right');
    const along = go(-0.35, 'left');
    expect(against).toBeLessThan(calm - 10);
    expect(along).toBeGreaterThan(calm + 10);
    expect(against).toBeGreaterThan(calm * 0.75);
  });
});
