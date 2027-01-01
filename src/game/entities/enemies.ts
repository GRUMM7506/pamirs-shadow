import {isAuthoredTugaiPoplars} from '../../world/tugai-poplar-route';
import {isAuthoredWatchSaddle,WATCH_SADDLE_LAYOUT} from '../../world/watch-saddle-route';
import {isAuthoredGlacier} from '../../world/expedition-glacier-heart';
import {iceWolfLane} from '../../world/pamir-ice-lanes';
import {CHASM_VOLLEY} from '../../world/chasm-route';
import { EAGLE_NEST_LAYOUT,isAuthoredEagleNest } from '../../world/expedition-eagle-nest';
import { isAuthoredWindLedge } from '../../world/expedition-wind-ledge';
/** Враги: 19 видов с разным поведением и читаемыми телеграфами атак. */
import { danger } from '../../world/expedition-danger';
import { TILE, VIEW_H, VIEW_W } from '../../config';
import { animFrame, drawFrame, getAtlas, type Frame } from '../../gfx/atlas';
import { PK } from '../../gfx/particles';
import { cyc, mobKit, type MobKit } from '../../gfx/enemysprites';
import type { MobFrame } from '../../gfx/mobpaint';
import { coreOf, drawDizzy, drawFlame, drawSlash, drawStreaks, drawZap, MOB_FX, halo, mixTell, mobDeath, mobGlow, mobHit, mobTell, type MobFx } from '../../gfx/mobfx';
import { sound } from '../../audio/sound';
import { T } from '../../engine/tilemap';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { dropCoins, Shot } from './items';
import { amuletOn } from '../amulets';

export abstract class Enemy extends Entity {
  hp = 3;
  maxHp = 3;
  vx = 0;
  vy = 0;
  facing = -1;
  flashT = 0;
  stun = 0;
  windup = 0;
  coins = 3;
  /** Local encounters can award progress just once, instead of farmable kills. */
  challengeOnly = false;
  anim = '';
  animT = 0;
  state = 0;
  stateT = 0;
  homeX = 0;
  patrolRadius = Infinity;
  homeY = 0;
  /** Невидим в темноте, пока не освещён. */
  hidden = false;
  flies = false;
  rx = 0;
  ry = 0;
  ngMul = 1;
  /** Сплющивание от удара (только картинка): 1 сразу после удара, гаснет к 0. */
  squash = 0;
  /** Сколько свет чароға уже слепит врага (копится в луче, гаснет вне его). */
  dazzleT = 0;
  /** Лёгкий: тяжёлый удар подбрасывает. */
  light = false;
  /** Тяжёлый: на «Сложном» касание снимает два сердца. */
  brute = false;
  /** Живёт в воде. */
  swims = false;
  /** Накопленная доля лишнего шага (темп сложности). */
  private paceT = 0;
  /** Вид (набор кадров в enemysprites.ts). Пусто — старая отрисовка (стражи). Только картинка. */
  mobLook = '';
  private kitC: MobKit | null = null;
  private zoneId: string;
  /** Самый длинный замах, замеченный рендером (доля телеграфа). Только картинка. */
  private wmax = 1;

  constructor(p: Play, tx: number, ty: number, w: number, h: number, hp: number) {
    super();
    this.enemy = true;
    this.hittable = true;
    this.touchDamage = 1;
    this.w = w;
    this.h = h;
    this.x = tx * TILE + TILE / 2 - w / 2;
    this.y = (ty + 1) * TILE - h;
    this.ngMul = p.save.ngPlus > 0 ? 1.6 : 1;
    this.hp = this.maxHp = Math.round(hp * this.ngMul);
    this.homeX = this.x;
    this.homeY = this.y;
    this.z = 0;
    this.zoneId = p.def.zone;
  }

  /** Кадры вида (строятся при первом обращении). */
  get lookKit(): MobKit {
    return (this.kitC ??= mobKit(this.mobLook, this.zoneId));
  }

  /** Эффекты вида: цвета крови/искр/осколков. */
  get lookFx(): MobFx | null {
    return this.mobLook ? (MOB_FX[this.mobLook] ?? null) : null;
  }

  /** Поза «получил удар»: после белой вспышки, пока оглушён. */
  get hurtPose(): boolean {
    return this.stun > 0 && this.flashT <= 3 && this.vx !== 0;
  }

  /** Текущий кадр вида (переопределяют виды). */
  pose(): MobFrame {
    return Object.values(this.lookKit.f)[0]![0]!;
  }

  /** Доля телеграфа 0..1 (0 — замах только начался). */
  tellK(): number {
    if (this.windup <= 0) return 0;
    if (this.windup > this.wmax) this.wmax = this.windup;
    return 1 - this.windup / this.wmax;
  }

  setState(s: number): void {
    this.state = s;
    this.stateT = 0;
  }

  override touchHit(p: Play): number {
    return this.touchDamage * (this.brute && p.rules.mobHeavy ? 2 : 1);
  }

  /**
   * Пора ли сделать лишний шаг в этом кадре. Авторские поединки (challengeOnly) идут своим темпом;
   * пловцов не ускоряем: в воде герой сам медленный и уйти от рывка уже не успел бы.
   */
  paced(p: Play): boolean {
    if (!danger || this.challengeOnly || this.swims) return false;
    this.paceT += p.rules.mobTempo - 1;
    if (this.paceT < 1) return false;
    this.paceT--;
    return true;
  }

  /** Щит отражает удар с этой стороны? */
  shielded(_dir: number, _kind: HitKind, _p: Play): boolean {
    return false;
  }

  override onHit(p: Play, dmg: number, dir: number, kind: HitKind): boolean {
    if (this.dead) return false;
    if (this.shielded(dir, kind, p)) {
      this.flashT = 2;
      p.player.recoil = -dir * 2.5;
      p.parts.burst(this.cx - dir * 6, this.cy, 6, '#ffffff', 2, p.rng, 10);
      sound.sfx('clink');
      return true;
    }
    this.hp -= dmg;
    this.flashT = 6;
    this.squash = 1;
    const fx = this.lookFx;
    if (fx) mobHit(p, fx, this.cx, this.cy, dir, dmg >= 3);
    if (!this.flies || kind !== 'pogo') this.vx = dir * 2.2;
    if (this.flies) this.vy = kind === 'pogo' ? 2 : -0.5;
    this.stun = Math.max(this.stun, 8);
    if (dmg >= 3 && kind === 'melee') {
      // тяжёлый удар: лёгких подбрасывает, летунов отшвыривает
      this.stun = Math.max(this.stun, 18);
      this.vx = dir * 3.4;
      if (this.light) this.vy = -3.4;
      else if (this.flies) this.vy = -1.6;
    }
    sound.sfx('hit', 1 + p.rng.range(-0.1, 0.1));
    if (this.hp <= 0) this.die(p);
    return true;
  }

  die(p: Play): void {
    this.dead = true;
    const fx = this.lookFx;
    if (fx) p.corpse(this.frame(), this.cx, this.y + this.h, this.facing < 0, Math.sign(this.vx), fx.smoke);
    else if (this.anim) p.corpse(this.frame(), this.cx, this.y + this.h, this.facing > 0, Math.sign(this.vx));
    // число и порядок вызовов p.rng не меняются: от вида зависят только цвета
    p.parts.burst(this.cx, this.cy, 18, fx ? fx.dark : '#140a22', 2.5, p.rng, 30, 0.02, 2);
    p.parts.burst(this.cx, this.cy, 10, fx ? coreOf(fx) : '#ff3d8b', 2, p.rng, 24, 0, 1, PK.GLOW);
    if (fx) mobDeath(p, fx, this.cx, this.cy, this.w, this.h, Math.sign(this.vx));
    if (!this.challengeOnly) {
      dropCoins(p, this.cx, this.cy, Math.ceil(this.coins * (amuletOn(p, 'purse') ? 1.5 : 1)));
      p.gainLight(0.25);
      p.questKill();
    }
    p.shake(2, 8);
    p.hitstop = Math.max(p.hitstop, 5);
    p.impact(this.cx, this.cy, 0);
    // искры света тянутся к герою — это и есть возвращённый свет
    const pl = p.player;
    for (let i = 0; i < 5; i++) {
      const dx = pl.cx - this.cx + p.rng.range(-8, 8);
      const dy = pl.cy - this.cy + p.rng.range(-8, 8);
      const life = 22 + i * 3;
      p.parts.spawn(this.cx + p.rng.range(-4, 4), this.cy + p.rng.range(-4, 4), dx / life, dy / life - 0.6, life, '#ffd46b', i % 2 ? 2 : 1, 0.03, PK.GLOW, 1);
    }
    sound.sfx('kill');
    // огненные гаснут с выдохом пламени
    if (this.mobLook && MOB_FX[this.mobLook]?.stuff === 'fire') sound.sfx('flame', 1.2, 0.5);
  }

  /** Движение с коллизиями (по пикселю). Возвращает [ударился по X, по Y]. */
  move(p: Play, vx: number, vy: number): [boolean, boolean] {
    let hx = false;
    let hy = false;
    this.rx += vx;
    let mx = Math.round(this.rx);
    this.rx -= mx;
    const sx = Math.sign(mx);
    while (mx !== 0) {
      if (p.map.solidRect(this.x + sx, this.y, this.w, this.h)) {
        hx = true;
        break;
      }
      this.x += sx;
      mx -= sx;
    }
    this.ry += vy;
    let my = Math.round(this.ry);
    this.ry -= my;
    const sy = Math.sign(my);
    while (my !== 0) {
      if (p.map.solidRect(this.x, this.y + sy, this.w, this.h) || (sy > 0 && !this.flies && p.map.oneWayBelow(this.x, this.y + this.h, this.w))) {
        hy = true;
        break;
      }
      this.y += sy;
      my -= sy;
    }
    return [hx, hy];
  }

  onGround(p: Play): boolean {
    return p.map.solidRect(this.x, this.y + 1, this.w, this.h) || p.map.oneWayBelow(this.x, this.y + this.h, this.w);
  }

  /** Край платформы впереди? */
  edgeAhead(p: Play, dir: number): boolean {
    if ((this.x - this.homeX) * dir >= this.patrolRadius) return true;
    const fx = dir > 0 ? this.x + this.w + 1 : this.x - 2;
    const t = p.map.at(fx, this.y + this.h + 2);
    return !(t === T.SOLID || t === T.ONEWAY || t === T.ICE || t === T.BREAK);
  }
  wallAhead(p: Play, dir: number): boolean {
    return p.map.solidRect(this.x + dir * 2, this.y, this.w, this.h - 2);
  }

  gravity(p: Play): void {
    this.vy = Math.min(this.vy + 0.35, 6);
    const [, hy] = this.move(p, 0, this.vy);
    if (hy) this.vy = 0;
  }

  distToPlayer(p: Play): number {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy);
  }

  base(p: Play): boolean {
    this.animT++;
    this.stateT++;
    this.squash *= 0.78;
    if (this.flashT > 0) this.flashT--;
    if (this.windup > 0) this.windup--;
    if (this.dazzleT > 0) this.dazzleT--;
    else if (this.dazzleT < 0) this.dazzleT++;
    if (this.stun > 0) {
      this.stun--;
      this.move(p, this.vx, this.flies ? this.vy : 0);
      this.vx *= 0.8;
      if (this.flies) this.vy *= 0.85;
      else this.gravity(p);
      return false;
    }
    if (this.y > p.map.ph + 40) this.dead = true;
    return true;
  }

  frame(): Frame {
    if (this.mobLook) return this.pose();
    const at = getAtlas();
    const a = at.anims.get(this.anim);
    return a ? animFrame(a, this.animT) : at.get(this.anim);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.mobLook) {
      if (!this.offscreen(x, y)) this.renderMob(ctx, p, x, y);
      return;
    }
    if (this.hidden && !this.isLit(p)) {
      this.renderEyes(ctx, x, y);
      return;
    }
    let ox = 0;
    if (this.windup > 0) ox = this.windup % 4 < 2 ? 1 : -1;
    const white = this.flashT > 0 || (this.windup > 0 && this.windup % 8 < 3);
    // удар сминает тушку, замах — чуть раздувает перед броском
    const k = this.squash;
    const puff = this.windup > 0 ? 0.04 + 0.04 * Math.sin(this.windup * 0.8) : 0;
    drawFrame(ctx, this.frame(), x + this.w / 2 + ox, y + this.h, this.facing > 0, white, 1 + k * 0.28 + puff, 1 - k * 0.24 + puff);
    if (this.windup > 0 && this.windup % 10 < 5) {
      ctx.fillStyle = '#ff3d8b';
      ctx.fillRect(x + this.w / 2 - 1, y - 8, 2, 4);
      ctx.fillRect(x + this.w / 2 - 1, y - 3, 2, 1);
    }
  }

  /** Вне экрана (с запасом на размах, след и ореол) — не рисуем. */
  protected offscreen(x: number, y: number): boolean {
    return x + this.w < -56 || x > VIEW_W + 56 || y + this.h < -24 || y > VIEW_H + 72;
  }

  /** Белая вспышка: удар (6 кадров) и мигание замаха. */
  protected get mobWhite(): boolean {
    return this.flashT > 2 || (this.windup > 0 && this.windup % 8 < 2);
  }

  /** Тень у ног (только для наземных). */
  protected contactShadow(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    if (this.flies) return;
    const r = this.w * 0.62;
    ctx.fillStyle = 'rgba(4,2,10,0.34)';
    ctx.beginPath();
    ctx.ellipse(x + this.w / 2, y + this.h - 0.5, r, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Отрисовка вида: кадр по позе, сквош от удара, дрожь замаха. */
  protected renderMob(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.hidden && !this.isLit(p)) return;
    this.contactShadow(ctx, x, y);
    const f = this.frame();
    const k = this.squash;
    const puff = this.windup > 0 ? 0.03 + 0.03 * Math.sin(this.windup * 0.8) : 0;
    const ox = this.windup > 0 ? (this.windup % 4 < 2 ? 0.5 : -0.5) : 0;
    if (this.trailing()) {
      // рывок: два тающих отпечатка позади
      for (let i = 2; i >= 1; i--) {
        ctx.globalAlpha = 0.34 - i * 0.12;
        drawFrame(ctx, f, x + this.w / 2 - this.vx * i * 2.4, y + this.h - this.vy * i * 2.4, this.facing < 0, false);
      }
      ctx.globalAlpha = 1;
    }
    drawFrame(ctx, f, x + this.w / 2 + ox, y + this.h, this.facing < 0, this.mobWhite, 1 + k * 0.28 + puff, 1 - k * 0.24 + puff);
  }

  /** Сейчас рывок/бросок — рисовать след. */
  protected trailing(): boolean {
    return false;
  }

  /**
   * Проход свечения — после света, поверх темноты: глаза и ядра, контровой свет, вспышка удара,
   * телеграф атаки. Вызывается из Play.render.
   */
  renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.mobLook || this.dead || this.offscreen(x, y)) return;
    const f = this.frame() as MobFrame;
    const kit = this.lookKit;
    const k = this.squash;
    const puff = this.windup > 0 ? 0.03 + 0.03 * Math.sin(this.windup * 0.8) : 0;
    const sx = 1 + k * 0.28 + puff;
    const sy = 1 - k * 0.24 + puff;
    const ox = this.windup > 0 ? (this.windup % 4 < 2 ? 0.5 : -0.5) : 0;
    const axp = x + this.w / 2 + ox;
    const ayp = y + this.h;
    const flip = this.facing < 0;
    const hidden = this.hidden && !this.isLit(p);
    const tell = this.tellK();
    const dark = p.lightLayer.darkness;
    if (!hidden && !this.mobWhite && p.map.at(this.cx, this.cy) === T.WATER) {
      // под водой: тело просвечивает сквозь толщу, а не тонет в её цвете
      ctx.globalAlpha = 0.55 - dark * 0.3;
      drawFrame(ctx, f, axp, ayp, flip, false, sx, sy);
      ctx.globalAlpha = 1;
    }
    if (!hidden) {
      if (this.mobWhite) {
        // вспышка удара видна и в темноте
        ctx.globalAlpha = 0.25 + dark * 0.5;
        drawFrame(ctx, f, axp, ayp, flip, true, sx, sy);
        ctx.globalAlpha = 1;
      } else if (f.glow) {
        // в темноте контур и глаза горят в полную силу, на свету — мягче
        ctx.globalAlpha = 0.55 + dark * 0.45;
        drawFrame(ctx, f.glow, axp, ayp, flip, false, sx, sy);
        ctx.globalAlpha = 1;
      }
    }
    if (f.eye) {
      const ex = axp + (flip ? -f.eye[0] : f.eye[0]) * sx;
      const ey = ayp + f.eye[1] * sy;
      if (hidden) {
        // засадник в темноте: одни глаза
        ctx.fillStyle = this.windup > 0 ? '#ff3d8b' : kit.eye;
        ctx.fillRect(Math.round(ex) - 3, Math.round(ey), 2, 1);
        ctx.fillRect(Math.round(ex) + 1, Math.round(ey), 2, 1);
      }
      halo(this.windup > 0 ? mixTell(kit.eye, tell) : kit.eye, ex, ey, 5 + dark * 6 + tell * 8, Math.min(1, 0.3 + dark * 0.6 + tell * 0.5));
    }
    if (this.windup > 0) mobTell(ctx, axp, Math.min(y, ayp - f.ay * sy) - 3, this.windup, tell);
  }

  /** Глаза и ядра чуть светят в тёмных комнатах; к удару — ярче. */
  override lights(p: Play): void {
    if (!this.mobLook || p.lightLayer.darkness < 0.3 || (this.hidden && !this.isLit(p))) return;
    const f = this.frame() as MobFrame;
    if (!f.eye) return;
    const t = this.tellK();
    p.lightLayer.add(this.cx + (this.facing < 0 ? -f.eye[0] : f.eye[0]), this.y + this.h + f.eye[1], 18 + t * 22, this.lookKit.eye, 0);
  }

  renderEyes(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.fillStyle = this.windup > 0 ? '#ff3d8b' : '#a88cff';
    const ex = x + this.w / 2 + this.facing * 3;
    ctx.fillRect(ex - 3, y + 4, 2, 1);
    ctx.fillRect(ex + 2, y + 4, 2, 1);
  }

  /** Свет чароға слепит: постоял в луче ~0.6 с — враг замирает и сбивается с замаха. Стражи не слепнут. */
  override onLit(p: Play): void {
    // откат после ослепления идёт своим ходом (base): в луче он не должен сгорать втрое быстрее
    if (this.dazzleT < 0) return;
    this.dazzleT += 2;
    if (this.dazzleT < 36) return;
    this.dazzleT = -50;
    this.stun = Math.max(this.stun, 45);
    this.windup = 0;
    this.dazzled();
    this.vx = 0;
    this.flashT = Math.max(this.flashT, 4);
    p.parts.burst(this.cx, this.cy - 4, 8, '#ffe9a8', 1.6, p.rng, 18, 0.02);
    sound.sfx('clink', 1.6, 0.4);
  }

  /**
   * Ослеплён посреди приёма: приём сорван. Иначе замах гаснет, а счётчик состояния идёт и под оглушением —
   * и враг бьёт в первый же кадр после него, уже без предупреждения.
   */
  protected dazzled(): void {
    if (this.state !== 0) this.setState(0);
  }

  isLit(p: Play): boolean {
    const r = p.lighting ? p.lightRadius() : 50;
    return this.distToPlayer(p) < r;
  }

  shoot(p: Play, speed: number, spread = 0, grav = 0, color = '#ff3d8b'): void {
    const pl = p.player;
    const a = Math.atan2(pl.cy - this.cy, pl.cx - this.cx) + spread;
    p.ents.push(new Shot(this.cx, this.cy, Math.cos(a) * speed, Math.sin(a) * speed, grav, color));
    sound.sfx('shoot', 1, 0.6);
  }
}

// 1. Тень-ползун: патрулирует, разворачивается у краёв.
export class Crawler extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 14, 9, 3);
    this.light = true;
    this.anim = 'crawler';
    this.mobLook = 'crawler';
    this.coins = 2;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    return this.hurtPose ? f['hurt']![0]! : cyc(f['walk']!, this.animT, 5);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const sp = 0.55 * this.ngMul;
    if (this.onGround(p) && (this.edgeAhead(p, this.facing) || this.wallAhead(p, this.facing))) this.facing *= -1;
    this.move(p, this.facing * sp, 0);
    this.gravity(p);
  }
}

// 2. Неоновый дрон: парит, после телеграфа пикирует.
export class Drone extends Enemy {
  tx = 0;
  ty = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 9, 2);
    this.anim = 'drone';
    this.mobLook = 'drone';
    this.flies = true;
    this.touchDamage = 1;
    this.y -= 4;
    this.homeY = this.y;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return cyc(f['wind']!, this.animT, 3);
    if (this.state === 2) return cyc(f['dive']!, this.animT, 3);
    return cyc(f['hover']!, this.animT, 3);
  }
  protected override trailing(): boolean {
    return this.state === 2;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    this.facing = pl.cx > this.cx ? 1 : -1;
    switch (this.state) {
      case 0: {
        const hx = this.homeX + Math.sin(this.t * 0.02) * 30;
        const hy = this.homeY + Math.sin(this.t * 0.05) * 6;
        this.move(p, (hx - this.x) * 0.05, (hy - this.y) * 0.05);
        if (this.distToPlayer(p) < 130 && this.stateT > 60) {
          this.setState(1);
          this.windup = 34;
          sound.sfx('windup', 1.4, 0.5);
        }
        break;
      }
      case 1:
        if (this.stateT >= 34) {
          this.tx = pl.cx;
          this.ty = pl.cy;
          const d = Math.hypot(this.tx - this.cx, this.ty - this.cy) || 1;
          this.vx = ((this.tx - this.cx) / d) * 3.4;
          this.vy = ((this.ty - this.cy) / d) * 3.4;
          this.setState(2);
        }
        break;
      case 2: {
        const [hx, hy] = this.move(p, this.vx, this.vy);
        if (hx || hy || this.stateT > 40) this.setState(3);
        break;
      }
      case 3:
        this.move(p, (this.homeX - this.x) * 0.04, (this.homeY - this.y) * 0.04);
        if (this.stateT > 50) this.setState(0);
        break;
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 30, '#3fe0d0', 0.4);
  }
}

// 3. Плевун: сидит, стреляет в героя.
export class Spitter extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 10, 11, 3);
    this.anim = 'spitter0';
    this.mobLook = 'spitter';
    this.y -= 2;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['wind']![this.windup > 16 ? 0 : 1]!;
    if (this.stateT < 10) return f['recoil']![0]!;
    return cyc(f['idle']!, this.animT, 10);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    this.facing = p.player.cx > this.cx ? 1 : -1;
    const close = this.distToPlayer(p) < 220;
    if (this.state === 0 && close && this.stateT > 100) {
      this.setState(1);
      this.windup = 32;
      this.anim = 'spitter1';
      sound.sfx('windup', 1.2, 0.4);
    } else if (this.state === 1 && this.stateT >= 32) {
      this.shoot(p, 2.2);
      if (this.ngMul > 1) this.shoot(p, 2.2, 0.25);
      this.anim = 'spitter0';
      this.setState(0);
    }
  }
}

// 4. Каменный прыгун.
export class Hopper extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 13, 8, 4);
    this.light = true;
    this.anim = 'hopper0';
    this.mobLook = 'hopper';
    this.coins = 4;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['crouch']![0]!;
    if (this.state === 2) return this.vy < 0 ? f['rise']![0]! : f['fall']![0]!;
    return cyc(f['idle']!, this.animT, 12);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const ground = this.onGround(p);
    const grove=!!p.def&&isAuthoredTugaiPoplars(p.def);
    const inLane= !grove || p.player.cx>=43*TILE&&p.player.cx<=55*TILE&&p.player.bottom>=22*TILE;
    if (this.state === 0) {
      this.anim = 'hopper0';
      this.vx *= 0.7;
      if (inLane && ground && this.stateT > 50 && this.distToPlayer(p) < 160) {
        this.facing = p.player.cx > this.cx ? 1 : -1;
        this.setState(1);
        this.windup = 24;
      }
    } else if (this.state === 1) {
      if (this.stateT >= 24) {
        this.vx = this.facing * 2.3;
        this.vy = -5.2;
        this.anim = 'hopper1';
        this.setState(2);
        sound.sfx('jump', 0.6, 0.5);
      }
    } else if (this.state === 2) {
      if (ground && this.stateT > 4) {
        this.setState(0);
        p.parts.burst(this.cx, this.y + this.h, 6, '#75625c', 1.5, p.rng, 16, 0.05);
      }
    }
    const stride=grove?(this.vx<0?Math.max(this.vx,Math.min(0,43*TILE-this.cx)):Math.min(this.vx,Math.max(0,54*TILE-this.cx))):this.vx;
    const [hx] = this.move(p,stride,0);
    if (hx) this.vx = -this.vx * 0.5;
    this.gravity(p);
  }
}

// 5. Летучая тень: висит, пикирует на героя.
export class Bat extends Enemy {
  hallRoost=false;
  private returningToRoost=false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 6, 2);
    this.anim = 'bat_hang';
    this.mobLook = 'bat';
    this.flies = true;
    this.y = ty * TILE;
    this.homeY = this.y;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.state === 0) return cyc(f['hang']!, this.animT, 40);
    if (this.state === 1) return f['wake']![this.stateT < 10 ? 0 : 1]!;
    if (this.hurtPose) return f['hurt']![0]!;
    return cyc(f['fly']!, this.animT, 4);
  }
  /** У летучей тени состояние 0 — «висит»: ослеплённая на лету, она не засыпает в воздухе. */
  protected override dazzled(): void {}
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    // These three local bats defend individual stretches of the ceiling,
    // not the whole cavern. Let them turn visibly and fly back rather than
    // stack up in the lower shelter. The original bat remains unchanged.
    const outside=this.hallRoost&&(pl.cy>=17*TILE||Math.abs(pl.cx-(this.homeX+this.w/2))>12*TILE);
    if(this.hallRoost&&this.state!==0&&(outside||this.returningToRoost)){
      this.returningToRoost=true;
      this.windup=0;
      this.anim='bat';
      const dx=this.homeX-this.x,dy=this.homeY-this.y,d=Math.hypot(dx,dy);
      if(d<2&&!p.map.solidRect(this.homeX,this.homeY,this.w,this.h)){
        this.x=this.homeX;this.y=this.homeY;this.vx=this.vy=0;
        this.returningToRoost=false;
        this.anim='bat_hang';
        this.setState(0);
      }else{
        const speed=Math.min(1.9,d)/(d||1);
        this.vx=dx*speed;this.vy=dy*speed;
        if(Math.abs(dx)>.2)this.facing=dx>0?1:-1;
        this.move(p,this.vx,this.vy);
      }
      return;
    }
    if (this.state === 0) {
      if (Math.abs(pl.cx - this.cx) < 70 && pl.cy > this.cy && pl.cy - this.cy < 180) {
        this.setState(1);
        this.windup = 20;
        sound.sfx('screech', 1.3, 0.4);
      }
      return;
    }
    this.anim = 'bat';
    if (this.state === 1) {
      if (this.stateT > 20) this.setState(2);
      return;
    }
    // порхает к герою с волнами
    const dx = pl.cx - this.cx;
    const dy = pl.cy - 6 - this.cy;
    const d = Math.hypot(dx, dy) || 1;
    this.vx += (dx / d) * 0.14 + Math.sin(this.t * 0.2) * 0.05;
    this.vy += (dy / d) * 0.14 + Math.cos(this.t * 0.17) * 0.08;
    const max = 1.9 * this.ngMul;
    this.vx = Math.max(-max, Math.min(max, this.vx));
    this.vy = Math.max(-max, Math.min(max, this.vy));
    this.facing = this.vx > 0 ? 1 : -1;
    const [hx, hy] = this.move(p, this.vx, this.vy);
    if (hx) this.vx *= -1;
    if (hy) this.vy *= -1;
  }
}

// 6. Щитоносец: щит спереди, выпад копьём.
export class ShieldBearer extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 18, 5);
    this.anim = 'shield';
    this.mobLook = 'shield';
    this.coins = 6;
  }
  override shielded(dir: number, kind: HitKind): boolean {
    if (kind === 'pogo' || kind === 'light') return false;
    // удар спереди: направление удара противоположно взгляду
    return this.state !== 2 && dir === -this.facing;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['wind']![0]!;
    if (this.state === 2) return f['thrust']![0]!;
    return cyc(f['walk']!, this.animT, 9);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    if (this.state === 0) {
      if (Math.abs(dx) > 4 && this.stateT % 40 === 0) this.facing = dx > 0 ? 1 : -1;
      if (!this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing) && Math.abs(dx) > 30 && Math.abs(dx) < 200)
        this.move(p, this.facing * 0.45 * this.ngMul, 0);
      if (Math.abs(dx) < 46 && Math.abs(pl.cy - this.cy) < 24 && this.stateT > 40) {
        this.setState(1);
        this.windup = 28;
        sound.sfx('windup', 0.9, 0.5);
      }
    } else if (this.state === 1) {
      if (this.stateT >= 28) {
        this.setState(2);
        this.anim = 'shield1';
      }
    } else if (this.state === 2) {
      if (this.stateT < 10 && !this.edgeAhead(p, this.facing)) this.move(p, this.facing * 3, 0);
      if (this.stateT > 30) {
        this.setState(0);
        this.anim = 'shield';
      }
    }
    this.gravity(p);
  }
}

// Aquatic movement keeps the entire body in water, leaving diving bells safe.
function swimMove(e: Enemy, p: Play, vx: number, vy: number): [boolean, boolean] {
  if (!p.lakeCurrents) return e.move(p, vx, vy);
  const wet = (x: number, y: number): boolean =>
    p.map.at(x, y) === T.WATER &&
    p.map.at(x + e.w - 1, y) === T.WATER &&
    p.map.at(x, y + e.h - 1) === T.WATER &&
    p.map.at(x + e.w - 1, y + e.h - 1) === T.WATER;
  const canX = wet(e.x + Math.sign(vx) * Math.ceil(Math.abs(vx)), e.y);
  const [hx] = e.move(p, canX ? vx : 0, 0);
  const canY = wet(e.x, e.y + Math.sign(vy) * Math.ceil(Math.abs(vy)));
  const [, hy] = e.move(p, 0, canY ? vy : 0);
  return [hx || !canX, hy || !canY];
}

// 7. Тень-рыба: плавает в воде, делает выпад.
export class Fish extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 14, 7, 3);
    this.swims = true;
    this.anim = 'fish';
    this.mobLook = 'fish';
    this.flies = true;
    this.y = ty * TILE + 4;
    this.homeY = this.y;
  }
  inWater(p: Play, x: number, y: number): boolean {
    return p.map.at(x, y) === T.WATER;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['wind']![this.windup > 11 ? 0 : 1]!;
    if (this.state === 2) return cyc(f['lunge']!, this.animT, 3);
    return cyc(f['swim']!, this.animT, 7);
  }
  protected override trailing(): boolean {
    return this.state === 2;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const plInWater = this.inWater(p, pl.cx, pl.cy);
    if (this.state === 0) {
      if (!this.inWater(p, this.cx, this.cy)) {
        // выбило из воды: падает обратно и тянется к своему месту, а не висит в воздухе, вертясь на месте
        this.vy = Math.min(this.vy + 0.3, 4);
        const [, hy] = this.move(p, Math.sign(this.homeX - this.x) * 0.5, this.vy);
        if (hy || this.inWater(p, this.cx, this.cy)) this.vy = 0;
        return;
      }
      const nx = this.cx + this.facing * 8;
      if (!this.inWater(p, nx, this.cy) || p.map.solidRect(this.x + this.facing * 2, this.y, this.w, this.h)) this.facing *= -1;
      swimMove(this, p, this.facing * 0.7, Math.sin(this.t * 0.05) * 0.2);
      if (plInWater && this.distToPlayer(p) < 110 && this.stateT > 60) {
        this.facing = pl.cx > this.cx ? 1 : -1;
        this.setState(1);
        this.windup = 22;
      }
    } else if (this.state === 1) {
      if (this.stateT >= 22) {
        const d = this.distToPlayer(p) || 1;
        this.vx = ((pl.cx - this.cx) / d) * 3.6;
        this.vy = ((pl.cy - this.cy) / d) * 3.6;
        this.setState(2);
      }
    } else {
      swimMove(this, p, this.vx, this.vy);
      this.vx *= 0.96;
      this.vy *= 0.96;
      if (!this.inWater(p, this.cx, this.cy)) this.vy += 0.5;
      if (this.stateT > 40) this.setState(0);
    }
  }
}

// 8. Медуза: дрейфует, бьёт током по кругу.
export class Jelly extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 9, 3);
    this.swims = true;
    this.anim = 'jelly';
    this.mobLook = 'jelly';
    this.flies = true;
    this.homeY = this.y;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1 || this.state === 2) return cyc(f['charge']!, this.animT, 3);
    return cyc(f['pulse']!, this.animT, 8);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    swimMove(this, p, Math.sin(this.t * 0.013) * 0.3, (this.homeY + Math.sin(this.t * 0.03) * 24 - this.y) * 0.03);
    if (this.state === 0 && this.stateT > 140 && this.distToPlayer(p) < 160) {
      this.setState(1);
      this.windup = 40;
      sound.sfx('windup', 1.6, 0.4);
    } else if (this.state === 1 && this.stateT >= 40) {
      this.setState(2);
      sound.sfx('zap');
    } else if (this.state === 2) {
      if (this.distToPlayer(p) < 30) p.damage(1, this.cx);
      if (this.stateT % 3 === 0) {
        const a = p.rng.next() * Math.PI * 2;
        p.parts.spawn(this.cx + Math.cos(a) * 26, this.cy + Math.sin(a) * 26, 0, 0, 8, '#9ae8ff', 1, 0, PK.GLOW);
      }
      if (this.stateT > 24) this.setState(0);
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, this.state === 2 ? 60 : 30, '#5ef0e0', this.state === 2 ? 0.7 : 0.3);
  }
  override renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // светящиеся щупальца колышутся под куполом
    const bx = x + this.w / 2;
    const by = y + this.h - 3;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this.flashT > 2 ? '#ffffff' : '#7ad8ec';
    ctx.lineWidth = 0.7;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const tx = bx + (i - 1.5) * 3.2;
      ctx.moveTo(tx, by);
      for (let k = 1; k <= 5; k++) ctx.lineTo(tx + Math.sin(this.t * 0.09 + i * 1.7 + k * 0.8) * (0.6 + k * 0.45), by + k * 3);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    super.renderEmit(ctx, p, x, y);
    // замах: искры у купола; удар — разряд по кольцу
    if (this.state === 1 && this.stateT % 6 < 3) drawZap(ctx, bx, y + this.h / 2, 9, this.t, 0.5 * this.tellK());
    if (this.state === 2) drawZap(ctx, bx, y + this.h / 2, 28, this.t, 1);
  }
}

// 9. Краб-голем: клешни спереди защищают, бросок боком.
export class Crab extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 16, 9, 5);
    this.light = true;
    this.anim = 'crab';
    this.mobLook = 'crab';
    this.coins = 5;
  }
  override shielded(dir: number, kind: HitKind): boolean {
    return kind === 'melee' && this.state !== 2 && dir === -this.facing;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['wind']![0]!;
    if (this.state === 2) return cyc(f['dash']!, this.animT, 3);
    return cyc(f['walk']!, this.animT, 7);
  }
  protected override trailing(): boolean {
    return this.state === 2;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    if (this.state === 0) {
      this.facing = pl.cx > this.cx ? 1 : -1;
      if (!this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing)) this.move(p, this.facing * 0.35, 0);
      if (Math.abs(pl.cx - this.cx) < 90 && Math.abs(pl.cy - this.cy) < 30 && this.stateT > 70) {
        this.setState(1);
        this.windup = 26;
      }
    } else if (this.state === 1) {
      if (this.stateT >= 26) this.setState(2);
    } else {
      if (!this.edgeAhead(p, this.facing)) {
        const [hx] = this.move(p, this.facing * 2.8, 0);
        if (hx) this.setState(0);
      } else this.setState(0);
      if (this.stateT > 36) this.setState(0);
    }
    this.gravity(p);
  }
}

// 10. Страж-автомат: таран по прямой, оглушается о стену.
export class Guardian extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 14, 13, 6);
    this.brute = true;
    this.anim = 'guardian';
    this.mobLook = 'guardian';
    this.coins = 8;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['wind']![0]!;
    if (this.state === 2) return cyc(f['ram']!, this.animT, 4);
    if (this.state === 3) return f['stun']![0]!;
    return cyc(f['walk']!, this.animT, 9);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    if (this.state === 0) {
      if (this.edgeAhead(p, this.facing) || this.wallAhead(p, this.facing)) this.facing *= -1;
      this.move(p, this.facing * 0.4, 0);
      if (Math.abs(pl.cy - this.cy) < 20 && Math.abs(pl.cx - this.cx) < 200 && Math.sign(pl.cx - this.cx) === this.facing && this.stateT > 50) {
        this.setState(1);
        this.windup = 40;
        sound.sfx('windup', 0.7, 0.6);
      }
    } else if (this.state === 1) {
      if (this.stateT >= 40) this.setState(2);
    } else if (this.state === 2) {
      const [hx] = this.move(p, this.facing * 3.6 * this.ngMul, 0);
      if (this.stateT % 3 === 0) p.parts.spawn(this.cx - this.facing * 8, this.y + this.h, -this.facing, -0.5, 14, '#d8a85a', 1, 0.05);
      if (hx) {
        this.setState(3);
        p.shake(3, 10);
        sound.sfx('slam');
        this.stun = 0;
      } else if (this.edgeAhead(p, this.facing)) this.setState(3);
    } else if (this.state === 3) {
      if (this.stateT > 70) {
        this.facing *= -1;
        this.setState(0);
      }
    }
    this.gravity(p);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.state === 2) drawStreaks(ctx, this.facing > 0 ? x : x + this.w, y, this.h, this.facing, this.t, '#e0a85a');
    super.render(ctx, p, x, y);
  }
  override renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    super.renderEmit(ctx, p, x, y);
    if (this.state === 3) drawDizzy(ctx, x + this.w / 2, y - 4, this.stateT);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y + 3, 26, '#3fe0d0', this.state === 1 ? 0.8 : 0.25);
  }
}

// 11. Огненная чаша: навесом бросает огонь.
export class Turret extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 9, 4);
    this.anim = 'turret';
    this.mobLook = 'turret';
    this.coins = 4;
    this.touchDamage = 1;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    return this.state === 1 ? f['hot']![0]! : f['idle']![0]!;
  }
  override renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    super.renderEmit(ctx, p, x, y);
    drawFlame(ctx, x + this.w / 2, y + this.h - 12, this.state === 1 ? this.tellK() : 0, this.t);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    if (this.state === 0 && this.stateT > 130 && this.distToPlayer(p) < 240) {
      this.setState(1);
      this.windup = 30;
    } else if (this.state === 1 && this.stateT >= 30) {
      const pl = p.player;
      const dx = pl.cx - this.cx;
      for (let i = -1; i <= 1; i++) {
        const t = 50;
        const vx = dx / t + i * 0.5;
        p.ents.push(new Shot(this.cx, this.y, vx, -5 + Math.abs(i) * 0.4, 0.2, '#ff6a2a'));
      }
      sound.sfx('fire');
      this.setState(0);
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y, 50, '#ff6a2a', 0.5, 0.3);
  }
}

// 12. Рой: центр медленно ползёт к герою, мошки кружат.
export class Gnat extends Enemy {
  ang: number;
  constructor(
    p: Play,
    x: number,
    y: number,
    readonly swarm: Swarm,
    i: number,
  ) {
    super(p, 0, 0, 4, 4, 1);
    this.x = x;
    this.y = y;
    this.anim = 'gnat';
    this.mobLook = 'gnat';
    this.flies = true;
    this.coins = 1;
    this.ang = (i / 6) * Math.PI * 2;
  }
  override pose(): MobFrame {
    return cyc(this.lookKit.f['fly']!, this.animT, 2);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    this.ang += 0.06 + (this.swarm.angry ? 0.04 : 0);
    const r = 14 + Math.sin(this.t * 0.07 + this.ang) * 6;
    const tx = this.swarm.cx + Math.cos(this.ang) * r;
    const ty = this.swarm.cy + Math.sin(this.ang * 1.3) * r * 0.7;
    this.x += (tx - this.x) * 0.2;
    this.y += (ty - this.y) * 0.2;
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 10, '#ffcf5a', 0.16);
  }
  /** Мошка — светлячок: своё светящееся брюшко и маленький ровный ореол (в стае их много, ореолы не копятся в белое пятно). */
  override renderEmit(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.dead || this.offscreen(x, y)) return;
    const f = this.frame() as MobFrame;
    if (f.glow) drawFrame(ctx, f.glow, x + this.w / 2, y + this.h, this.facing < 0, this.flashT > 2);
    halo('#ffcf5a', x + this.w / 2, y + this.h / 2, 5, 0.3);
  }
}

export class Swarm extends Enemy {
  angry = false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 8, 8, 1);
    this.hittable = false;
    this.touchDamage = 0;
    this.flies = true;
    this.anim = 'gnat';
    for (let i = 0; i < 6; i++) p.ents.push(new Gnat(p, this.x, this.y, this, i));
  }
  override update(p: Play): void {
    const d = this.distToPlayer(p);
    this.angry = d < 160;
    if (this.angry) {
      this.x += Math.sign(p.player.cx - this.cx) * 0.6;
      this.y += Math.sign(p.player.cy - this.cy) * 0.45;
    } else {
      this.x += (this.homeX - this.x) * 0.01;
      this.y += (this.homeY - this.y) * 0.01;
    }
    if (!p.ents.some((e) => e instanceof Gnat && e.swarm === this && !e.dead)) this.dead = true;
  }
  /** Сердцевина роя невидима и не оглушается: слепнут сами мошки, а она не искрит и не звенит в луче. */
  override onLit(_p: Play): void {}
  /** Вся стая светит одним мягким пятном (а не шестью яркими, которые слипаются в белое). */
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 28, '#ffcf5a', this.angry ? 0.3 : 0.2);
  }
  /** Облачко пыли и мелкой мошкары вокруг стаи (только картинка, без случайных чисел). */
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.offscreen(x, y)) return;
    const cx = x + this.w / 2;
    const cy = y + this.h / 2;
    ctx.globalAlpha = this.angry ? 0.3 : 0.2;
    mobGlow(ctx, '#b8a070', cx, cy, 24);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2a2018';
    const t = p.time;
    for (let k = 0; k < 10; k++) {
      const a = t * (0.05 + (k % 3) * 0.02) * (this.angry ? 1.6 : 1) + k * 2.4;
      const r = 5 + ((k * 37) % 13);
      ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a * 1.3) * r * 0.6), 1, 1);
    }
  }
  override renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.dead || this.offscreen(x, y)) return;
    const cx = x + this.w / 2;
    const cy = y + this.h / 2;
    halo('#ffcf5a', cx, cy, 22, (this.angry ? 0.2 : 0.1) + p.lightLayer.darkness * 0.1);
    ctx.fillStyle = '#ffe08a';
    const t = p.time;
    for (let k = 0; k < 10; k += 2) {
      const a = t * (0.05 + (k % 3) * 0.02) * (this.angry ? 1.6 : 1) + k * 2.4;
      const r = 5 + ((k * 37) % 13);
      if ((t + k * 7) % 40 < 26) ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a * 1.3) * r * 0.6), 1, 1);
    }
  }
}

// 13. Засадник: невидим в темноте, выдают только глаза. Боится яркого света.
export class Lurker extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 16, 9, 4);
    this.light = true;
    this.anim = 'lurker';
    this.mobLook = 'lurker';
    this.hidden = true;
    this.coins = 6;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['crouch']![0]!;
    if (this.state === 2) return this.vx !== 0 ? f['pounce']![0]! : f['crouch']![0]!;
    if (Math.abs(this.x - this.px) > 0.3) return cyc(f['run']!, this.animT, 4);
    return cyc(f['idle']!, this.animT, 24);
  }
  protected override trailing(): boolean {
    return this.state === 2 && this.vx !== 0;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const d = this.distToPlayer(p);
    if (p.lighting && d < p.lightRadius()) {
      // убегает от света
      this.facing = pl.cx > this.cx ? -1 : 1;
      if (!this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing)) this.move(p, this.facing * 1.2, 0);
      this.setState(0);
    } else if (this.state === 0) {
      if (d < 90 && this.stateT > 40) {
        this.facing = pl.cx > this.cx ? 1 : -1;
        this.setState(1);
        this.windup = 24;
        sound.sfx('growl', 1, 0.6);
      }
    } else if (this.state === 1) {
      if (this.stateT >= 24) {
        this.vx = this.facing * 3.4;
        this.vy = -3;
        this.setState(2);
      }
    } else {
      const [hx] = this.move(p, this.vx, 0);
      if (hx || this.stateT > 30) this.vx = 0;
      if (this.stateT > 50) this.setState(0);
    }
    this.gravity(p);
  }
}

function inChasmVolley(x:number,y:number):boolean {
  const {west,east,ceiling,floor}=CHASM_VOLLEY;
  return x>=west*TILE&&x<=east*TILE&&y>=ceiling*TILE&&y<floor*TILE;
}

class ChasmCrystalShot extends Shot {
  override update(p:Play):void {
    super.update(p);
    if(!this.friendly&&!inChasmVolley(this.cx,this.cy))this.dead=true;
  }
}

// 14. Кристальный жук: веер осколков.
export class CrystalBug extends Enemy {
  chasmSentry=false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 13, 7, 3);
    this.light = true;
    this.anim = 'cbug';
    this.mobLook = 'cbug';
    this.coins = 4;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['wind']![0]!;
    return cyc(f['walk']!, this.animT, 7);
  }
  private seesChasmTarget(p:Play):boolean {
    const pl=p.player;
    if(!inChasmVolley(pl.cx,pl.cy))return false;
    const dx=pl.cx-this.cx,dy=pl.cy-this.cy,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=steps;i++)if(p.map.solidRect(this.cx+dx*i/steps,this.cy+dy*i/steps,1,1))return false;
    return true;
  }
  /** Часовой Расщелины — авторская засада с выверенным ритмом: сложность её не ускоряет. */
  override paced(p: Play): boolean {
    return !this.chasmSentry && super.paced(p);
  }
  override shoot(p:Play,speed:number,spread=0,grav=0,color='#ff3d8b'):void {
    if(!this.chasmSentry){super.shoot(p,speed,spread,grav,color);return;}
    const a=Math.atan2(p.player.cy-this.cy,p.player.cx-this.cx)+spread;
    p.ents.push(new ChasmCrystalShot(this.cx,this.cy,Math.cos(a)*speed,Math.sin(a)*speed,grav,color));
    sound.sfx('shoot',1,.6);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    if (this.state === 0) {
      if (this.edgeAhead(p, this.facing) || this.wallAhead(p, this.facing)) this.facing *= -1;
      this.move(p, this.facing * 0.4, 0);
      if (this.distToPlayer(p) < 150 && this.stateT > 110 && (!this.chasmSentry||this.seesChasmTarget(p))) {
        this.setState(1);
        this.windup = 30;
        this.facing = p.player.cx > this.cx ? 1 : -1;
      }
    } else if (this.state === 1 && this.stateT >= 30) {
      if(!this.chasmSentry||this.seesChasmTarget(p))
        for (let i = -1; i <= 1; i++) this.shoot(p, 2.4, i * 0.3, 0, '#7ff0e0');
      this.setState(0);
    }
    this.gravity(p);
  }
  override renderEmit(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    if(!this.chasmSentry||this.seesChasmTarget(p))super.renderEmit(ctx,p,x,y);
  }
  override lights(p: Play): void {
    if(this.chasmSentry&&!this.seesChasmTarget(p))return;
    p.lightLayer.add(this.cx, this.y, 26, '#a88cff', this.windup > 0 ? 0.8 : 0.3);
  }
}

// 15. Огонёк-тень: летит к герою, свет его жжёт.
export class Wisp extends Enemy {
  /** Bound only the two authored Grotto wisps to their parts of the vault. */
  grottoRoost=false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 6, 6, 2);
    this.anim = 'wisp';
    this.mobLook = 'wisp';
    this.homeY=this.cy;
    this.flies = true;
    this.coins = 2;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    return this.hurtPose ? f['hurt']![0]! : cyc(f['fly']!, this.animT, 6);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // дымный хвост против движения
    ctx.fillStyle = '#1e1232';
    for (let i = 3; i >= 1; i--) {
      ctx.globalAlpha = 0.5 - i * 0.12;
      ctx.beginPath();
      ctx.arc(x + this.w / 2 - this.vx * i * 4, y + this.h / 2 - this.vy * i * 4 + 1, 3.2 - i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    super.render(ctx, p, x, y);
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const home=this.homeX+this.w/2,reach=8*TILE;
    const hunts=!this.grottoRoost||Math.abs(pl.cx-home)<reach&&pl.cy<11*TILE;
    const tx=hunts?pl.cx:home,ty=hunts?pl.cy:this.homeY;
    const playerDistance=this.distToPlayer(p)||1;
    const d=Math.hypot(tx-this.cx,ty-this.cy)||1;
    const lit=p.lighting&&playerDistance<p.lightRadius();
    const s=lit && hunts ? -0.12 : (!hunts || d < 200) ? 0.06 : 0;
    this.vx += ((tx - this.cx) / d) * s + Math.sin(this.t * 0.1) * 0.03;
    this.vy += ((ty - this.cy) / d) * s + Math.cos(this.t * 0.13) * 0.03;
    this.vx *= 0.96;
    this.vy *= 0.96;
    this.facing = this.vx > 0 ? 1 : -1;
    const vx=this.grottoRoost?Math.max(home-reach-this.cx,Math.min(home+reach-this.cx,this.vx)):this.vx;
    const vy=this.grottoRoost?Math.max(this.homeY-2*TILE-this.cy,Math.min(11*TILE-this.h/2-this.cy,this.vy)):this.vy;
    this.move(p,vx,vy);
    if (lit && this.t % 30 === 0) this.onHit(p, 1, 0, 'light');
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 20, '#5ef0e0', 0.4);
  }
}

// 16. Снежный волк: бежит и прыгает.
export class Wolf extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 18, 9, 5);
    this.light = true;
    this.anim = 'wolf';
    this.mobLook = 'wolf';
    this.coins = 6;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['crouch']![0]!;
    if (this.state === 2) return f['leap']![0]!;
    if (Math.abs(this.x - this.px) > 0.3) return cyc(f['run']!, this.animT, 4);
    return f['stand']![0]!;
  }
  protected override trailing(): boolean {
    return this.state === 2 && this.vx !== 0;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const ground = this.onGround(p);
    const [left,right,ty]=WATCH_SADDLE_LAYOUT.wolfLane;
    const lane=this.challengeOnly&&isAuthoredWatchSaddle(p.def)?{left,right,ty}:iceWolfLane(p.def,this.homeX+this.w/2,this.homeY+this.h);
    const clampLane=(dx:number)=>!lane?dx:dx<0
      ?Math.max(dx,Math.min(0,lane.left*TILE-this.cx))
      :Math.min(dx,Math.max(0,lane.right*TILE-this.cx));
    // The belt and snow catch are for practice. Each pack member watches its
    // own shelf, and a committed lunge still plays out beneath the beams.
    const bay=!lane||(pl.cx>=lane.left*TILE&&pl.cx<=lane.right*TILE&&
      pl.bottom>(lane.ty-1)*TILE&&pl.bottom<=(lane.ty+1.5)*TILE);
    if (this.state === 0) {
      this.anim = 'wolf';
      const dx = pl.cx - this.cx;
      if (bay && Math.abs(dx) < 220 && Math.abs(pl.cy - this.cy) < 80) {
        this.facing = dx > 0 ? 1 : -1;
        if (!this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing)) this.move(p, clampLane(this.facing * 1.5 * this.ngMul), 0);
        if (Math.abs(dx) < 80 && ground && this.stateT > 40) {
          this.setState(1);
          this.windup = 18;
          sound.sfx('growl', 1.2, 0.6);
        }
      }
    } else if (this.state === 1) {
      if (this.stateT >= 18) {
        this.vx = this.facing * 3.2;
        this.vy = -4.2;
        this.anim = 'wolf_leap';
        this.setState(2);
      }
    } else {
      const stride=clampLane(this.vx);
      const [hx] = this.move(p,stride,0);
      if(lane&&stride===0)this.vx=0;
      if (hx) this.vx = 0;
      if (ground && this.stateT > 6) {
        this.vx = 0;
        this.setState(0);
      }
    }
    this.gravity(p);
  }
}

// 17. Тень-беркут: пикирует по диагонали.
export class Eagle extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 18, 7, 3);
    this.anim = 'eagle';
    this.mobLook = 'eagle';
    this.flies = true;
    this.coins = 4;
    this.homeY = this.y;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return cyc(f['wind']!, this.animT, 6);
    if (this.state === 2) return f['dive']![0]!;
    return cyc(f['fly']!, this.animT, 6);
  }
  protected override trailing(): boolean {
    return this.state === 2;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    // In Expedition the upper lip and the inlet are marked safe retreats.
    // Do not reacquire through that rock; a committed dive still plays out.
    const perched = isAuthoredWindLedge(p.def);
    const [l,r,floor]=EAGLE_NEST_LAYOUT.hunt;
    const localGlacier=isAuthoredGlacier(p.def)&&this.homeX+this.w/2===49.5*TILE&&this.homeY+this.h===7*TILE;
    const saddle=this.challengeOnly&&isAuthoredWatchSaddle(p.def);
    const [saddleLeft,saddleRight]=WATCH_SADDLE_LAYOUT.eagleLane;
    const canHunt = saddle?pl.cx>=saddleLeft*TILE&&pl.cx<=saddleRight*TILE
      : isAuthoredEagleNest(p.def)?pl.cx>l*TILE&&pl.cx<r*TILE&&pl.cy>floor*TILE
      : localGlacier?pl.cx>43*TILE&&pl.cx<56*TILE&&pl.cy>7.5*TILE&&pl.bottom<=11.25*TILE
      : !perched || (pl.cx > 54*TILE && pl.cx < 66*TILE && pl.cy > 37*TILE);
    if (!canHunt && this.state === 1) {
      this.windup = 0;
      this.setState(0);
    }
    if (this.state === 0) {
      this.move(p, this.facing * 1.1, (this.homeY - this.y) * 0.05);
      if (Math.abs(this.x - this.homeX) > 100) this.facing = this.x > this.homeX ? -1 : 1;
      if (canHunt && Math.abs(pl.cx - this.cx) < 120 && pl.cy > this.cy && this.stateT > 80) {
        this.setState(1);
        this.windup = 26;
        sound.sfx('screech', 0.9, 0.6);
      }
    } else if (this.state === 1) {
      if (this.stateT >= 26) {
        const d = this.distToPlayer(p) || 1;
        this.vx = ((pl.cx - this.cx) / d) * 4;
        this.vy = ((pl.cy - this.cy) / d) * 4;
        this.facing = this.vx > 0 ? 1 : -1;
        this.setState(2);
      }
    } else {
      const vx=saddle?(this.vx<0?Math.max(this.vx,Math.min(0,saddleLeft*TILE-this.cx)):Math.min(this.vx,Math.max(0,saddleRight*TILE-this.cx))):this.vx;
      const [hx,hy]=this.move(p,vx,this.vy);
      if(hx||hy||saddle&&vx===0||this.stateT>50){
        this.vy = -2;
        this.vx *= 0.5;
        this.setState(0);
      }
    }
  }
}

// 18. Ледяной голем (мини-босс): удар о землю с волной, бросок льда.
export class Golem extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 20, 26, 26);
    this.brute = true;
    this.anim = 'golem';
    this.mobLook = 'golem';
    this.coins = 30;
    this.touchDamage = 1;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['raise']![0]!;
    if (this.state === 3) return f['throw']![0]!;
    if (this.state === 2) return f['slam']![0]!;
    if (Math.abs(this.x - this.px) > 0.2) return cyc(f['walk']!, this.animT, 10);
    return f['walk']![0]!;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    if (this.state === 0) {
      this.facing = dx > 0 ? 1 : -1;
      if (!this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing) && Math.abs(dx) > 30) this.move(p, this.facing * 0.4, 0);
      if (this.stateT > 70) {
        this.setState(Math.abs(dx) < 70 ? 1 : 3);
        this.windup = 36;
        sound.sfx('windup', 0.5, 0.8);
      }
    } else if (this.state === 1) {
      if (this.stateT >= 36) {
        p.shake(5, 20);
        sound.sfx('slam');
        for (const s of [-1, 1]) {
          p.ents.push(new Shot(this.cx + s * 12, this.y + this.h - 4, s * 2.6, 0, 0, '#9ad8ff'));
          p.ents.push(new Shot(this.cx + s * 12, this.y + this.h - 4, s * 1.6, -3.5, 0.18, '#9ad8ff'));
        }
        this.setState(2);
      }
    } else if (this.state === 2) {
      if (this.stateT > 40) this.setState(0);
    } else if (this.state === 3) {
      if (this.stateT >= 36) {
        for (let i = 0; i < 3; i++) this.shoot(p, 3, (i - 1) * 0.18, 0.04, '#9ad8ff');
        this.setState(2);
      }
    }
    this.gravity(p);
  }
  override die(p: Play): void {
    super.die(p);
    p.save.flags[`golem:${p.def.id}`] = 1;
    p.shake(6, 30);
  }
}

// 19. Теневой воин: блокирует спереди, серия выпадов.
export class Knight extends Enemy {
  combo = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 15, 9);
    this.brute = true;
    this.anim = 'knight';
    this.mobLook = 'knight';
    this.coins = 12;
  }
  override shielded(dir: number, kind: HitKind): boolean {
    return kind === 'melee' && this.state === 0 && dir === -this.facing && this.stateT % 120 < 80;
  }
  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === 1) return f['wind']![0]!;
    if (this.state === 2) return f['slash']![0]!;
    return cyc(this.stateT % 120 < 80 ? f['guard']! : f['walk']!, this.animT, 8);
  }
  override renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    super.renderEmit(ctx, p, x, y);
    if (this.state === 2 && this.stateT < 12) drawSlash(ctx, x + this.w / 2 + this.facing * 4, y + 7, this.facing, this.stateT / 12, '#ff6a3a');
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    if (this.state === 0) {
      this.anim = 'knight';
      this.facing = dx > 0 ? 1 : -1;
      if (Math.abs(dx) > 34 && !this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing)) this.move(p, this.facing * 0.8 * this.ngMul, 0);
      if (Math.abs(dx) < 60 && Math.abs(pl.cy - this.cy) < 30 && this.stateT > 50) {
        this.setState(1);
        this.windup = 22;
        this.combo = 0;
        sound.sfx('windup', 1, 0.6);
      }
    } else if (this.state === 1) {
      if (this.stateT >= (this.combo === 0 ? 22 : 12)) {
        this.setState(2);
        this.anim = 'knight_atk';
        sound.sfx('swing', 0.7);
      }
    } else if (this.state === 2) {
      if (this.stateT < 8 && !this.edgeAhead(p, this.facing)) this.move(p, this.facing * 3, 0);
      // удар клинком
      const bx = this.facing > 0 ? this.x + this.w : this.x - 18;
      if (this.stateT > 2 && this.stateT < 10) {
        const plb = p.player.body;
        if (plb.x < bx + 18 && plb.x + plb.w > bx && plb.y < this.y + 10 && plb.y + plb.h > this.y) p.damage(1, this.cx);
      }
      if (this.stateT > 18) {
        this.combo++;
        if (this.combo < 2) {
          this.setState(1);
          this.windup = 12;
          this.facing = dx > 0 ? 1 : -1;
        } else this.setState(0);
        this.anim = 'knight';
      }
    }
    this.gravity(p);
  }
}

export const ENEMY_TYPES: Record<string, new (p: Play, tx: number, ty: number) => Enemy> = {
  crawler: Crawler,
  drone: Drone,
  spitter: Spitter,
  hopper: Hopper,
  bat: Bat,
  shield: ShieldBearer,
  fish: Fish,
  jelly: Jelly,
  crab: Crab,
  guardian: Guardian,
  turret: Turret,
  swarm: Swarm,
  lurker: Lurker,
  cbug: CrystalBug,
  wisp: Wisp,
  wolf: Wolf,
  eagle: Eagle,
  golem: Golem,
  knight: Knight,
};
