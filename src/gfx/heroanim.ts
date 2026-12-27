/**
 * Как герой выглядит. Логика решает, что он делает (player.anim, состояние, удар), а здесь — как это
 * показать: фаза бега по пройденному пути, разгон, торможение и разворот с заносом, взлёт-апекс-падение,
 * кувырок на двойном прыжке и отскоке, толчок и подъём по стене, жесты в покое, послеобразы рывка,
 * маятник чароға и его свет.
 *
 * Только картинка: игра от этого не зависит, симуляционный генератор не трогается (свой генератор).
 */
import { MOVE } from '../config';
import { Rng } from '../engine/rng';
import type { Player } from '../game/player';
import { animFrame, drawFrame, getAtlas, type Anim, type Frame } from './atlas';
import { mix } from './canvas';
import type { Ribbon } from './cloth';
import { snap } from './hd';
import { graphics } from './graphics';
import { heroMeta, heroSkin, heroTint, LAMP_ANGLES, lampFlame, SCARF, tintH, type HeroMeta } from './hero';
import { drawGlow } from './light';
import { drawStarHalo } from './star-halo';
import { PK, type Particles } from './particles';
import { slashTip } from './slash';

/** Что нужно от сцены игры. */
export interface HeroHost {
  player: Player;
  attack: { t: number; dir: 'side' | 'up' | 'down'; combo: number; facing: number; kind: 'normal' | 'heavy' | 'thrust'; pogoDone: boolean } | null;
  chargeT: number;
  focusT: number;
  lighting: boolean;
  time: number;
  parts: Particles;
  scarf: Ribbon;
  /** Exact earned Expedition Snow-trail cosmetic proof supplied by the host. */
  snowPattern?: boolean;
  echoPattern?: boolean;
  zone: { id: string; rock: readonly string[] };
  lightLayer: { darkness: number };
  /** Низовой туман комнаты и уровень пола под ним. */
  atmos: { fog: unknown };
  floorY: number;
  wind(): number;
  attackBox(a: NonNullable<HeroHost['attack']>): { x: number; y: number; w: number; h: number };
}

const TRAIL = 12;
/** Имена кадров заранее: в каждом кадре игры строки не собираются. */
const RUN = Array.from({ length: 10 }, (_, i) => `hero_run${i}`);
const HOOK = Array.from({ length: 7 }, (_, i) => `hero_hook${i}`);
const LAMP = Array.from({ length: 7 }, (_, i) => `chirog${i}`);
const ATK = [1, 2, 3].map((n) => [0, 1, 2, 3].map((k) => [`hero_atk${n}_${k}`, `hero_atk${n}_${k}_air`, `hero_atk${n}_${k}_swim`]));
const PARRY = [0, 1].map((k) => [`hero_parry${k}`, `hero_parry${k}_air`, `hero_parry${k}_swim`]);
const TAU = Math.PI * 2;
/**
 * Набор поз для удара и парирования: 0 — стоя, 1 — в воздухе, 2 — вплавь.
 * Тот же порядок, что у обычных поз героя: плывёт (глубокая вода и умение плавать) — вплавь, даже касаясь дна;
 * без умения он под водой ходит по дну и падает как на суше.
 */
export function poseEnv(p: { swimming: boolean; onGround: boolean }): 0 | 1 | 2 {
  return p.swimming ? 2 : p.onGround ? 0 : 1;
}
/** Путь за полный цикл бега (два шага), px. */
const STRIDE = 50;

export class HeroView {
  frame: Frame | null = null;
  flip = false;
  /** Свой сквош/стретч поверх логического (только картинка). */
  sx = 1;
  sy = 1;
  /** Герой не рисуется (возврат после шипов) — и ореол не нужен. */
  hidden = false;
  private rx = 0;
  private ry = 0;
  private meta: HeroMeta | undefined;
  private anims = new Map<string, Anim>();
  private frames = new Map<string, Frame>();
  private runPh = 0;
  private lastRunIdx = 0;
  private idleT = 0;
  private gestureN = 0;
  private gesture = '';
  private gestureT = 0;
  private prevVy = 0;
  private prevGround = true;
  private prevDouble = true;
  private prevStar = true;
  private prevState = 'normal';
  private prevBlink = 0;
  private flipT = 0;
  private flipDir = 1;
  private kickT = 0;
  private climbT = 0;
  private climbDir = 1;
  private takeoffT = 0;
  private swimT = 0;
  private fallT = 0;
  private parryT = 0;
  private standT = 0;
  /** Чем нарисован герой в последний раз — для прохода читаемости поверх тумана. */
  private rsx = 1;
  private rsy = 1;
  private ralpha = 1;
  private rwhite = false;
  /** Свет чароға в тоне зоны: ореол и ядро (в Хисоре — к красному). */
  private glowZone: unknown = null;
  private glowOuter = '#ffb347';
  private glowCore = '#fff3c4';
  // чароғ: маятник
  private la = 0;
  private lv = 0;
  private lpa = 0;
  private hookVx = 0;
  private hookVy = 0;
  private hookX = 0;
  private hookY = 0;
  // послеобразы
  private gx = new Float32Array(TRAIL);
  private gy = new Float32Array(TRAIL);
  private gf: (Frame | null)[] = new Array<Frame | null>(TRAIL).fill(null);
  private gflip = new Uint8Array(TRAIL);
  private gi = 0;
  private trailOn = 0;
  /** Сколько ещё шагов в кольце могут лежать послеобразы (0 — кольцо пустое, рисовать нечего). */
  private trailLive = 0;
  private rng = new Rng(9137);
  private tip: [number, number] = [0, 0];
  /** Какую анимацию логики видели на последнем шаге. */
  private seen = '';
  private dust = '#888888';
  private dustZone: unknown = null;

  private anim(name: string): Anim | undefined {
    let a = this.anims.get(name);
    if (!a) {
      a = getAtlas().anims.get(name);
      if (a) this.anims.set(name, a);
    }
    return a;
  }
  private fr(name: string): Frame {
    let f = this.frames.get(name);
    if (!f) {
      f = getAtlas().get(name);
      this.frames.set(name, f);
    }
    return f;
  }
  private play(name: string, t: number): Frame {
    const a = this.anim(name);
    return a ? animFrame(a, t) : this.fr(name);
  }

  /** Шаг: вызывается раз в кадр логики, после героя и боя. */
  update(h: HeroHost): void {
    const p = h.player;
    const b = p.body;
    const vx = b.vx;
    const vy = b.vy;
    const ground = p.onGround;
    const an = p.anim;
    const atk = h.attack;
    const r = this.rng;
    if (this.dustZone !== h.zone) {
      this.dustZone = h.zone;
      this.dust = mix(h.zone.rock[3] ?? '#555555', '#c8c0d8', 0.45);
    }

    // события, которые логика не помечает отдельно
    if (!ground && ((this.prevDouble && !p.doubleAvail) || (this.prevStar && !p.starAvail)) && p.state === 'normal') {
      this.flipT = 16;
      this.flipDir = p.facing;
    }
    if (atk && atk.dir === 'down' && atk.pogoDone && vy === -MOVE.pogoVel && this.prevVy > -1) {
      this.flipT = 14;
      this.flipDir = p.facing;
    }
    if (p.wallRise === MOVE.wallMinRise && !ground) {
      if (p.wallLock === MOVE.wallHopLock) {
        this.climbT = 12;
        this.climbDir = -p.facing;
      } else this.kickT = 9;
      this.flipT = 0;
    }
    if (this.prevGround && !ground && vy < -3) this.takeoffT = 4;
    if (ground || p.state !== 'normal') {
      this.flipT = 0;
      this.kickT = 0;
      this.climbT = 0;
    }
    if (this.seen === 'hero_sit' && an !== 'hero_sit') this.standT = 27;
    if (this.standT > 0 && (!ground || Math.abs(vx) > 0.6 || atk || p.state !== 'normal')) this.standT = 0;
    if (p.state === 'dash' && this.prevState !== 'dash') this.dashBurst(h);
    if (p.blinkT > this.prevBlink) this.blinkBurst(h);
    this.prevBlink = p.blinkT;
    if (!this.prevGround && ground && this.prevVy > 4.6 && p.state !== 'dead') this.landPuff(h);

    // выбор кадра
    let f: Frame;
    let flip = p.facing < 0;
    let sx = 1;
    let sy = 1;
    let idle = false;
    const atkPose = atk && (an.startsWith('hero_atk') || atk.t <= 9);
    if (p.state === 'dead' || an === 'hero_die') f = this.play('hero_die', p.animT);
    else if (an === 'hero_sit') f = this.play('hero_sit', p.animT);
    else if (h.focusT > 0) f = this.play('hero_focus', h.focusT);
    else if (p.state === 'frozen' && ground) {
      idle = true;
      f = this.idleFrame();
    }
    else if (p.state === 'hurt' && p.stateT < 14) f = this.play('hero_hurt', p.stateT);
    else if (this.parryT > 0 && p.state !== 'hurt') {
      f = this.fr(PARRY[this.parryT > 7 ? 0 : 1]![poseEnv(p)]!);
      if (atk) flip = atk.facing < 0;
    } else if (this.flipT > 0 && !(atk && atk.dir !== 'down')) {
      f = this.play('hero_flip', 16 - this.flipT);
      flip = this.flipDir < 0;
    } else if (atk && atkPose) {
      f = this.attackFrame(atk, poseEnv(p));
      flip = atk.facing < 0;
    } else if (an === 'hero_cast') f = this.play('hero_cast', p.animT);
    else if (p.state === 'dash') {
      f = p.dashUp ? this.fr('hero_updash') : this.play('hero_dash', p.stateT);
      if (p.dashUp) sy = 1.12;
      else sx = 1.08;
    } else if (p.state === 'hook') {
      const tg = p.hookTarget;
      let idx = 1;
      if (tg) {
        const dx = tg.x - p.cx;
        const dy = tg.y - p.cy;
        flip = dx < 0;
        const ang = (Math.atan2(dy, Math.abs(dx) + 0.01) * 180) / Math.PI;
        idx = Math.max(0, Math.min(6, Math.round((ang + 90) / 22.5)));
      }
      f = this.fr(HOOK[idx]!);
    } else if (an === 'hero_swim') {
      this.swimT++;
      const moving = Math.abs(vx) + Math.abs(vy) > 0.7;
      f = this.play(moving ? 'hero_swim' : 'hero_tread', this.swimT);
    } else if (an === 'hero_wall') {
      f = this.play('hero_wall', p.animT);
      flip = p.wallDir < 0;
      this.wallFx(h);
    } else if (!ground) {
      if (this.climbT > 0) {
        f = this.play('hero_climb', 12 - this.climbT);
        flip = this.climbDir < 0;
      } else if (this.kickT > 0) f = this.fr('hero_wallkick');
      else if (h.chargeT > 8) f = this.play('hero_charge', h.time);
      else if (this.takeoffT > 0) f = this.fr('hero_takeoff');
      else if (vy < -2.6) f = this.fr('hero_rise0');
      else if (vy < -1.0) f = this.fr('hero_rise1');
      else if (vy < 0.8) f = this.fr('hero_apex0');
      else if (vy < 2.2) f = this.fr('hero_apex1');
      else if (vy > MOVE.maxFall + 0.5) f = this.fr('hero_fastfall');
      else f = this.play('hero_fall', this.fallT++);
      // вытянуть по скорости
      const st = Math.min(0.1, Math.abs(vy) * 0.016);
      sy = 1 + st;
      sx = 1 - st * 0.6;
    } else if (h.chargeT > 8 && Math.abs(vx) < 1) f = this.play('hero_charge', h.time);
    else if (an === 'hero_land') f = this.play('hero_land', p.animT);
    else if (an === 'hero_run') {
      const sp = Math.abs(vx);
      if (Math.sign(vx) !== p.facing && sp > 0.5) {
        f = this.fr(sp > 1.2 ? 'hero_turn0' : 'hero_turn1');
        if (h.time % 2 === 0) this.skidDust(h, -p.facing);
      } else {
        this.runPh = (this.runPh + (sp / STRIDE) * TAU) % TAU;
        const idx = Math.floor((this.runPh / TAU) * 10) % 10;
        if (sp < 1.5) f = this.fr(this.runPh < Math.PI ? 'hero_runstart0' : 'hero_runstart1');
        else f = this.fr(RUN[idx]!);
        if (idx !== this.lastRunIdx && (idx === 0 || idx === 5) && sp > 1.5) this.stepDust(h);
        this.lastRunIdx = idx;
      }
    } else if (this.standT > 0) f = this.play('hero_standup', 27 - this.standT);
    else if (an === 'hero_look_up') f = this.fr('hero_look_up');
    else if (Math.abs(vx) > 0.5 && p.state === 'normal') {
      f = this.fr(Math.abs(vx) > 1.3 ? 'hero_brake0' : 'hero_brake1');
      if (Math.abs(vx) > 1.3 && h.time % 2 === 0) this.skidDust(h, p.facing);
    } else {
      idle = true;
      f = this.idleFrame();
    }
    if (!idle) {
      this.idleT = 0;
      this.gesture = '';
    }
    if (ground) this.fallT = 0;
    if (this.flipT > 0) this.flipT--;
    if (this.kickT > 0) this.kickT--;
    if (this.climbT > 0) this.climbT--;
    if (this.takeoffT > 0) this.takeoffT--;
    if (this.parryT > 0) this.parryT--;
    if (this.standT > 0) this.standT--;
    if (an !== 'hero_swim') this.swimT = 0;

    this.frame = f;
    this.flip = flip;
    this.sx = sx;
    this.sy = sy;
    this.meta = heroMeta(f);

    const dir = flip ? -1 : 1;
    const m = this.meta;
    h.scarf.update(-dir, vx, vy, h.wind(), p.inWater);

    this.updateLamp(h, dir);
    // искры срываются с острия дуги удара
    if (atk && slashTip(atk, h.attackBox(atk), this.tip)) {
      const c = atk.kind === 'heavy' ? '#ffd46b' : atk.combo === 2 ? '#ffb05a' : '#bff4ff';
      for (let i = 0; i < (atk.kind === 'heavy' ? 2 : 1); i++)
        h.parts.spawn(this.tip[0] + r.range(-2, 2), this.tip[1] + r.range(-2, 2), r.range(-0.6, 0.6), r.range(-0.6, 0.4), r.range(8, 14), c, 1, 0.03, PK.GLOW, 0.9);
    }
    this.recordTrail(h, atk !== null && atk.kind === 'thrust');

    // У постоянно горящего Звёздного мелкие холодные искры: суммирующиеся
    // золотые GLOW закрывали хромированное тело сплошной белой полосой.
    const cosmic = heroSkin() === 'star';
    const emberTick = cosmic ? h.time % 15 === 0 : h.lighting ? h.time % 5 === 0 : h.time % 37 === 0;
    if (m && m.lamp && p.state !== 'dead' && emberTick) {
      const [fx, fy] = this.flamePos(p.cx, p.bottom, dir);
      if (cosmic) h.parts.spawn(fx, fy - 1, r.range(-0.1, 0.1), r.range(-0.3, -0.12), r.range(12, 22), '#8ac9d7', 1, -0.002, PK.SQUARE, 0.96);
      else h.parts.spawn(fx, fy - 1, r.range(-0.15, 0.15), r.range(-0.6, -0.25), r.range(20, 34), h.lighting ? '#ffd46b' : '#ffb347', 1, -0.004, PK.GLOW, 0.97);
    }

    this.prevVy = vy;
    this.seen = an;
    this.prevGround = ground;
    this.prevDouble = p.doubleAvail || ground;
    this.prevStar = p.starAvail || ground;
    this.prevState = p.state;
  }

  /**
   * Снаряд отбит ударом (зовёт снаряд, (x, y) — где он сейчас): жест ладонью, а искры веером
   * от снаряда в сторону его нового полёта — вспышка у снаряда, а не на лице героя.
   */
  deflect(h: HeroHost, x: number, y: number): void {
    this.parryT = 12;
    const away = x >= h.player.cx ? 1 : -1;
    const r = this.rng;
    for (let i = 0; i < 5; i++) {
      const a = r.range(-0.9, 0.9) + (away < 0 ? Math.PI : 0);
      const v = r.range(1.2, 2.6);
      h.parts.spawn(x + away * 2, y, Math.cos(a) * v, Math.sin(a) * v - 0.3, r.range(8, 14), i % 2 ? '#fff3c4' : '#ffffff', 1, 0.05, PK.GLOW, 0.88);
    }
  }

  private attackFrame(atk: NonNullable<HeroHost['attack']>, env: 0 | 1 | 2): Frame {
    const t = atk.t;
    if (atk.kind === 'thrust') return this.fr(t < 6 ? 'hero_thrust0' : 'hero_thrust1');
    if (atk.dir === 'up') return this.fr(t <= 1 ? 'hero_atkup_0' : t <= 8 ? 'hero_atkup_1' : 'hero_atkup_2');
    if (atk.dir === 'down') return this.fr(t <= 1 ? 'hero_atkdown_0' : t <= 10 ? 'hero_atkdown_1' : 'hero_atkdown_2');
    const n = atk.kind === 'heavy' ? 3 : atk.combo + 1;
    const k = t <= (atk.kind === 'heavy' ? 2 : 1) ? 0 : t <= 3 ? 1 : t <= 8 ? 2 : 3;
    return this.fr(ATK[n - 1]![k]![env]!);
  }

  private idleFrame(): Frame {
    this.idleT++;
    // жест раз в несколько секунд: оглянуться, поправить лямку, глянуть на чароғ
    if (!this.gesture && this.idleT > 300 && (this.idleT - 300) % 420 === 0) {
      this.gesture = ['hero_look', 'hero_strap', 'hero_lampcheck'][this.gestureN++ % 3]!;
      this.gestureT = 0;
    }
    if (this.gesture) {
      const len = this.gesture === 'hero_look' ? 70 : this.gesture === 'hero_strap' ? 40 : 90;
      if (++this.gestureT < len) return this.play(this.gesture, this.gestureT);
      this.gesture = '';
    }
    // моргнуть
    if (this.idleT % 173 < 6 && this.idleT > 60) return this.fr('hero_idle_blink');
    return this.play('hero_idle', this.idleT);
  }

  // ── чароғ ──
  private updateLamp(h: HeroHost, dir: number): void {
    const p = h.player;
    const m = this.meta;
    this.lpa = this.la;
    if (!m || m.lamp !== 1) {
      this.la *= 0.5;
      this.lv = 0;
      return;
    }
    const x = p.cx + m.lx * dir;
    const y = p.bottom + m.ly;
    const vx = x - this.hookX;
    const vy = y - this.hookY;
    let ax = vx - this.hookVx;
    let ay = vy - this.hookVy;
    // телепорт/смена кадра — не дёргать
    if (Math.abs(ax) > 3 || Math.abs(ay) > 3) ax = ay = 0;
    this.hookX = x;
    this.hookY = y;
    this.hookVx = vx;
    this.hookVy = vy;
    const L = 5;
    const g = 0.3;
    const th = this.la;
    let acc = -((g + ay) / L) * Math.sin(th) - (ax / L) * Math.cos(th) + h.wind() * 0.02;
    acc = Math.max(-0.5, Math.min(0.5, acc));
    this.lv = (this.lv + acc) * 0.9;
    this.la = Math.max(-1.2, Math.min(1.2, this.la + this.lv));
  }

  /** Где пламя чароға (мир). */
  private flamePos(cx: number, bottom: number, dir: number): [number, number] {
    const m = this.meta;
    if (!m) return [cx, bottom - 10];
    const hx = cx + m.lx * dir;
    const hy = bottom + m.ly;
    const [ox, oy] = lampFlame(this.lampBuildAngle(this.la, dir));
    return [hx + ox * dir, hy + oy];
  }

  /** Угол кадра лампы (в системе сборки, до зеркала) для мирового отклонения th. */
  private lampBuildAngle(th: number, dir: number): number {
    // в сборке + — по часовой (лампа уходит влево); зеркало меняет знак
    return ((-th * 180) / Math.PI) * dir;
  }

  // ── послеобразы ──
  private recordTrail(h: HeroHost, thrust: boolean): void {
    const p = h.player;
    const fast = p.state === 'dash' || p.state === 'hook' || thrust || this.flipT > 8 || Math.abs(p.body.vx) > 3.4;
    if (fast) this.trailOn = 6;
    else if (this.trailOn > 0) this.trailOn--;
    this.gi = (this.gi + 1) % TRAIL;
    this.gx[this.gi] = p.cx;
    this.gy[this.gi] = p.bottom;
    this.gf[this.gi] = this.trailOn > 0 ? this.frame : null;
    if (this.trailOn > 0) this.trailLive = TRAIL;
    else if (this.trailLive > 0) this.trailLive--;
    this.gflip[this.gi] = this.flip ? 1 : 0;
    // золотой облик искрит
    if (heroSkin() === 'gold' && h.time % 7 === 0 && p.state !== 'dead' && !this.hidden) {
      const r = this.rng;
      h.parts.spawn(p.cx + r.range(-6, 6), p.y + r.range(0, p.body.h), r.range(-0.15, 0.15), r.range(-0.5, -0.1), r.range(14, 24), r.chance(0.5) ? '#fff6b0' : '#ffd46b', 1, 0, PK.GLOW, 0.96);
    }
    // След — отдельные пиксели звёздной пыли. Основной ореол рисуется звёздами,
    // поэтому здесь не нужны широкие аддитивные пятна поверх лица и груди.
    if (heroSkin() === 'star' && h.time % 10 === 0 && p.state !== 'dead' && !this.hidden) {
      const r = this.rng;
      h.parts.spawn(p.cx + r.range(-7, 7), p.y + r.range(-2, p.body.h), r.range(-0.08, 0.08), r.range(-0.12, 0.05), r.range(20, 32), r.chance(0.15) ? '#e9a2d5' : r.chance(0.5) ? '#8fcbdc' : '#a58bcc', 1, 0, PK.SQUARE, 0.97);
    }
    // скоростные штрихи за спиной в рывке
    if (p.state === 'dash' && !p.dashUp) {
      const r = this.rng;
      h.parts.spawn(p.cx - p.dashDir * r.range(4, 10), p.y + r.range(3, p.body.h - 2), -p.dashDir * r.range(2.5, 4), 0, r.range(5, 9), r.chance(0.5) ? '#9ae8ff' : '#ffffff', 1, 0, PK.STREAK, 0.85);
    }
  }

  // ── частицы (свой генератор) ──
  private dashBurst(h: HeroHost): void {
    const p = h.player;
    const r = this.rng;
    const d = p.dashUp ? 0 : p.dashDir;
    for (let i = 0; i < 6; i++) h.parts.spawn(p.cx - d * 4, p.bottom - 1 - r.range(0, 3), -d * r.range(0.6, 1.8) + r.range(-0.3, 0.3), r.range(-0.6, 0), r.range(12, 20), this.dust, 2, 0.01);
    for (let i = 0; i < 3; i++) h.parts.spawn(p.cx - d * 6, p.y + 4 + i * 5, -d * r.range(3, 4.5), 0, r.range(6, 9), '#ffffff', 1, 0, PK.STREAK, 0.8);
  }
  /** Перенос: искры там, где исчез, и там, где возник; между ними — цепочка силуэтов. */
  private blinkBurst(h: HeroHost): void {
    const p = h.player;
    const r = this.rng;
    const my = p.body.h / 2;
    for (let i = 0; i < 9; i++) {
      h.parts.spawn(p.blinkX + r.range(-4, 4), p.blinkY - r.range(1, p.body.h), r.range(-0.5, 0.5), r.range(-1.1, 0.2), r.range(12, 22), i % 3 ? '#ff2d4a' : '#2a2c36', i & 1 ? 2 : 1, -0.01, PK.GLOW, 0.92);
      const a = r.range(0, 6.2832);
      h.parts.spawn(p.cx + Math.cos(a) * 9, p.bottom - my + Math.sin(a) * 11, -Math.cos(a) * 0.9, -Math.sin(a) * 1.1, r.range(8, 13), i % 3 ? '#ff8a9a' : '#ffffff', 1, 0, PK.GLOW, 0.9);
    }
    const f = this.frame;
    if (!f) return;
    // последние шаги кольца — точки между «было» и «стало»: обычный след рывка дорисует их и погасит
    for (let k = 1; k <= 8; k++) {
      const i = (this.gi - k + 1 + TRAIL * 2) % TRAIL;
      const t = (k - 1) / 8;
      this.gx[i] = p.cx + (p.blinkX - p.cx) * t;
      this.gy[i] = p.bottom + (p.blinkY - p.bottom) * t;
      this.gf[i] = f;
      this.gflip[i] = this.flip ? 1 : 0;
    }
    this.trailOn = 7;
    this.trailLive = TRAIL;
  }
  private landPuff(h: HeroHost): void {
    const p = h.player;
    const r = this.rng;
    for (let s = -1; s <= 1; s += 2)
      for (let i = 0; i < 3; i++) h.parts.spawn(p.cx + s * r.range(3, 6), p.bottom - 1 - r.range(0, 2), s * r.range(0.9, 1.9), r.range(-0.35, -0.05), r.range(16, 24), this.dust, 2, 0.005, PK.SQUARE, 0.92);
  }
  private stepDust(h: HeroHost): void {
    const p = h.player;
    const r = this.rng;
    if (r.chance(0.35)) return;
    h.parts.spawn(p.cx - p.facing * 2, p.bottom - 1, -p.facing * r.range(0.2, 0.7), r.range(-0.5, -0.15), r.range(10, 16), this.dust, 1, 0.02);
  }
  private skidDust(h: HeroHost, toward: number): void {
    const p = h.player;
    const r = this.rng;
    h.parts.spawn(p.cx + toward * 3, p.bottom - 1, toward * r.range(0.5, 1.4), r.range(-0.9, -0.3), r.range(12, 18), this.dust, r.chance(0.4) ? 2 : 1, 0.04);
  }
  private wallFx(h: HeroHost): void {
    const p = h.player;
    if (p.body.vy < 0.6) return;
    const r = this.rng;
    const wx = p.wallDir > 0 ? p.x + p.body.w + 0.5 : p.x - 0.5;
    if (h.time % 3 === 0) {
      // искры из-под ладони: трение о стену
      h.parts.spawn(wx, p.y - 3 + r.range(-1, 1), -p.wallDir * r.range(0.2, 0.8), r.range(-0.6, 0.2), r.range(8, 14), r.chance(0.5) ? '#ffe1a0' : '#ffffff', 1, 0.12, PK.GLOW, 0.9);
    }
    if (h.time % 4 === 1) h.parts.spawn(wx, p.bottom - 3, -p.wallDir * r.range(0.1, 0.5), r.range(0.2, 0.7), r.range(14, 20), this.dust, 1, 0.03);
  }

  // ── рисование ──
  /** Послеобразы, шарф, сам герой и чароғ. (x, y) — точка привязки на экране. */
  render(ctx: CanvasRenderingContext2D, h: HeroHost, x: number, y: number, camX: number, camY: number, a: number, white: boolean, alpha: number): void {
    const p = h.player;
    // отдых в чайхане начинается, когда логика уже стоит под меню, — кадр берём сразу
    if (p.anim === 'hero_sit' && this.seen !== 'hero_sit') {
      this.frame = this.play('hero_sit', p.animT);
      this.meta = heroMeta(this.frame);
      this.flip = p.facing < 0;
      this.sx = this.sy = 1;
    }
    const f = this.frame;
    if (!f) return;
    this.rx = x;
    this.ry = y;
    this.renderTrail(ctx, camX, camY);
    if (alpha < 1) ctx.globalAlpha = alpha;
    this.rsx = p.squashX * this.sx;
    this.rsy = p.squashY * this.sy;
    this.ralpha = alpha;
    this.rwhite = white;
    // Свободный конец проходит за плечом: лицо, ворот и ближний узел остаются поверх него.
    const dir = this.flip ? -1 : 1;
    const nx = x + (this.meta?.nx ?? -2.5) * dir * this.rsx;
    const ny = y + (this.meta?.ny ?? -15.5) * this.rsy;
    h.scarf.render(ctx, nx, ny, -dir, a, p.onGround ? y - 1 : Infinity, white ? '#ffffff' : SCARF.color, white ? '#ffffff' : SCARF.shade, white ? '#ffffff' : SCARF.outline, white ? undefined : SCARF.accent, !white && h.snowPattern === true, !white && h.echoPattern === true);
    drawFrame(ctx, f, x, y, this.flip, white, this.rsx, this.rsy);
    this.renderLamp(ctx, x, y, a, white, this.rsy);
    ctx.globalAlpha = 1;
  }

  /**
   * Читаемость: низовой туман и темнота ложатся на героя поверх спрайта. Здесь, уже после них,
   * герой проступает снова — частично, чтобы остаться в воздухе комнаты, но не потеряться в нём.
   */
  private renderLift(ctx: CanvasRenderingContext2D, h: HeroHost, a: number): void {
    const p = h.player;
    const f = this.frame;
    if (!f || this.rwhite || p.inWater || p.state === 'dead') return;
    let k = h.lightLayer.darkness * 0.22;
    const fog = graphics().fog;
    if (fog && h.atmos.fog && h.floorY > 0) k = Math.max(k, Math.min(1, Math.max(0, (p.bottom - h.floorY + 60) / 18)) * (fog === 1 ? 0.25 : 0.58));
    if (k < 0.04) return;
    ctx.globalAlpha = k * this.ralpha;
    // Шарф проступает вместе с телом, но по-прежнему лежит позади плеча.
    h.scarf.renderLift(ctx, SCARF.color, SCARF.shade, h.snowPattern === true, h.echoPattern === true);
    drawFrame(ctx, f, this.rx, this.ry, this.flip, false, this.rsx, this.rsy);
    this.renderLamp(ctx, this.rx, this.ry, a, false, this.rsy);
    ctx.globalAlpha = 1;
  }

  /** Световой трос крюка: от ближней ладони к точке, вылетает за 5 кадров. */
  renderTether(ctx: CanvasRenderingContext2D, p: Player, x: number, y: number, camX: number, camY: number, time: number): void {
    const tg = p.hookTarget;
    const m = this.meta;
    if (!tg) return;
    const dir = this.flip ? -1 : 1;
    const hx = x + (m ? m.hx * dir : 0) + 0.5;
    const hy = y + (m ? m.hy : -14) + 0.5;
    const k = Math.min(1, p.hookT / 5);
    const ex = hx + (tg.x - camX - hx) * k;
    const ey = hy + (tg.y - camY - hy) * k;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffb347';
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 1;
    ctx.stroke();
    // бегущие по тросу искры
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) {
      const t = ((time * 0.09 + i / 3) % 1) * k;
      ctx.fillRect(snap(hx + (ex - hx) * t) - 0.5, snap(hy + (ey - hy) * t) - 0.5, 1, 1);
    }
    ctx.lineCap = 'butt';
  }

  private renderTrail(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    if (this.trailLive === 0) return;
    const t = heroTint();
    if (!t) return;
    for (let k = 8; k >= 2; k -= 2) {
      const i = (this.gi - k + TRAIL * 2) % TRAIL;
      const f = this.gf[i];
      if (!f) continue;
      const pos = t.pos.get(f);
      if (!pos) continue;
      const fl = this.gflip[i] === 1;
      const pink = k % 4 === 0;
      ctx.globalAlpha = 0.55 * (1 - k / 10);
      const sx = pos.x + (pink ? f.w + 1 : 0);
      const sy = pos.y + (fl ? tintH : 0);
      const ax = fl ? f.w - f.ax : f.ax;
      ctx.drawImage(t.canvas, sx, sy, f.w, f.h, snap(this.gx[i]! - camX - ax), snap(this.gy[i]! - camY - f.ay), f.w, f.h);
    }
    ctx.globalAlpha = 1;
  }

  private renderLamp(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, white: boolean, sy: number): void {
    const m = this.meta;
    if (!m || !m.lamp) return;
    const dir = this.flip ? -1 : 1;
    const th = m.lamp === 2 ? 0 : this.lpa + (this.la - this.lpa) * a;
    const ang = this.lampBuildAngle(th, dir);
    let idx = 0;
    let best = 1e9;
    for (let i = 0; i < LAMP_ANGLES.length; i++) {
      const d = Math.abs(LAMP_ANGLES[i]! - ang);
      if (d < best) {
        best = d;
        idx = i;
      }
    }
    const f = this.fr(LAMP[idx]!);
    drawFrame(ctx, f, x + m.lx * dir, y + m.ly * sy, this.flip, white);
  }

  /** Ореол пламени чароға поверх света: в темноте лампа светится сама. */
  renderGlow(ctx: CanvasRenderingContext2D, h: HeroHost, a: number): void {
    if (this.hidden) return;
    this.renderLift(ctx, h, a);
    const cosmic = heroSkin() === 'star';
    if (cosmic) {
      const fade = h.player.state === 'dead' ? Math.max(0, 1 - h.player.animT / 50) : 1;
      drawStarHalo(ctx, this.rx, this.ry, h.time + a, this.ralpha * fade, graphics().glow > 0);
    }
    const m = this.meta;
    if (!m || !m.lamp) return;
    const x = this.rx;
    const y = this.ry;
    const p = h.player;
    const dir = this.flip ? -1 : 1;
    const th = m.lamp === 2 ? 0 : this.lpa + (this.la - this.lpa) * a;
    const [ox, oy] = lampFlame(this.lampBuildAngle(th, dir));
    const fx = x + m.lx * dir + ox * dir;
    const fy = y + m.ly * p.squashY * this.sy + oy;
    const t = h.time;
    const fl = 0.85 + Math.sin(t * 0.31) * 0.08 + Math.sin(t * 0.73 + 1.3) * 0.07;
    const dying = p.state === 'dead' ? Math.max(0.15, 1 - p.animT / 60) : 1;
    // на свету ореол едва заметен, в темноте лампа горит
    const dk = Math.min(1, h.lightLayer.darkness * 1.3);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (h.lighting ? 0.6 : 0.16 + 0.34 * dk) * fl * dying;
    if (this.glowZone !== h.zone) {
      this.glowZone = h.zone;
      const red = h.zone.id === 'hisor';
      this.glowOuter = red ? '#ff6a3c' : '#ffb347';
      this.glowCore = red ? '#ffd2b0' : '#fff3c4';
    }
    drawGlow(ctx, cosmic ? '#a36acb' : this.glowOuter, fx, fy, (h.lighting ? 13 : 6 + 4 * dk) * fl);
    ctx.globalAlpha = (0.45 + 0.4 * dk) * fl * dying;
    drawGlow(ctx, cosmic ? '#baf5ff' : this.glowCore, fx, fy, 2.2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

/**
 * Призрак рекорда — теми же кадрами, что и герой. В записи только позиция и анимация логики
 * раз в 10 кадров, поэтому вид досчитывается по ходу: фаза бега — по пройденному пути,
 * подъём-апекс-падение — по скорости между отсчётами, покой — с дыханием.
 */
export class GhostView {
  private px = 0;
  private py = 0;
  private vy = 0;
  private ph = 0;
  private t = 0;
  private anim = '';
  private time = -1;
  private last: Frame | null = null;

  /** Кадр призрака на игровое время time (в паузе и между шагами логики — тот же). */
  frame(anim: string, x: number, y: number, time: number): Frame {
    if (time === this.time && this.last) return this.last;
    this.time = time;
    return (this.last = this.pick(anim, x, y));
  }

  private pick(anim: string, x: number, y: number): Frame {
    const at = getAtlas();
    let dx = x - this.px;
    let dy = y - this.py;
    // скачок (смена комнаты, опорная точка) — не скорость
    if (Math.abs(dx) > 12 || Math.abs(dy) > 16) dx = dy = 0;
    this.px = x;
    this.py = y;
    this.vy += (dy - this.vy) * 0.5;
    if (anim !== this.anim) {
      this.anim = anim;
      this.t = 0;
    } else this.t++;
    const vy = this.vy;
    if (anim === 'hero_run') {
      this.ph = (this.ph + (Math.abs(dx) / STRIDE) * TAU) % TAU;
      return at.get(Math.abs(dx) < 1.2 ? (this.ph < Math.PI ? 'hero_runstart0' : 'hero_runstart1') : RUN[Math.floor((this.ph / TAU) * 10) % 10]!);
    }
    if (anim === 'hero_jump' || anim === 'hero_apex' || anim === 'hero_fall')
      return at.get(vy < -2.6 ? 'hero_rise0' : vy < -1 ? 'hero_rise1' : vy < 0.8 ? 'hero_apex0' : vy < 2.2 ? 'hero_apex1' : vy > MOVE.maxFall + 0.5 ? 'hero_fastfall' : 'hero_fall1');
    if (anim === 'hero_swim') {
      const s = at.anims.get(Math.abs(dx) + Math.abs(dy) > 0.7 ? 'hero_swim' : 'hero_tread');
      if (s) return animFrame(s, this.t);
    }
    const a = at.anims.get(anim) ?? at.anims.get('hero_idle');
    return a ? animFrame(a, this.t) : at.get(anim);
  }
}
