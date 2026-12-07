/**
 * Страж вне песни — Ашт. Хуршед, чабан: большой, тяжёлый и не злой — просто решил, что герой пришёл за барашками.
 * Давит пузом, кидает посох, свистит отаре, катится через всю кошару и швыряется барашками.
 * Его не убивают: выдохшись, он садится пить чай и остаётся в кошаре собеседником.
 */
import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { rgba } from '../../gfx/canvas';
import { PK } from '../../gfx/particles';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Boss, BOSS_HP, BOSS_TYPES, Shockwave } from './bosses';
import { drawSheep, Sheep, springOff, WOOL, type SheepLook } from './flock';
import { prompt } from './items';
import { Npc } from './npcs';

const ROBE = '#2f7480';
const ROBE2 = '#1c4a54';
const STRIPE = '#e8c85a';
const SASH = '#c8343a';
const SKIN = '#c8946a';
const SKIN2 = '#a47250';
const DARK = '#1a1420';
const BOOT = '#2a1a14';
const PANTS = '#3a3044';
const WOOD = '#8a6a3a';

export type KPose = 'stand' | 'squat' | 'air' | 'flat' | 'ball' | 'sit' | 'throw' | 'bump';

/** Чабан Хуршед. cx/base — середина и земля, f — куда смотрит. Один рисунок для стража и для собеседника. */
/** Во сколько раз чабан крупнее своего рисунка: полтора — пиксели остаются ровными на чётных масштабах экрана. */
export const KHURSHED_SCALE = 1.5;

type KOpts = { white?: boolean; crook?: boolean; spin?: number; dizzy?: boolean; tea?: boolean };

/** Чабан в полный рост: рисунок растянут в KHURSHED_SCALE раз от точки под ногами. */
export function drawKhurshed(ctx: CanvasRenderingContext2D, cx: number, base: number, f: number, pose: KPose, t: number, o: KOpts = {}): void {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(base));
  ctx.scale(KHURSHED_SCALE, KHURSHED_SCALE);
  drawKhurshed1(ctx, 0, 0, f, pose, t, o);
  ctx.restore();
}

function drawKhurshed1(ctx: CanvasRenderingContext2D, cx: number, base: number, f: number, pose: KPose, t: number, o: KOpts): void {
  const X = Math.round(cx);
  const B = Math.round(base);
  const ky = pose === 'squat' ? 0.88 : 1;
  const kx = pose === 'squat' ? 1.08 : pose === 'bump' ? 1.12 : 1;
  const P = (x0: number, y0: number, w: number, h: number, col: string): void => {
    const a = Math.round(x0 * kx);
    const b = Math.round((x0 + w) * kx);
    const ya = Math.round(y0 * ky);
    const yb = Math.round((y0 + h) * ky);
    ctx.fillStyle = o.white ? '#ffffff' : col;
    ctx.fillRect(f > 0 ? X + a : X - b, B + ya, Math.max(1, b - a), Math.max(1, yb - ya));
  };
  /** Полосатое брюхо-эллипс: центр, полуширина, полувысота. */
  const belly = (x0: number, y0: number, hw: number, hh: number): void => {
    for (let yy = -hh; yy < hh; yy += 2) {
      const w = Math.round(hw * Math.sqrt(Math.max(0, 1 - ((yy + 1) / hh) ** 2)));
      if (w < 2) continue;
      P(x0 - w - 1, y0 + yy, w * 2 + 2, 2, DARK);
      P(x0 - w, y0 + yy, w * 2, 2, yy > hh * 0.45 ? ROBE2 : ROBE);
      for (const sx of [-13, -6, 5, 12]) if (Math.abs(sx) < w - 1) P(x0 + sx, y0 + yy, 2, 2, STRIPE);
    }
  };
  /** Голова с усами и тюбетейкой; x0,y0 — середина и макушка. */
  const head = (x0: number, y0: number): void => {
    P(x0 - 9, y0 + 3, 18, 13, DARK);
    P(x0 - 8, y0 + 4, 16, 11, SKIN);
    P(x0 - 8, y0 + 13, 16, 2, SKIN2);
    if (o.dizzy) {
      P(x0, y0 + 8, 3, 1, DARK);
      P(x0 + 1, y0 + 7, 1, 3, DARK);
      P(x0 + 5, y0 + 8, 3, 1, DARK);
      P(x0 + 6, y0 + 7, 1, 3, DARK);
    } else {
      P(x0, y0 + 6, 4, 1, DARK);
      P(x0 + 5, y0 + 6, 4, 1, DARK);
      P(x0 + 1, y0 + 8, 2, 2, DARK);
      P(x0 + 6, y0 + 8, 2, 2, DARK);
    }
    P(x0 + 4, y0 + 10, 2, 2, SKIN2);
    // усы
    P(x0 - 2, y0 + 12, 11, 2, DARK);
    P(x0 - 3, y0 + 13, 2, 3, DARK);
    P(x0 + 8, y0 + 13, 2, 3, DARK);
    // тюбетейка
    P(x0 - 7, y0, 14, 4, DARK);
    P(x0 - 5, y0 + 1, 2, 2, '#f4ecd8');
    P(x0 - 1, y0 + 1, 2, 2, '#f4ecd8');
    P(x0 + 3, y0 + 1, 2, 2, '#f4ecd8');
  };
  if (pose === 'ball') {
    // свернулся и катится: полосы, шапка и сапоги бегут по кругу
    const r = 18;
    const a0 = o.spin ?? 0;
    for (let yy = -r; yy < r; yy += 2) {
      const w = Math.round(r * Math.sqrt(Math.max(0, 1 - ((yy + 1) / r) ** 2)));
      P(-w - 1, -r + yy, w * 2 + 2, 2, DARK);
      P(-w, -r + yy, w * 2, 2, ROBE);
    }
    const dot = (a: number, rad: number, s: number, col: string): void => P(Math.round(Math.cos(a) * rad - s / 2), Math.round(-r + Math.sin(a) * rad - s / 2), s, s, col);
    for (let i = 0; i < 6; i++) dot(a0 + (i * Math.PI) / 3, 10, 3, STRIPE);
    dot(a0, 15, 6, DARK);
    dot(a0 + 0.5, 13, 5, SKIN);
    dot(a0 + Math.PI, 15, 5, BOOT);
    dot(a0 + Math.PI + 0.6, 15, 5, BOOT);
    dot(a0 + Math.PI / 2, 14, 4, SASH);
    return;
  }
  if (pose === 'flat') {
    // плюхнулся на пузо
    P(-32, -7, 9, 6, BOOT);
    P(-26, -9, 8, 6, PANTS);
    belly(-2, -12, 24, 11);
    P(-22, -14, 40, 3, SASH);
    P(18, -5, 10, 4, ROBE2);
    P(27, -5, 4, 3, SKIN);
    head(22, -22);
    return;
  }
  if (pose === 'sit') {
    // сидит, ноги вперёд; после боя — с пиалой
    P(8, -7, 16, 6, PANTS);
    P(22, -10, 6, 9, BOOT);
    P(-6, -6, 14, 5, PANTS);
    belly(0, -19, 21, 15);
    P(-20, -14, 40, 3, SASH);
    P(6, -13, 4, 6, SASH);
    P(-21, -30, 5, 13, ROBE2);
    P(12, -28, 8, 5, ROBE2);
    P(19, -27, 3, 3, SKIN);
    if (o.tea) {
      P(21, -30, 6, 4, '#f4ecd8');
      P(21, -30, 6, 1, '#3a7ac8');
    }
    head(1, -48);
    if (o.crook) {
      P(-26, -40, 2, 40, WOOD);
      P(-26, -42, 6, 2, WOOD);
      P(-22, -40, 2, 4, WOOD);
    }
    return;
  }
  // стоя: сапоги, шаровары, брюхо, руки, голова
  const step = pose === 'stand' ? Math.round(Math.sin(t * 0.18) * 1.5) : 0;
  if (pose === 'air') {
    // в прыжке: ноги поджаты, руки в стороны
    P(-13, -7, 9, 5, BOOT);
    P(4, -7, 9, 5, BOOT);
    P(-28, -32, 10, 5, ROBE2);
    P(18, -32, 10, 5, ROBE2);
    P(-30, -32, 3, 4, SKIN);
    P(27, -32, 3, 4, SKIN);
  } else {
    P(-13 + step, -4, 10, 4, BOOT);
    P(3 - step, -4, 10, 4, BOOT);
    P(-12 + step, -10, 9, 6, PANTS);
    P(3 - step, -10, 9, 6, PANTS);
    P(-21, -34, 5, 13, ROBE2);
  }
  belly(0, -23, 20, 16);
  P(-1, -38, 2, 18, ROBE2);
  P(-19, -15, 38, 3, SASH);
  P(6, -14, 4, 7, SASH);
  if (pose === 'throw') {
    P(13, -38, 13, 5, ROBE2);
    P(25, -38, 4, 4, SKIN);
  } else if (pose !== 'air') {
    P(14, -34, 6, 13, ROBE2);
    P(15, -22, 4, 3, SKIN);
  }
  P(-7, -41, 14, 3, SKIN2);
  head(1, -55);
  if (o.crook && pose !== 'throw') {
    P(21, -52, 2, 52, WOOD);
    P(17, -54, 6, 2, WOOD);
    P(17, -52, 2, 4, WOOD);
  }
}

/** Посох-бумеранг: летит через кошару и возвращается в руку. Низкий — перепрыгнуть, высокий — не прыгать. */
export class Crook extends Entity {
  life = 0;
  private vx: number;
  constructor(
    private readonly owner: Khurshed,
    y: number,
    readonly dir: number,
    v0: number,
  ) {
    super();
    this.w = 20;
    this.h = 8;
    this.x = owner.cx + dir * 34 - 10;
    this.y = y - 4;
    this.vx = dir * v0;
    this.touchDamage = 1;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.vx -= this.dir * 0.105;
    this.x += this.vx;
    // о стену — сразу назад
    if (this.vx * this.dir > 0 && p.map.solidRect(this.x + 4, this.y + 2, this.w - 8, this.h - 4)) this.vx = -this.dir * Math.max(2, Math.abs(this.vx) * 0.6);
    if (this.life % 3 === 0) p.parts.spawn(this.cx, this.cy, 0, 0, 10, '#ffe0a0', 1, 0, PK.GLOW, 0.9);
    if (this.life % 12 === 0) sound.sfx('swing', 1.4, 0.25);
    const back = this.vx * this.dir < 0;
    if ((back && (this.cx - this.owner.cx) * this.dir < 16) || this.life > 220) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const a = this.life * 0.42 * this.dir;
    const cx = x + this.w / 2;
    const cy = y + this.h / 2;
    for (let i = -4; i <= 4; i++) {
      ctx.fillStyle = i === 4 || i === -4 ? '#c8a060' : WOOD;
      ctx.fillRect(Math.round(cx + Math.cos(a) * i * 2.6) - 1, Math.round(cy + Math.sin(a) * i * 2.6) - 1, 3, 3);
    }
    // крюк на конце
    ctx.fillStyle = '#c8a060';
    ctx.fillRect(Math.round(cx + Math.cos(a) * 10.4 + Math.cos(a + 1.57) * 3) - 1, Math.round(cy + Math.sin(a) * 10.4 + Math.sin(a + 1.57) * 3) - 1, 3, 3);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 22, '#ffd8a0', 0.35);
  }
}

const HORNED: SheepLook = { wool: '#d8c8a8', shade: '#a89474', skin: '#2a1c16', horn: '#e8d8a0' };

/** Овца из отары, что несётся на свист. Сбоку — сбивает; по спинам можно пробежать: каждая подбросит. */
export class StampedeSheep extends Entity {
  life = 0;
  private out = 0;
  private squash = 0;
  private vy = 0;
  constructor(
    x: number,
    floor: number,
    readonly dir: number,
    private readonly horned: boolean,
  ) {
    super();
    this.w = 18;
    this.h = 12;
    this.x = x - 9;
    this.y = floor - 12;
    this.touchDamage = 1;
    this.hittable = true;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.squash *= 0.8;
    if (this.out > 0) {
      // шлёпнули — отскочила в сторону и убежала
      this.out++;
      this.vy += 0.3;
      this.y += this.vy;
      this.x += this.dir * 1.2;
      if (this.out > 34) this.dead = true;
      return;
    }
    this.x += this.dir * 3.3;
    if (springOff(p, this)) this.squash = 1;
    if (this.life % 5 === 0) p.parts.spawn(this.cx - this.dir * 8, this.y + this.h, -this.dir * 0.4, -0.5, 12, '#c8a878', 1, 0.05, PK.SQUARE);
    if (this.life % 40 === 7) sound.sfx('bleat', 1 + (this.life % 3) * 0.15, 0.35);
    if (this.x < -40 || this.x > p.map.pw + 40 || this.life > 420) this.dead = true;
  }
  override onHit(p: Play): boolean {
    if (this.out > 0) return false;
    this.out = 1;
    this.vy = -3;
    this.touchDamage = 0;
    this.hittable = false;
    sound.sfx('bleat', 1.3, 0.8);
    p.parts.burst(this.cx, this.cy, 6, '#f4ecd8', 1.6, p.rng, 18, 0.05, 1);
    return false;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawSheep(ctx, x + this.w / 2, y + this.h - (Math.floor(this.life / 4) % 2), this.dir, this.life * 2, { walk: true, squash: this.squash, head: 2, look: this.horned ? HORNED : WOOL, alpha: this.out > 0 ? Math.max(0, 1 - this.out / 34) : undefined });
  }
}

/** Барашек, которого швырнул чабан: в полёте — снаряд, приземлился — обычная овца. На неё можно запрыгнуть. */
export class TossedSheep extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    private vx: number,
    private vy: number,
    private readonly floor: number,
  ) {
    super();
    this.w = 16;
    this.h = 12;
    this.x = x - 8;
    this.y = y - 6;
    this.touchDamage = 1;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.vy += 0.26;
    this.x += this.vx;
    this.y += this.vy;
    if (this.life % 16 === 3) sound.sfx('bleat', 1.5, 0.4);
    if (this.x < 20 || this.x > p.map.pw - 36) this.vx = -this.vx;
    if (this.y + this.h < this.floor || this.vy <= 0) return;
    // приземлилась: отряхнулась и пасётся. В кошаре не больше трёх — старшая уходит
    this.dead = true;
    const s = new Sheep(p, 0, 0);
    s.x = this.x;
    s.y = this.floor - s.h;
    s.homeX = s.x;
    s.squash = 1;
    s.facing = this.vx > 0 ? 1 : -1;
    const flock = p.ents.filter((e) => e instanceof Sheep && !e.dead);
    if (flock.length >= 3) {
      const old = flock[0]!;
      old.dead = true;
      p.parts.burst(old.cx, old.cy, 10, '#f4ecd8', 1.8, p.rng, 22, 0.03, 2);
    }
    p.ents.push(s);
    p.parts.burst(this.cx, this.floor - 2, 8, '#c8a878', 1.6, p.rng, 18, 0.1, 1);
    sound.sfx('land', 0.8);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // тень-метка на земле: куда упадёт
    const sy = Math.round(this.floor - p.cam.y);
    ctx.fillStyle = rgba('#140a08', 0.35);
    ctx.fillRect(Math.round(x), sy - 1, this.w, 2);
    drawSheep(ctx, x + this.w / 2, y + this.h, Math.floor(this.life / 6) % 2 ? 1 : -1, this.life, { squash: 0.3 * Math.sin(this.life * 0.5) });
  }
}

/** Каким приёмам какой номер состояния (нужно тестам и снимкам). */
export const K = { idle: 0, flop: 1, crook: 2, whistle: 3, roll: 4, dazed: 5, rest: 6, toss: 7, bump: 8 } as const;

// ─────────────────────────────────────────────────────────────
// 10. Хуршед — чабан Ашта.
export class Khurshed extends Boss {
  readonly bossId = 'khurshed';
  /** Пузом сверху и клубком — тяжёлые удары. */
  protected override heavyStates: readonly number[] = [K.flop, K.roll];
  readonly title = 'Хуршед';
  readonly sub = 'Чабан. Тяжёлый на подъём — и на руку';
  override readonly color = '#ff8a5a';
  override victoryHead: string | undefined = 'Чабан сдаётся';
  private last = -1;
  /** Куда целит прыжок пузом. */
  private aimX = 0;
  private airVx = 0;
  private hops = 0;
  private passes = 0;
  private rolling = false;
  private fromFlop = false;
  private n = 0;
  private spin = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 60, 68, 78);
  }
  private crookOut(p: Play): boolean {
    return p.ents.some((e) => e instanceof Crook && !e.dead);
  }
  /** Клубком он ниже: одиночный прыжок через него успевает. */
  private curl(on: boolean): void {
    if (on === this.rolling) return;
    this.rolling = on;
    // хитбокс клубка меньше рисунка: одиночный прыжок берёт 54 px, клубок — 44
    this.x += on ? 6 : -6;
    this.w = on ? 48 : 60;
    this.y += on ? 24 : -24;
    this.h = on ? 44 : 68;
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    this.gravity(p);
    const floor = this.y + this.h;
    const ground = this.onGround(p);
    switch (this.state) {
      case K.idle: {
        this.facing = dx > 0 ? 1 : -1;
        if (Math.abs(dx) > 84) this.move(p, this.facing * (0.45 + this.phase * 0.1), 0);
        if (this.stateT > 58 - this.phase * 8) {
          // вплотную — толчок пузом; иначе что-нибудь из запаса, не повторяясь
          let pick: number;
          if (Math.abs(dx) < 64 && Math.abs(pl.cy - this.cy) < 46 && this.last !== K.bump) pick = K.bump;
          else {
            const opts = ([K.flop, K.crook, K.whistle, K.roll, K.toss] as number[]).filter((o) => o !== this.last);
            pick = opts[Math.floor(p.rng.next() * opts.length)] ?? K.flop;
          }
          this.begin(pick);
        }
        break;
      }
      case K.flop:
        // пузом: приседает, взлетает и падает туда, где стоял герой; от удара по земле бегут две волны
        if (this.stateT === 34) {
          this.aimX = Math.max(184, Math.min(p.map.pw - 70, pl.cx));
          this.airVx = Math.max(-4.2, Math.min(4.2, (this.aimX - this.cx) / 50));
          this.vy = -8.6;
          sound.sfx('jump', 0.45, 0.9);
          p.parts.burst(this.cx, floor - 2, 10, '#c8a878', 2, p.rng, 20, 0.1, 2);
        } else if (this.stateT > 34) {
          this.move(p, this.airVx, 0);
          if (ground && this.vy >= 0 && this.stateT > 46) {
            p.shake(9, 22);
            sound.sfx('slam', 0.7);
            const sp = 2.3 + this.phase * 0.3;
            p.ents.push(new Shockwave(this.x - 10, floor, -1, sp, '#e8c88a'), new Shockwave(this.x + this.w, floor, 1, sp, '#e8c88a'));
            p.parts.burst(this.cx, floor - 2, 18, '#c8a878', 2.6, p.rng, 26, 0.1, 2);
            if (--this.hops > 0) {
              // в третьей фазе — сразу второй прыжок
              this.stateT = 16;
              this.tell(18, 0.7);
            } else {
              this.fromFlop = true;
              this.setState(K.dazed);
            }
          }
        }
        break;
      case K.crook: {
        // посох: низом — перепрыгнуть; со второй фазы следом верхом — не прыгать; в третьей — ещё один низом
        const n = this.phase;
        for (let i = 0; i < n; i++)
          if (this.stateT === 28 + i * 34) {
            p.ents.push(new Crook(this, floor - (i % 2 ? 46 : 11), this.facing, 6.4));
            sound.sfx('swing', 0.7);
          }
        if (this.stateT > 28 + (n - 1) * 34 + 30 && !this.crookOut(p)) this.setState(K.rest);
        break;
      }
      case K.whistle: {
        // свист: отара несётся через кошару из-за спины чабана
        if (this.stateT === 18) sound.sfx('whistle');
        const n = 3 + this.phase;
        if (this.stateT >= 40 && this.n < n && (this.stateT - 40) % 30 === 0) {
          const fromL = this.facing > 0;
          p.ents.push(new StampedeSheep(fromL ? 150 : p.map.pw - 40, floor, fromL ? 1 : -1, this.n % 3 === 2));
          p.parts.burst(fromL ? 150 : p.map.pw - 40, floor - 4, 6, '#c8a878', 1.6, p.rng, 18, 0.08, 1);
          this.n++;
        }
        if (this.stateT > 40 + n * 30 + 10) this.setState(K.idle);
        break;
      }
      case K.roll:
        // клубком через всю кошару; от стены — обратно (по разу на фазу), потом кружится голова
        if (this.stateT === 36) this.curl(true);
        if (this.stateT >= 36) {
          const sp = 3.5 + this.phase * 0.4;
          const [hx] = this.move(p, this.facing * sp, 0);
          this.spin += this.facing * sp * 0.055;
          if (this.stateT % 3 === 0) p.parts.spawn(this.cx - this.facing * 14, this.y + this.h, -this.facing * 0.8, -0.8, 16, '#c8a878', 2, 0.08, PK.SQUARE);
          if (hx || this.stateT > 400) {
            p.shake(6, 14);
            sound.sfx('slam', 0.9);
            if (--this.passes > 0) this.facing = -this.facing;
            else {
              this.curl(false);
              this.fromFlop = false;
              this.setState(K.dazed);
            }
          }
        }
        break;
      case K.dazed:
        // выдохся: лежит на пузе или сидит и считает звёзды — окно для ударов
        if (this.stateT % 8 === 0) p.parts.spawn(this.cx + p.vrng.range(-12, 12), this.y - 4, p.vrng.range(-0.5, 0.5), -0.9, 24, '#ffd46b', 1, 0.04, PK.GLOW);
        if (this.stateT > 80 - this.phase * 8) this.setState(K.idle);
        break;
      case K.rest:
        if (this.stateT > 28 - this.phase * 4) this.setState(K.idle);
        break;
      case K.toss: {
        // швыряет барашков навесом: по одному на фазу. Приземлившись, они остаются — и на них можно прыгать
        const n = this.phase;
        if (this.stateT >= 24 && this.n < n && (this.stateT - 24) % 26 === 0) {
          const tgt = pl.cx + pl.body.vx * 14;
          p.ents.push(new TossedSheep(this.cx + this.facing * 10, this.y - 8, Math.max(-4.6, Math.min(4.6, (tgt - this.cx) / 52)), -6.2, floor));
          this.n++;
          sound.sfx('swing', 0.6);
          sound.sfx('bleat', 1.4, 0.7);
        }
        if (this.stateT > 24 + n * 26 + 26) this.setState(K.rest);
        break;
      }
      case K.bump:
        // толчок пузом: короткий шаг вперёд — отбрасывает далеко
        if (this.stateT === 16) {
          this.move(p, this.facing * 14, 0);
          sound.sfx('swing', 0.5);
          p.shake(3, 8);
        }
        if (this.stateT >= 16 && this.stateT < 26) {
          const x0 = this.facing > 0 ? this.cx : this.cx - 62;
          if (pl.x < x0 + 62 && pl.x + pl.body.w > x0 && pl.y < floor && pl.y + pl.body.h > this.y) {
            const hp0 = p.hp;
            p.damage(1, this.cx);
            if (p.hp < hp0) {
              pl.body.vx = this.facing * 5.5;
              pl.body.vy = -3.4;
            }
          }
        }
        if (this.stateT > 44) this.setState(K.rest);
        break;
    }
  }
  /** Начать приём: замах и счётчики. */
  begin(pick: number): void {
    this.last = pick;
    this.n = 0;
    this.setState(pick);
    if (pick === K.flop) {
      this.hops = this.phase === 3 ? 2 : 1;
      this.tell(34, 0.6);
    } else if (pick === K.crook) this.tell(28, 1.1);
    else if (pick === K.whistle) this.tell(40, 1.4);
    else if (pick === K.roll) {
      this.passes = this.phase;
      this.tell(36, 0.5);
    } else if (pick === K.toss) this.tell(24, 0.9);
    else this.tell(16, 0.9);
  }
  override onPhase(p: Play): void {
    this.curl(false);
    sound.sfx('bleat', 0.7, 0.8);
    void p;
  }
  override update(p: Play): void {
    if (this.dyingT > 0) {
      // не гибнет: шатается, садится и машет рукой — хватит
      this.animT++;
      this.dyingT++;
      if (this.flashT > 0) this.flashT--;
      this.gravity(p);
      if (this.dyingT === 44) {
        p.shake(5, 14);
        sound.sfx('slam', 0.8, 0.7);
        p.parts.burst(this.cx, this.y + this.h - 2, 14, '#c8a878', 2.2, p.rng, 24, 0.1, 2);
      }
      if (this.dyingT % 12 === 0) p.parts.spawn(this.cx + p.vrng.range(-14, 14), this.y - 2, p.vrng.range(-0.5, 0.5), -0.9, 26, '#ffd46b', 1, 0.04, PK.GLOW);
      if (this.dyingT > 110) this.finish(p);
      return;
    }
    super.update(p);
  }
  override die(p: Play): void {
    if (this.dyingT > 0) return;
    this.curl(false);
    super.die(p);
    for (const e of p.ents) if (e instanceof Crook || e instanceof StampedeSheep || e instanceof TossedSheep) e.dead = true;
  }
  /** Сел пить чай: в кошаре остаётся собеседник. */
  override onDefeated(p: Play): void {
    const npc = new KhurshedNpc(p, 0, Math.round((this.y + this.h) / TILE) - 1);
    npc.x = this.cx - npc.w / 2;
    p.ents.push(npc);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const cx = x + this.w / 2;
    const base = y + this.h;
    let pose: KPose = 'stand';
    if (this.dyingT > 0) pose = this.dyingT > 44 ? 'sit' : 'stand';
    else if (this.state === K.flop) pose = this.stateT < 34 ? 'squat' : 'air';
    else if (this.state === K.roll) pose = this.stateT < 36 ? 'squat' : 'ball';
    else if (this.state === K.dazed) pose = this.fromFlop ? 'flat' : 'sit';
    else if (this.state === K.bump) pose = this.stateT >= 16 && this.stateT < 30 ? 'bump' : 'squat';
    else if (this.state === K.crook && this.stateT >= 28 && (this.stateT - 28) % 34 < 12 && (this.stateT - 28) / 34 < this.phase) pose = 'throw';
    else if (this.state === K.toss && this.stateT >= 24 && (this.stateT - 24) % 26 < 12 && (this.stateT - 24) / 26 < this.phase) pose = 'throw';
    else if (this.windup > 0) pose = 'squat';
    const wob = this.dyingT > 0 && this.dyingT <= 44 ? Math.round(Math.sin(this.dyingT * 0.5) * 2) : 0;
    drawKhurshed(ctx, cx + wob, base, this.facing, pose, this.animT, { white: this.white, crook: !this.crookOut(p), spin: this.spin, dizzy: this.state === K.dazed || this.dyingT > 0 });
    if (this.dyingT <= 0) this.bang(ctx, Math.round(cx), Math.round(y) - 12);
  }
  override renderFx(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    if (this.dyingT > 0) return;
    super.renderFx(ctx, p, camX, camY);
    if (this.state === K.flop && this.stateT >= 34) {
      // тень на земле: сюда он упадёт
      const fy = Math.round(p.map.ph - 2 * TILE - camY);
      const fx = Math.round(this.cx - camX);
      const k = Math.max(0.35, 1 - (p.map.ph - 2 * TILE - (this.y + this.h)) / 130);
      ctx.fillStyle = rgba('#140a08', 0.45);
      ctx.fillRect(fx - Math.round(32 * k), fy - 1, Math.round(64 * k), 3);
      ctx.fillStyle = rgba(this.color, 0.7);
      for (let i = -4; i <= 4; i++) ctx.fillRect(fx + i * 8 - 1, fy + 3, 3, 1);
    }
  }
}

/** Хуршед после боя: сидит в кошаре с пиалой. */
export class KhurshedNpc extends Npc {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 'khurshed');
    this.label = 'Чаю?';
  }
  override near(p: Play): boolean {
    const pl = p.player;
    return Math.abs(pl.cx - this.cx) < 52 && Math.abs(pl.bottom - (this.y + this.h)) < 18;
  }
  override update(p: Play): void {
    super.update(p);
    if (this.t % 26 === 0) p.parts.spawn(this.cx + (p.player.cx < this.cx ? -36 : 36), this.y - 22, p.vrng.range(-0.1, 0.1), -0.35, 50, '#f4ecd8', 1, -0.002, PK.GLOW, 0.98);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const face = p.player.cx < this.cx ? -1 : 1;
    drawKhurshed(ctx, x + this.w / 2, y + this.h, face, 'sit', this.t, { crook: true, tea: true });
    if (!this.talking && this.near(p)) prompt(p, x + 8, y - 66, this.label);
    else if (!this.talking && this.d.talks.some((tk) => tk.when(p.save) && !p.save.flags['talk:' + tk.id])) {
      const b = Math.round(Math.sin(this.t * 0.1));
      ctx.fillStyle = this.d.color;
      ctx.fillRect(Math.round(x) + 7, Math.round(y) - 58 + b, 2, 4);
      ctx.fillRect(Math.round(x) + 7, Math.round(y) - 53 + b, 2, 1);
    }
  }
}

BOSS_TYPES.khurshed = Khurshed;
BOSS_HP.khurshed = 1;
