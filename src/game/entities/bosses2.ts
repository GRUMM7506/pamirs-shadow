import {isAuthoredTugaiHeart,TUGAI_HEART_LAYOUT} from '../../world/tugai-heart-route';
import {drawHeartLungeTell} from '../../gfx/expedition-tugai-heart';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {paintDenHoofTell} from '../../gfx/expedition-tugai-den';
import {expedition,atlas} from '../../world/expedition-mode';
import {isAuthoredTugaiDen,TUGAI_DEN_LAYOUT} from '../../world/tugai-den-route';
/**
 * Стражи вне песни — Тигровая балка. Они не нужны для концовки: это испытание для тех, кто свернул с тропы.
 * Секач берёт напором (таран, комья, клыки, подсвинки), Албасты — хитростью (нырок, огни, трясина, колья).
 */
import { sound } from '../../audio/sound';
import { PK } from '../../gfx/particles';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Beam, Boss, BOSS_TYPES, BossShot, IcePatch } from './bosses';
import { FallingRock } from './items';
import { clamp01, D, E, ease, hash, L, Locks, penAt, penWhite, R, star } from './wildart';

/** Подсвинок: несётся через арену по земле. Сбивается одним ударом, перепрыгивается. */
export class Piglet extends Entity {
  life = 0;
  constructor(
    x: number,
    floor: number,
    readonly dir: number,
  ) {
    super();
    this.w = 14;
    this.h = 10;
    this.x = x - 7;
    this.y = floor - 10;
    this.touchDamage = 1;
    this.hittable = true;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    this.x += this.dir * 3.1;
    if (this.life % 5 === 0) p.parts.spawn(this.cx - this.dir * 6, this.y + this.h, -this.dir * 0.4, -0.5, 12, '#a89060', 1, 0.05, PK.SQUARE);
    if (this.x < -30 || this.x > p.map.pw + 30 || this.life > 420) this.dead = true;
  }
  override onHit(p: Play): boolean {
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 8, '#c8a070', 2, p.rng, 16, 0.08, 1);
    sound.sfx('hit', 1.5, 0.5);
    return true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    // полосатый подсвинок: бочонок с продольными светлыми полосками, ушки хлопают, ножки мелькают
    const lf = this.life;
    const hop = (lf >> 2) & 1;
    penAt(ctx, x + this.w / 2, y + this.h - hop, this.dir);
    const c = (lf >> 1) & 3;
    const a = c === 0 ? 1 : c === 2 ? -1 : 0;
    // дальние ножки, тушка, ближние ножки
    R(-4 - a, -3, 2, 3, PG_FAR);
    R(3 + a, -3, 2, 3, PG_FAR);
    E(-0.5, -5.5, 7.5, 4.6, BO_OUT);
    E(-0.5, -5.5, 6.5, 3.8, PG_COAT);
    R(-6, -4, 11, 1, PG_COAT2);
    R(-5, -2, 9, 1, PG_DARK);
    // полоски, как у всех кабанят
    R(-5, -8, 8, 1, PG_STRIPE);
    R(-6, -6, 9, 1, PG_STRIPE2);
    R(-5, -4, 8, 1, PG_STRIPE);
    R(-2 - a, -2, 2, 2, PG_LEG);
    R(1 + a, -2, 2, 2, PG_LEG);
    R(-2 - a, 0, 2, 1, BO_HOOF);
    R(1 + a, 0, 2, 1, BO_HOOF);
    // голова клином, пятачок
    R(4, -9, 4, 6, BO_OUT);
    R(4, -8, 4, 4, PG_COAT);
    R(7, -7, 2, 3, PG_COAT);
    R(9, -7, 2, 3, PG_SNOUT);
    D(10, -6, BO_OUT);
    // глазок с бликом
    D(6, -7, BO_OUT);
    D(6, -8, '#fff6dc');
    // ушко хлопает на бегу
    R(2, -10 + hop, 3, 2, PG_DARK);
    D(1, -11 + hop * 2, PG_DARK);
    // хвостик-крючок
    D(-8, -7, PG_DARK);
    D(-9, -8 + hop, PG_DARK);
  }
}

// палитра кабанов
const BO_OUT = '#0a0604';
const BO_DORS = '#1e140e';
const BO_COAT = '#33241a';
const BO_COAT2 = '#4a3526';
const BO_FAR = '#170f0a';
/** Окно переворота в финале (кадры dyingT): без лучей гибели и без белого мигания. */
const BO_ROLL0 = 20;
const BO_ROLL1 = 46;
const BO_RIM = '#d2b484';
/** Под каймой: лунный отсвет на ости, чтобы хребет отделялся от тёмного леса. */
const BO_RIM2 = '#7a6048';
const BO_GRIZ = '#dccfb2';
const BO_MUD = '#857048';
const BO_MUD2 = '#ad9870';
const BO_MUDW = '#4e3c26';
const BO_HOOF = '#1a1614';
const BO_SNOUT = '#b88e7e';
const BO_SNOUT2 = '#7a5248';
const BO_TUSK = '#f2e8cc';
const BO_TUSK2 = '#a89474';
const BO_SCAR = '#8a5a4a';
const BO_MOUTH = '#4a1010';
const PG_COAT = '#8a5f3a';
const PG_COAT2 = '#74502f';
const PG_DARK = '#5a3a22';
const PG_FAR = '#4a3020';
const PG_LEG = '#6a4428';
const PG_STRIPE = '#e8cc94';
const PG_STRIPE2 = '#c8a46c';
const PG_SNOUT = '#c89080';
/** Лицевые клыки Секача: точки дуги от угла пасти вверх и назад. */
const TUSK_PTS = [0, 0, 1, -1, 1, -2, 1, -3, 0, -4, -1, -5, -2, -5];

/** Спина Секача: верх туши в столбце x (круп ниже, горб на холке). */
function boarTop(x: number): number {
  let t = -19 - 12 * Math.exp(-(((x - 3) / 13) ** 2));
  if (x < -18) {
    const k = (-18 - x) / 6;
    t += k * k * 5;
  }
  return t;
}
/** Брюхо Секача в столбце x. */
function boarBot(x: number): number {
  let b = -8;
  if (x < -18) {
    const k = (-18 - x) / 6;
    b -= k * k * 4;
  }
  if (x > 6) b -= (x - 6) * 0.15;
  return b;
}
/** Голова Секача: верх и низ в столбце hx (u — доля от загривка к пятачку). */
function boarHeadTop(u: number): number {
  return -29 + 12 * u - 1.5 * Math.sin(u * Math.PI);
}
function boarHeadBot(u: number): number {
  return -8 - 3 * u + 1.5 * Math.sin(u * Math.PI);
}

// ─────────────────────────────────────────────────────────────
// 8. Секач — хозяин кабаньей тропы.
export class Boar extends Boss {
  readonly bossId = 'boar';
  protected override heavyStates: readonly number[] = [1];
  readonly title = 'Секач';
  readonly sub = 'Тропа одна. И она его';
  override readonly color = '#e8a04a';
  /** Сколько забегов осталось в этом таране. */
  private runs = 0;
  private last = -1;
  private squeals = 0;
  readonly authored:boolean;
  constructor(p: Play, tx: number, ty: number) {
    const authored=expedition&&!atlas&&!p.rush&&isAuthoredTugaiDen(p.def);
    super(p, tx, ty, 46, 30, authored?27:62);
    this.authored=authored;
    if(authored)this.touchDamage=0;
  }
  override shouldWake(p:Play):boolean{
    return this.authored?p.player.cx<TUGAI_DEN_LAYOUT.wake*TILE&&p.player.bottom===TUGAI_DEN_LAYOUT.lane[2]*TILE&&p.player.onGround:super.shouldWake(p);
  }

  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    const floor = this.y + this.h;
    this.gravity(p);
    switch (this.state) {
      case 0: {
        this.facing = dx > 0 ? 1 : -1;
        if (Math.abs(dx) > 60) this.move(p, this.facing * (0.6 + this.phase * 0.15), 0);
        if (this.stateT > 64 - this.phase * 10) {
          // вплотную — клыки; иначе таран, комья или подсвинки, не повторяясь
          let pick: number;
          if (Math.abs(dx) < 54 && Math.abs(pl.cy - this.cy) < 30 && this.last !== 3) pick = 3;
          else {
            const opts = [1, 1, 2, ...(this.phase >= 2 ? [4] : [])].filter((o) => o !== this.last);
            pick = opts[Math.floor(p.rng.next() * opts.length)] ?? 1;
          }
          this.last = pick;
          this.setState(pick);
          if (pick === 1) {
            this.runs = this.phase >= 2 ? 2 : 1;
            this.tell(36, 0.55);
          } else if (pick === 2) this.tell(30, 0.7);
          else if (pick === 3) this.tell(20, 0.9);
          else {
            this.squeals = 0;
            this.tell(34, 1.6);
          }
        }
        break;
      }
      case 1:
        // таран: роет копытом и несётся до стены; со второй фазы — разворот и второй забег
        if (this.stateT < 36) {
          if (this.stateT % 6 === 0) p.parts.spawn(this.cx - this.facing * 14, floor, -this.facing * 1.2, -1.2, 18, '#8a7448', 2, 0.1, PK.SQUARE);
        } else {
          const [hx] = this.move(p, this.facing * (4.6 + this.phase * 0.4), 0);
          if (this.stateT % 3 === 0) p.parts.spawn(this.cx - this.facing * 16, floor, -this.facing * 0.8, -0.8, 16, '#8a7448', 2, 0.08, PK.SQUARE);
          if (hx) {
            p.shake(6, 16);
            sound.sfx('slam', 0.8);
            this.runs--;
            if (this.runs > 0) {
              this.facing = -this.facing;
              this.stateT = 14;
              this.tell(22, 0.6);
            } else {
              // врезался и оглушён; в третьей фазе от удара с обрыва сыплются камни
              if (this.phase === 3) for (const o of [-44, 36]) p.ents.push(FallingRock.fromCeiling(p.map, pl.cx + o, pl.y));
              this.setState(5);
            }
          } else if (this.stateT > 220) this.setState(5);
        }
        break;
      case 2: {
        // роет землю: комья веером — ближний падает под рыло, дальний через пол-арены
        const n = 3 + this.phase;
        if (this.stateT >= 30 && this.stateT < 30 + n * 6 && (this.stateT - 30) % 6 === 0) {
          const i = (this.stateT - 30) / 6;
          p.ents.push(new BossShot(this.cx + this.facing * 16, this.y + 6, this.facing * (1.2 + i * 0.85), -4.6, '#6a4a2a', 5, 0.2));
          sound.sfx('swing', 0.5, 0.6);
          p.parts.burst(this.cx + this.facing * 16, floor - 2, 5, '#8a7448', 1.8, p.rng, 16, 0.1, 1);
        }
        if (this.stateT > 30 + n * 6 + 16) this.setState(6);
        break;
      }
      case 3:
        // клыки: короткий выпад и удар снизу вверх — подбрасывает
        if (this.stateT === 20) {
          this.move(p, this.facing * 10, 0);
          sound.sfx('swing', 0.7);
          p.shake(3, 8);
        }
        if (this.stateT >= 20 && this.stateT < 30) {
          const x0 = this.facing > 0 ? this.cx : this.cx - 54;
          if (pl.x < x0 + 54 && pl.x + pl.body.w > x0 && pl.y < floor && pl.y + pl.body.h > this.y - 26) {
            const hp0 = p.hp;
            p.damage(1, this.cx);
            if (p.hp < hp0) pl.body.vy = -4.8;
          }
        }
        if (this.stateT > 50) this.setState(6);
        break;
      case 4: {
        // визг: из камышей несутся подсвинки — сзади героя, по одному
        const n = this.phase;
        if (this.stateT >= 34 && this.squeals < n && (this.stateT - 34) % 32 === 0) {
          const fromL = this.squeals % 2 === 0 ? pl.cx > p.map.pw / 2 : pl.cx <= p.map.pw / 2;
          p.ents.push(new Piglet(this.authored?(fromL?33:72)*TILE:fromL ? 150 : p.map.pw - 40, floor, fromL ? 1 : -1));
          this.squeals++;
          sound.sfx('screech', 1.8, 0.4);
        }
        if (this.stateT > 34 + n * 32) this.setState(0);
        break;
      }
      case 5:
        // оглушён: искры из глаз, окно для ударов
        if (this.stateT % 8 === 0) p.parts.spawn(this.cx + this.facing * 12 + p.rng.range(-6, 6), this.y - 2, p.rng.range(-0.5, 0.5), -0.9, 24, '#ffd46b', 1, 0.04, PK.GLOW);
        if (this.stateT > (this.authored?106:74) - this.phase * 8) this.setState(0);
        break;
      case 6:
        if (this.stateT > 30 - this.phase * 4) this.setState(0);
        break;
    }
  }
  override die(p: Play): void {
    super.die(p);
    for (const e of p.ents) if (e instanceof Piglet) e.dead = true;
  }
  // ── картинка ──────────────────────────────────────────────
  /** Где глаз (локально, от середины под ногами) — для огонька в темноте. */
  private eyeX = 19;
  private eyeY = -22;

  override update(p: Play): void {
    const st0 = this.state;
    const f0 = this.facing;
    super.update(p);
    if(this.authored)this.touchDamage=this.awake&&this.introT===0&&this.dyingT===0&&this.state===1&&this.stateT>=36?1:0;
    this.dress(p, st0, f0);
  }
  override onHit(p: Play, dmg: number, dir: number, kind: Parameters<Boss['onHit']>[3]): boolean {
    const fl = this.flashT;
    const r = super.onHit(p, dmg, dir, kind);
    // засчитанный удар — клочья щетины и брызги подсохшей грязи
    if (this.flashT === 5 && fl !== 5) {
      const v = p.vrng;
      for (let i = 0; i < 7; i++) p.parts.spawn(this.cx + v.range(-12, 12), this.cy + v.range(-10, 4), dir * v.range(0.4, 2) + v.range(-0.6, 0.6), v.range(-2.2, -0.6), 30 + v.int(0, 16), i % 3 ? '#2a1b12' : '#b4a286', 1, 0.06, PK.LEAF, 0.95);
      for (let i = 0; i < 4; i++) p.parts.spawn(this.cx, this.cy + 6, dir * v.range(0.6, 2.2), v.range(-2.4, -0.8), 22, i & 1 ? BO_MUD2 : BO_MUD, 2, 0.16, PK.SQUARE);
    }
    return r;
  }
  /** Только картинка: грязь из-под копыт, пар из ноздрей, комья при ударе о стену. RNG — визуальный. */
  private dress(p: Play, st0: number, f0: number): void {
    const v = p.vrng;
    const floor = this.y + this.h;
    const f = this.facing;
    if (this.dyingT > 0) {
      // грохнулся на спину: пыль и комья по всей длине туши
      if (this.dyingT === 32) {
        for (let i = 0; i < 18; i++) p.parts.spawn(this.cx + v.range(-26, 26), floor - 1, v.range(-1.6, 1.6), v.range(-2.2, -0.4), 30, i % 3 ? BO_MUD : '#a89070', 2, 0.12, PK.SQUARE);
        for (let i = 0; i < 6; i++) p.parts.spawn(this.cx + v.range(-20, 20), floor - 3, v.range(-0.6, 0.6), v.range(-0.5, -0.1), 44, '#8a7a60', 3, -0.01, PK.SQUARE, 0.93);
      }
      // дрыгнул ногой — клочок шерсти
      if ((this.dyingT === 52 || this.dyingT === 75) && v.chance(0.9)) p.parts.spawn(this.cx + v.range(-12, 12), floor - 30, v.range(-0.4, 0.4), -0.6, 40, '#b4a286', 1, 0.03, PK.LEAF, 0.96);
      return;
    }
    // удар о стену: разворот на втором забеге или оглушение
    if (st0 === 1 && (this.state === 5 || f !== f0)) {
      const wx = this.cx + f0 * 26;
      for (let i = 0; i < 18; i++) p.parts.spawn(wx, this.cy + v.range(-12, 8), -f0 * v.range(0.5, 3), v.range(-3, -0.4), 30 + v.int(0, 20), i % 4 === 0 ? BO_MUD2 : i % 4 === 1 ? BO_MUDW : BO_MUD, i % 3 ? 2 : 1, 0.16, PK.SQUARE, 0.97);
      for (let i = 0; i < 8; i++) p.parts.spawn(wx, this.cy + v.range(-14, 10), -f0 * v.range(0.2, 1), v.range(-0.6, 0.2), 40, '#8a7a60', 3, -0.01, PK.SQUARE, 0.93);
    }
    const run = this.state === 1 && this.stateT >= 36;
    if (run && this.animT % 2 === 0) {
      // ошмётки грязи из-под копыт
      p.parts.spawn(this.cx - f * v.range(4, 22), floor - 1, -f * v.range(0.6, 2.4), -v.range(0.8, 2.6), 22 + v.int(0, 10), v.chance(0.3) ? BO_MUDW : BO_MUD, v.chance(0.5) ? 2 : 1, 0.17, PK.SQUARE);
    }
    if (this.state === 2 && this.stateT >= 30 && (this.stateT - 30) % 6 === 0 && this.stateT < 30 + (3 + this.phase) * 6) {
      // роет: из-под рыла летят комья и сырая земля
      for (let i = 0; i < 6; i++) p.parts.spawn(this.cx + f * 24, floor - 3, f * v.range(0.4, 2.2), -v.range(1.4, 3.6), 26, i & 1 ? BO_MUDW : BO_MUD, 2, 0.2, PK.SQUARE);
    }
    if (this.state === 3 && this.stateT === 20) {
      // клыки снизу вверх: из-под копыт пыль, с травы — былинки
      for (let i = 0; i < 6; i++) p.parts.spawn(this.cx + f * v.range(0, 30), floor - 2, f * v.range(0.2, 1.4), -v.range(0.8, 2.4), 30, i & 1 ? '#7a8a4a' : '#a89070', 1, 0.08, PK.LEAF);
    }
    // пар из ноздрей: в оглушении, на отдыхе, перед тараном и всю третью фазу
    const huff = this.state === 5 || this.state === 6 || (this.state === 1 && this.stateT < 36) || this.phase === 3;
    if (huff && this.animT % (this.phase === 3 ? 14 : 20) === 0) {
      const sx = this.cx + f * 33;
      const sy = floor - 14 + (this.state === 5 ? 6 : 3);
      for (let i = 0; i < 2; i++) p.parts.spawn(sx, sy, f * v.range(0.3, 0.9), v.range(-0.5, -0.1), 34, this.phase === 3 ? '#e8d8c8' : '#c8c0b4', 2, -0.012, PK.SQUARE, 0.94);
    }
  }
  /**
   * Лучи и трещины гибели: пока кабан опрокидывается и грохается, их нет;
   * потом они растут заново и к концу гибели выходят в полную силу.
   */
  protected override deathFx(ctx: CanvasRenderingContext2D, p: Play, cx: number, cy: number, k: number): void {
    const d = this.dyingT;
    if (d >= BO_ROLL1) super.deathFx(ctx, p, cx, cy, clamp01((d - BO_ROLL1) / (110 - BO_ROLL1)));
    else if (d < BO_ROLL0) super.deathFx(ctx, p, cx, cy, k);
  }
  /** Блик «вот сейчас» перед ударом — на глазу. */
  protected override glow(_ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    this.cue(x + this.w / 2 + this.facing * this.eyeX, y + this.h + this.eyeY);
  }
  override lights(p: Play): void {
    if (this.dyingT >= 20) return;
    const ex = this.cx + this.facing * this.eyeX;
    const ey = this.y + this.h + this.eyeY;
    const c = this.phase === 3 ? '#ff4a2a' : this.color;
    p.lightLayer.add(ex, ey, this.phase === 3 ? 20 : 16, c, this.windup > 0 ? 1 : 0.75, 0.1);
    // тёплый отсвет на холке: в тёмном логове туша не тонет в лесу
    p.lightLayer.add(this.cx + this.facing * 2, this.y + this.h - 26, 40, '#e0b078', 0.06, 0, false, true);
  }
  override renderFx(ctx:CanvasRenderingContext2D,p:Play,camX:number,camY:number):void {
    super.renderFx(ctx,p,camX,camY);
    if(!expedition||atlas||p.rush||p.bossActive!==this||!isAuthoredTugaiDen(p.def)||
      !this.awake||this.introT>0||this.dyingT>0||this.state!==1||this.stateT>=36)return;
    paintDenHoofTell(ctx,this.cx,this.y+this.h,this.facing,this.stateT,camX,camY,
      (x,f)=>p.map.get(x,f)===T.SOLID&&p.map.get(x,f-1)===T.EMPTY);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = this.facing;
    const t = this.animT;
    const st = this.state;
    const sT = this.stateT;
    const ph = this.phase;
    const dying = this.dyingT > 0;
    const dT = this.dyingT;
    const kd = dying ? ease(dT / 20) : 0;
    // финал: шатается, ноги подгибаются, и туша опрокидывается на спину — ножки кверху
    const lying = dying && dT >= 20;
    const twitch = lying && ((dT > 50 && dT < 57) || (dT > 74 && dT < 79));
    const intro = this.introT > 0;
    const run = !dying && st === 1 && sT >= 36;
    const dazed = !dying && st === 5;
    const walking = !dying && !intro && this.awake && st === 0 && Math.abs(p.player.cx - this.cx) > 60;
    // ── поза
    let tilt = 0; // насколько опущено рыло (+ вниз)
    let lean = 0; // сдвиг туши вперёд
    let pitch = 0; // перёд ниже (+) или выше (-) крупа
    let mouth = 0; // насколько раскрыта пасть
    let bob = 0;
    let maneK = ph === 1 ? 1 : ph === 2 ? 1.25 : 1.5;
    let maneBack = 0;
    let earBack = false;
    // ноги: вынос копыта (+ вперёд) и подъём; FN/FF — передние ближняя/дальняя, RN/RF — задние
    let sFN = 0, lFN = 0, sFF = 0, lFF = 0, sRN = 0, lRN = 0, sRF = 0, lRF = 0;
    let paw = -1; // роет копытом: доля цикла 0..1
    if (lying) {
      // лежит: ноги колом, иногда дрыгнет
      tilt = 2;
      mouth = 1;
      // ноги вытянуты колом (отрицательный подъём — длиннее), врозь
      sFN = 3;
      sFF = 2;
      sRN = -3;
      sRF = -2;
      lFN = lFF = lRN = lRF = -3;
      if (twitch) {
        const k = (t >> 1) & 1;
        lFN = lRF = k ? -1 : -4;
        lFF = lRN = k ? -4 : -1;
      }
    } else if (dying) {
      tilt = Math.round(3 + 4 * kd);
      lean = Math.round(Math.sin(dT * 0.9));
      sFN = Math.round(kd * 2);
      sRN = -Math.round(kd * 2);
    } else if (intro) {
      // проснулся: вскинул рыло, визгнул — и роет землю
      if (this.introT > 116) {
        tilt = -6;
        mouth = 3;
        lean = (t & 1) * 2 - 1;
      } else paw = (t % 10) / 10;
    } else if (run) {
      const g = t * 0.75;
      sFN = Math.round(Math.sin(g) * 5);
      sFF = Math.round(Math.sin(g - 0.6) * 5);
      sRN = Math.round(Math.sin(g + Math.PI) * 5);
      sRF = Math.round(Math.sin(g + Math.PI - 0.6) * 5);
      lFN = Math.max(0, Math.round(Math.cos(g) * 2));
      lFF = Math.max(0, Math.round(Math.cos(g - 0.6) * 2));
      lRN = Math.max(0, Math.round(-Math.cos(g) * 2));
      lRF = Math.max(0, Math.round(-Math.cos(g - 0.6) * 2));
      pitch = Math.round(Math.sin(g) * 1.3);
      bob = Math.abs(Math.sin(g)) > 0.7 ? 1 : 0;
      tilt = 3;
      lean = 1;
      maneBack = -3;
      maneK *= 0.85;
      earBack = true;
    } else if (st === 1 || (st === 2 && sT < 30)) paw = (sT % 6) / 6;
    else if (st === 2) {
      const n = 3 + ph;
      if (sT < 30 + n * 6) {
        const u = ((sT - 30) % 6) / 6;
        tilt = Math.round(-3 + 9 * u);
        mouth = u < 0.34 ? 1 : 0;
        sFN = -1;
      } else tilt = 2;
    } else if (st === 3) {
      if (sT < 20) {
        tilt = 5;
        lean = -2;
        sFN = -2;
        sFF = -1;
        pitch = 1;
      } else if (sT < 30) {
        tilt = Math.round(-8 + 3 * ((sT - 20) / 10));
        lean = 2;
        mouth = 2;
        sFN = 3;
        pitch = -1;
      } else tilt = Math.round(-3 + 3 * ease((sT - 30) / 12));
    } else if (st === 4) {
      if (sT < 34) {
        tilt = -2;
        mouth = 1;
      } else if ((sT - 34) % 32 < 14) {
        tilt = -7;
        mouth = 3;
        lean = (t & 1) * 2 - 1;
        earBack = true;
      } else {
        tilt = -3;
        mouth = 1;
      }
    } else if (dazed) {
      tilt = 5 + Math.round(Math.sin(t * 0.15) * 2);
      lean = Math.round(Math.sin(t * 0.08) * 1.4);
      mouth = 1;
      sFN = 2;
      sRN = -2;
      earBack = true;
    } else if (st === 6) {
      tilt = 2;
      mouth = (t >> 3) & 1;
    } else if (walking) {
      const g = t * 0.24;
      sFN = sRF = Math.round(Math.sin(g) * 3);
      sFF = sRN = Math.round(Math.sin(g + Math.PI) * 3);
      lFN = lRF = Math.sin(g + Math.PI / 2) > 0.4 ? 1 : 0;
      lFF = lRN = Math.sin(g - Math.PI / 2) > 0.4 ? 1 : 0;
      bob = Math.abs(Math.cos(g)) > 0.8 ? 1 : 0;
    } else if (this.windup > 0) tilt = 3;
    if (paw >= 0) {
      sFN = Math.round(2 - 7 * paw);
      lFN = paw < 0.45 ? 2 : 0;
      tilt = 4;
      pitch = 1;
      lean = -1;
    }
    if (this.flashT > 0) lean -= 1;
    if (dying) maneK *= 1 - kd * 0.6;
    const fast = st === 6 || dazed;
    const breath = Math.round(Math.sin(t * (fast ? 0.17 : 0.07)) * (fast ? 1.2 : 0.8));
    const sink = (lying ? 1 : Math.round(kd * 3)) - bob;
    if (lying) {
      // переворот вокруг оси туши: в профиль это сжатие по вертикали до −1 (пиксели в конце чёткие)
      const u = clamp01((dT - 20) / 12);
      let sy = Math.cos(Math.PI * ease(u));
      if (Math.abs(sy) < 0.15) sy = sy < 0 ? -0.15 : 0.15;
      const hop = dT < 32 ? Math.sin(u * Math.PI) * 7 : Math.abs(Math.sin((dT - 32) * 0.45)) * 2.5 * Math.max(0, 1 - (dT - 32) / 14);
      const py = y + this.h - 16;
      ctx.save();
      ctx.translate(0, py - Math.round(hop));
      ctx.scale(1, sy);
      ctx.translate(0, -py);
    }
    // в перевороте не мигаем белым: пусть видно, как туша валится
    penAt(ctx, x + this.w / 2, y + this.h, f, dying && dT >= BO_ROLL0 && dT < BO_ROLL1 ? this.flashT > 0 : this.white);

    // ── дальние ноги
    this.leg(-17 + lean, sRF, lRF, sink, false, true);
    this.leg(4 + lean, sFF, lFF, sink, false, false);
    // ── хвост: висит и помахивает; на бегу — трубой
    {
      const sw = Math.sin(t * 0.21) * 1.8;
      for (let k = 0; k < 6; k++) {
        const tx = run ? -25 - k : -25 + Math.round((sw * k) / 5) - (k > 3 ? 1 : 0);
        const ty = run ? -17 - (k >> 1) : -16 + k;
        D(tx + lean, ty + sink, BO_OUT);
      }
      const ex = run ? -31 : -26 + Math.round(sw);
      const ey = run ? -20 : -11;
      R(ex - 1 + lean, ey + sink, 2, 3, BO_DORS);
      D(ex + lean, ey + 1 + sink, BO_GRIZ);
    }
    // ── туша столбцами: контур, шерсть, светлый подбрюшек, корка грязи
    for (let bx = -24; bx <= 12; bx++) {
      const pit = (pitch * (bx + 6)) / 20;
      const top = Math.round(boarTop(bx) + pit - (bx > -14 ? breath : 0)) + sink;
      const bot = Math.round(boarBot(bx) + pit) + sink;
      const X = bx + lean;
      // бахрома шерсти снизу: рваный край, а не линейка
      const fr = hash(bx * 5 + 9) < 0.45 ? 1 + ((hash(bx * 3) * 2) | 0) : 0;
      R(X, top - 1, 1, bot - top + 2 + fr, BO_OUT);
      R(X, top, 1, 2, BO_DORS);
      R(X, top + 2, 1, 3, BO_COAT);
      R(X, top + 5, 1, bot - top - 5, BO_COAT2);
      // остевой волос ложится назад-вниз косыми прядями
      for (let r = top + 2; r < bot - 4; r++) {
        if ((r + bx + 64) % 5 !== 0) continue;
        const hh = hash(bx * 37 + r * 11);
        if (hh < 0.62) D(X, r, r < top + 6 ? BO_COAT2 : hh < 0.25 ? BO_DORS : BO_COAT);
      }
      // корка грязи по брюху: светлая засохшая сверху, сырая снизу
      const mh = 4 + ((hash(bx * 7 + 3) * 3) | 0);
      R(X, bot - mh, 1, mh, BO_MUD);
      if (hash(bx * 13 + 1) < 0.4) D(X, bot - mh, BO_MUD2);
      if (hash(bx * 17 + 5) < 0.3) D(X, bot - mh + 2, BO_MUD2);
      R(X, bot - 1, 1, 1 + fr, BO_MUDW);
      D(X, top, (bx & 1) === 0 || bx > -2 ? BO_RIM : BO_GRIZ);
      if (bx > -22 && (bx + 1) % 3 !== 0) D(X, top + 1, BO_RIM2);
    }
    // шрам старой драки на лопатке; в третьей фазе он воспалён
    const sc = ph === 3 ? '#c8604a' : BO_SCAR;
    const sy0 = Math.round(boarTop(1)) + sink;
    L(-2 + lean, sy0 + 7, 3 + lean, sy0 + 12, sc);
    if (ph === 3) L(-1 + lean, sy0 + 7, 4 + lean, sy0 + 12, '#7a2a20');
    // ── грива-щетина по хребту: стоит дыбом, рябит, на бегу ложится назад
    const tip = ph === 3 ? '#e07848' : ph === 2 ? '#d0b890' : BO_GRIZ;
    for (let mx = -17; mx <= 12; mx += 2) {
      const pit = (pitch * (mx + 6)) / 20;
      const top = Math.round(boarTop(mx) + pit - (mx > -14 ? breath : 0)) + sink;
      const H = Math.round((2 + 5 * Math.exp(-(((mx - 1) / 9) ** 2))) * maneK);
      const sway = run ? maneBack : Math.round(Math.sin(t * 0.13 - mx * 0.4) * 0.9) - (this.flashT > 0 ? 1 : 0);
      for (let k = 1; k <= H; k++) {
        const xx = mx + lean + Math.round((sway * k) / H);
        D(xx, top - k, k > H - 2 ? ((mx >> 1) & 1 ? tip : BO_RIM) : BO_OUT);
        if (k < H - 1) D(xx + 1, top - k, BO_DORS);
      }
    }
    // ── ближние ноги
    this.leg(-12 + lean, sRN, lRN, sink, true, true);
    this.leg(9 + lean, sFN, lFN, sink, true, false);
    // ── голова: клин от загривка к пятачку, опускается вокруг шеи
    const hx0 = 8;
    let ey = 0;
    let jawTop = 0;
    let snTop = 0;
    let snBot = 0;
    for (let hx = hx0; hx <= 32; hx++) {
      const u = (hx - hx0) / 24;
      const dy = Math.round(tilt * u + (pitch * (hx + 6)) / 20) + sink;
      const top = Math.round(boarHeadTop(u)) + dy;
      const bot = Math.round(boarHeadBot(u)) + dy;
      const X = hx + lean;
      const jaw = hx > 20 ? mouth : 0;
      const mline = bot - 3;
      R(X, top - 1, 1, bot - top + 2 + jaw, BO_OUT);
      R(X, top, 1, 2, BO_DORS);
      R(X, top + 2, 1, bot - top - 2, BO_COAT);
      // щека светлее, по скуле — пряди назад
      if (u < 0.75) R(X, Math.round(top + (bot - top) * 0.55), 1, Math.max(1, Math.round((bot - top) * 0.3)), BO_COAT2);
      if (u < 0.5 && (hx & 1) === 0) D(X, Math.round(top + (bot - top) * 0.45), BO_DORS);
      // складка за щекой: голова отделяется от загривка
      if (hx === 11) R(X, top + 4, 1, bot - top - 8, BO_DORS);
      if (hx === 12) R(X, top + 6, 1, bot - top - 11, BO_OUT);
      if (hx > 20) {
        // нижняя челюсть: при раскрытой пасти опускается
        if (jaw > 0) R(X, mline, 1, jaw, BO_MOUTH);
        R(X, mline + jaw, 1, 3, BO_COAT2);
        D(X, mline + jaw - 1, BO_OUT);
        if (hx === 28 && ph >= 2 && jaw > 0) D(X, mline + jaw + 3, '#f4f0e8'); // пена
      }
      if (hx < 30) D(X, top, (hx & 1) === 1 ? BO_RIM : BO_RIM2);
      if (hx === 19) ey = top + 5;
      if (hx === 28) jawTop = mline;
      if (hx === 32) {
        snTop = top - 1;
        snBot = bot - 2;
      }
    }
    // пятачок
    R(33 + lean, snTop, 3, snBot - snTop + 1, BO_OUT);
    R(32 + lean, snTop + 1, 3, snBot - snTop - 1, BO_SNOUT2);
    R(33 + lean, snTop + 1, 2, snBot - snTop - 1, BO_SNOUT);
    D(34 + lean, snTop + 2, BO_OUT);
    D(34 + lean, snBot - 2, BO_OUT);
    // ухо: торчком, подёргивается; на бегу и в визге прижато
    {
      const u = (12 - hx0) / 24;
      const eb = Math.round(boarHeadTop(u) + tilt * u + (pitch * 18) / 20) + sink;
      const tw = !earBack && (t + 37) % 160 < 6 ? 1 : 0;
      if (earBack) {
        R(5 + lean, eb - 1, 8, 3, BO_OUT);
        R(6 + lean, eb, 6, 1, BO_DORS);
        D(6 + lean, eb, BO_SNOUT2);
      } else {
        for (let k = 0; k < 7; k++) {
          const w = 5 - (k >> 1) - (k === 6 ? 1 : 0);
          R(10 + lean - (k >> 1) - tw, eb - k - 1, w + 2, 1, BO_OUT);
          R(11 + lean - (k >> 1) - tw, eb - k, w, 1, k < 5 ? BO_COAT : BO_RIM);
        }
        R(12 + lean - tw, eb - 4, 2, 4, BO_SNOUT2);
        D(13 + lean - tw, eb - 2, BO_SNOUT);
      }
    }
    // глаз: янтарь; на замахе — белый, в ярости — красный, в оглушении — крестики
    const eyeCol = this.windup > 0 ? '#ffffff' : ph === 3 ? '#ff5a3a' : ph === 2 ? '#ffb040' : this.color;
    const ex = 19 + lean;
    if (lying) {
      // крестики вместо глаз
      R(ex - 1, ey - 2, 5, 5, BO_OUT);
      D(ex, ey - 1, '#d8c8b0');
      D(ex + 2, ey - 1, '#d8c8b0');
      D(ex + 1, ey, '#d8c8b0');
      D(ex, ey + 1, '#d8c8b0');
      D(ex + 2, ey + 1, '#d8c8b0');
    } else if (dying && kd > 0.5) R(ex, ey + 1, 3, 1, BO_OUT);
    else if (dazed) {
      D(ex, ey - 1, '#ffd46b');
      D(ex + 2, ey - 1, '#ffd46b');
      D(ex + 1, ey, '#ffd46b');
      D(ex, ey + 1, '#ffd46b');
      D(ex + 2, ey + 1, '#ffd46b');
    } else {
      R(ex - 1, ey - 1, 4, 3, BO_OUT);
      R(ex, ey, 2, 1, eyeCol);
      D(ex + 1, ey - 1, '#fff6dc');
      // бровь насуплена к пятачку
      R(ex - 2, ey - 2, 3, 1, BO_DORS);
      R(ex + 1, ey - 1, 3, 1, BO_OUT);
    }
    this.eyeX = 20 + lean;
    this.eyeY = ey;
    // язык набок в оглушении
    if (dazed) R(26 + lean, jawTop + 2, 2, 3, '#c85a5a');
    // лёжа кверху брюхом язык свисает к земле, то есть «вверх» в осях туши
    if (lying) {
      R(26 + lean, jawTop - 4, 3, 5, BO_OUT);
      R(27 + lean, jawTop - 3, 1, 4, '#c85a5a');
    }
    // клыки: нижний дугой вверх, верхний — коротким крюком
    {
      const bx = 29 + lean;
      const by = jawTop + 1 + mouth;
      for (let i = 0; i < TUSK_PTS.length; i += 2) R(bx + TUSK_PTS[i]! - 1, by + TUSK_PTS[i + 1]! - 1, 3, 3, BO_OUT);
      for (let i = 0; i < TUSK_PTS.length; i += 2) D(bx + TUSK_PTS[i]!, by + TUSK_PTS[i + 1]!, i < 4 ? BO_TUSK2 : BO_TUSK);
      for (let i = 2; i < 10; i += 2) D(bx + TUSK_PTS[i]! - 1, by + TUSK_PTS[i + 1]!, i < 6 ? BO_TUSK2 : BO_TUSK);
    }
    penWhite(false);
    // ── росчерки поверх
    if (run) {
      // скорость: косые полосы позади
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < 3; i++) {
        const ly = -26 + i * 8 + sink;
        const len = 8 + ((t * 3 + i * 5) % 9);
        R(-28 - len - ((t * 2 + i * 7) % 6), ly, len, 1, '#e8d8b0');
      }
      ctx.globalAlpha = 1;
    }
    if (!dying && st === 3 && sT >= 20 && sT < 32) {
      // клыки снизу вверх: серп белой дуги перед мордой — ровно там, где достаёт удар
      const k = clamp01((sT - 20) / 5);
      const fade = sT < 26 ? 1 : 1 - (sT - 26) / 6;
      const a1 = 1.25 - 2.9 * k;
      const cx = 22 + lean;
      const cy = -16 + sink;
      for (let a = 1.25; a >= a1; a -= 0.045) {
        const tail = (a - a1) / 2.9;
        ctx.globalAlpha = fade * (1 - tail * 0.85);
        const c = Math.cos(a);
        const s = Math.sin(a);
        // серп: толще в голове дуги, к хвосту истончается
        const th = tail < 0.25 ? 4 : tail < 0.6 ? 3 : 2;
        R(Math.round(cx + c * 28), Math.round(cy + s * 25), 2, 2, '#ffffff');
        for (let k = 1; k < th; k++) D(Math.round(cx + c * (28 - k * 1.6)), Math.round(cy + s * (25 - k * 1.6)), k === 1 ? BO_TUSK : BO_TUSK2);
      }
      ctx.globalAlpha = 1;
    }
    if (!dying && st === 4 && sT >= 34 && (sT - 34) % 32 < 22) {
      // визг: дуги звука от раскрытой пасти
      const c = (sT - 34) % 32;
      for (let i = 0; i < 3; i++) {
        const r = 3 + c * 1.2 + i * 5;
        ctx.globalAlpha = Math.max(0, 0.85 - c / 22 - i * 0.15);
        for (let a = -1.2; a <= 0.7; a += 0.07) R(Math.round(35 + lean + Math.cos(a) * r), Math.round(jawTop - 5 + Math.sin(a) * r), 2, 1, i === 0 ? '#ffffff' : '#ffe0b0');
      }
      ctx.globalAlpha = 1;
    }
    if (dazed) {
      // звёзды кружат над башкой
      for (let i = 0; i < 3; i++) {
        const a = t * 0.12 + i * 2.094;
        star(Math.round(17 + lean + Math.cos(a) * 11), Math.round(ey - 12 + Math.sin(a) * 3), i === 1 ? '#fff6dc' : '#ffd46b', Math.sin(a) > 0);
      }
    }
    if (lying) ctx.restore();
    this.mark(x, y);
    this.bang(ctx, x + this.w / 2, y - 12);
  }

  /** Нога кабана: бедро от туши, голень с выносом, копыто; низ в грязи. */
  private leg(lx: number, s: number, l: number, sink: number, near: boolean, rear: boolean): void {
    const fill = near ? BO_COAT : BO_FAR;
    const mud = near ? BO_MUD : '#4a3a24';
    const top = -11 + sink;
    const len = Math.max(1, -2 - l - (top + 5));
    // бедро (у задних — окорок), короткое и толстое
    R(lx - 3 + (s >> 1), top, rear ? 7 : 6, 6, BO_OUT);
    R(lx - 2 + (s >> 1), top, rear ? 5 : 4, 5, fill);
    if (sink >= 6) return;
    // голень в грязи
    R(lx - 2 + s, top + 5, 5, len + 1, BO_OUT);
    R(lx - 1 + s, top + 5, 3, len, mud);
    D(lx + s, top + 5, fill);
    // копыто раздвоено
    R(lx - 2 + s, -2 - l, 5, 2, BO_HOOF);
    D(lx + 1 + s, -1 - l, '#3a3230');
  }
}

// ─────────────────────────────────────────────────────────────
// 9. Албасты — хозяйка камышей.
export class Albasty extends Boss {
  readonly bossId = 'albasty';
  protected override heavyStates: readonly number[] = [1];
  readonly title = 'Албасты';
  readonly sub = 'Хозяйка камышей';
  override readonly color = '#b8f060';
  alpha = 1;
  /** Ушла в трясину: её не видно и не достать. */
  sunk = false;
  private floorY = 0;
  private last = -1;
  /** Блуждающие огни, которые ещё кружат рядом: кадр запуска у каждого свой. */
  private wisps: { e: BossShot; at: number; a: number }[] = [];
  private sx = 0;
  private sy = 0;
  private dir = 1;
  private again = false;
  readonly authored:boolean;
  private authoredFrom=0;
  private authoredTo=0;
  constructor(p: Play, tx: number, ty: number) {
    const authored=expedition&&!atlas&&!p.rush&&isAuthoredTugaiHeart(p.def);
    super(p, tx, ty, 22, 36, authored?22:58);
    this.authored=authored;
    if(authored)this.touchDamage=0;
    this.flies = true;
    let fy = this.y + this.h;
    while (fy < p.map.ph && !p.map.solidRect(this.x, fy, this.w, 1)) fy++;
    this.floorY = authored?TUGAI_HEART_LAYOUT.lane[2]*TILE:fy;
  }
  override idle(): void {
    this.y = this.homeY + Math.sin(this.animT * 0.04) * 5;
  }
  private glide(tx: number, ty: number, k: number): void {
    this.x += (tx - this.cx) * k;
    this.y += (ty - this.cy) * k;
  }
  override shouldWake(p:Play):boolean {
    if(!this.authored)return super.shouldWake(p);
    const pl=p.player;
    return pl.onGround&&pl.bottom===this.floorY&&pl.cx>TUGAI_HEART_LAYOUT.wake*TILE&&pl.cx<95*TILE;
  }
  private setAuthoredLunge(from:number,to:number):void{
    this.authoredFrom=from;this.authoredTo=to;
    this.facing=to>from?1:-1;
    this.setState(1);
    this.tell(34,0.8);
  }
  private fightAuthored(p:Play):void {
    const [left,right]=TUGAI_HEART_LAYOUT.lane;
    const l=(left+.5)*TILE,r=(right+.5)*TILE,floor=this.floorY;
    this.touchDamage=0;
    if(this.state===0){
      this.glide((l+r)/2,floor-80,0.08);
      if(this.stateT>=48){
        const toLeft=p.player.cx<(l+r)/2;
        this.again=this.phase===3&&p.player.cx>=67*TILE&&p.player.cx<=86*TILE;
        this.setAuthoredLunge(toLeft?r:l,toLeft?l:r);
      }
      return;
    }
    if(this.state===1){
      const duration=54-this.phase*4;
      const over=floor-29;
      if(this.stateT<34){
        this.glide(this.authoredFrom,over,0.13);
        return;
      }
      if(this.stateT===34)sound.sfx('dash',0.6);
      const t=Math.min(1,(this.stateT-34)/duration);
      this.x=this.authoredFrom+(this.authoredTo-this.authoredFrom)*t-this.w/2;
      this.y=over+19*Math.sin(t*Math.PI)-this.h/2;
      this.touchDamage=1;
      if(t>=1){
        this.touchDamage=0;
        if(this.again){
          this.again=false;
          this.setAuthoredLunge(this.authoredTo,this.authoredFrom);
        }else this.setState(6);
      }
      return;
    }
    if(this.state===6){
      this.glide(this.authoredTo,floor-12,0.2);
      if(this.stateT>126-this.phase*6)this.setState(0);
    }
  }
  override fight(p: Play): void {
    if(this.authored){this.fightAuthored(p);return;}
    const pl = p.player;
    const dx = pl.cx - this.cx;
    const floor = this.floorY;
    this.touchDamage = this.sunk ? 0 : 1;
    switch (this.state) {
      case 0: {
        this.facing = dx > 0 ? 1 : -1;
        this.glide(pl.cx + Math.sin(this.stateT * 0.025) * 80, floor - 80 + Math.sin(this.stateT * 0.06) * 8, 0.03);
        if (this.stateT > 84 - this.phase * 12) {
          const spikes = p.ents.some((e) => e instanceof IcePatch && !e.dead);
          const opts = [1, 2, 3, ...(spikes ? [] : [4])].filter((o) => o !== this.last);
          const pick = opts[Math.floor(p.rng.next() * opts.length)] ?? 1;
          this.last = pick;
          this.setState(pick);
          this.again = this.phase === 3;
          this.tell(pick === 1 ? 34 : pick === 3 ? 26 : 30, pick === 2 ? 1.5 : 0.8);
          if (pick === 1) this.aim(pl.cx);
        }
        break;
      }
      case 1: {
        // космы: ныряет к самой земле, проносится сквозь героя и взмывает
        if (this.stateT < 34) this.glide(this.sx, this.sy, 0.2);
        else {
          const u = (this.stateT - 34) / 44;
          this.x = this.sx + this.dir * u * 240 - this.w / 2;
          this.y = this.sy + (floor - 20 - this.sy) * Math.sin(Math.min(1, u) * Math.PI) - this.h / 2;
          this.facing = this.dir;
          if (this.stateT === 34) sound.sfx('dash', 0.6);
          if (this.stateT % 2 === 0) p.parts.spawn(this.cx - this.dir * 10, this.cy + p.rng.range(-10, 10), -this.dir * 0.8, 0, 16, '#e8e0a0', 1, 0, PK.GLOW, 0.92);
          if (u >= 1) {
            if (this.again) {
              // третья фаза: сразу обратно
              this.again = false;
              this.stateT = 12;
              this.tell(22, 0.9);
              this.aim(pl.cx);
            } else this.setState(6);
          }
        }
        break;
      }
      case 2: {
        // блуждающие огни: собирает вокруг себя и отпускает по одному — каждый летит прямо в героя
        this.glide(this.cx, floor - 92, 0.05);
        if (this.stateT === 30) {
          const n = 2 + this.phase;
          for (let i = 0; i < n; i++) {
            const e = new BossShot(this.cx, this.cy, 0, 0, '#e8ffb0', 4, 0, false, 500);
            p.ents.push(e);
            this.wisps.push({ e, at: 56 + i * 16, a: (i / n) * Math.PI * 2 });
          }
          sound.sfx('crystal', 0.7, 0.6);
        }
        for (const wsp of this.wisps) {
          if (wsp.e.dead) continue;
          if (this.stateT < wsp.at) {
            const a = wsp.a + this.stateT * 0.07;
            wsp.e.x = this.cx + Math.cos(a) * 28 - 4;
            wsp.e.y = this.cy + Math.sin(a) * 22 - 4;
          } else if (this.stateT === wsp.at) {
            const d = Math.hypot(pl.cx - wsp.e.cx, pl.cy - wsp.e.cy) || 1;
            const sp = 2.6 + this.phase * 0.2;
            wsp.e.vx = ((pl.cx - wsp.e.cx) / d) * sp;
            wsp.e.vy = ((pl.cy - wsp.e.cy) / d) * sp;
            sound.sfx('zap', 1.5, 0.4);
          }
        }
        if (this.stateT > 56 + (1 + this.phase) * 16 + 24) {
          this.wisps = [];
          this.setState(0);
        }
        break;
      }
      case 3: {
        // трясина: уходит в топь и бьёт из-под ног столбами ила, потом встаёт в стороне
        const n = 2 + this.phase;
        const end = 30 + n * 30 + 20;
        if (this.stateT < 26) {
          this.glide(this.cx, floor - 16, 0.12);
          this.alpha = Math.max(0, 1 - this.stateT / 24);
        } else if (this.stateT === 26) {
          this.sunk = true;
          this.alpha = 0;
          sound.sfx('splash', 0.5, 0.7);
          p.parts.burst(this.cx, floor - 2, 12, '#7a9a4a', 2, p.rng, 22, 0.1, 1);
        }
        if (this.stateT >= 30 && this.stateT < 30 + n * 30 && (this.stateT - 30) % 30 === 0) {
          // с упреждением: туда, куда герой бежит
          const gx = Math.max(24, Math.min(p.map.pw - 24, pl.cx + pl.body.vx * 12));
          p.ents.push(new Beam(gx - 11, floor - 210, 22, 210, '#b8f060', 30, 12));
          p.parts.burst(gx, floor - 2, 6, '#7a9a4a', 1.4, p.rng, 20, 0.08, 1);
        }
        if (this.stateT === end) {
          // встаёт подальше от героя
          const side = pl.cx > p.map.pw / 2 ? -1 : 1;
          this.x = Math.max(110, Math.min(p.map.pw - 170, pl.cx + side * 130)) - this.w / 2;
          this.y = floor - 60;
          this.sunk = false;
          sound.sfx('splash', 0.7, 0.7);
          p.parts.burst(this.cx, floor - 2, 14, '#7a9a4a', 2.2, p.rng, 24, 0.1, 1);
        }
        if (this.stateT > end) {
          this.alpha = Math.min(1, (this.stateT - end) / 18);
          if (this.stateT > end + 24) {
            this.alpha = 1;
            this.setState(0);
          }
        }
        break;
      }
      case 4:
        // камышовые колья: встают парами по всей пойме, между парами — узкие просветы; настилы тоже спасают
        this.glide(this.cx, floor - 96, 0.05);
        if (this.stateT === 30) {
          const off = p.rng.int(0, 2);
          let k = 0;
          for (let gx = 112; gx < p.map.pw - 150; gx += 28, k++) {
            if ((k + off) % 3 === 2) continue;
            if (p.map.solidRect(gx - 4, floor - 12, 8, 8)) continue;
            p.ents.push(new IcePatch(gx, floor, '#c8e070', this.phase === 3 ? 170 : 140));
          }
          sound.sfx('growl', 0.8, 0.6);
        }
        if (this.stateT > 56) this.setState(0);
        break;
      case 6:
        // выдохлась после нырка: висит низко — можно достать
        this.glide(this.cx, floor - 30, 0.08);
        if (this.stateT > 62 - this.phase * 8) this.setState(0);
        break;
    }
  }
  /** Запомнить, откуда и куда нырять. */
  private aim(heroX: number): void {
    this.dir = heroX >= this.cx ? 1 : -1;
    this.sx = this.cx;
    this.sy = this.cy;
  }
  /** Смена фазы обрывает приём: проявиться целиком, а огни, что ещё кружили рядом, погасить — иначе они так и висят на месте. */
  override onPhase(p: Play): void {
    this.sunk = false;
    this.alpha = 1;
    for (const { e } of this.wisps) {
      if (e.dead || e.friendly || e.vx !== 0 || e.vy !== 0) continue;
      e.dead = true;
      p.parts.burst(e.cx, e.cy, 5, e.color, 1.4, p.vrng, 14);
    }
    this.wisps = [];
  }
  override die(p: Play): void {
    this.sunk = false;
    this.alpha = 1;
    this.wisps = [];
    super.die(p);
  }
  // ── картинка ──────────────────────────────────────────────
  /** Космы: 17 прядей за спиной и 2 на лицо (Верле, только картинка). */
  private locks = new Locks(AL_LOCKS, 10);
  private locksReady = false;
  /** Наклон тела, рад: в нырке летит головой вперёд. */
  private tiltA = 0;
  /** Растворение при гибели 0..1. */
  private fade = 0;
  /** Рукава-лохмотья: по два с каждой руки (от локтя и от середины предплечья). */
  private rags = new Locks(4, 6);
  /** Локти и кисти: ближняя (x, y, x, y), дальняя (x, y, x, y) — в осях тела. */
  private arms = new Int8Array(8);
  private mouth = 0;
  private ragsReady = false;
  /** Только картинка: сколько ещё кадров морщится от удара. */
  private hurtT = 0;
  /** Сглаженные силы для косм: тяжесть, веер, трепет, тяга назад, демпфирование. */
  private readonly force = Float32Array.of(0.2, 0, 0.02, 0.04, 0.84);

  override update(p: Play): void {
    super.update(p);
    this.dress(p);
  }
  override onHit(p: Play, dmg: number, dir: number, kind: Parameters<Boss['onHit']>[3]): boolean {
    if(this.authored&&this.state!==6)return false;
    const fl = this.flashT;
    const r = this.sunk ? false : super.onHit(p, dmg, dir, kind);
    if (this.flashT === 5 && fl !== 5) {
      // клочья косм и болотная хмарь
      this.hurtT = 22;
      const v = p.vrng;
      for (let i = 0; i < 6; i++) p.parts.spawn(this.cx + v.range(-6, 6), this.y + v.range(2, 14), dir * v.range(0.4, 1.8), v.range(-1.6, 0), 40 + v.int(0, 20), i % 3 ? AL_HAIR : AL_HAIR2, 1, 0.03, PK.LEAF, 0.96);
      for (let i = 0; i < 4; i++) p.parts.spawn(this.cx + v.range(-8, 8), this.cy + v.range(-8, 8), v.range(-0.6, 0.6), v.range(-0.8, -0.2), 34, '#9ad050', 2, -0.01, PK.GLOW, 0.95);
    }
    return r;
  }
  /** Точка в осях тела (x вперёд, y от макушки хитбокса) → мир, с наклоном тела. */
  private local(lx0: number, ly0: number, out: Float32Array): void {
    const lx = this.facing * lx0;
    const ly = ly0 - this.h / 2;
    const c = Math.cos(this.tiltA);
    const s = Math.sin(this.tiltA);
    out[0] = this.cx + lx * c - ly * s;
    out[1] = this.cy + lx * s + ly * c;
  }
  /** Где корень пряди i в мире (повёрнуто вместе с телом). */
  private root(i: number, out: Float32Array): void {
    const f = this.facing;
    const lx = f * AL_ROOT_X[i]!;
    const ly = AL_ROOT_Y[i]! - this.h / 2 + this.headDy();
    const c = Math.cos(this.tiltA);
    const s = Math.sin(this.tiltA);
    out[0] = this.cx + lx * c - ly * s;
    out[1] = this.cy + lx * s + ly * c;
  }
  /** Поза рук (локоть и кисть, ближняя и дальняя) и рот — по состоянию. */
  private albastyPose(): void {
    const t = this.animT;
    const st = this.state;
    const sT = this.stateT;
    const dying = this.dyingT > 0;
    const swoop = !dying && st === 1 && sT >= 34;
    let ne: number, nE: number, nh: number, nH: number, fe: number, fE: number, fh: number, fH: number;
    let mouth = 0;
    const sway = Math.round(Math.sin(t * 0.07));
    const up = this.windup > 0 || this.introT > 0;
    if (dying) {
      const a = Math.sin(this.dyingT * 0.4);
      ne = 8; nE = 10 + Math.round(a * 3); nh = 11; nH = 3 + Math.round(a * 5);
      fe = -8; fE = 10 - Math.round(a * 3); fh = -11; fH = 3 - Math.round(a * 5);
      mouth = 2;
    } else if (swoop) {
      ne = 9; nE = 15; nh = 15; nH = 17;
      fe = 6; fE = 18; fh = 12; fH = 21;
      mouth = 2;
    } else if (st === 2 && sT >= 26) {
      // огни: руки в стороны, ладони вверх
      ne = 9; nE = 15 + sway; nh = 14; nH = 11 + sway;
      fe = -9; fE = 15 - sway; fh = -14; fH = 11 - sway;
      mouth = 1;
    } else if (st === 4 && sT >= 30) {
      // колья: когти вниз, в землю
      ne = 6; nE = 24; nh = 8; nH = 34;
      fe = -6; fE = 24; fh = -8; fH = 34;
      mouth = 2;
    } else if (up || st === 3) {
      ne = 8; nE = 8; nh = 9; nH = 0 + sway;
      fe = -8; fE = 8; fh = -9; fH = 0 - sway;
      mouth = st === 3 ? 0 : 2;
    } else if (st === 6) {
      ne = 5; nE = 23; nh = 5; nH = 31;
      fe = -5; fE = 23; fh = -5; fH = 31;
      mouth = (t >> 4) & 1;
    } else {
      ne = 6; nE = 20; nh = 7 + sway; nH = 27;
      fe = -6; fE = 20; fh = -7 - sway; fH = 27;
    }
    if (this.phase === 3 && mouth === 0) mouth = 1;
    const A = this.arms;
    A[0] = ne;
    A[1] = nE;
    A[2] = nh;
    A[3] = nH;
    A[4] = fe;
    A[5] = fE;
    A[6] = fh;
    A[7] = fH;
    this.mouth = mouth;
  }
  /** Голова поникла (после нырка выдохлась). */
  private headDy(): number {
    return this.state === 6 && this.dyingT === 0 ? 2 : 0;
  }
  /** Только картинка: космы, наклон, хмарь. Визуальный RNG. */
  private dress(p: Play): void {
    const f = this.facing;
    const t = this.animT;
    const st = this.state;
    const dying = this.dyingT > 0;
    const swoop = !dying && st === 1 && this.stateT >= 34;
    const vx = this.x - this.px;
    const vy = this.y - this.py;
    let want = Math.sin(t * 0.03) * 0.05;
    if (swoop) want = f * Math.max(-0.2, Math.min(1.15, 0.55 + 0.7 * Math.atan2(vy, Math.abs(vx) + 0.001)));
    else if (!dying && st === 1) want = -f * 0.18; // замах нырка: откинулась назад
    else if (dying) want = Math.sin(this.dyingT * 0.35) * 0.18 * (1 - this.fade);
    this.tiltA += (want - this.tiltA) * 0.22;
    if (this.hurtT > 0) this.hurtT--;
    if (dying) this.fade = clamp01((this.dyingT - 46) / 60);
    // силы для косм: тяжесть, «веер» от головы, тяга назад и трепет
    let gy = 0.2;
    let fan = 0;
    let fl = 0.02;
    let back = 0.04;
    if (this.windup > 0 || this.introT > 0) {
      gy = 0.05;
      fan = 0.075;
      fl = 0.022;
    }
    if (!dying && st === 2 && this.stateT >= 26) {
      gy = 0;
      fan = 0.07;
      fl = 0.03;
    }
    if (!dying && st === 3) {
      gy = -0.04;
      fan = 0.06;
    }
    let damp = 0.84;
    if (!dying && st === 4 && this.stateT >= 30) {
      // колья: из-под земли тянет вверх — космы встают ровным пламенем, без трепета
      gy = -0.11;
      fan = 0.035;
      fl = 0.006;
      back = 0.01;
      damp = 0.78;
    }
    if (!dying && st === 6) {
      gy = 0.3;
      fl = 0.01;
      back = 0.015;
    }
    if (swoop) {
      gy = 0.06;
      back = 0.02;
    }
    if (dying) {
      gy = 0.02 + this.fade * 0.2;
      fan = 0.12 * (1 - this.fade);
      fl = 0.05;
    }
    if (this.phase === 3) fl *= 1.8;
    // силы не прыгают: после замаха и удара космы плавно опадают, а не бьются «лапшой»
    const F = this.force;
    const kf = dying ? 0.3 : 0.12;
    F[0] = F[0]! + (gy - F[0]!) * kf;
    F[1] = F[1]! + (fan - F[1]!) * kf;
    F[2] = F[2]! + (fl - F[2]!) * kf;
    F[3] = F[3]! + (back - F[3]!) * kf;
    F[4] = F[4]! + (damp - F[4]!) * kf;
    gy = F[0]!;
    fan = F[1]!;
    fl = F[2]!;
    back = F[3]!;
    damp = F[4]!;
    const R0 = AL_TMP;
    // середина головы в мире: от неё расходится веер
    const c = Math.cos(this.tiltA);
    const sn = Math.sin(this.tiltA);
    const hly = 5.5 - this.h / 2 + this.headDy();
    const hcx = this.cx - hly * sn;
    const hcy = this.cy + hly * c;
    if (!this.locksReady) {
      this.locksReady = true;
      // космы жёстче рукавов: изгиб на звено до ~11°, кольцами не завиваются
      this.locks.bend = 1.99;
      this.locks.iters = 3;
      for (let i = 0; i < AL_LOCKS; i++) {
        this.locks.seg[i] = i >= AL_BACK ? 2.4 : 3.4 + hash(i * 7 + 1) * 1.2;
        this.root(i, R0);
        this.locks.reset(i, R0[0]!, R0[1]!, -f * 0.25, 1);
      }
    }
    for (let i = 0; i < AL_LOCKS; i++) {
      this.root(i, R0);
      const front = i >= AL_BACK;
      let dx = R0[0]! - hcx;
      let dy = R0[1]! - hcy;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      const w = Math.sin(t * 0.045 + i * 1.3) * fl + Math.sin(t * 0.11 + i * 0.7) * fl * 0.5;
      const gx = (front ? f * 0.006 : -f * back) + dx * fan + w;
      const g = front ? Math.max(0.12, gy) : gy + dy * fan;
      this.locks.step(i, R0[0]!, R0[1]!, gx, g, damp, this.floorY - 1);
    }
    // рукава висят с рук и полощутся
    this.albastyPose();
    const A = this.arms;
    for (let i = 0; i < 4; i++) {
      const far = i >= 2;
      const o = far ? 4 : 0;
      const mid = (i & 1) === 1;
      const lx = mid ? (A[o]! + A[o + 2]!) / 2 : A[o]!;
      const ly = mid ? (A[o + 1]! + A[o + 3]!) / 2 : A[o + 1]!;
      this.local(lx, ly, R0);
      if (!this.ragsReady) this.rags.reset(i, R0[0]!, R0[1]!, 0, 1);
      this.rags.seg[i] = mid ? 2.2 : 2.8;
      this.rags.step(i, R0[0]!, R0[1]!, -f * 0.03 + Math.sin(t * 0.09 + i * 2.1) * 0.03, swoop ? 0.08 : 0.16, 0.86, this.floorY - 1);
    }
    this.ragsReady = true;
    const v = p.vrng;
    if (dying) {
      // распускается туманом: бледные клочья вверх, космы осыпаются
      if (this.dyingT % 3 === 0) p.parts.spawn(this.cx + v.range(-10, 10), this.y + v.range(0, this.h + 8), v.range(-0.3, 0.3), v.range(-1.1, -0.3), 50, v.chance(0.5) ? '#e8f0c8' : '#b8f060', 2, -0.012, PK.GLOW, 0.96);
      if (this.dyingT % 5 === 0) p.parts.spawn(this.cx + v.range(-8, 8), this.y + v.range(0, 20), v.range(-0.6, 0.6), v.range(-0.4, 0.4), 70, AL_HAIR, 1, 0.02, PK.LEAF, 0.97);
      return;
    }
    // болотная хмарь стекает с подола; в третьей фазе — гуще
    if (!this.sunk && this.alpha > 0.5 && t % (this.phase === 3 ? 5 : 9) === 0) p.parts.spawn(this.cx + v.range(-8, 8), this.y + this.h + v.range(0, 6), v.range(-0.2, 0.2), v.range(0.05, 0.35), 40, v.chance(0.6) ? '#6a8a3a' : '#b8f060', v.chance(0.3) ? 2 : 1, -0.004, PK.GLOW, 0.97);
  }
  override lights(p: Play): void {
    if (this.sunk) return;
    const k = this.alpha * (1 - this.fade);
    p.lightLayer.add(this.cx, this.cy, 54, this.color, 0.5 * k, 0.1);
    // глаза горят отдельно
    p.lightLayer.add(this.cx + this.facing * 2, this.y + 5 + this.headDy(), 12, this.phase === 3 ? '#e8ff70' : this.color, (this.windup > 0 ? 0.9 : 0.5) * k, 0.15);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const vis = this.alpha * (1 - this.fade);
    if (vis <= 0.02) return;
    const f = this.facing;
    const t = this.animT;
    const ph = this.phase;
    const white = this.white;
    const ox = x - this.x;
    const oy = y - this.y;
    ctx.globalAlpha = vis;
    // ── космы за спиной: обводка, тень, светлая прядь сверху
    const hairC = white ? '#ffffff' : ph === 3 ? AL_HAIR3 : AL_HAIR;
    this.hair(ctx, 0, AL_BACK, ox, oy, white, hairC);
    // ── дальний рукав
    this.sleeves(ctx, 2, ox, oy, white, true);
    // ── тело: повёрнуто вокруг середины (в нырке — головой вперёд)
    this.bodyFrame(ctx, x, y, f, white);
    const A = this.arms;
    const ne = A[0]!;
    const nE = A[1]!;
    const nh = A[2]!;
    const nH = A[3]!;
    const fe = A[4]!;
    const fE = A[5]!;
    const fh = A[6]!;
    const fH = A[7]!;
    const hd = this.headDy();
    const br = Math.round(Math.sin(t * 0.06) * 0.6);
    // дальняя рука — темнее
    this.arm(-3, 13 + br, fe, fE, fh, fH, AL_SKIN2);
    // ноги задом наперёд: из-под подола торчат ступни пятками вперёд — верная примета албасты
    {
      const k = Math.round(Math.sin(t * 0.05) * 1);
      R(-2, 35, 1, 4, AL_OUT);
      R(1, 35, 1, 4, AL_OUT);
      R(-1, 35, 1, 3, AL_SKIN2);
      R(2, 35, 1, 3, AL_SKIN2);
      R(-4 + k, 38, 4, 2, AL_OUT);
      R(-1 - k, 38, 4, 2, AL_OUT);
      R(-4 + k, 38, 3, 1, AL_SKIN2);
      R(-1 - k, 38, 3, 1, AL_SKIN);
      D(-5 + k, 39, AL_CLAW);
      D(-2 - k, 39, AL_CLAW);
    }
    // платье: тёмное, книзу шире, по нему бегут складки
    for (let yy = 12; yy < 36; yy++) {
      const k = (yy - 12) / 24;
      const hw = Math.round(4 + k * 4.6);
      const sx = Math.round(Math.sin(t * 0.08 + yy * 0.25) * k * 1.4);
      R(sx - hw - 1, yy, hw * 2 + 2, 1, AL_OUT);
      R(sx - hw, yy, hw * 2, 1, yy < 15 ? AL_ROBE2 : AL_ROBE);
      // складки
      R(sx - 2 + Math.round(k * -2), yy, 1, 1, AL_FOLD);
      if (yy > 18) R(sx + 2 + Math.round(k * 2), yy, 1, 1, AL_FOLD);
      if (yy > 24) R(sx - hw + 1, yy, 1, 1, AL_ROBE2);
      // ворот и вырез
      if (yy < 15) R(-1, yy, 3, 1, AL_SKIN2);
    }
    // лохмотья подола: рваные полосы, тают книзу
    for (let band = 0; band < 3; band++) {
      ctx.globalAlpha = vis * (band === 0 ? 1 : band === 1 ? 0.6 : 0.28);
      for (let c = -8; c <= 7; c += 2) {
        const len = 3 + Math.round(hash(c * 13 + 5) * 7) + (ph - 1) * 2;
        const y0 = 36 + band * 4;
        if (len <= band * 4) continue;
        const h = Math.min(4, len - band * 4);
        const s = Math.round(Math.sin(t * 0.11 + c * 0.9 + band) * (1 + band * 0.7));
        R(c + s, y0, 2, h, (c >> 1) & 1 ? AL_ROBE : AL_HEM);
      }
    }
    ctx.globalAlpha = vis;
    ctx.restore();
    // ── ближний рукав, рука и голова
    this.sleeves(ctx, 0, ox, oy, white, false);
    this.bodyFrame(ctx, x, y, f, white);
    this.arm(3, 13 + br, ne, nE, nh, nH, AL_SKIN);
    // шея и голова: вытянутая, с острым подбородком
    R(-1, 10 + hd, 3, 3, AL_SKIN2);
    const hx = hd > 0 ? 1 : 0;
    const y0 = hd;
    E(hx, 5.5 + y0, 5.5, 7, AL_OUT);
    E(hx, 5.5 + y0, 4.5, 6.2, AL_SKIN);
    R(hx, 12 + y0, 2, 1, AL_SKIN2);
    D(hx + 1, 13 + y0, AL_OUT);
    // впалые щёки, скулы, висок
    R(hx - 3, 7 + y0, 1, 3, AL_SKIN2);
    D(hx + 3, 8 + y0, AL_SKIN2);
    D(hx - 4, 5 + y0, AL_SKIN2);
    this.face(hx, y0, ph);
    // нос крючком в профиль
    D(hx + 4, 6 + y0, AL_SKIN);
    D(hx + 5, 7 + y0, AL_SKIN2);
    D(hx + 5, 6 + y0, AL_OUT);
    // темя: космы расчёсаны на пробор
    R(hx - 4, -1 + y0, 8, 2, white ? '#ffffff' : hairC);
    R(hx - 6, 1 + y0, 4, 3, white ? '#ffffff' : hairC);
    R(hx - 6, 4 + y0, 2, 4, AL_HAIR2);
    D(hx + 1, -1 + y0, AL_HAIR2);
    D(hx + 3, 0 + y0, AL_HAIR2);
    ctx.restore();
    // ── две пряди на лицо — поверх
    this.hair(ctx, AL_BACK, AL_LOCKS, ox, oy, white, hairC);
    ctx.globalAlpha = 1;
    this.mark(x, y);
    this.bang(ctx, x + this.w / 2, y - 8);
  }
  /**
   * Лицо по настроению: 0 хитрая ухмылка, 1 ярость (замах), 2 вопль (нырок, колья), 3 выдохлась,
   * 4 морщится от удара, 5 последний вой, 6 оскал (держит огни, третья фаза).
   */
  private face(hx: number, y: number, ph: number): void {
    const st = this.state;
    const mouth = this.mouth;
    let face = 0;
    if (this.dyingT > 0) face = 5;
    else if (this.hurtT > 0) face = 4;
    else if (st === 6) face = 3;
    else if (this.windup > 0 || this.introT > 0) face = 1;
    else if (mouth === 2) face = 2;
    else if (mouth === 1) face = 6;
    const eye = this.windup > 0 ? '#ffffff' : ph === 3 ? '#e8ff70' : this.color;
    const MAW = '#120806';
    switch (face) {
      case 1: // ярость: глаза-угли в глубоких ямах, брови клином, оскал
        R(hx - 3, 3 + y, 3, 3, AL_SOCKET);
        R(hx + 2, 3 + y, 3, 3, AL_SOCKET);
        R(hx - 2, 4 + y, 2, 1, eye);
        R(hx + 2, 4 + y, 2, 1, eye);
        D(hx - 2, 5 + y, eye);
        D(hx + 3, 5 + y, eye);
        D(hx - 4, 1 + y, AL_OUT);
        D(hx - 3, 2 + y, AL_OUT);
        D(hx - 2, 2 + y, AL_OUT);
        D(hx - 1, 3 + y, AL_OUT);
        D(hx + 2, 3 + y, AL_OUT);
        D(hx + 3, 2 + y, AL_OUT);
        D(hx + 4, 2 + y, AL_OUT);
        D(hx + 5, 1 + y, AL_OUT);
        D(hx + 3, 6 + y, AL_SKIN2);
        R(hx - 1, 8 + y, 4, 2, MAW);
        D(hx - 1, 8 + y, AL_CLAW);
        D(hx + 2, 8 + y, AL_CLAW);
        D(hx, 9 + y, AL_CLAW);
        break;
      case 2: // вопль: челюсть отвисла до груди, глаза — точки
        R(hx - 3, 3 + y, 3, 3, AL_SOCKET);
        R(hx + 2, 3 + y, 3, 3, AL_SOCKET);
        D(hx - 2, 4 + y, eye);
        D(hx + 3, 4 + y, eye);
        D(hx - 3, 2 + y, AL_OUT);
        D(hx - 2, 1 + y, AL_OUT);
        D(hx - 1, 2 + y, AL_OUT);
        D(hx + 2, 2 + y, AL_OUT);
        D(hx + 3, 1 + y, AL_OUT);
        D(hx + 4, 2 + y, AL_OUT);
        R(hx - 2, 12 + y, 6, 3, AL_OUT);
        R(hx - 1, 13 + y, 4, 1, AL_SKIN2);
        R(hx - 1, 8 + y, 4, 5, MAW);
        R(hx - 1, 8 + y, 1, 2, AL_CLAW);
        R(hx + 2, 8 + y, 1, 2, AL_CLAW);
        D(hx, 12 + y, AL_CLAW);
        D(hx + 2, 12 + y, AL_CLAW);
        break;
      case 3: {
        // выдохлась: веки опущены, рот хватает воздух, язык
        const k = (this.animT >> 3) & 1;
        R(hx - 2, 5 + y, 2, 1, AL_SOCKET);
        R(hx + 2, 5 + y, 2, 1, AL_SOCKET);
        D(hx - 1, 5 + y, eye);
        D(hx + 3, 5 + y, eye);
        D(hx - 3, 4 + y, AL_SKIN2);
        D(hx + 4, 4 + y, AL_SKIN2);
        R(hx, 9 + y, 2, 2 + k, MAW);
        D(hx + 1, 10 + y + k, '#8a3a40');
        break;
      }
      case 4: // больно: глаза зажмурены «> <», зубы стиснуты
        D(hx - 3, 3 + y, AL_OUT);
        D(hx - 2, 4 + y, AL_OUT);
        D(hx - 3, 5 + y, AL_OUT);
        D(hx + 3, 3 + y, AL_OUT);
        D(hx + 2, 4 + y, AL_OUT);
        D(hx + 3, 5 + y, AL_OUT);
        R(hx - 2, 8 + y, 5, 3, AL_OUT);
        R(hx - 1, 9 + y, 3, 1, AL_CLAW);
        D(hx - 4, 4 + y, AL_SKIN2);
        break;
      case 5: // последний вой: пустые глазницы, брови домиком, рот-труба
        R(hx - 2, 4 + y, 2, 3, AL_SOCKET);
        R(hx + 2, 4 + y, 2, 3, AL_SOCKET);
        D(hx - 3, 3 + y, AL_OUT);
        D(hx - 2, 2 + y, AL_OUT);
        D(hx + 3, 2 + y, AL_OUT);
        D(hx + 4, 3 + y, AL_OUT);
        R(hx - 1, 12 + y, 4, 2, AL_OUT);
        R(hx - 1, 8 + y, 3, 5, AL_OUT);
        R(hx, 9 + y, 1, 4, MAW);
        break;
      case 6: // оскал: глаза-щёлки горят, улыбка до ушей
        R(hx - 2, 4 + y, 2, 2, AL_SOCKET);
        R(hx + 2, 4 + y, 2, 2, AL_SOCKET);
        R(hx - 2, 4 + y, 2, 1, eye);
        R(hx + 2, 4 + y, 2, 1, eye);
        D(hx - 3, 2 + y, AL_OUT);
        D(hx - 2, 2 + y, AL_OUT);
        D(hx - 1, 3 + y, AL_OUT);
        D(hx + 2, 3 + y, AL_OUT);
        D(hx + 3, 2 + y, AL_OUT);
        D(hx + 4, 2 + y, AL_OUT);
        R(hx - 2, 9 + y, 5, 1, MAW);
        D(hx - 3, 8 + y, AL_OUT);
        D(hx + 3, 8 + y, AL_OUT);
        D(hx - 1, 9 + y, AL_CLAW);
        D(hx + 1, 9 + y, AL_CLAW);
        break;
      default: // хитрая: веки тяжёлые, глаз-огонёк снизу, кривая ухмылка с клыком
        R(hx - 2, 4 + y, 2, 2, AL_SOCKET);
        R(hx + 2, 4 + y, 2, 2, AL_SOCKET);
        R(hx - 2, 4 + y, 2, 1, AL_SKIN2);
        R(hx + 2, 4 + y, 2, 1, AL_SKIN2);
        D(hx - 1, 5 + y, eye);
        D(hx + 3, 5 + y, eye);
        D(hx - 3, 2 + y, AL_OUT);
        D(hx - 2, 2 + y, AL_OUT);
        D(hx - 1, 3 + y, AL_OUT);
        D(hx + 2, 3 + y, AL_OUT);
        D(hx + 3, 2 + y, AL_OUT);
        D(hx + 4, 2 + y, AL_OUT);
        R(hx - 1, 9 + y, 3, 1, AL_OUT);
        D(hx + 2, 8 + y, AL_OUT);
        D(hx + 1, 10 + y, AL_CLAW);
    }
    if (ph === 3 && face !== 5) {
      // третья фаза: по щеке пошли светящиеся трещины
      D(hx - 4, 6 + y, '#e8ff70');
      D(hx - 3, 7 + y, '#e8ff70');
      D(hx - 3, 8 + y, '#c8e860');
      D(hx - 2, 10 + y, '#c8e860');
    }
  }
  /** Повернуть холст в оси тела и поставить кисть на макушку хитбокса. */
  private bodyFrame(ctx: CanvasRenderingContext2D, x: number, y: number, f: number, white: boolean): void {
    ctx.save();
    ctx.translate(x + this.w / 2, y + this.h / 2);
    if (this.tiltA !== 0) ctx.rotate(this.tiltA);
    penAt(ctx, 0, -this.h / 2, f, white);
  }
  /** Два рукава-лохмотья с руки (from = 0 ближняя, 2 дальняя). */
  private sleeves(ctx: CanvasRenderingContext2D, from: number, ox: number, oy: number, white: boolean, far: boolean): void {
    ctx.beginPath();
    for (let i = from; i < from + 2; i++) this.rags.path(ctx, i, ox, oy, 3.2, 0.6, 0.4);
    ctx.fillStyle = white ? '#ffffff' : AL_OUT;
    ctx.fill();
    ctx.beginPath();
    for (let i = from; i < from + 2; i++) this.rags.path(ctx, i, ox, oy, 3.2, 0.6, 0);
    ctx.fillStyle = white ? '#ffffff' : far ? AL_HEM : AL_ROBE2;
    ctx.fill();
  }
  /** Пряди с from по to: обводка, тень, свет. */
  private hair(ctx: CanvasRenderingContext2D, from: number, to: number, ox: number, oy: number, white: boolean, col: string): void {
    const o = 0.4;
    ctx.beginPath();
    for (let i = from; i < to; i++) this.locks.path(ctx, i, ox, oy, 1.7, 0.35, o);
    ctx.fillStyle = white ? '#ffffff' : AL_HAIRO;
    ctx.fill();
    ctx.beginPath();
    for (let i = from; i < to; i++) this.locks.path(ctx, i, ox, oy, 1.7, 0.35, 0);
    ctx.fillStyle = white ? '#ffffff' : AL_HAIR2;
    ctx.fill();
    ctx.beginPath();
    for (let i = from; i < to; i += i < AL_BACK ? 2 : 1) this.locks.path(ctx, i, ox, oy, 0.8, 0.2, 0, 1);
    ctx.fillStyle = col;
    ctx.fill();
  }
  /** Рука: плечо (sx, sy) → локоть → кисть с тремя когтями. */
  private arm(sx: number, sy: number, ex: number, ey: number, hx: number, hy: number, skin: string): void {
    L(sx - 1, sy - 1, ex - 1, ey - 1, AL_OUT, 3);
    L(ex - 1, ey - 1, hx - 1, hy - 1, AL_OUT, 3);
    L(sx, sy, ex, ey, skin, 1);
    L(ex, ey, hx, hy, skin, 1);
    // когти — продолжение предплечья, веером
    const dx = hx - ex;
    const dy = hy - ey;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    R(hx - 1, hy - 1, 3, 3, AL_OUT);
    D(hx, hy, skin);
    for (let k = -1; k <= 1; k++) {
      const cx = hx + ux * 4 - uy * k * 1.8;
      const cy = hy + uy * 4 + ux * k * 1.8;
      L(hx + ux, hy + uy, cx, cy, AL_CLAW, 1);
    }
  }
  /** Блик «вот сейчас» перед ударом — на ближнем глазу (голова поворачивается вместе с телом). */
  protected override glow(_ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    this.local(3, 5 + this.headDy(), AL_TMP);
    this.cue(AL_TMP[0]! - this.x + x, AL_TMP[1]! - this.y + y);
  }
  override renderFx(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    super.renderFx(ctx, p, camX, camY);
    if (this.dyingT > 0) return;
    if(this.authored){
      if(expedition&&!atlas&&!p.rush&&p.bossActive===this&&this.awake&&!this.introT&&
        this.state===1&&this.stateT<34&&this.windup>0){
        drawHeartLungeTell(ctx,this.authoredFrom,this.floorY-29,Math.sign(this.authoredTo-this.authoredFrom),
          this.stateT,camX,camY,(x,y)=>p.map.at(x,y)===T.EMPTY);
      }
      return;
    }
    if (this.state === 2) {
      // нити от ладоней к огням, что ещё кружат: она их держит
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = '#d8ff90';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (const w of this.wisps) {
        if (w.e.dead || this.stateT >= w.at) continue;
        const side = w.e.cx > this.cx ? 1 : -1;
        const hx = this.cx + side * 14 - camX;
        const hy = this.y + 12 - camY;
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo((hx + w.e.cx - camX) / 2, hy - 8, w.e.cx - camX, w.e.cy - camY);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (!this.sunk) return;
    // круги на топи и пузыри: она где-то под ногами
    const pl = p.player;
    const cx = pl.cx - camX;
    const fy = this.floorY - camY - 2;
    ctx.fillStyle = this.color;
    for (let ring = 0; ring < 2; ring++) {
      const ph = (this.animT + ring * 15) % 30;
      const r = 6 + ph * 0.6;
      ctx.globalAlpha = Math.max(0, 0.55 - ph / 60);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * r * 1.6), Math.round(fy + Math.sin(a) * r * 0.35), 2, 1);
      }
    }
    // пузыри
    ctx.globalAlpha = 0.7;
    for (let i = 0; i < 3; i++) {
      const k = ((this.animT + i * 11) % 33) / 33;
      ctx.fillRect(Math.round(cx + (hash(i * 3 + ((this.animT / 33) | 0)) - 0.5) * 20), Math.round(fy - k * 6), 1, 1);
    }
    ctx.globalAlpha = 1;
  }
}

const AL_LOCKS = 19;
const AL_BACK = 17;
/** Корни косм на голове: x вперёд, y от макушки хитбокса. 17 за спиной, 2 на лицо. */
const AL_ROOT_X = new Float32Array(AL_LOCKS);
const AL_ROOT_Y = new Float32Array(AL_LOCKS);
for (let i = 0; i < AL_BACK; i++) {
  const th = 0.4 + (i * 2.6) / (AL_BACK - 1);
  AL_ROOT_X[i] = Math.cos(th) * 4.6;
  AL_ROOT_Y[i] = 5.5 - Math.sin(th) * 6;
}
AL_ROOT_X[AL_BACK] = 4;
AL_ROOT_Y[AL_BACK] = 1.5;
AL_ROOT_X[AL_BACK + 1] = -3;
AL_ROOT_Y[AL_BACK + 1] = 1;
const AL_TMP = new Float32Array(2);
const AL_OUT = '#0a1006';
const AL_SKIN = '#c8d4aa';
const AL_SKIN2 = '#8e9c78';
const AL_SOCKET = '#1a2210';
const AL_CLAW = '#f2fadc';
const AL_ROBE = '#1c2a14';
const AL_ROBE2 = '#2c3e1e';
const AL_FOLD = '#3e5428';
const AL_HEM = '#121c0c';
const AL_HAIR = '#ece0a0';
const AL_HAIR2 = '#a89856';
const AL_HAIR3 = '#e4f4a0';
const AL_HAIRO = '#4a4420';

BOSS_TYPES.boar = Boar;
BOSS_TYPES.albasty = Albasty;
