/** Находки ревью по сущностям: каждая проверка — баг, который был и не должен вернуться. */
import { describe, expect, it, vi } from 'vitest';
import { Rng } from '../src/engine/rng';
import { T, type Tilemap } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { Entity } from '../src/game/entity';
import { Boss, BossShot, DarkHeart, Nahang } from '../src/game/entities/bosses';
import { Albasty } from '../src/game/entities/bosses2';
import { K, Khurshed } from '../src/game/entities/bosses3';
import {
  Bat,
  Crawler,
  Drone,
  Enemy,
  Fish,
  Golem,
  Knight,
  Spitter,
  Swarm,
} from '../src/game/entities/enemies';
import { Sheep } from '../src/game/entities/flock';
import { FallingRock, Shot } from '../src/game/entities/items';
import { MovingPlatform } from '../src/game/entities/mech';
import { Tigran } from '../src/game/entities/tigran';
import { mapFrom } from './helpers';

// Холста в тестах нет, а рамки и спрайты запекаются при загрузке модулей: рисование уходит в пустоту.
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink),
    set: () => true,
    apply: () => sink,
    construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
});

/** Пустой зал 40×16: стены по краям, пол в две строки. */
function hall(fill: (x: number, y: number) => string | null = () => null): Tilemap {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let r = '';
    for (let x = 0; x < 40; x++) r += fill(x, y) ?? (x === 0 || x === 39 || y >= 14 ? '#' : '.');
    rows.push(r);
  }
  return mapFrom(rows);
}

interface Hero {
  body: {
    x: number;
    y: number;
    w: number;
    h: number;
    vx: number;
    vy: number;
    moveX(m: Tilemap, d: number): void;
    moveY(m: Tilemap, d: number): void;
  };
  state: string;
  onGround: boolean;
  facing: number;
  recoil: number;
  pogoSafe: number;
  pullX: number;
  pullY: number;
  platformDx: number;
  readonly x: number;
  readonly y: number;
  readonly cx: number;
  readonly cy: number;
  readonly bottom: number;
}
type World = Play & { hits: number[]; hero: Hero };

/** Игра без экрана и звука: ровно то, что нужно сущностям для шага. */
function world(map: Tilemap, hx = 320, hy = 14 * 16 - 16): World {
  const hero: Hero = {
    body: {
      x: hx,
      y: hy,
      w: 8,
      h: 16,
      vx: 0,
      vy: 0,
      moveX(_m, d) {
        this.x += d;
      },
      moveY(_m, d) {
        this.y += d;
      },
    },
    state: 'normal',
    onGround: true,
    facing: 1,
    recoil: 0,
    pogoSafe: 0,
    pullX: 0,
    pullY: 0,
    platformDx: 0,
    get x() {
      return this.body.x;
    },
    get y() {
      return this.body.y;
    },
    get cx() {
      return this.body.x + this.body.w / 2;
    },
    get cy() {
      return this.body.y + this.body.h / 2;
    },
    get bottom() {
      return this.body.y + this.body.h;
    },
  };
  const hits: number[] = [];
  const nop = (): void => undefined;
  const w = {
    hero,
    hits,
    player: hero,
    map,
    ents: [] as Entity[],
    save: {
      ngPlus: 0,
      flags: {} as Record<string, number>,
      equipped: [] as string[],
      bosses: [] as string[],
      lightMax: 3,
    },
    def: { zone: 'city', id: 'test' },
    zone: { music: null },
    rules: { heavy: true, fierce: false, press: 0 },
    rng: new Rng(7),
    vrng: new Rng(11),
    parts: { burst: nop, spawn: nop },
    lightLayer: { darkness: 0, add: nop },
    cam: { x: 0, y: 0 },
    lighting: false,
    lightRadius: () => 150,
    time: 0,
    hitstop: 0,
    slowmo: 0,
    flash: 0,
    flashColor: '',
    glitch: 0,
    hitsTaken: 0,
    bossActive: null,
    lockedDoors: false,
    banner: null,
    victory: null,
    rush: null,
    has: () => false,
    shake: nop,
    ring: nop,
    impact: nop,
    corpse: nop,
    gainLight: nop,
    questKill: nop,
    hintOnce: nop,
    toastMsg: nop,
    heal: nop,
    autosave: nop,
    damage(n: number) {
      hits.push(n);
    },
  };
  return w as unknown as World;
}

/** Шаг комнаты как в Play.update: сущности по очереди, новые — в тот же кадр. */
function step(p: World, n = 1): void {
  for (let f = 0; f < n; f++) {
    (p as { time: number }).time++;
    for (let i = 0; i < p.ents.length; i++) {
      const e = p.ents[i]!;
      if (e.dead) continue;
      e.t++;
      e.update(p);
    }
  }
}

/** Разбудить стража без заставки. */
function awake<B extends Boss>(p: World, b: B): B {
  b.awake = true;
  b.introT = 0;
  p.ents.push(b);
  return b;
}

/** Довести стража до следующей фазы: здоровье чуть ниже порога. */
function toPhase(b: Boss, phase: 2 | 3): void {
  b.hp = Math.floor(b.maxHp * b.phases[phase - 2]!) - 1;
}

describe('ревью: стражи', () => {
  it('Хуршед после клубка не остаётся в стене — ни слева, ни справа', () => {
    for (const dir of [-1, 1]) {
      const p = world(hall(), 320, 40);
      const k = awake(p, new Khurshed(p, 20, 13));
      step(p, 5);
      k.begin(K.roll);
      k.facing = dir;
      for (let f = 0; f < 400 && k.state === K.roll; f++) step(p);
      expect(k.state, `сторона ${dir}`).toBe(K.dazed);
      expect(p.map.solidRect(k.x, k.y, k.w, k.h), `сторона ${dir}: тело в стене`).toBe(false);
      // и может уйти от стены
      const x0 = k.x;
      for (let f = 0; f < 30; f++) k.move(p, -dir, 0);
      expect(Math.abs(k.x - x0), `сторона ${dir}`).toBe(30);
    }
  });

  it('Сердце тьмы: смена фазы посреди телепорта не оставляет его невидимым', () => {
    const p = world(hall());
    const d = awake(p, new DarkHeart(p, 20, 8));
    step(p, 3);
    d.setState(3);
    step(p, 22);
    expect(d.alpha).toBe(0);
    toPhase(d, 2);
    step(p);
    expect(d.phase).toBe(2);
    expect(d.state).toBe(0);
    expect(d.alpha).toBe(1);
  });

  it('Албасты: смена фазы на пути в трясину возвращает её целиком', () => {
    const p = world(hall());
    const a = awake(p, new Albasty(p, 20, 8));
    step(p, 3);
    a.setState(3);
    step(p, 18);
    expect(a.alpha).toBeLessThan(0.5);
    toPhase(a, 2);
    step(p);
    expect(a.phase).toBe(2);
    expect(a.alpha).toBe(1);
    expect(a.sunk).toBe(false);
  });

  it('Албасты: неотпущенные огни не висят после смены фазы', () => {
    const p = world(hall());
    const a = awake(p, new Albasty(p, 20, 8));
    step(p, 3);
    a.setState(2);
    step(p, 60);
    const shots = p.ents.filter((e): e is BossShot => e instanceof BossShot);
    expect(shots.length).toBe(3);
    expect(shots.filter((s) => s.vx !== 0 || s.vy !== 0).length).toBe(1);
    toPhase(a, 2);
    step(p, 2);
    // тот, что уже летит, летит дальше; остальные гаснут
    const still = shots.filter((s) => !s.dead && s.vx === 0 && s.vy === 0);
    expect(still.length).toBe(0);
    expect(shots.filter((s) => !s.dead).length).toBe(1);
  });

  it('скрытый страж: замедленные снаряды после смены фазы летят как прежде', () => {
    const p = world(hall());
    const t = awake(p, new Tigran(p, 20, 13));
    const s = new BossShot(100, 60, 2, 0, '#fff', 3, 0, false, 9999);
    p.ents.push(s);
    step(p, 2);
    t.begin(10);
    expect(s.vx).toBeCloseTo(0.3, 5);
    toPhase(t, 2);
    step(p);
    expect(t.phase).toBe(2);
    expect(s.vx).toBeCloseTo(2, 5);
  });

  it('гибель стража убирает падающие камни', () => {
    const p = world(hall());
    const d = awake(p, new DarkHeart(p, 20, 8));
    const rock = new FallingRock(300, 40);
    p.ents.push(rock);
    step(p, 2);
    d.die(p);
    expect(rock.dead).toBe(true);
  });

  it('укус водоворота и взрыв притяжения объявлены красным «!!», а касание в них — обычное', () => {
    const p = world(hall());
    const colors = (b: Boss): string[] => {
      const seen: string[] = [];
      const ctx = {
        set fillStyle(c: string) {
          seen.push(c);
        },
        globalAlpha: 1,
        fillRect: () => undefined,
      };
      b.bang(ctx as unknown as CanvasRenderingContext2D, 0, 0);
      return seen;
    };
    const n = awake(p, new Nahang(p, 20, 8));
    n.setState(4);
    n.windup = 30;
    expect(colors(n)).toContain('#ff2a4a');
    n.windup = 0;
    expect(n.touchHit(p)).toBe(1);
    // обычный приём — обычный знак
    n.setState(2);
    n.windup = 30;
    expect(colors(n)).not.toContain('#ff2a4a');
    // таран по-прежнему тяжёлый и на касание
    n.setState(1);
    n.windup = 0;
    expect(n.touchHit(p)).toBe(2);

    const t = awake(p, new Tigran(p, 20, 13));
    t.begin(13);
    expect(t.windup).toBeGreaterThan(0);
    expect(colors(t)).toContain('#ff2a4a');
    t.windup = 0;
    expect(t.touchHit(p)).toBe(1);
  });
});

describe('ревью: свет чароға', () => {
  /** Светить в упор, пока не ослепнет. Возвращает, сколько кадров ушло. */
  function dazzle(p: World, e: Enemy, max = 200): number {
    for (let f = 1; f <= max; f++) {
      step(p);
      e.onLit(p);
      if (e.stun >= 45) return f;
    }
    return -1;
  }

  it('ослеплённый враг сбивается с атаки: после оглушения не бьёт без замаха', () => {
    const p = world(hall(), 320, 208);
    const s = new Spitter(p, 14, 13);
    p.ents.push(s);
    s.dazzleT = 30;
    s.stateT = 101;
    step(p);
    expect(s.state).toBe(1);
    expect(s.windup).toBeGreaterThan(0);
    expect(dazzle(p, s)).toBeGreaterThan(0);
    expect(s.windup).toBe(0);
    // оглушение прошло — выстрела нет, пока не было нового замаха
    let told = false;
    for (let f = 0; f < 200; f++) {
      step(p);
      if (s.windup > 0) told = true;
      const shot = p.ents.some((e) => e instanceof Shot);
      if (shot) {
        expect(told, `выстрел без замаха на кадре ${f}`).toBe(true);
        break;
      }
    }
    expect(told).toBe(true);
  });

  it('то же у дрона, голема и воина; летучая тень не засыпает на лету', () => {
    const p = world(hall(), 320, 208);
    const mk: [Enemy, number][] = [
      [new Drone(p, 14, 10), 1],
      [new Golem(p, 14, 13), 1],
      [new Knight(p, 14, 13), 1],
    ];
    for (const [e, st] of mk) {
      e.setState(st);
      e.windup = 20;
      e.dazzleT = 36;
      e.onLit(p);
      expect(e.stun, e.constructor.name).toBe(45);
      expect(e.state, e.constructor.name).toBe(0);
      expect(e.windup, e.constructor.name).toBe(0);
    }
    const b = new Bat(p, 14, 5);
    b.setState(2);
    b.dazzleT = 36;
    b.onLit(p);
    expect(b.stun).toBe(45);
    expect(b.state).toBe(2);
  });

  it('между ослеплениями есть передышка: откат не сгорает в луче', () => {
    const p = world(hall(), 320, 208);
    const c = new Crawler(p, 20, 13);
    p.ents.push(c);
    const at: number[] = [];
    let was = 0;
    for (let f = 0; f < 400; f++) {
      step(p);
      c.onLit(p);
      if (c.stun === 45 && was < 45) at.push(f);
      was = c.stun;
    }
    expect(at.length).toBeGreaterThanOrEqual(3);
    // 50 кадров отката + ~35 набора: оглушён 45 кадров из 85, а не из 53
    for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThanOrEqual(80);
  });

  it('овцу и сердцевину роя свет не слепит', () => {
    const p = world(hall(), 320, 208);
    const sheep = new Sheep(p, 18, 13);
    const swarm = new Swarm(p, 22, 10);
    p.ents.push(sheep, swarm);
    for (let f = 0; f < 120; f++) {
      step(p);
      sheep.onLit(p);
      swarm.onLit(p);
      expect(sheep.flashT).toBe(0);
      expect(sheep.stun).toBe(0);
      expect(swarm.flashT).toBe(0);
      expect(swarm.stun).toBe(0);
    }
  });
});

describe('ревью: мир', () => {
  it('рыба, выбитая из воды, падает обратно, а не висит в воздухе', () => {
    // озеро: строки 9–13 — вода
    const map = hall((x, y) => (x > 0 && x < 39 && y >= 9 && y < 14 ? '~' : null));
    const p = world(map, 100, 40);
    const f = new Fish(p, 20, 10);
    p.ents.push(f);
    step(p, 10);
    expect(map.at(f.cx, f.cy)).toBe(T.WATER);
    f.y = 9 * 16 - 40;
    step(p, 120);
    expect(map.at(f.cx, f.cy)).toBe(T.WATER);
    // и дальше плавает как рыба: не дёргается на месте
    const x0 = f.x;
    step(p, 40);
    expect(Math.abs(f.x - x0)).toBeGreaterThan(10);
  });

  it('два настила: тот, на котором герой не стоит, не отнимает разгон у того, что везёт', () => {
    for (const order of [0, 1]) {
      const p = world(hall(), 0, 0);
      const a = new MovingPlatform(p, 10, 10, 3, 6, 0, 120);
      const b = new MovingPlatform(p, 20, 6, 3, 6, 0, 120);
      p.ents.push(...(order ? [b, a] : [a, b]));
      const pl = p.hero;
      pl.body.x = a.x + 10;
      pl.body.y = a.y - pl.body.h;
      let moved = 0;
      for (let f = 0; f < 40; f++) {
        const x0 = a.x;
        step(p);
        const dx = a.x - x0;
        expect(pl.platformDx, `порядок ${order}, кадр ${f}`).toBe(dx);
        if (dx !== 0) moved++;
      }
      expect(moved).toBeGreaterThan(10);
      // сошёл с настила — разгон пропал
      pl.body.y -= 40;
      step(p);
      expect(pl.platformDx).toBe(0);
    }
  });
});
