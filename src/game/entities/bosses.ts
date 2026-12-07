/**
 * Стражи — 6 боссов + финальный. У каждого: арена с запертыми дверями, полноэкранное имя,
 * 2–3 фазы, читаемые телеграфы (вспышка + «!» + звук), своя музыка.
 */
import { TILE } from '../../config';
import { unlockAchievement } from '../../ui/achievements';
import { sound } from '../../audio/sound';
import { rgba } from '../../gfx/canvas';
import { PK } from '../../gfx/particles';
import { T } from '../../engine/tilemap';
import type { HitKind } from '../entity';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Enemy } from './enemies';
import { dropCoins, FallingRock } from './items';

/** Снаряд босса: может лететь сквозь воду, бывает крупным. */
export class BossShot extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    public vx: number,
    public vy: number,
    readonly color: string,
    readonly r = 3,
    readonly grav = 0,
    readonly water = false,
    readonly maxLife = 260,
  ) {
    super();
    this.w = this.h = r * 2;
    this.x = x - r;
    this.y = y - r;
    this.touchDamage = 1;
    this.z = 2;
    this.hittable = true;
  }
  override update(p: Play): void {
    this.life++;
    this.vy += this.grav;
    this.x += this.vx;
    this.y += this.vy;
    const inWater = p.map.at(this.cx, this.cy) === T.WATER;
    if (this.life > this.maxLife || p.map.solidRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2) || (inWater && !this.water)) {
      this.dead = true;
      p.parts.burst(this.cx, this.cy, 6, this.color, 1.5, p.rng, 14);
    }
  }
  override onHit(p: Play): boolean {
    if (this.r > 5) return false;
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 6, this.color, 2, p.rng, 14);
    return true;
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 14 + this.r * 3, this.color, 0.6);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const r = this.r;
    ctx.fillStyle = rgba(this.color, 0.35);
    ctx.fillRect(x - 1, y - 1, r * 2 + 2, r * 2 + 2);
    ctx.fillStyle = this.color;
    ctx.fillRect(x, y + 1, r * 2, r * 2 - 2);
    ctx.fillRect(x + 1, y, r * 2 - 2, r * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + r - 1, y + r - 1, 2, 2);
  }
}

/** Волна по земле (перепрыгнуть). */
export class Shockwave extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    readonly dir: number,
    readonly speed: number,
    readonly color: string,
  ) {
    super();
    this.x = x;
    this.y = y - 12;
    this.w = 10;
    this.h = 12;
    this.touchDamage = 1;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.x += this.dir * this.speed;
    if (this.life > 200 || p.map.solidRect(this.x, this.y, this.w, this.h - 2)) this.dead = true;
    if (this.life % 3 === 0) p.parts.spawn(this.cx, this.y + this.h, (p.rng.next() - 0.5) * 1, -p.rng.range(0.5, 2), 18, this.color, 1, 0.1, PK.SQUARE);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const h = 8 + Math.sin(this.life * 0.6) * 3;
    ctx.fillStyle = rgba(this.color, 0.4);
    ctx.fillRect(x - 2, y + this.h - h - 2, this.w + 4, h + 2);
    ctx.fillStyle = this.color;
    ctx.fillRect(x, y + this.h - h, this.w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 2, y + this.h - h, this.w - 4, 2);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 26, this.color, 0.5);
  }
}

export abstract class Boss extends Enemy {
  abstract readonly bossId: string;
  abstract readonly title: string;
  abstract readonly sub: string;
  readonly color: string = '#ff3d8b';
  awake = false;
  introT = 0;
  dyingT = 0;
  phase = 1;
  phaseFlash = 0;
  /** Доля здоровья для фаз 2 и 3. */
  phases = [0.6, 0.3];

  constructor(p: Play, tx: number, ty: number, w: number, h: number, hp: number) {
    super(p, tx, ty, w, h, hp);
    this.coins = 0;
    this.z = 0;
  }

  /** Герой вошёл достаточно глубоко в арену. */
  shouldWake(p: Play): boolean {
    const x = p.player.cx;
    return x > 56 && x < p.map.pw - 56 && p.player.onGround;
  }

  hitsAtWake = 0;
  wake(p: Play): void {
    this.awake = true;
    this.hitsAtWake = p.hitsTaken;
    this.introT = 150;
    p.bossActive = this;
    p.lockedDoors = true;
    p.bossIntro = { title: this.title, sub: this.sub, t: 0, color: this.color };
    sound.music(p.def.music ?? 'boss1');
    sound.sfx('screech', 0.7);
    p.shake(4, 30);
  }

  override update(p: Play): void {
    this.animT++;
    this.stateT++;
    if (this.flashT > 0) this.flashT--;
    if (this.windup > 0) this.windup--;
    if (this.phaseFlash > 0) this.phaseFlash--;
    if (!this.awake) {
      if (this.shouldWake(p)) this.wake(p);
      this.idle(p);
      return;
    }
    if (this.introT > 0) {
      this.introT--;
      this.idle(p);
      return;
    }
    if (this.dyingT > 0) {
      this.dyingT++;
      if (this.dyingT % 6 === 0) {
        p.parts.burst(this.x + p.rng.range(0, this.w), this.y + p.rng.range(0, this.h), 10, this.color, 2.5, p.rng, 30, 0, 1, PK.GLOW);
        sound.sfx('hit', 0.6 + p.rng.next() * 0.3);
        p.shake(3, 6);
      }
      if (this.dyingT > 110) this.finish(p);
      return;
    }
    const f = this.hp / this.maxHp;
    const want = f < this.phases[1]! ? 3 : f < this.phases[0]! ? 2 : 1;
    if (want > this.phase) {
      this.phase = want;
      this.phaseFlash = 40;
      this.windup = 0;
      this.setState(0);
      p.flash = 8;
      p.flashColor = this.color;
      p.shake(6, 30);
      sound.sfx('screech', 0.9);
      this.onPhase(p);
    }
    this.fight(p);
  }

  idle(_p: Play): void {}
  onPhase(_p: Play): void {}
  abstract fight(p: Play): void;

  override onHit(p: Play, dmg: number, dir: number, kind: HitKind): boolean {
    if (!this.awake || this.introT > 0 || this.dyingT > 0) return false;
    if (this.shielded(dir, kind, p)) {
      this.flashT = 2;
      p.player.recoil = -dir * 2.5;
      p.parts.burst(this.cx - dir * 8, this.cy, 6, '#ffffff', 2, p.rng, 10);
      sound.sfx('clink');
      return true;
    }
    this.hp -= dmg;
    this.flashT = 5;
    sound.sfx('hit', 0.8 + p.rng.range(-0.1, 0.1));
    p.parts.burst(this.cx, this.cy, 5, this.color, 2, p.rng, 16, 0, 1, PK.GLOW);
    if (this.hp <= 0) this.die(p);
    return true;
  }

  override die(p: Play): void {
    if (this.dyingT > 0) return;
    this.dyingT = 1;
    this.hp = 0;
    this.touchDamage = 0;
    p.hitstop = 14;
    p.flash = 12;
    p.flashColor = '#ffffff';
    sound.sfx('kill', 0.5);
    sound.music(null);
    // снаряды исчезают
    for (const e of p.ents) if (e instanceof BossShot || e instanceof Shockwave) e.dead = true;
  }

  finish(p: Play): void {
    this.dead = true;
    if (p.hitsTaken === this.hitsAtWake) unlockAchievement('flawless');
    p.save.flags['boss:' + this.bossId] = 1;
    if (!p.save.bosses.includes(this.bossId)) p.save.bosses.push(this.bossId);
    p.bossActive = null;
    p.lockedDoors = false;
    p.parts.burst(this.cx, this.cy, 40, this.color, 3.5, p.rng, 50, 0, 2, PK.GLOW);
    p.parts.burst(this.cx, this.cy, 30, '#ffffff', 2.5, p.rng, 40, 0.02, 1, PK.GLOW);
    p.shake(8, 40);
    dropCoins(p, this.cx, this.cy, 40);
    p.heal(99);
    p.light = p.save.lightMax;
    sound.sfx('upgrade');
    sound.music(p.zone.music);
    p.toastMsg(`${this.title} — повержен. Печать снята.`, '#ffd46b');
    p.autosave();
    this.onDefeated(p);
    if (p.rush) p.rushNext();
  }

  onDefeated(_p: Play): void {}

  /** Телеграф атаки. */
  tell(frames: number, pitch = 1): void {
    this.windup = frames;
    sound.sfx('windup', pitch, 0.8);
  }

  shotAt(p: Play, x: number, y: number, speed: number, spread = 0, r = 3, grav = 0, water = false): void {
    const a = Math.atan2(p.player.cy - y, p.player.cx - x) + spread;
    p.ents.push(new BossShot(x, y, Math.cos(a) * speed, Math.sin(a) * speed, this.color, r, grav, water));
  }

  /** Белая вспышка при ударе/телеграфе. */
  get white(): boolean {
    return this.flashT > 0 || (this.windup > 0 && this.windup % 8 < 3) || (this.phaseFlash > 0 && this.phaseFlash % 6 < 3);
  }

  /** Метка «!» над головой во время телеграфа. */
  bang(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    if (this.windup > 0 && this.windup % 10 < 6) {
      ctx.fillStyle = this.color;
      ctx.fillRect(x - 1, y - 10, 3, 6);
      ctx.fillRect(x - 1, y - 2, 3, 2);
    }
  }

  override render(_ctx: CanvasRenderingContext2D, _p: Play, _x: number, _y: number): void {}
}

/** Прямоугольник-пиксель с учётом вспышки. */
function px(ctx: CanvasRenderingContext2D, white: boolean, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = white ? '#ffffff' : color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// ─────────────────────────────────────────────────────────────
// 1. Аждаҳо из вывесок — неоновый змей из букв. Бить в голову.
export class Serpent extends Boss {
  readonly bossId = 'serpent';
  readonly title = 'Аждаҳо из вывесок';
  readonly sub = 'Неон, который научился кусаться';
  override readonly color = '#ff3d8b';
  segs: { x: number; y: number }[] = [];
  trail: { x: number; y: number }[] = [];
  tx = 0;
  ty = 0;
  vx2 = 0;
  vy2 = 0;
  letters = 'ЧАЙХОНАДОРУХОНА';
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty - 5, 16, 16, 16);
    this.flies = true;
    this.homeX = this.x;
    this.homeY = this.y;
    for (let i = 0; i < 400; i++) this.trail.push({ x: this.x, y: this.y });
    for (let i = 0; i < 12; i++) this.segs.push({ x: this.x, y: this.y });
  }
  override idle(): void {
    this.y = this.homeY + Math.sin(this.animT * 0.05) * 6;
    this.pushTrail();
  }
  pushTrail(): void {
    this.trail.unshift({ x: this.cx, y: this.cy });
    if (this.trail.length > 400) this.trail.pop();
    const gap = this.phase === 3 ? 8 : 10;
    for (let i = 0; i < this.segs.length; i++) {
      const t = this.trail[Math.min(this.trail.length - 1, (i + 1) * gap)]!;
      this.segs[i]!.x = t.x;
      this.segs[i]!.y = t.y;
    }
  }
  override fight(p: Play): void {
    const pl = p.player;
    const sp = this.phase === 1 ? 1.6 : this.phase === 2 ? 2.0 : 2.4;
    switch (this.state) {
      case 0: {
        // кружит по арене восьмёркой
        const cx = p.map.pw / 2;
        const t = this.stateT * 0.018 * sp;
        this.tx = cx + Math.sin(t) * (p.map.pw / 2 - 70);
        this.ty = 105 + Math.sin(t * 2) * 50;
        this.steer(this.tx, this.ty, sp * 1.4);
        if (this.stateT > 150 - this.phase * 20) {
          this.setState(1);
          this.tell(40, 1.2);
        }
        break;
      }
      case 1:
        // замирает, целится
        this.vx2 *= 0.85;
        this.vy2 *= 0.85;
        this.x += this.vx2;
        this.y += this.vy2;
        if (this.stateT >= 40) {
          const d = Math.hypot(pl.cx - this.cx, pl.cy - this.cy) || 1;
          this.vx2 = ((pl.cx - this.cx) / d) * (4 + this.phase * 0.5);
          this.vy2 = ((pl.cy - this.cy) / d) * (4 + this.phase * 0.5);
          sound.sfx('dash', 0.7);
          this.setState(2);
        }
        break;
      case 2: {
        this.x += this.vx2;
        this.y += this.vy2;
        const hit = p.map.solidRect(this.x, this.y, this.w, this.h);
        if (hit || this.stateT > 70) {
          if (hit) {
            p.shake(4, 12);
            sound.sfx('slam', 1.2);
            this.x -= this.vx2 * 2;
            this.y -= this.vy2 * 2;
          }
          // искры из букв
          if (this.phase >= 2) for (let i = 0; i < 6; i++) p.ents.push(new BossShot(this.cx, this.cy, Math.cos((i / 6) * Math.PI * 2) * 2.2, Math.sin((i / 6) * Math.PI * 2) * 2.2, this.color, 3));
          // врезался — оглушён: окно для ударов
          if (hit) this.setState(4);
          else this.setState(this.phase === 3 ? 3 : 0);
        }
        break;
      }
      case 3:
        // фаза 3: сегменты срываются и падают
        this.steer(p.map.pw / 2, 60, 2);
        if (this.stateT % 14 === 0 && this.stateT < 90) {
          const s = this.segs[(this.stateT / 14) % this.segs.length]!;
          p.ents.push(new BossShot(s.x, s.y, 0, 0.5, '#3fe0d0', 4, 0.12));
          sound.sfx('neon_off', 1);
        }
        if (this.stateT > 110) this.setState(0);
        break;
      case 4:
        // оглушён после тарана: искрит, мигает
        this.vx2 = 0;
        this.vy2 = 0;
        if (this.stateT % 8 === 0) p.parts.spawn(this.cx + p.rng.range(-8, 8), this.cy - 6, p.rng.range(-0.6, 0.6), -1, 25, '#ffd23f', 1, 0.05);
        if (this.stateT > 70 - this.phase * 10) this.setState(this.phase === 3 ? 3 : 0);
        break;
    }
    this.pushTrail();
    // хвост ранит при касании
    for (const s of this.segs) {
      if (Math.abs(s.x - pl.cx) < 9 && Math.abs(s.y - pl.cy) < 12) p.damage(1, s.x);
    }
  }
  steer(tx: number, ty: number, sp: number): void {
    const dx = tx - this.cx;
    const dy = ty - this.cy;
    const d = Math.hypot(dx, dy) || 1;
    this.vx2 += ((dx / d) * sp - this.vx2) * 0.06;
    this.vy2 += ((dy / d) * sp - this.vy2) * 0.06;
    this.x += this.vx2;
    this.y += this.vy2;
    this.facing = this.vx2 > 0 ? 1 : -1;
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 60, this.color, 0.8, 0.1);
    for (let i = 0; i < this.segs.length; i += 3) p.lightLayer.add(this.segs[i]!.x, this.segs[i]!.y, 34, i % 2 ? '#3fe0d0' : this.color, 0.5);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const ox = x - this.x;
    const oy = y - this.y;
    // сегменты-буквы от хвоста к голове
    for (let i = this.segs.length - 1; i >= 0; i--) {
      const s = this.segs[i]!;
      const sx = s.x + ox;
      const sy = s.y + oy;
      const on = (Math.floor(this.animT / 6) + i) % 9 !== 0;
      const c = i % 2 ? '#3fe0d0' : '#ff3d8b';
      const sz = 12 - Math.floor(i / 3);
      ctx.fillStyle = '#120a20';
      ctx.fillRect(Math.round(sx - sz / 2 - 1), Math.round(sy - sz / 2 - 1), sz + 2, sz + 2);
      px(ctx, this.white, on ? c : rgba(c, 0.35), sx - sz / 2, sy - sz / 2, sz, 1);
      px(ctx, this.white, on ? c : rgba(c, 0.35), sx - sz / 2, sy + sz / 2 - 1, sz, 1);
      px(ctx, this.white, on ? c : rgba(c, 0.35), sx - sz / 2, sy - sz / 2, 1, sz);
      px(ctx, this.white, on ? c : rgba(c, 0.35), sx + sz / 2 - 1, sy - sz / 2, 1, sz);
      if (on && sz >= 9) {
        ctx.fillStyle = this.white ? '#fff' : c;
        const L = this.letters[i % this.letters.length]!;
        void L;
        ctx.fillRect(Math.round(sx - 1), Math.round(sy - 3), 2, 6);
        ctx.fillRect(Math.round(sx - 3), Math.round(sy - 1), 6, 2);
      }
    }
    // голова
    const hx = x + 8;
    const hy = y + 8;
    const f = this.vx2 >= 0 ? 1 : -1;
    px(ctx, false, '#120a20', hx - 11, hy - 9, 22, 18);
    px(ctx, this.white, '#ff3d8b', hx - 10, hy - 8, 20, 16);
    px(ctx, this.white, '#2a0f30', hx - 8, hy - 6, 16, 12);
    px(ctx, this.white, '#ffd23f', hx + f * 3 - 2, hy - 4, 4, 3);
    px(ctx, this.white, '#ffffff', hx + f * 3 - 1, hy - 4, 2, 2);
    // пасть с зубами
    const open = this.state === 2 || this.windup > 0 ? 4 : 1;
    px(ctx, this.white, '#ff3d8b', hx - 8, hy + 2, 16, 1);
    for (let i = -7; i < 8; i += 3) px(ctx, this.white, '#f4ecd8', hx + i, hy + 2 + 1, 1, open);
    // рога-антенны
    px(ctx, this.white, '#3fe0d0', hx - 7, hy - 14, 2, 6);
    px(ctx, this.white, '#3fe0d0', hx + 5, hy - 14, 2, 6);
    px(ctx, this.white, '#ffffff', hx - 7, hy - 15, 2, 1);
    px(ctx, this.white, '#ffffff', hx + 5, hy - 15, 2, 1);
    this.bang(ctx, hx, hy - 16);
    void p;
  }
}

// ─────────────────────────────────────────────────────────────
// 2. Дев моста — рогатый великан: удар-волна, валуны, рывок.
export class Dev extends Boss {
  readonly bossId = 'dev';
  readonly title = 'Дев моста';
  readonly sub = 'Берёт плату камнями';
  override readonly color = '#ff8a3d';
  vy2 = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 30, 40, 46);
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    this.gravity(p);
    switch (this.state) {
      case 0: {
        this.facing = dx > 0 ? 1 : -1;
        const sp = 0.5 + this.phase * 0.15;
        if (Math.abs(dx) > 50) this.move(p, this.facing * sp, 0);
        if (this.stateT > 70 - this.phase * 10) {
          const r = p.rng.next();
          if (Math.abs(dx) < 90 && r < 0.5) {
            this.setState(1);
            this.tell(36, 0.6);
          } else if (r < 0.75 || this.phase === 1) {
            this.setState(2);
            this.tell(30, 0.8);
          } else {
            this.setState(3);
            this.tell(34, 0.7);
          }
        }
        break;
      }
      case 1:
        // прыжок и удар о мост — волны в обе стороны
        if (this.stateT === 36) {
          this.vy = -6;
          sound.sfx('jump', 0.5);
        }
        if (this.stateT > 40 && this.onGround(p)) {
          p.shake(7, 24);
          sound.sfx('slam', 0.7);
          for (const s of [-1, 1]) p.ents.push(new Shockwave(this.cx + s * 16 - 5, this.y + this.h, s, 2.4 + this.phase * 0.3, this.color));
          if (this.phase === 3) p.ents.push(new FallingRock(pl.cx - 8, 0));
          this.setState(4);
        }
        break;
      case 2:
        // бросает валуны навесом
        if (this.stateT >= 30 && this.stateT < 30 + this.phase * 12 && (this.stateT - 30) % 12 === 0) {
          const t = 50;
          const vx = (pl.cx - this.cx) / t;
          p.ents.push(new BossShot(this.cx, this.y + 4, vx + p.rng.range(-0.3, 0.3), -5.2, '#c08a5a', 6, 0.2));
          sound.sfx('swing', 0.6);
        }
        if (this.stateT > 30 + this.phase * 12 + 10) this.setState(4);
        break;
      case 3:
        // рывок через арену
        if (this.stateT >= 34) {
          const [hx] = this.move(p, this.facing * 4.2, 0);
          if (this.stateT % 4 === 0) p.parts.spawn(this.cx - this.facing * 12, this.y + this.h, 0, -1, 16, '#c08a5a', 2, 0.05, PK.SQUARE);
          if (hx || this.stateT > 100) {
            if (hx) {
              p.shake(5, 16);
              sound.sfx('slam', 0.9);
              this.stun = 30;
            }
            this.setState(4);
          }
        }
        break;
      case 4:
        if (this.stateT > 40) this.setState(0);
        break;
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const w = this.white;
    const f = this.facing;
    const bob = this.state === 0 ? Math.round(Math.sin(this.animT * 0.15)) : 0;
    const cx = x + this.w / 2;
    // ноги
    const step = this.state === 0 ? Math.round(Math.sin(this.animT * 0.15) * 3) : 0;
    px(ctx, w, '#3a2418', cx - 11 + step, y + 30, 8, 10);
    px(ctx, w, '#3a2418', cx + 3 - step, y + 30, 8, 10);
    // туловище
    px(ctx, false, '#140a10', cx - 16, y + 8 + bob, 32, 25);
    px(ctx, w, '#6a3a2a', cx - 15, y + 9 + bob, 30, 23);
    px(ctx, w, '#8a5038', cx - 13, y + 11 + bob, 12, 10);
    // пояс
    px(ctx, w, '#c8a040', cx - 15, y + 26 + bob, 30, 3);
    // голова
    px(ctx, false, '#140a10', cx - 9 + f * 2, y + bob - 1, 18, 14);
    px(ctx, w, '#7a4430', cx - 8 + f * 2, y + bob, 16, 12);
    // рога
    px(ctx, w, '#e8dcc0', cx - 12 + f * 2, y - 6 + bob, 3, 8);
    px(ctx, w, '#e8dcc0', cx + 9 + f * 2, y - 6 + bob, 3, 8);
    px(ctx, w, '#e8dcc0', cx - 14 + f * 2, y - 8 + bob, 3, 3);
    px(ctx, w, '#e8dcc0', cx + 11 + f * 2, y - 8 + bob, 3, 3);
    // глаза
    const eye = this.windup > 0 ? '#ffffff' : '#ffb03d';
    px(ctx, w, eye, cx - 4 + f * 4, y + 4 + bob, 3, 2);
    px(ctx, w, eye, cx + 2 + f * 4, y + 4 + bob, 3, 2);
    // клыки
    px(ctx, w, '#f4ecd8', cx - 3 + f * 3, y + 9 + bob, 1, 3);
    px(ctx, w, '#f4ecd8', cx + 3 + f * 3, y + 9 + bob, 1, 3);
    // руки: в замахе подняты
    const up = this.windup > 0 || this.state === 1 ? -10 : 0;
    px(ctx, w, '#6a3a2a', cx - 22, y + 12 + bob + up, 7, 16);
    px(ctx, w, '#6a3a2a', cx + 15, y + 12 + bob + up, 7, 16);
    px(ctx, w, '#3a2418', cx - 23, y + 26 + bob + up, 9, 6);
    px(ctx, w, '#3a2418', cx + 14, y + 26 + bob + up, 9, 6);
    this.bang(ctx, cx, y - 8);
  }
}

// ─────────────────────────────────────────────────────────────
// 3. Наҳанг — озёрное чудище: таран, пузыри, рыбья свита.
export class Nahang extends Boss {
  readonly bossId = 'nahang';
  readonly title = 'Наҳанг';
  readonly sub = 'Хозяин холодной глубины';
  override readonly color = '#5ef0e0';
  vx2 = 0;
  vy2 = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty - 3, 40, 18, 24);
    this.flies = true;
  }
  override shouldWake(p: Play): boolean {
    // в воде нет «земли» — будим, как только герой отплыл от входа
    return p.player.cx > 100;
  }
  override idle(): void {
    this.y = this.homeY + Math.sin(this.animT * 0.03) * 4;
  }
  override fight(p: Play): void {
    const pl = p.player;
    const sp = 1 + this.phase * 0.25;
    switch (this.state) {
      case 0: {
        // кружит рядом, чуть ниже героя — достаётся и обычным ударом, и ударом вниз
        const tx = pl.cx + Math.sin(this.stateT * 0.03) * 80 - this.w / 2;
        const ty = Math.max(90, Math.min(p.map.ph - 60, pl.cy + 4 - this.h / 2));
        this.vx2 += (Math.sign(tx - this.x) * sp - this.vx2) * 0.04;
        this.vy2 += ((ty - this.y) * 0.05 - this.vy2) * 0.12;
        this.move(p, this.vx2, this.vy2);
        this.facing = this.vx2 > 0 ? 1 : -1;
        if (this.stateT > 110 - this.phase * 15) {
          this.setState(p.rng.chance(0.55) ? 1 : 2);
          this.tell((this.state as number) === 1 ? 40 : 30, 0.5);
        }
        break;
      }
      case 1:
        // таран
        this.facing = pl.cx > this.cx ? 1 : -1;
        if (this.stateT >= 40) {
          const [hx] = this.move(p, this.facing * (4.5 + this.phase * 0.5), (pl.cy - this.cy) * 0.03);
          if (this.stateT % 3 === 0) p.parts.spawn(this.cx - this.facing * 20, this.cy, 0, -0.5, 30, '#bff8ff', 1, -0.03, PK.SQUARE);
          if (hx || this.stateT > 110) {
            if (hx) p.shake(5, 14);
            this.setState(3);
          }
        }
        break;
      case 2:
        // пузыри-снаряды веером
        if (this.stateT === 30) {
          const n = 3 + this.phase * 2;
          for (let i = 0; i < n; i++) {
            const a = Math.atan2(pl.cy - this.cy, pl.cx - this.cx) + (i - (n - 1) / 2) * 0.22;
            p.ents.push(new BossShot(this.cx + this.facing * 18, this.cy, Math.cos(a) * 1.8, Math.sin(a) * 1.8, '#bff8ff', 4, -0.004, true));
          }
          sound.sfx('splash', 0.7);
        }
        if (this.stateT > 50) this.setState(3);
        break;
      case 3:
        this.vx2 *= 0.9;
        this.move(p, this.vx2, 0);
        if (this.stateT > 45) this.setState(0);
        break;
    }
  }
  override onPhase(p: Play): void {
    // свита рыб
    for (let i = 0; i < this.phase - 1; i++) {
      const C = new BossShot(this.cx, this.cy, (i ? 1 : -1) * 1.5, -1, '#5ef0e0', 3, 0, true, 200);
      p.ents.push(C);
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const w = this.white;
    const f = this.facing;
    const cx = x + this.w / 2;
    const cy = y + this.h / 2;
    const tail = Math.round(Math.sin(this.animT * 0.2) * 3);
    // хвост
    px(ctx, w, '#1f6a7a', cx - f * 26 - 4, cy - 6 + tail, 8, 4);
    px(ctx, w, '#1f6a7a', cx - f * 26 - 4, cy + 2 - tail, 8, 4);
    px(ctx, w, '#1f6a7a', cx - f * 22 - 3, cy - 3, 6, 6);
    // тело
    px(ctx, false, '#061a20', cx - 21, cy - 10, 42, 20);
    px(ctx, w, '#2a8a9a', cx - 20, cy - 9, 40, 18);
    px(ctx, w, '#9adfe0', cx - 18, cy + 3, 36, 5);
    // гребень
    for (let i = -14; i < 14; i += 5) px(ctx, w, '#1f6a7a', cx + i, cy - 13, 3, 4);
    // пасть
    const open = this.windup > 0 || this.state === 1 ? 5 : 2;
    px(ctx, w, '#061a20', cx + f * 12 - 6, cy + 1, 12, open);
    for (let i = 0; i < 4; i++) px(ctx, w, '#f4ecd8', cx + f * 12 - 5 + i * 3, cy + 1, 1, 2);
    // глаз
    px(ctx, w, '#ffd23f', cx + f * 10 - 2, cy - 6, 4, 4);
    px(ctx, w, '#000000', cx + f * 10 - 1 + f, cy - 5, 2, 2);
    // плавник
    px(ctx, w, '#1f6a7a', cx - 4, cy + 6, 8, 6 + tail);
    this.bang(ctx, cx, y - 6);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx + this.facing * 12, this.cy - 4, 30, '#ffd23f', 0.4);
  }
}

// ─────────────────────────────────────────────────────────────
// 4. Бронзовый страж — уязвим, только когда сердце освещено чирогом.
export class Bronze extends Boss {
  readonly bossId = 'bronze';
  readonly title = 'Бронзовый страж';
  readonly sub = 'Его сердце видно только в свете';
  override readonly color = '#ffb03d';
  litT = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 28, 48, 46);
  }
  override onLit(_p: Play): void {
    this.litT = 90;
  }
  override shielded(_dir: number, kind: HitKind): boolean {
    return this.litT <= 0 && kind !== 'light';
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    if (this.litT > 0) this.litT--;
    this.gravity(p);
    switch (this.state) {
      case 0:
        this.facing = dx > 0 ? 1 : -1;
        if (Math.abs(dx) > 40) this.move(p, this.facing * (0.35 + this.phase * 0.1), 0);
        if (this.stateT > 80 - this.phase * 12) {
          const r = p.rng.next();
          this.setState(Math.abs(dx) < 70 && r < 0.6 ? 1 : r < 0.8 ? 2 : 3);
          this.tell((this.state as number) === 1 ? 38 : 30, 0.6);
        }
        break;
      case 1: {
        // взмах мечом: низкий или высокий
        if (this.stateT === 38) {
          sound.sfx('swing', 0.5);
          p.shake(3, 10);
        }
        if (this.stateT >= 38 && this.stateT < 48) {
          const bx = this.facing > 0 ? this.x + this.w : this.x - 44;
          const by = this.y + 20;
          if (pl.x < bx + 44 && pl.x + pl.body.w > bx && pl.y < by + 16 && pl.y + pl.body.h > by) p.damage(1, this.cx);
        }
        if (this.stateT > 70) this.setState(0);
        break;
      }
      case 2:
        // огненные болты из глаз
        if (this.stateT >= 30 && (this.stateT - 30) % 10 === 0 && this.stateT < 30 + this.phase * 10) this.shotAt(p, this.cx + this.facing * 6, this.y + 8, 2.6, 0, 3);
        if (this.stateT > 70) this.setState(0);
        break;
      case 3:
        // удар щитом о землю — волны
        if (this.stateT === 30) {
          p.shake(6, 20);
          sound.sfx('slam', 0.6);
          for (const s of [-1, 1]) p.ents.push(new Shockwave(this.cx + s * 14 - 5, this.y + this.h, s, 2.2 + this.phase * 0.3, this.color));
        }
        if (this.stateT > 60) this.setState(0);
        break;
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y + 22, this.litT > 0 ? 50 : 18, this.litT > 0 ? '#ffd23f' : '#ff6a2a', this.litT > 0 ? 0.9 : 0.3, 0.2);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const w = this.white;
    const f = this.facing;
    const cx = x + this.w / 2;
    const b1 = '#7a5428';
    const b2 = '#b07a38';
    const b3 = '#e0b060';
    // постамент-ноги
    px(ctx, w, b1, cx - 12, y + 38, 9, 10);
    px(ctx, w, b1, cx + 3, y + 38, 9, 10);
    // корпус
    px(ctx, false, '#1a0e06', cx - 15, y + 11, 30, 29);
    px(ctx, w, b2, cx - 14, y + 12, 28, 27);
    px(ctx, w, b3, cx - 12, y + 13, 3, 24);
    // согдийский узор
    for (let i = 0; i < 4; i++) px(ctx, w, b1, cx - 10 + i * 6, y + 34, 3, 3);
    // сердце-ядро
    const lit = this.litT > 0;
    px(ctx, false, '#1a0e06', cx - 5, y + 18, 10, 10);
    px(ctx, w, lit ? '#ffef9a' : '#5a2a10', cx - 4, y + 19, 8, 8);
    if (lit) px(ctx, w, '#ffffff', cx - 2, y + 21, 4, 4);
    // голова-шлем
    px(ctx, false, '#1a0e06', cx - 9, y - 1, 18, 14);
    px(ctx, w, b2, cx - 8, y, 16, 12);
    px(ctx, w, b3, cx - 8, y, 16, 2);
    px(ctx, w, '#ff6a2a', cx - 5 + f * 2, y + 5, 3, 2);
    px(ctx, w, '#ff6a2a', cx + 2 + f * 2, y + 5, 3, 2);
    px(ctx, w, b3, cx - 1, y - 5, 2, 5);
    // меч
    const sw = this.state === 1 && this.stateT >= 38 && this.stateT < 50;
    const raised = this.state === 1 && this.windup > 0;
    if (sw) {
      px(ctx, w, '#e8e8f0', f > 0 ? cx + 14 : cx - 58, y + 24, 44, 3);
      px(ctx, w, '#ffffff', f > 0 ? cx + 14 : cx - 58, y + 24, 44, 1);
    } else {
      px(ctx, w, '#c8c8d8', cx + f * 16 - 1, raised ? y - 18 : y + 14, 3, 30);
      px(ctx, w, b3, cx + f * 16 - 3, raised ? y + 10 : y + 12, 7, 2);
    }
    // щит
    px(ctx, w, b1, cx - f * 17 - 5, y + 16, 10, 18);
    px(ctx, w, b3, cx - f * 17 - 2, y + 22, 4, 4);
    this.bang(ctx, cx, y - 10);
    if (!lit && this.animT % 120 < 60) {
      ctx.fillStyle = rgba('#ffd23f', 0.5);
      ctx.fillRect(cx - 1, y + 21, 2, 2);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 5. Сердце тьмы — видно только в свете; телепорт, щупальца из пола.
export class DarkHeart extends Boss {
  readonly bossId = 'dark';
  readonly title = 'Сердце тьмы';
  readonly sub = 'То, что живёт там, где нет света';
  override readonly color = '#a88cff';
  tentacles: { x: number; t: number }[] = [];
  alpha = 1;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty - 4, 26, 26, 36);
    this.flies = true;
    this.hidden = true;
  }
  override idle(): void {
    this.y = this.homeY + Math.sin(this.animT * 0.04) * 5;
  }
  override fight(p: Play): void {
    const pl = p.player;
    // щупальца
    for (const t of this.tentacles) {
      t.t++;
      if (t.t > 40 && t.t < 70 && Math.abs(pl.cx - t.x) < 10 && pl.y + pl.body.h > p.map.ph - 32 - 44) p.damage(1, t.x);
    }
    this.tentacles = this.tentacles.filter((t) => t.t < 80);
    switch (this.state) {
      case 0: {
        const tx = pl.cx + Math.cos(this.stateT * 0.02) * 90;
        const ty = 128 + Math.sin(this.stateT * 0.03) * 22;
        this.x += (tx - this.cx) * 0.02;
        this.y += (ty - this.cy) * 0.02;
        if (this.stateT > 100 - this.phase * 15) {
          const r = p.rng.next();
          this.setState(r < 0.4 ? 1 : r < 0.75 ? 2 : 3);
          this.tell(34, 0.4);
        }
        break;
      }
      case 1:
        // щупальца из пола под героем
        if (this.stateT === 30) {
          for (let i = 0; i < this.phase; i++) this.tentacles.push({ x: pl.cx + (i - (this.phase - 1) / 2) * 36, t: 0 });
          sound.sfx('growl', 0.5);
        }
        if (this.stateT > 60) this.setState(0);
        break;
      case 2:
        // кольцо сфер
        if (this.stateT === 34) {
          const n = 8 + this.phase * 2;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            p.ents.push(new BossShot(this.cx, this.cy, Math.cos(a) * 1.6, Math.sin(a) * 1.6, this.color, 3));
          }
          sound.sfx('zap', 0.6);
        }
        if (this.stateT > 60) this.setState(0);
        break;
      case 3:
        // телепорт в тьму и бросок
        this.alpha = Math.max(0, 1 - this.stateT / 20);
        if (this.stateT === 24) {
          this.x = pl.cx + (p.rng.chance(0.5) ? -1 : 1) * 110 - this.w / 2;
          this.x = Math.max(20, Math.min(p.map.pw - 40, this.x));
          this.y = pl.cy - 60;
        }
        if (this.stateT > 24) this.alpha = Math.min(1, (this.stateT - 24) / 10);
        if (this.stateT === 40) for (let i = -1; i <= 1; i++) this.shotAt(p, this.cx, this.cy, 2.8, i * 0.2, 3);
        if (this.stateT > 60) {
          this.alpha = 1;
          this.setState(0);
        }
        break;
    }
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    // щупальца с телеграфом-глазами
    const floor = p.map.ph - 32 - (y - this.y) * 0;
    for (const t of this.tentacles) {
      const tx = t.x + (x - this.x);
      const fy = floor + (y - this.y);
      if (t.t < 40) {
        if (t.t % 8 < 5) {
          ctx.fillStyle = '#ff3d8b';
          ctx.fillRect(Math.round(tx - 4), Math.round(fy - 3), 2, 2);
          ctx.fillRect(Math.round(tx + 2), Math.round(fy - 3), 2, 2);
        }
      } else {
        const h = Math.min(44, (t.t - 40) * 6) * (t.t > 66 ? (80 - t.t) / 14 : 1);
        ctx.fillStyle = '#1a0a2a';
        ctx.fillRect(Math.round(tx - 5), Math.round(fy - h), 10, h);
        ctx.fillStyle = '#a88cff';
        ctx.fillRect(Math.round(tx - 3), Math.round(fy - h), 6, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(tx - 1), Math.round(fy - h), 2, 2);
      }
    }
    const lit = this.isLit(p) || this.windup > 0;
    if (!lit) {
      this.renderEyes(ctx, x + 6, y + 6);
      return;
    }
    ctx.globalAlpha = this.alpha;
    const w = this.white;
    const cx = x + this.w / 2;
    const cy = y + this.h / 2;
    const pulse = Math.round(Math.sin(this.animT * 0.15) * 2);
    px(ctx, false, '#05020a', cx - 15 - pulse, cy - 15 - pulse, 30 + pulse * 2, 30 + pulse * 2);
    px(ctx, w, '#2a1048', cx - 13 - pulse, cy - 13 - pulse, 26 + pulse * 2, 26 + pulse * 2);
    px(ctx, w, '#4a2080', cx - 9, cy - 9, 18, 18);
    // глаз
    const dx = Math.sign(p.player.cx - this.cx) * 2;
    px(ctx, w, '#f4ecd8', cx - 6, cy - 4, 12, 8);
    px(ctx, w, '#ff3d8b', cx - 2 + dx, cy - 3, 4, 6);
    px(ctx, w, '#000000', cx - 1 + dx, cy - 2, 2, 4);
    // отростки
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + this.animT * 0.03;
      px(ctx, w, '#4a2080', cx + Math.cos(a) * 18 - 2, cy + Math.sin(a) * 18 - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    this.bang(ctx, cx, y - 6);
  }
  override lights(p: Play): void {
    if (this.windup > 0) p.lightLayer.add(this.cx, this.cy, 36, this.color, 0.5);
  }
}

// ─────────────────────────────────────────────────────────────
// 6. Дух барса — прыжки-атаки, ледяные иглы, двойники.
export class Leopard extends Boss {
  readonly bossId = 'leopard';
  readonly title = 'Дух барса';
  readonly sub = 'Снег помнит его следы';
  override readonly color = '#9ae8ff';
  ghosts: { x: number; y: number; f: number; t: number }[] = [];
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 34, 18, 46);
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    for (const g of this.ghosts) g.t++;
    this.ghosts = this.ghosts.filter((g) => g.t < 16);
    if (!this.onGround(p) || this.vy !== 0) {
      const [hx, hy] = this.move(p, this.vx, this.vy);
      this.vy = Math.min(this.vy + 0.32, 7);
      if (hy) this.vy = 0;
      if (hx) this.vx = 0;
    }
    if (this.animT % 3 === 0 && (Math.abs(this.vx) > 2 || this.vy < 0)) this.ghosts.push({ x: this.x, y: this.y, f: this.facing, t: 0 });
    switch (this.state) {
      case 0:
        this.facing = dx > 0 ? 1 : -1;
        this.vx *= 0.8;
        if (Math.abs(dx) > 70) this.move(p, this.facing * (1 + this.phase * 0.3), 0);
        else if (Math.abs(dx) < 40) this.move(p, -this.facing * 1.2, 0);
        if (this.stateT > 60 - this.phase * 10) {
          const r = p.rng.next();
          this.setState(r < 0.5 ? 1 : r < 0.8 ? 2 : 3);
          this.tell((this.state as number) === 1 ? 28 : 30, 1.3);
        }
        break;
      case 1:
        // прыжок на героя
        if (this.stateT === 28) {
          this.vx = Math.max(-5, Math.min(5, (pl.cx - this.cx) / 30));
          this.vy = -6.2;
          sound.sfx('growl', 1.2);
        }
        if (this.stateT > 30 && this.onGround(p) && this.vy === 0) {
          p.shake(3, 8);
          if (this.phase >= 2) for (const s of [-1, 1]) p.ents.push(new Shockwave(this.cx + s * 12 - 5, this.y + this.h, s, 2.6, this.color));
          this.setState(4);
        }
        break;
      case 2:
        // ледяные иглы сверху
        if (this.stateT >= 30 && (this.stateT - 30) % 8 === 0 && this.stateT < 30 + 8 * (3 + this.phase * 2)) {
          const x0 = pl.cx + p.rng.range(-90, 90);
          p.ents.push(new BossShot(x0, 20, 0, 1, '#d8f8ff', 3, 0.15));
          sound.sfx('crystal', 1.5, 0.5);
        }
        if (this.stateT > 30 + 8 * (3 + this.phase * 2) + 10) this.setState(4);
        break;
      case 3:
        // рывок-когти
        if (this.stateT >= 30 && this.stateT < 56) {
          const [hx] = this.move(p, this.facing * 5.5, 0);
          if (hx) this.stateT = 56;
        }
        if (this.stateT === 30) sound.sfx('dash', 0.8);
        if (this.stateT > 70) this.setState(4);
        break;
      case 4:
        if (this.stateT > 30 - this.phase * 5) this.setState(0);
        break;
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const ox = x - this.x;
    const oy = y - this.y;
    for (const g of this.ghosts) {
      ctx.globalAlpha = (1 - g.t / 16) * 0.4;
      this.body(ctx, g.x + ox, g.y + oy, g.f, false, true);
    }
    ctx.globalAlpha = 1;
    this.body(ctx, x, y, this.facing, this.white, false);
    this.bang(ctx, x + this.w / 2, y - 6);
  }
  body(ctx: CanvasRenderingContext2D, x: number, y: number, f: number, w: boolean, ghost: boolean): void {
    const c1 = ghost ? '#9ae8ff' : '#e8f0f8';
    const c2 = ghost ? '#5ab0d0' : '#8a9aa8';
    const cx = x + this.w / 2;
    const run = Math.round(Math.sin(this.animT * 0.3) * 3);
    // ноги
    px(ctx, w, c2, cx - 13 + run, y + 12, 4, 6);
    px(ctx, w, c2, cx + 9 - run, y + 12, 4, 6);
    // тело
    px(ctx, w, c1, cx - 15, y + 3, 30, 11);
    // пятна
    if (!ghost) for (const [sx, sy] of [[-10, 5], [-3, 8], [4, 5], [9, 9]] as const) px(ctx, w, '#3a4048', cx + sx, y + sy, 3, 2);
    // хвост
    px(ctx, w, c1, cx - f * 22 - 3, y + 2 - run, 8, 3);
    px(ctx, w, c2, cx - f * 26 - 2, y - 1 - run, 4, 4);
    // голова
    px(ctx, w, c1, cx + f * 15 - 6, y - 1, 12, 10);
    px(ctx, w, '#9ae8ff', cx + f * 18 - 1, y + 2, 3, 2);
    px(ctx, w, c2, cx + f * 15 - 5, y - 3, 3, 3);
    px(ctx, w, c2, cx + f * 15 + 2, y - 3, 3, 3);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 40, this.color, 0.4);
  }
}

// ─────────────────────────────────────────────────────────────
// 7. Тень Памира — тёмный двойник героя с его же умениями.
export class Shadow extends Boss {
  readonly bossId = 'shadow';
  readonly title = 'Тень Памира';
  readonly sub = 'Всё, что ты взял, она взяла тоже';
  override readonly color = '#ff3d8b';
  trail: { x: number; y: number; t: number }[] = [];
  override phases = [0.66, 0.33];
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 22, 80);
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    for (const t of this.trail) t.t++;
    this.trail = this.trail.filter((t) => t.t < 14);
    const airborne = !this.onGround(p) || this.vy < 0;
    if (airborne) {
      const [hx, hy] = this.move(p, this.vx, this.vy);
      this.vy = Math.min(this.vy + 0.3, 6);
      if (hy) this.vy = 0;
      if (hx) this.vx = 0;
    }
    switch (this.state) {
      case 0:
        this.facing = dx > 0 ? 1 : -1;
        this.vx *= 0.85;
        if (Math.abs(dx) > 60) this.move(p, this.facing * 1.6, 0);
        if (this.stateT > 40 - this.phase * 8) {
          const r = p.rng.next();
          const pick = r < 0.3 ? 1 : r < 0.55 ? 2 : r < 0.8 ? 3 : 5;
          this.setState(this.phase === 3 && r > 0.85 ? 6 : pick);
          this.tell((this.state as number) === 6 ? 40 : this.phase === 3 ? 18 : 22, 1.1);
        }
        break;
      case 1:
        // рывок сквозь героя
        if (this.stateT >= 22 && this.stateT < 34) {
          const [hx] = this.move(p, this.facing * 5.6, 0);
          this.trail.push({ x: this.x, y: this.y, t: 0 });
          if (hx) this.stateT = 34;
        }
        // со второй фазы — сразу выстрел вдогонку
        if (this.stateT === 38 && this.phase >= 2) {
          this.facing = dx > 0 ? 1 : -1;
          this.shotAt(p, this.cx, this.cy - 4, 3.8, 0, 3);
          sound.sfx('cast', 0.8);
        }
        if (this.stateT > 50) this.setState(0);
        break;
      case 2:
        // прыжок + удар вниз
        if (this.stateT === 22) {
          this.vx = Math.max(-4, Math.min(4, dx / 26));
          this.vy = -6.5;
        }
        if (this.stateT > 40 && this.vy > 0) this.vy = 7;
        if (this.stateT > 26 && !airborne) {
          p.shake(4, 12);
          sound.sfx('slam', 1.1);
          for (const s of [-1, 1]) p.ents.push(new Shockwave(this.cx + s * 8 - 5, this.y + this.h, s, 3, this.color));
          this.setState(4);
        }
        break;
      case 3:
        // светом по герою
        if (this.stateT >= 22 && (this.stateT - 22) % 9 === 0 && this.stateT < 22 + 9 * (1 + this.phase)) {
          this.shotAt(p, this.cx, this.cy - 4, 3.8, 0, 3);
          sound.sfx('cast', 0.7);
        }
        if (this.stateT > 22 + 9 * (1 + this.phase) + 8) this.setState(0);
        break;
      case 4:
        if (this.stateT > 26) this.setState(0);
        break;
      case 5:
        // отскок назад и тройной залп
        if (this.stateT === 22) {
          this.vx = -this.facing * 3;
          this.vy = -4;
        }
        if (this.stateT === 34) for (let i = -1; i <= 1; i++) this.shotAt(p, this.cx, this.cy, 2.6, i * 0.25, 4);
        if (this.stateT > 50) this.setState(0);
        break;
      case 6:
        // фаза 3: всё сразу — дождь искр
        if (this.stateT >= 40 && this.stateT % 5 === 0 && this.stateT < 130) {
          p.ents.push(new BossShot(p.rng.range(30, p.map.pw - 30), 8, 0, 1, '#a88cff', 3, 0.12));
        }
        if (this.stateT > 140) this.setState(0);
        break;
    }
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const ox = x - this.x;
    const oy = y - this.y;
    for (const t of this.trail) {
      ctx.globalAlpha = (1 - t.t / 14) * 0.5;
      this.body(ctx, t.x + ox, t.y + oy, '#ff3d8b', false);
    }
    ctx.globalAlpha = 1;
    this.body(ctx, x, y, '#0a0612', this.white);
    // глаза
    const f = this.facing;
    px(ctx, false, '#ff3d8b', x + 5 + f * 2, y + 4, 2, 2);
    px(ctx, false, '#ff3d8b', x + 8 + f * 2, y + 4, 2, 2);
    this.bang(ctx, x + this.w / 2, y - 6);
    void p;
  }
  body(ctx: CanvasRenderingContext2D, x: number, y: number, c: string, w: boolean): void {
    const f = this.facing;
    const run = Math.round(Math.sin(this.animT * 0.3) * 2);
    px(ctx, w, c, x + 2, y, 9, 8);
    px(ctx, w, c, x + 1, y + 8, 11, 9);
    px(ctx, w, c, x + 2 + run, y + 17, 3, 5);
    px(ctx, w, c, x + 7 - run, y + 17, 3, 5);
    // шарф
    px(ctx, w, w ? '#fff' : '#3a1030', x - f * 4 + 4, y + 7, 6, 2);
    px(ctx, w, w ? '#fff' : '#3a1030', x - f * 8 + 4, y + 8 + run, 5, 2);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 26, this.color, 0.3);
  }
  override onDefeated(p: Play): void {
    p.startEnding();
  }
}

export const BOSS_TYPES: Record<string, new (p: Play, tx: number, ty: number) => Boss> = {
  serpent: Serpent,
  dev: Dev,
  nahang: Nahang,
  bronze: Bronze,
  dark: DarkHeart,
  leopard: Leopard,
  shadow: Shadow,
};

export function spawnBoss(p: Play, id: string, tx: number, ty: number): Boss | null {
  if (p.save.flags['boss:' + id]) return null;
  const C = BOSS_TYPES[id];
  return C ? new C(p, tx, ty) : null;
}

/** Ширина тайла — для расчётов арены снаружи. */
export const ARENA_MARGIN = TILE * 3;
