import { MOVE, STAR_PERK, TILE } from '../config';
import { Body, T, type Tilemap } from '../engine/tilemap';
import type { Input } from '../engine/input';
import { approach, sign } from '../engine/math';

export type Ability = 'dash' | 'wall' | 'double' | 'light' | 'swim' | 'hook' | 'pogo';
/** Ветер сносит героя на столько пикселей за кадр на единицу силы ветра комнаты (на земле держишься крепче). */
export const WIND_GROUND = 2.2;
export const WIND_AIR = 4;
/** Порывы ветра: сила от 0.5 до WIND_PEAK, период ~5 с. Ниже половины не падает — иначе в затишье ветра «нет вообще». */
export const WIND_PEAK = 1;
/** Затишье: самая слабая доля порыва. */
export const WIND_LULL = 0.5;
/** Тяжёлые ботинки оставляют от ветра эту долю. */
export const WIND_ANCHOR = 0.25;
export const windGust = (time: number): number => (WIND_PEAK + WIND_LULL) / 2 + ((WIND_PEAK - WIND_LULL) / 2) * Math.sin(time * 0.02);
export const ABILITIES: Ability[] = ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'];
/** Высота пропорциональна квадрату начальной скорости: +20% высоты, а не +44%. */
const STAR_JUMP_VEL = Math.sqrt(STAR_PERK.jump);

export type PState = 'normal' | 'dash' | 'hook' | 'hurt' | 'dead' | 'swim' | 'sit' | 'frozen';

/** То, что герою нужно от мира (реализует сцена игры; в тестах — заглушка). */
export interface PlayerHost {
  map: Tilemap;
  input: Input;
  has(a: Ability): boolean;
  /** Точки для крюка (центры). */
  anchors(): readonly { x: number; y: number; active: boolean }[];
  /** Модификаторы зоны: ветер (px/кадр) и т.п. */
  wind(): number;
  /** Течение реки в точке. */
  current(x: number, y: number): number;
  readonly plungePool?: boolean;
  readonly lakeCurrents?: boolean;
  readonly sustainedSwimCurrent?: boolean;
  readonly quietWaterAir?: boolean;
  /** Надет ли амулет, меняющий движение (например, 'updash'). */
  perk?(id: string): boolean;
  event(e: PlayerEvent, x: number, y: number, dir?: number): void;
}

export type PlayerEvent =
  | 'jump'
  | 'djump'
  | 'walljump'
  | 'land'
  | 'hardland'
  | 'dash'
  | 'blink'
  | 'step'
  | 'hook'
  | 'splash'
  | 'wade'
  | 'deep'
  | 'hazard'
  | 'drown'
  | 'wallslide'
  | 'pogo';

export class Player {
  body = new Body(MOVE.hitboxW, MOVE.hitboxH);
  state: PState = 'normal';
  facing = 1;
  onGround = false;
  wasGround = false;
  coyote = 0;
  jumpBuf = 0;
  /** Прыжок ещё можно «обрезать» отпусканием кнопки. */
  jumpHeld = false;
  dashAvail = true;
  doubleAvail = true;
  /** «Звёздный»: свой второй прыжок; со способностью двойного — третий. */
  starAvail = true;
  dashT = 0;
  dashCd = 0;
  dashDir = 1;
  wallDir = 0;
  wallLock = 0;
  wallStick = 0;
  hookTarget: { x: number; y: number } | null = null;
  hookT = 0;
  /** Текущий рывок — вверх (амулет «Восходящий поток»). */
  dashUp = false;
  /** Перенос вместо рывка: кадры неуязвимости после него и точка, откуда исчез (центр, подошвы). */
  blinkT = 0;
  blinkX = 0;
  blinkY = 0;
  /** Точки, пройденные в этой цепочке: пока идёт отсчёт, следующий бросок их пропускает (иначе цепочка топчется на месте). */
  private hookUsed: { x: number; y: number }[] = [];
  private hookLastT = 0;
  /** Рывок нажат во время полёта на крюке — у точки сразу бросить к следующей. */
  private hookBuf = false;
  stateT = 0;
  invuln = 0;
  air: number = MOVE.airMax;
  private airQuarter=0;
  inWater = false;
  /** Плывёт: в глубокой воде и умеет плавать. Без умения по дну ходят — позы и управление обычные. */
  swimming = false;
  /** Мелководье (вода в один тайл): по нему ходят, а не плавают. */
  wading = false;
  onIce = false;
  /** Последняя безопасная точка (для возврата после шипов). */
  safeX = 0;
  safeY = 0;
  /** Для сквоша/стретча и анимаций. */
  squashX = 1;
  squashY = 1;
  animT = 0;
  anim = 'hero_idle';
  prevX = 0;
  prevY = 0;
  fallPeak = 0;
  stepT = 0;
  /** Атака блокирует часть управления. */
  attackLock = 0;
  /** Отдача от удара по горизонтали. */
  recoil = 0;
  dropT = 0;
  /** Сколько кадров держим «вниз», стоя на настиле. */
  dropHold = 0;
  platformDx = 0;
  /** Внешняя тяга на этот кадр (водоворот): несёт, а не разгоняет; обнуляется после шага. */
  pullX = 0;
  pullY = 0;
  /** «Койот» стены: кадры после отрыва и сторона последней стены. */
  wallGrace = 0;
  wallLast = 0;
  /** Гарантированный подъём после прыжка от стены. */
  wallRise = 0;
  /** После отскока от врага короткое время касание не ранит (ставит Play). */
  pogoSafe = 0;

  get x(): number {
    return this.body.x;
  }
  get y(): number {
    return this.body.y;
  }
  get cx(): number {
    return this.body.x + this.body.w / 2;
  }
  get cy(): number {
    return this.body.y + this.body.h / 2;
  }
  get bottom(): number {
    return this.body.y + this.body.h;
  }

  place(x: number, y: number): void {
    this.airQuarter=0;
    this.body.x = Math.round(x);
    this.body.y = Math.round(y);
    this.body.rx = 0;
    this.body.ry = 0;
    this.prevX = this.body.x;
    this.prevY = this.body.y;
    this.safeX = this.body.x;
    this.safeY = this.body.y;
  }

  update(h: PlayerHost): void {
    const b = this.body;
    const inp = h.input;
    const map = h.map;
    this.prevX = b.x;
    this.prevY = b.y;
    this.stateT++;
    this.animT++;
    if (this.invuln > 0) this.invuln--;
    if (this.dashCd > 0) this.dashCd--;
    if (this.blinkT > 0) this.blinkT--;
    if (this.wallLock > 0) this.wallLock--;
    if (this.wallRise > 0) this.wallRise--;
    if (this.hookLastT > 0 && --this.hookLastT === 0) this.hookUsed.length = 0;
    if (this.pogoSafe > 0) this.pogoSafe--;
    if (this.attackLock > 0) this.attackLock--;
    if (this.dropT > 0) this.dropT--;
    this.squashX += (1 - this.squashX) * 0.2;
    this.squashY += (1 - this.squashY) * 0.2;

    if (this.state === 'dead' || this.state === 'frozen' || this.state === 'sit') {
      if (this.state === 'frozen' || this.state === 'sit') {
        b.vx = approach(b.vx, 0, 0.3);
        if (!this.onGround) b.vy = Math.min(b.vy + MOVE.fallGravity, MOVE.maxFall);
        else b.vy = 0;
        this.moveBody(h);
      }
      return;
    }

    this.wasGround = this.onGround;
    this.onGround = b.onGround(map);
    this.onIce = this.onGround && map.touches(b.x, b.y + b.h, b.w, 1, T.ICE);
    const waterNow = map.touches(b.x, b.y + 8, b.w, b.h - 8, T.WATER);
    if (waterNow !== this.inWater) {
      h.event('splash', this.cx, waterNow ? b.y + b.h : b.y + 8);
    }
    this.inWater = waterNow;
    this.wading = waterNow && this.shallow(map);
    this.swimming = waterNow && !this.wading && (h.has('swim') || !!h.plungePool);

    if (this.onGround) {
      this.coyote = MOVE.coyoteFrames;
      this.dashAvail = true;
      this.doubleAvail = true;
      this.starAvail = true;
      if (!this.wasGround) {
        const hard = this.fallPeak > 4.5;
        h.event(hard ? 'hardland' : 'land', this.cx, this.bottom);
        this.squashX = hard ? 1.35 : 1.2;
        this.squashY = hard ? 0.7 : 0.82;
      }
      this.fallPeak = 0;
      // безопасная точка: твёрдая опора под обеими сторонами и нет опасностей рядом
      if (
        map.solidRect(b.x, b.y + b.h, 1, 1) &&
        map.solidRect(b.x + b.w - 1, b.y + b.h, 1, 1) &&
        !map.touches(b.x - 12, b.y, b.w + 24, b.h + 2, T.SPIKE) &&
        !map.touches(b.x - 12, b.y, b.w + 24, b.h + 2, T.LAVA) &&
        map.solids.every((s) => !s.active || !(b.x < s.x + s.w && b.x + b.w > s.x && b.y + b.h + 1 >= s.y && b.y + b.h <= s.y + s.h))
      ) {
        this.safeX = b.x;
        this.safeY = b.y;
      }
    } else if (this.coyote > 0) this.coyote--;

    if (inp.pressed('jump')) this.jumpBuf = MOVE.jumpBufferFrames;
    else if (this.jumpBuf > 0) this.jumpBuf--;

    // крюк / рывок
    if (this.onGround && this.hookLastT > 0) {
      this.hookLastT = 0;
      this.hookUsed.length = 0;
    }
    if (inp.pressed('dash') && this.state === 'hook') this.hookBuf = true;
    if (inp.pressed('dash') && this.state !== 'hurt' && this.state !== 'hook') {
      const anchor = h.has('hook') ? this.findAnchor(h) : null;
      if (anchor) {
        this.throwHook(h, anchor);
      } else if (h.has('dash') && this.dashAvail && this.dashCd <= 0 && this.state !== 'dash') {
        const ix = inp.axisX();
        this.dashDir = ix !== 0 ? ix : this.facing;
        if (this.wallDir !== 0 && !this.onGround && ix === 0) this.dashDir = -this.wallDir;
        this.facing = this.dashDir;
        // «вверх» + рывок с амулетом — рывок вверх; он всегда тратится до приземления
        this.dashUp = inp.down('up') && !!h.perk?.('updash');
        this.dashAvail = this.onGround && !this.dashUp;
        this.dashCd = MOVE.dashCooldown;
        b.vy = 0;
        if (h.perk?.('blink')) this.blink(h);
        else {
          this.state = 'dash';
          this.dashT = this.dashUp ? MOVE.upDashFrames : MOVE.dashFrames;
          this.stateT = 0;
          this.squashX = 1.3;
          this.squashY = 0.8;
          h.event('dash', this.cx, this.cy, this.dashDir);
        }
      }
    }

    // оглушение после удара проходит в любой среде (раньше под водой оно не кончалось — нельзя было бить)
    if (this.state === 'hurt' && this.stateT > 14) this.state = 'normal';
    if (this.state === 'dash') this.updateDash(h);
    else if (this.state === 'hook') this.updateHook(h);
    else if (this.swimming) this.updateSwim(h);
    else this.updateNormal(h);

    if (!this.onGround && b.vy > this.fallPeak) this.fallPeak = b.vy;

    // опасности
    if (this.state !== 'hurt' || this.stateT > 2) {
      if (map.spikeHit(b.x + 1, b.y + 2, b.w - 2, b.h - 2) || map.touches(b.x, b.y + 4, b.w, b.h - 4, T.LAVA, 2)) {
        h.event('hazard', this.cx, this.cy);
      } else if (this.inWater && !h.plungePool && !h.has('swim') && map.touches(b.x, b.y + 4, b.w, b.h - 4, T.WATER) && this.deepWater(map)) {
        h.event('deep', this.cx, this.cy);
      }
    }
    if (this.inWater && h.has('swim')) {
      const headUnder = map.at(this.cx, b.y + 2) === T.WATER;
      if (headUnder) {
        if(h.quietWaterAir){this.airQuarter+=3;if(this.airQuarter>=4){this.airQuarter-=4;this.air--;}}
        else {this.airQuarter=0;this.air--;}
        if (this.air <= 0) {
          this.air = MOVE.airMax;this.airQuarter=0;
          h.event('drown', this.cx, this.cy);
        }
      } else {this.airQuarter=0;this.air = Math.min(MOVE.airMax, this.air + 6);}
    } else {this.airQuarter=0;this.air = Math.min(MOVE.airMax, this.air + 10);}

    this.pickAnim(h);
  }

  /** Вода глубже роста героя (мелководье безопасно). */
  private deepWater(map: Tilemap): boolean {
    return map.at(this.cx, this.body.y + 2) === T.WATER;
  }

  /** Под героем вода глубиной в один тайл (ни над ней, ни под ней воды нет). */
  private shallow(map: Tilemap): boolean {
    const b = this.body;
    for (const x of [b.x, this.cx, b.x + b.w - 1]) {
      for (const y of [b.y + 8, b.y + b.h - 1]) {
        if (map.at(x, y) !== T.WATER) continue;
        if (map.at(x, y - TILE) === T.WATER || map.at(x, y + TILE) === T.WATER) return false;
      }
    }
    return true;
  }

  private throwHook(h: PlayerHost, anchor: { x: number; y: number }): void {
    this.state = 'hook';
    this.hookTarget = anchor;
    this.hookT = 0;
    this.stateT = 0;
    this.hookBuf = false;
    h.event('hook', anchor.x, anchor.y);
  }

  /** Точка, в которую сейчас полетит крюк (для подсветки цели). */
  aimAnchor(h: PlayerHost): { x: number; y: number } | null {
    return this.state === 'hook' || !h.has('hook') ? null : this.findAnchor(h);
  }

  private findAnchor(h: PlayerHost): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestD = MOVE.grappleRange * MOVE.grappleRange;
    const ix = h.input.axisX();
    const iy = h.input.axisY();
    for (const a of h.anchors()) {
      if (!a.active) continue;
      if (this.hookUsed.some((u) => u.x === a.x && u.y === a.y)) continue;
      const dx = a.x - this.cx;
      const dy = a.y - this.cy;
      if (ix !== 0 && sign(dx) !== ix && Math.abs(dx) > 12) continue;
      if (iy !== 0 && sign(dy) !== iy && Math.abs(dy) > 12) continue;
      // стоя на опоре, вниз не тянемся: точка под настилом не должна перехватывать рывок
      if (this.onGround && dy > 8) continue;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  private runScale(h: PlayerHost): number {
    return h.perk?.('starjump') ? STAR_PERK.speed : h.perk?.('swift') ? MOVE.swiftRun : 1;
  }

  private jumpScale(h: PlayerHost): number {
    return h.perk?.('starjump') ? STAR_JUMP_VEL : h.perk?.('leap') ? MOVE.leapVel : 1;
  }

  private updateNormal(h: PlayerHost): void {
    const b = this.body;
    const inp = h.input;
    const map = h.map;
    const ix = this.state === 'hurt' && this.stateT < 12 ? 0 : inp.axisX();
    if (this.state === 'hurt' && this.stateT > 14) this.state = 'normal';

    // горизонталь (почтальон бежит быстрее и так же резво разгоняется)
    const swift = this.runScale(h);
    const runMax = MOVE.runMax * swift * (this.wading && h.plungePool ? 0.62 : 1);
    const leap = this.jumpScale(h);
    const target = ix * runMax;
    let accel: number;
    if (this.onIce) accel = ix !== 0 ? MOVE.iceAccel : MOVE.iceDecel;
    else if (this.onGround) accel = ix !== 0 ? MOVE.runAccel : MOVE.runDecel;
    else accel = ix !== 0 ? MOVE.airAccel : MOVE.airDecel;
    accel *= swift;
    if (this.wallLock > 0) accel *= 0.25;
    if (Math.abs(b.vx) > runMax && sign(b.vx) === ix) accel *= 0.3; // сохраняем инерцию
    b.vx = approach(b.vx, target, accel);
    if (ix !== 0 && this.wallLock <= 0 && this.attackLock <= 0) this.facing = ix;

    // стена
    this.wallDir = 0;
    if (!this.onGround && h.has('wall')) {
      if (map.solidRect(b.x - 2, b.y + 4, 2, b.h - 8)) this.wallDir = -1;
      else if (map.solidRect(b.x + b.w, b.y + 4, 2, b.h - 8)) this.wallDir = 1;
    }
    if (this.wallDir !== 0) {
      this.wallGrace = MOVE.wallCoyote;
      this.wallLast = this.wallDir;
    } else if (this.onGround || !h.has('wall')) this.wallGrace = 0;
    else if (this.wallGrace > 0) this.wallGrace--;
    const sliding = this.wallDir !== 0 && b.vy > 0 && (ix === this.wallDir || this.wallStick > 0);
    if (sliding) {
      if (ix === this.wallDir) this.wallStick = MOVE.wallStickFrames;
      else this.wallStick--;
      this.facing = -this.wallDir;
      this.dashAvail = true;
      if (this.animT % 6 === 0) h.event('wallslide', this.wallDir > 0 ? b.x + b.w : b.x, b.y + 6, this.wallDir);
    } else this.wallStick = 0;

    // гравитация
    let g = b.vy < 0 ? MOVE.gravity : MOVE.fallGravity;
    if (Math.abs(b.vy) < MOVE.apexThreshold && inp.down('jump')) g *= MOVE.apexGravityMul;
    const maxF = sliding ? MOVE.wallSlideMax : inp.down('down') && !this.inWater ? MOVE.fastFall : MOVE.maxFall;
    if (this.inWater) {
      // мелкая вода/без способности: вязко
      b.vy = Math.min(b.vy + g * 0.6, 2.4);
    } else b.vy = Math.min(b.vy + g, maxF);

    // прыжки
    if (this.jumpBuf > 0 && !(inp.down('down') && this.onGround && this.standingOnOneWay(h))) {
      if (this.coyote > 0) {
        b.vy = -MOVE.jumpVel * leap;
        this.jumpBuf = 0;
        this.coyote = 0;
        this.jumpHeld = true;
        this.squashX = 0.75;
        this.squashY = 1.3;
        b.vx += this.platformDx;
        h.event('jump', this.cx, this.bottom);
      } else if (this.wallDir !== 0 || this.wallGrace > 0) {
        // стена рядом или только что отпустили («койот» стены)
        const wd = this.wallDir !== 0 ? this.wallDir : this.wallLast;
        // держишь к стене — лезешь вдоль неё: слабый отскок, герой сам вернётся к той же стене
        const hop = ix === wd;
        b.vy = -MOVE.wallJumpVy * leap;
        b.vx = -wd * (hop ? MOVE.wallHopVx : MOVE.wallJumpVx);
        this.facing = -wd;
        this.wallLock = hop ? MOVE.wallHopLock : MOVE.wallJumpLock;
        this.wallRise = MOVE.wallMinRise;
        this.wallGrace = 0;
        this.wallStick = 0;
        this.doubleAvail = true;
        this.starAvail = true;
        this.jumpBuf = 0;
        this.jumpHeld = true;
        this.squashX = 0.8;
        this.squashY = 1.25;
        h.event('walljump', wd > 0 ? b.x + b.w : b.x, this.cy, -wd);
      } else if (h.has('double') && this.doubleAvail) {
        b.vy = -MOVE.doubleJumpVel * leap;
        this.doubleAvail = false;
        this.jumpBuf = 0;
        this.jumpHeld = true;
        this.squashX = 0.75;
        this.squashY = 1.3;
        h.event('djump', this.cx, this.bottom);
      } else if (this.starAvail && h.perk?.('starjump')) {
        b.vy = -MOVE.doubleJumpVel * leap;
        this.starAvail = false;
        this.jumpBuf = 0;
        this.jumpHeld = true;
        this.squashX = 0.75;
        this.squashY = 1.3;
        h.event('djump', this.cx, this.bottom);
      }
    }
    // сброс сквозь платформу: вниз + прыжок или просто подержать «вниз» (нажатое уже стоя на настиле)
    const onPlank = this.onGround && inp.down('down') && this.standingOnOneWay(h);
    if (!onPlank) this.dropHold = 0;
    else if (inp.pressed('down')) this.dropHold = 1;
    else if (this.dropHold > 0) this.dropHold++;
    if (onPlank && (this.jumpBuf > 0 || this.dropHold >= MOVE.dropHoldFrames)) {
      this.dropT = 10;
      this.jumpBuf = 0;
      this.dropHold = 0;
      b.y += 1;
    }
    // переменная высота
    if (this.jumpHeld && b.vy < -1 && !inp.down('jump') && this.wallRise <= 0) {
      b.vy *= MOVE.jumpCut;
      this.jumpHeld = false;
    }
    if (b.vy >= 0) this.jumpHeld = false;
    // отдача от удара
    if (this.recoil !== 0) {
      b.vx += this.recoil;
      this.recoil *= 0.5;
      if (Math.abs(this.recoil) < 0.1) this.recoil = 0;
    }
    // течение и ветер несут, а не разгоняют: стоишь — сносит, против них идти медленнее, по ним — быстрее.
    // (Раньше ветер прибавлялся к скорости, и управление гасило прибавку за тот же кадр — не сносило вовсе.)
    const blow = h.wind() * (this.onGround ? WIND_GROUND : WIND_AIR);
    const carry = h.current(this.cx, this.bottom - 2) * (this.onGround ? 0.55 : 0.3) + this.pullX + blow;
    this.pullX = this.pullY = 0;
    b.vx += carry;
    this.moveBody(h);
    if (b.vx !== 0) b.vx -= carry;

    // шаги
    if (this.onGround && Math.abs(b.vx) > 1) {
      this.stepT++;
      if (this.stepT % 10 === 0) {
        if (this.wading) h.event('wade', this.cx, Math.floor((this.bottom - 1) / TILE) * TILE + 3, this.facing);
        else h.event('step', this.cx, this.bottom, this.facing);
      }
    }
  }

  private standingOnOneWay(h: PlayerHost): boolean {
    const b = this.body;
    return !h.map.solidRect(b.x, b.y + 1, b.w, b.h) && h.map.oneWayBelow(b.x, b.y + b.h, b.w);
  }

  private moveBody(h: PlayerHost): void {
    const b = this.body;
    const vx = b.vx;
    if (b.moveX(h.map, vx)) {
      // доводка на уступ: в воздухе зацепились краем стопы (до 6 px) — подсаживаем на угол
      if (!this.onGround && b.vy > -1.5 && vx !== 0 && this.ledgeAssist(h, Math.sign(vx))) {
        b.moveX(h.map, Math.sign(vx));
      } else b.vx = 0;
    }
    if (b.moveY(h.map, b.vy, this.dropT > 0)) {
      if (b.vy < 0) {
        // коррекция угла головой: сдвиг до 4 px
        if (!this.cornerCorrect(h)) b.vy = 0;
      } else b.vy = 0;
    }
  }

  private ledgeAssist(h: PlayerHost, dir: number): boolean {
    const b = this.body;
    for (let d = 1; d <= 6; d++) {
      if (h.map.solidRect(b.x, b.y - d, b.w, b.h)) return false;
      if (!h.map.solidRect(b.x + dir, b.y - d, b.w, b.h)) {
        b.y -= d;
        if (b.vy > 0) b.vy = 0;
        return true;
      }
    }
    return false;
  }

  private cornerCorrect(h: PlayerHost): boolean {
    const b = this.body;
    for (let d = 1; d <= 4; d++) {
      for (const s of [-1, 1]) {
        if (!h.map.solidRect(b.x + d * s, b.y - 1, b.w, b.h)) {
          b.x += d * s;
          return true;
        }
      }
    }
    return false;
  }

  /** Перенос: исчезнуть и появиться впереди (или выше). Стены останавливают, как и рывок; всё, что между, — мимо. */
  private blink(h: PlayerHost): void {
    const b = this.body;
    this.blinkX = this.cx;
    this.blinkY = this.bottom;
    if (this.dashUp) {
      const hit = b.moveY(h.map, -MOVE.blinkUp);
      b.vx = 0;
      b.vy = hit ? 0 : -MOVE.upDashEnd;
      this.jumpHeld = false;
      this.dashUp = false;
    } else {
      const hit = b.moveX(h.map, this.dashDir * MOVE.blinkDist);
      b.vx = hit ? 0 : this.dashDir * MOVE.dashEndSpeed;
    }
    // без сглаживания между кадрами: герой не «едет» через зал, а возникает на месте
    this.prevX = b.x;
    this.prevY = b.y;
    this.blinkT = MOVE.blinkFrames;
    this.squashX = 0.7;
    this.squashY = 1.3;
    h.event('blink', this.cx, this.cy, this.dashDir);
  }

  private updateDash(h: PlayerHost): void {
    const b = this.body;
    this.dashT--;
    if (this.dashUp) {
      b.vx = 0;
      b.vy = -MOVE.upDashSpeed;
      if (this.animT % 2 === 0) h.event('step', this.cx, this.bottom, 0);
      const bump = b.moveY(h.map, b.vy);
      if (bump || this.dashT <= 0) {
        this.state = 'normal';
        this.stateT = 0;
        this.dashUp = false;
        b.vy = bump ? 0 : -MOVE.upDashEnd;
        this.jumpHeld = false;
      }
      return;
    }
    b.vx = this.dashDir * MOVE.dashSpeed;
    b.vy = 0;
    if (this.animT % 2 === 0) h.event('step', this.cx, this.cy, -this.dashDir);
    const hit = b.moveX(h.map, b.vx);
    if (hit || this.dashT <= 0) {
      this.state = 'normal';
      this.stateT = 0;
      b.vx = hit ? 0 : this.dashDir * MOVE.dashEndSpeed;
    }
    // прыжок из рывка сохраняет скорость
    if (this.jumpBuf > 0 && (this.coyote > 0 || b.onGround(h.map))) {
      this.state = 'normal';
      this.jumpBuf = 0;
      this.coyote = 0;
      b.vy = -MOVE.jumpVel * this.jumpScale(h);
      b.vx = this.dashDir * MOVE.runMax * 1.25 * this.runScale(h);
      this.jumpHeld = true;
      h.event('jump', this.cx, this.bottom);
    }
  }

  private updateHook(h: PlayerHost): void {
    const b = this.body;
    const t = this.hookTarget!;
    this.hookT++;
    const dx = t.x - this.cx;
    const dy = t.y - this.cy;
    const d = Math.hypot(dx, dy);
    if (this.hookT < 5) {
      // бросок верёвки
      b.vx *= 0.8;
      b.vy *= 0.8;
      this.moveBody(h);
      return;
    }
    if (d < 10 || this.hookT > 50) {
      // у самой точки — встать ровно на неё: подброс всегда одинаковый, цепочка предсказуема
      const sx = Math.round(t.x - b.w / 2);
      const sy = Math.round(t.y - b.h / 2);
      if (d < 10 && !h.map.solidRect(sx, sy, b.w, b.h)) {
        b.x = sx;
        b.y = sy;
        b.rx = 0;
        b.ry = 0;
      }
      this.state = 'normal';
      this.stateT = 0;
      b.vx = this.facing * MOVE.hookPopVx;
      b.vy = -MOVE.hookPop;
      this.dashAvail = true;
      this.doubleAvail = true;
      this.starAvail = true;
      this.jumpHeld = false;
      this.hookUsed.push({ x: t.x, y: t.y });
      this.hookLastT = MOVE.hookSkip;
      // рывок был нажат в полёте — сразу к следующей точке; некуда — не тратим его на рывок вбок
      const next = this.hookBuf ? this.findAnchor(h) : null;
      this.hookBuf = false;
      if (next) this.throwHook(h, next);
      else this.dashCd = Math.max(this.dashCd, 12);
      return;
    }
    b.vx = (dx / d) * MOVE.grappleSpeed;
    b.vy = (dy / d) * MOVE.grappleSpeed;
    this.facing = sign(dx) || this.facing;
    const hx = b.moveX(h.map, b.vx);
    const hy = b.moveY(h.map, b.vy);
    if (hx && hy) {
      this.state = 'normal';
      b.vy = -3;
    }
  }

  private updateSwim(h: PlayerHost): void {
    const b = this.body;
    const inp = h.input;
    const ix = inp.axisX();
    const iy = inp.axisY();
    if (ix !== 0) this.facing = ix;
    const cur = h.current(this.cx, h.plungePool ? this.bottom - 1 : this.cy);
    // A sustained lake current must survive the next stroke's deceleration.
    const sustained = h.lakeCurrents || h.sustainedSwimCurrent;
    const drift = h.plungePool ? cur * 0.66 : sustained ? cur * 0.55 : 0;
    b.vx = approach(b.vx, ix * MOVE.swimSpeed + drift, MOVE.swimAccel);
    const surface = h.map.at(this.cx, b.y + 4) !== T.WATER;
    // Aerated pools lift a non-swimmer back to the surface, without granting diving.
    if (h.plungePool && !h.has('swim')) {
      b.vy = approach(Math.min(2.2,b.vy), surface ? 0 : -1.25, 0.32);
    } else if (iy !== 0) b.vy = approach(b.vy, iy * MOVE.swimSpeed, MOVE.swimAccel);
    else b.vy = approach(b.vy, surface ? 0 : -0.35, 0.05);
    // выпрыгнуть из воды у поверхности
    if (this.jumpBuf > 0 && surface) {
      b.vy = -MOVE.jumpVel * 0.95 * this.jumpScale(h);
      this.jumpBuf = 0;
      this.jumpHeld = true;
      h.event('jump', this.cx, this.bottom);
    } else if (this.jumpBuf > 0) {
      // гребок
      b.vy = Math.min(b.vy, -2.2);
      this.jumpBuf = 0;
    }
    if (cur !== 0 && !h.plungePool && !sustained) b.vx += cur * 0.05;
    this.dashAvail = true;
    this.doubleAvail = true;
    this.starAvail = true;
    const px = this.pullX;
    const py = this.pullY;
    this.pullX = this.pullY = 0;
    b.vx += px;
    b.vy += py;
    this.moveBody(h);
    if (b.vx !== 0) b.vx -= px;
    if (b.vy !== 0) b.vy -= py;
  }

  hurt(fromX: number, h: PlayerHost): void {
    void h;
    const dir = this.cx < fromX ? -1 : 1;
    this.state = 'hurt';
    this.stateT = 0;
    this.invuln = MOVE.hurtInvuln;
    this.body.vx = dir * MOVE.knockbackVx;
    this.body.vy = -MOVE.knockbackVy;
    this.dashT = 0;
    this.hookTarget = null;
  }

  pogo(): void {
    this.body.vy = -MOVE.pogoVel;
    this.dashAvail = true;
    this.doubleAvail = true;
    this.starAvail = true;
    this.jumpHeld = false;
    this.state = 'normal';
  }

  private pickAnim(h: PlayerHost): void {
    const b = this.body;
    // поза удара держится, пока идёт замах (раньше её сразу перебивал бег или покой)
    if (this.attackLock > 0 && this.state !== 'hurt' && (this.anim.startsWith('hero_atk') || this.anim === 'hero_cast')) return;
    let a = 'hero_idle';
    if (this.state === 'dash') a = this.dashUp ? 'hero_jump' : 'hero_dash';
    else if (this.state === 'hook') a = 'hero_hook';
    else if (this.state === 'hurt' && this.stateT < 14) a = 'hero_hurt';
    else if (this.swimming) a = 'hero_swim';
    else if (this.wallDir !== 0 && b.vy > 0 && this.wallStick > 0) a = 'hero_wall';
    else if (!this.onGround) a = b.vy < -1.2 ? 'hero_jump' : b.vy < 1.2 ? 'hero_apex' : 'hero_fall';
    else if (Math.abs(b.vx) > 0.4 && h.input.axisX() !== 0) a = 'hero_run';
    else if (this.squashY < 0.9) a = 'hero_land';
    else if (h.input.down('up') && Math.abs(b.vx) < 0.2) a = 'hero_look_up';
    if (a !== this.anim) {
      this.anim = a;
      this.animT = 0;
    }
  }
}

/** Высота тайла на пиксели — используется валидатором. */
export const TILE_PX = TILE;
