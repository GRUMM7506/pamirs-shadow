/**
 * Полубоссы: по одному своему чудищу на каждую локацию.
 * У каждого три приёма. Два доступны сразу, третий открывается на половине здоровья.
 * Любой приём начинается замахом и кончается передышкой: тогда зверь открыт.
 * Побеждённый не возвращается (флаг `elite:<вид>`). Полоски здоровья у них нет ни на одной сложности.
 */
import { TILE } from '../../config';
import { cyc } from '../../gfx/enemysprites';
import type { MobFrame } from '../../gfx/mobpaint';
import { sound } from '../../audio/sound';
import { isSolid, T } from '../../engine/tilemap';
import { t } from '../../ui/i18n';
import type { HitKind } from '../entity';
import type { Play } from '../play';
import { Enemy, ENEMY_TYPES } from './enemies';
import { Shot } from './items';

interface Move {
  /** Кадры замаха, приёма и передышки. */
  wind: string;
  pose: string;
  /** Длина замаха и передышки в кадрах. */
  tell: number;
  rest: number;
  /** С какого расстояния до героя (по горизонтали) приём имеет смысл. */
  from: number;
  to: number;
  /** Кадр приёма; true — приём закончен. */
  act: (p: Play, n: number) => boolean;
}

const PROWL = 0, WIND = 1, ACT = 2, REST = 3;

export abstract class Elite extends Enemy {
  abstract readonly kind: string;
  abstract readonly title: string;
  protected abstract moves: Move[];
  protected tint = '#ffd46b';
  protected speed = 0.5;
  protected cur: Move | null = null;
  private last: Move | null = null;
  protected awake = false;
  /** Счётчик внутри приёма: отскоки, номер удара. */
  protected beat = 0;
  /** Сколько ещё отдыхать: о стену зверь оглушается дольше. */
  protected restT = 0;

  constructor(p: Play, tx: number, ty: number, w: number, h: number, hp: number, look: string) {
    super(p, tx, ty, w, h, hp);
    this.brute = true;
    this.anim = look;
    this.mobLook = look;
    this.coins = 36;
  }

  get rage(): boolean {
    return this.hp <= this.maxHp / 2;
  }

  override pose(): MobFrame {
    const f = this.lookKit.f;
    if (this.state === WIND && this.cur) return f[this.cur.wind]![0]!;
    if (this.state === ACT && this.cur) return cyc(f[this.cur.pose]!, this.animT, 4);
    if (this.hurtPose) return f['hurt']![0]!;
    if (this.state === REST) return f['rest']![0]!;
    return Math.abs(this.x - this.px) > 0.1 ? cyc(f['walk']!, this.animT, 8) : f['walk']![0]!;
  }

  /** Тяжёлый: удар сбивает шаг, но не отбрасывает и не держит в оглушении. */
  override onHit(p: Play, dmg: number, dir: number, kind: HitKind): boolean {
    const before = this.hp, was = this.rage;
    const hit = super.onHit(p, dmg, dir, kind);
    if (!hit || this.hp === before || this.dead) return hit;
    this.stun = Math.min(this.stun, 3);
    this.vx *= 0.3;
    this.vy = Math.max(this.vy, 0);
    this.awake = true;
    if (!was && this.rage) {
      // озверел: на миг замирает, дальше бьёт и третьим приёмом
      p.shake(4, 16);
      p.parts.burst(this.cx, this.cy, 20, this.tint, 2.6, p.rng, 28, 0.03);
      sound.sfx('growl', 0.6, 0.9);
      if (this.state !== ACT) this.relax(30);
    }
    return hit;
  }

  override die(p: Play): void {
    super.die(p);
    p.save.flags[`elite:${this.kind}`] = 1;
    p.shake(6, 28);
    p.toastMsg(t('Повержен') + ': ' + t(this.title), this.tint);
  }

  protected override trailing(): boolean {
    return this.state === ACT && Math.abs(this.vx) > 2;
  }

  /** Шаг по ровному месту: стена или обрыв останавливают. true — упёрся. */
  protected stride(p: Play, vx: number): boolean {
    const d = Math.sign(vx);
    if (this.edgeAhead(p, d)) return true;
    return this.move(p, vx, 0)[0];
  }
  protected relax(n: number): void {
    this.setState(REST);
    this.restT = n;
    this.windup = 0;
    this.vx = 0;
  }
  /** Две волны по земле. */
  protected waves(p: Play, v: number, c = this.tint): void {
    p.shake(4, 14);
    sound.sfx('slam');
    for (const s of [-1, 1]) p.ents.push(new Shot(this.cx + s * (this.w / 2 + 2), this.y + this.h - 4, s * v, 0, 0, c));
  }
  /** Навесом в сторону героя: n снарядов с разным разлётом. */
  protected lob(p: Play, n: number, c = this.tint): void {
    sound.sfx('swing', 0.8);
    const far = Math.min(3, Math.abs(p.player.cx - this.cx) / 46);
    for (let i = 0; i < n; i++) p.ents.push(new Shot(this.cx + this.facing * 8, this.y + 2, this.facing * Math.max(0.5, far + (i - (n - 1) / 2) * 0.75), -3.8, 0.17, c));
  }
  protected face(p: Play): void {
    this.facing = p.player.cx > this.cx ? 1 : -1;
  }
  /** Прыжок к герою; true — приземлился. */
  protected leap(p: Play, n: number, up: number): boolean {
    if (n === 1) {
      this.face(p);
      this.vy = -up;
      // время полёта задаёт горизонтальную скорость: приземление там, где герой стоял при толчке
      this.vx = Math.max(-3.4, Math.min(3.4, (p.player.cx - this.cx) / ((up * 2) / 0.35)));
      this.y -= 1;
      sound.sfx('swing', 0.6);
    }
    const ahead = p.map.at(this.cx + Math.sign(this.vx) * (this.w / 2 + 4), this.y + this.h + 20);
    if (this.move(p, this.vx, 0)[0] || (this.vy > 0 && !isSolid(ahead) && ahead !== T.ONEWAY)) this.vx = 0;
    return n > 6 && this.vy >= 0 && this.onGround(p);
  }

  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player, dx = pl.cx - this.cx, near = Math.abs(dx);
    if (!this.awake) {
      if (near < 190 && Math.abs(pl.cy - this.cy) < 70) {
        this.awake = true;
        p.toastMsg(t(this.title), this.tint);
        sound.sfx('growl', 0.7, 0.8);
        this.setState(PROWL);
      }
    } else if (this.state === PROWL) {
      this.face(p);
      // ушёл далеко — возвращается на своё место и засыпает
      if (near > 340 || Math.abs(pl.cy - this.cy) > 130) {
        const home = this.homeX - this.x;
        if (Math.abs(home) > 4) {
          this.facing = Math.sign(home);
          this.stride(p, this.facing * this.speed);
        } else this.awake = false;
      } else {
        if (near > this.w / 2 + 26) this.stride(p, this.facing * this.speed);
        if (this.stateT > (this.rage ? 26 : 44) && Math.abs(pl.cy - this.cy) < 64) this.choose(p, near);
      }
    } else if (this.state === WIND) {
      if (this.stateT >= this.cur!.tell) {
        this.setState(ACT);
        this.beat = 0;
      }
    } else if (this.state === ACT) {
      if (this.cur!.act(p, this.stateT)) this.relax(this.restT || Math.round(this.cur!.rest * (this.rage ? 0.75 : 1)));
    } else if (this.stateT > this.restT) {
      this.restT = 0;
      this.setState(PROWL);
    }
    this.fall(p);
  }
  protected fall(p: Play): void {
    this.gravity(p);
  }

  private choose(p: Play, near: number): void {
    const open = this.moves.slice(0, this.rage ? 3 : 2).filter((m) => near >= m.from && near <= m.to);
    // один и тот же приём дважды подряд — только если другого нет
    const fresh = open.filter((m) => m !== this.last);
    const pool = fresh.length ? fresh : open;
    if (!pool.length) return;
    this.begin(pool[p.rng.int(0, pool.length - 1)]!);
  }
  protected begin(m: Move): void {
    this.cur = this.last = m;
    this.restT = 0;
    this.setState(WIND);
    this.windup = m.tell;
    sound.sfx('windup', 0.7, 0.7);
  }

  protected override dazzled(): void {
    // ослеплён: приём сорван, но передышка короткая
    if (this.state !== PROWL) this.relax(20);
  }
  override lights(p: Play): void {
    super.lights(p);
    if (this.awake) p.lightLayer.add(this.cx, this.cy, 34, this.tint, 0.25);
  }
}

/** Город. Уборочная машина, забытая в метро: метёт всё, что движется. */
class Sweeper extends Elite {
  readonly kind = 'sweeper';
  readonly title = 'Ржавый дворник';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 24, 22, 20, 'sweeper');
    this.tint = '#ffb05a';
  }
  private sweep = (p: Play, passes: number): boolean => {
    this.vx = this.facing * 2.7;
    if (this.stateT % 4 === 0) p.parts.spawn(this.cx - this.facing * 12, this.y + this.h - 1, -this.facing, -0.6, 18, '#b49a74', 2, 0.02);
    if (!this.stride(p, this.vx) && this.stateT < 60) return false;
    if (++this.beat >= passes) {
      this.restT = 62;
      return true;
    }
    this.facing *= -1;
    this.stateT = 0;
    return false;
  };
  protected moves: Move[] = [
    { wind: 'wind', pose: 'rush', tell: 36, rest: 50, from: 0, to: 220, act: (p) => this.sweep(p, 1) },
    { wind: 'load', pose: 'toss', tell: 32, rest: 40, from: 60, to: 260, act: (p, n) => {
      if (n === 1) this.lob(p, 3);
      return n > 14;
    } },
    { wind: 'wind', pose: 'rush', tell: 30, rest: 60, from: 0, to: 220, act: (p) => this.sweep(p, 2) },
  ];
}

/** Варзоб. Зверь под валуном: сворачивается и катится. */
class Rockmaw extends Elite {
  readonly kind = 'rockmaw';
  readonly title = 'Камнегрыз';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 24, 20, 22, 'rockmaw');
    this.tint = '#c8f070';
  }
  protected moves: Move[] = [
    { wind: 'wind', pose: 'roll', tell: 38, rest: 64, from: 0, to: 230, act: (p, n) => {
      this.vx = this.facing * (2.6 + (this.rage ? 0.5 : 0));
      if (n % 5 === 0) p.parts.spawn(this.cx, this.y + this.h - 1, -this.facing * 0.8, -1, 16, '#8e7c76', 2, 0.1);
      if (!this.stride(p, this.vx) && n < 100) return false;
      // отскочил один раз и покатился назад
      if (this.beat++ > 0 || n >= 100) return true;
      this.facing *= -1;
      this.stateT = 20;
      p.shake(3, 8);
      sound.sfx('slam', 1.2, 0.6);
      return false;
    } },
    { wind: 'rear', pose: 'slam', tell: 34, rest: 44, from: 0, to: 130, act: (p, n) => {
      if (n === 1) this.waves(p, 2.3);
      return n > 16;
    } },
    { wind: 'rear', pose: 'roll', tell: 30, rest: 56, from: 50, to: 220, act: (p, n) => {
      if (!this.leap(p, n, 6)) return false;
      this.waves(p, 2.6);
      return true;
    } },
  ];
}

/** Озеро. Длинноногая тень, которая бьёт клювом. */
class Heron extends Elite {
  readonly kind = 'heron';
  readonly title = 'Цапля-тень';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 14, 30, 20, 'heron');
    this.tint = '#7ff0e8';
    this.speed = 0.8;
  }
  protected moves: Move[] = [
    { wind: 'wind', pose: 'peck', tell: 26, rest: 46, from: 0, to: 110, act: (p, n) => {
      // два укола: после первого доворачивается
      const k = n % 26;
      if (k === 0) this.face(p);
      if (k > 0 && k < 12) this.vx = this.facing * 3.3;
      else this.vx = 0;
      if (this.vx) this.stride(p, this.vx);
      return n > 40;
    } },
    { wind: 'crouch', pose: 'dive', tell: 30, rest: 48, from: 70, to: 240, act: (p, n) => {
      if (!this.leap(p, n, 7)) return false;
      p.shake(3, 10);
      sound.sfx('slam', 1.3, 0.7);
      return true;
    } },
    { wind: 'crouch', pose: 'fan', tell: 34, rest: 50, from: 40, to: 260, act: (p, n) => {
      // перья веером: нижнее перепрыгнуть, под верхними стоять
      if (n === 1 || n === 20) {
        this.face(p);
        sound.sfx('swing', 1.3);
        for (const vy of [0, -0.7, -1.4]) p.ents.push(new Shot(this.cx + this.facing * 10, this.y + this.h - 8, this.facing * 2.6, vy, 0, this.tint));
      }
      return n > 30;
    } },
  ];
}

/** Ашт. Скорпион в соляной корке. */
class Scorpion extends Elite {
  readonly kind = 'scorpion';
  readonly title = 'Соляной скорпион';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 30, 15, 22, 'scorpion');
    this.tint = '#fff0c8';
    this.speed = 0.65;
  }
  protected moves: Move[] = [
    { wind: 'wind', pose: 'claw', tell: 28, rest: 48, from: 0, to: 140, act: (p, n) => {
      this.vx = this.facing * 3;
      return this.stride(p, this.vx) || n > 26;
    } },
    { wind: 'sting', pose: 'spit', tell: 34, rest: 44, from: 50, to: 260, act: (p, n) => {
      if (n === 1 || n === 18) this.lob(p, 2);
      return n > 28;
    } },
    { wind: 'sting', pose: 'claw', tell: 30, rest: 54, from: 0, to: 200, act: (p, n) => {
      // пятится, хлещет хвостом о землю и бросается следом за волной
      if (n === 1) this.waves(p, 2.8);
      if (n < 22) return false;
      this.vx = this.facing * 3.2;
      return this.stride(p, this.vx) || n > 50;
    } },
  ];
}

/** Руины. Боевой слон с согдийской росписи, слепленный из глины. */
class ClayElephant extends Elite {
  readonly kind = 'elephant';
  readonly title = 'Глиняный слон';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 36, 30, 28, 'elephant');
    this.tint = '#ffc070';
    this.speed = 0.35;
  }
  protected moves: Move[] = [
    { wind: 'wind', pose: 'charge', tell: 44, rest: 70, from: 0, to: 260, act: (p, n) => {
      this.vx = this.facing * Math.min(3, 1 + n * 0.08);
      if (n % 9 === 0) p.shake(1, 4);
      if (this.stride(p, this.vx)) {
        p.shake(6, 20);
        sound.sfx('slam', 0.8);
        this.restT = 84;
        return true;
      }
      return n > 74;
    } },
    { wind: 'rear', pose: 'slam', tell: 40, rest: 54, from: 0, to: 150, act: (p, n) => {
      if (n === 1) this.waves(p, 2.2);
      return n > 20;
    } },
    { wind: 'trunk', pose: 'spray', tell: 36, rest: 56, from: 50, to: 260, act: (p, n) => {
      if (n % 12 === 1 && n < 40) this.lob(p, 1);
      return n > 44;
    } },
  ];
}

/** Пещеры. Слепой землекоп: уходит под пол и выныривает под ногами. */
class Digger extends Elite {
  readonly kind = 'digger';
  readonly title = 'Слепой копатель';
  /** Под землёй: не бьётся и не ранит. */
  private under = false;
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 24, 18, 22, 'digger');
    this.tint = '#b89cff';
    this.speed = 0.55;
  }
  private sink(on: boolean): void {
    this.under = on;
    this.hittable = !on;
    this.touchDamage = on ? 0 : 1;
  }
  override onLit(p: Play): void {
    if (!this.under) super.onLit(p);
  }
  protected override relax(n: number): void {
    this.sink(false);
    super.relax(n);
  }
  protected override contactShadow(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    if (!this.under) super.contactShadow(ctx, x, y);
  }
  override renderEmit(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.under) super.renderEmit(ctx, p, x, y);
  }
  private tunnel = (p: Play, n: number): boolean => {
    if (this.beat === 0) {
      this.sink(true);
      const dx = p.player.cx - this.cx;
      if (Math.abs(dx) > 5 && n < 110) this.stride(p, Math.sign(dx) * 2.1);
      else {
        this.beat = 1;
        this.stateT = 0;
      }
      if (n % 3 === 0) p.parts.spawn(this.cx, this.y + this.h - 1, p.vrng.range(-0.6, 0.6), -1, 16, '#6a5a80', 2, 0.1);
      return false;
    }
    if (this.beat === 1) {
      // замер под героем: земля дрожит треть секунды, отсюда надо уйти
      if (n % 2 === 0) p.parts.spawn(this.cx + p.vrng.range(-12, 12), this.y + this.h - 1, 0, -2.2, 18, this.tint, 2, 0.1);
      if (n === 1) sound.sfx('windup', 0.5, 0.9);
      if (n < 26) return false;
      this.beat = 2;
      this.stateT = 0;
      this.sink(false);
      this.vy = -5;
      this.y -= 1;
      p.shake(5, 16);
      sound.sfx('slam', 0.9);
      for (const s of [-1, 1]) p.ents.push(new Shot(this.cx + s * 10, this.y, s * 1.5, -3.6, 0.17, this.tint));
      return false;
    }
    return n > 8 && this.onGround(p);
  };
  protected moves: Move[] = [
    { wind: 'dig', pose: 'burrow', tell: 28, rest: 62, from: 30, to: 260, act: (p, n) => this.tunnel(p, n) },
    { wind: 'wind', pose: 'swipe', tell: 26, rest: 46, from: 0, to: 90, act: (p, n) => {
      this.vx = this.facing * 2.8;
      return this.stride(p, this.vx) || n > 18;
    } },
    { wind: 'dig', pose: 'swipe', tell: 32, rest: 50, from: 40, to: 260, act: (p, n) => {
      if (n === 1) this.lob(p, 4);
      return n > 18;
    } },
  ];
  override pose(): MobFrame {
    if (this.state === ACT && this.cur?.pose === 'burrow' && this.beat === 2) return this.lookKit.f['leap']![0]!;
    return super.pose();
  }
}

/** Изнанка. Кадр, который не досмонтировали: пропадает и встаёт с другой стороны. */
class BrokenFrame extends Elite {
  readonly kind = 'frame';
  readonly title = 'Битый кадр';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 18, 26, 27, 'frame');
    this.tint = '#5ef0e0';
    this.speed = 0.7;
  }
  /** Место в рост за спиной героя; нет — остаётся где стоял. */
  private jump(p: Play): void {
    const pl = p.player, side = pl.facing > 0 ? -1 : 1;
    for (const d of [side * 62, -side * 62, side * 90]) {
      const x = Math.round(pl.cx + d - this.w / 2);
      if (p.map.solidRect(x, this.y, this.w, this.h) || !p.map.solidRect(x, this.y + 1, this.w, this.h)) continue;
      // между новым местом и героем не должно быть стены
      let clear = true;
      for (let c = Math.min(x, pl.cx); c < Math.max(x, pl.cx); c += TILE / 2) if (isSolid(p.map.at(c, this.cy))) clear = false;
      if (!clear) continue;
      p.parts.burst(this.cx, this.cy, 16, '#ff3d8b', 2, p.rng, 18);
      this.x = this.px = x;
      p.parts.burst(this.cx, this.cy, 16, this.tint, 2, p.rng, 18);
      break;
    }
    sound.sfx('zap', 0.8);
    this.face(p);
  }
  private cut = (p: Play, n: number, times: number): boolean => {
    const k = (n - 1) % 46;
    if (k === 0) this.jump(p);
    // встал — и ещё полсекунды не бьёт: успеть обернуться
    this.vx = k > 26 && k < 40 ? this.facing * 3.2 : 0;
    if (k === 12) this.windup = 14;
    if (this.vx) this.stride(p, this.vx);
    return n >= 46 * times;
  };
  protected moves: Move[] = [
    { wind: 'wind', pose: 'slash', tell: 24, rest: 50, from: 0, to: 260, act: (p, n) => this.cut(p, n, 1) },
    { wind: 'noise', pose: 'scan', tell: 34, rest: 44, from: 50, to: 280, act: (p, n) => {
      // две строки развёртки: нижняя, потом верхняя
      if (n === 1 || n === 26) {
        sound.sfx('swing', 1.5);
        for (let i = 0; i < 2; i++) p.ents.push(new Shot(this.cx + this.facing * (10 + i * 9), this.y + this.h - (n === 1 ? 5 : 20), this.facing * 2.6, 0, 0, n === 1 ? this.tint : '#ff3d8b'));
      }
      return n > 34;
    } },
    { wind: 'wind', pose: 'slash', tell: 22, rest: 58, from: 0, to: 260, act: (p, n) => this.cut(p, n, 2) },
  ];
}

/** Тигровая балка. Варан из камыша: низкий, быстрый, с хвостом-плетью. */
class Varan extends Elite {
  readonly kind = 'varan';
  readonly title = 'Камышовый варан';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 32, 13, 22, 'varan');
    this.tint = '#e8d870';
    this.speed = 0.8;
  }
  private bite = (p: Play, n: number, times: number): boolean => {
    const k = (n - 1) % 34;
    if (k === 0 && n > 1) this.face(p);
    this.vx = k > 8 && k < 26 ? this.facing * 3.5 : 0;
    if (this.vx) this.stride(p, this.vx);
    return n >= 34 * times;
  };
  protected moves: Move[] = [
    { wind: 'wind', pose: 'bite', tell: 24, rest: 46, from: 0, to: 150, act: (p, n) => this.bite(p, n, 1) },
    { wind: 'coil', pose: 'tail', tell: 32, rest: 46, from: 0, to: 240, act: (p, n) => {
      // хвост выбивает ком грязи низом, второй — навесом
      if (n === 1) {
        sound.sfx('swing', 0.6);
        p.ents.push(new Shot(this.cx + this.facing * 16, this.y + this.h - 4, this.facing * 2.9, 0, 0, '#9a8a4a'));
      }
      if (n === 14) this.lob(p, 1, '#9a8a4a');
      return n > 24;
    } },
    { wind: 'wind', pose: 'bite', tell: 22, rest: 64, from: 0, to: 190, act: (p, n) => this.bite(p, n, 3) },
  ];
}

/** Памир. Дикий человек, которого видят только по следам. */
class WildMan extends Elite {
  readonly kind = 'wildman';
  readonly title = 'Снежный дикарь';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 24, 32, 28, 'wildman');
    this.tint = '#9ad8ff';
  }
  protected moves: Move[] = [
    { wind: 'lift', pose: 'throw', tell: 36, rest: 42, from: 60, to: 280, act: (p, n) => {
      if (n === 1) this.lob(p, 2, '#e0f6ff');
      return n > 16;
    } },
    { wind: 'crouch', pose: 'leap', tell: 32, rest: 54, from: 0, to: 200, act: (p, n) => {
      if (!this.leap(p, n, 6.4)) return false;
      this.waves(p, 2.4, '#e0f6ff');
      return true;
    } },
    { wind: 'lift', pose: 'roar', tell: 34, rest: 60, from: 0, to: 280, act: (p, n) => {
      // рёв сбивает сосульки: где упадут — сыплется снег
      if (n === 1) {
        this.beat = Math.round(p.player.cx);
        p.shake(5, 24);
        sound.sfx('growl', 0.5, 1);
      }
      const top = p.cam.y + 6;
      for (const d of [-44, 0, 44]) {
        const x = this.beat + d;
        if (n < 30 && n % 3 === 0) p.parts.spawn(x + p.vrng.range(-3, 3), p.player.cy - 60, 0, 1.6, 26, '#e0f6ff', 1, 0.05);
        if (n === 30) {
          let y = p.player.cy - 20;
          while (y > top && !isSolid(p.map.at(x, y - 8))) y -= 8;
          p.ents.push(new Shot(x, y, 0, 0.6, 0.12, '#9ad8ff'));
        }
      }
      return n > 44;
    } },
  ];
}

/** Хисор. Доспех ночной стражи, в котором никого нет. */
class HollowGuard extends Elite {
  readonly kind = 'hollow';
  readonly title = 'Пустой латник';
  constructor(p: Play, x: number, y: number) {
    super(p, x, y, 16, 30, 28, 'hollow');
    this.tint = '#ff8a4a';
    this.speed = 0.7;
  }
  /** Пока идёт — прикрыт щитом спереди; в замахе, ударе и передышке открыт. */
  override shielded(dir: number, kind: HitKind): boolean {
    return kind === 'melee' && this.awake && this.state === PROWL && dir === -this.facing;
  }
  private combo = (p: Play, n: number, times: number): boolean => {
    const k = (n - 1) % 30;
    if (k === 0) {
      if (n > 1) this.face(p);
      sound.sfx('swing', 0.7);
    }
    this.vx = k < 10 ? this.facing * 3.1 : 0;
    if (this.vx) this.stride(p, this.vx);
    if (k > 1 && k < 11) {
      const b = p.player.body, x = this.facing > 0 ? this.x + this.w : this.x - 18;
      if (b.x < x + 18 && b.x + b.w > x && b.y < this.y + 22 && b.y + b.h > this.y + 6) p.damage(this.touchHit(p), this.cx);
    }
    return n >= 30 * times;
  };
  protected moves: Move[] = [
    { wind: 'wind', pose: 'slash', tell: 28, rest: 50, from: 0, to: 100, act: (p, n) => this.combo(p, n, 2) },
    { wind: 'aim', pose: 'hurl', tell: 34, rest: 46, from: 70, to: 280, act: (p, n) => {
      if (n === 1) {
        sound.sfx('swing', 1.2);
        p.ents.push(new Shot(this.cx + this.facing * 12, this.y + 14, this.facing * 4, 0, 0, this.tint));
      }
      return n > 18;
    } },
    { wind: 'wind', pose: 'slash', tell: 24, rest: 66, from: 0, to: 160, act: (p, n) => this.combo(p, n, 4) },
  ];
}

const ELITES = { sweeper: Sweeper, rockmaw: Rockmaw, heron: Heron, scorpion: Scorpion, elephant: ClayElephant, digger: Digger, frame: BrokenFrame, varan: Varan, wildman: WildMan, hollow: HollowGuard };
export const ELITE_KINDS: readonly string[] = Object.keys(ELITES);
Object.assign(ENEMY_TYPES, ELITES);
