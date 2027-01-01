import { isAuthoredUnderStage, UNDER_STAGE_LAYOUT } from '../../world/under-stage-route';
import { underStageWon } from '../../story/expedition-under-stage';
import {ASHT_FOLD_LAYOUT,ashtFoldKhurshedWon,isAuthoredAshtFold} from '../../world/asht-fold-route';
import {isAuthoredTugaiHeart,tugaiAlbastyWon} from '../../world/tugai-heart-route';
import {isAuthoredTugaiDen,tugaiBoarWon} from '../../world/tugai-den-route';
import { hasHisorThroneEnding } from '../hisor-throne-ending';
/**
 * Стражи — 6 боссов + финальный. У каждого: арена с запертыми дверями, полноэкранное имя,
 * 2–3 фазы, читаемые телеграфы (вспышка + «!» + звук), своя музыка.
 */
import { TILE } from '../../config';
import { atlas, expedition } from '../../world/expedition-mode';
import { isAuthoredPamirPeak, PAMIR_PEAK_SHOT_BOUNDS, pamirLeopardWon, pamirPeakShotX, pamirPeakWake } from '../../world/expedition-pamir-peak';
import { DARK_ARENA, DARK_SHOT_BOUNDS, darkArenaX, darkWake, darkWon, isAuthoredFannDark } from '../../world/fann-dark';
import { HISOR_THRONE_ARENA_X,HISOR_THRONE_LAYOUT,isAuthoredHisorThrone } from '../../world/expedition-hisor-throne';
import { hisorShadowWake,hisorShadowWon } from '../../world/hisor-throne-combat';
import { canWakeOnDevBridge } from '../../world/expedition-dev-bridge';
import { BRONZE_ARENA, isExpeditionBronzeRoom, onBronzeArenaFloor } from '../../world/expedition-bronze-arena';
import { CLIFF } from '../../world/varzob-cliff';
import { byNahangRope, nahangSignalReady, DEEP_ARENA as N } from '../../world/expedition-nahang';
import { coinLuck } from '../skins';
import { BOSS_HP } from '../tune';
import { bossHpMul, bossPhases, bossTempo } from '../difficulty';
import { unlockAchievement } from '../../ui/achievements';
import { sound } from '../../audio/sound';
import { PK } from '../../gfx/particles';
import { makeCanvas, mix } from '../../gfx/canvas';
import { bakeScale } from '../../gfx/hd';
import { drawLeo, gallopPose, LEO, mixPose, walkPose, type LeoAnchors, type LeoPose } from '../../gfx/leopardart';
import { drawSerpentHead, drawSerpentSign, drawSerpentClaws, drawSerpentSignGlow, drawSerpentHeadGlow } from '../../gfx/serpentart';
import { drawDevArt, drawDevVeins } from '../../gfx/devart';
import { drawShadow, drawShadowAfterimage, drawShadowSeal, shadowPose, type ShadowFrame } from '../../gfx/shadowart';
import { crack, dashed, disc, fr, halo, line, noise, ring, rows } from '../../gfx/bossfx';
import { T } from '../../engine/tilemap';
import type { HitKind } from '../entity';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Enemy } from './enemies';
import { deflectAim, deflectFx, deflectHit, dropCoins, FallingRock, prompt } from './items';

type BattleSpan=readonly [number,number];

function battleClamp(bounds:BattleSpan,x:number,pad=0):number {
  return Math.max(bounds[0]+pad,Math.min(bounds[1]-pad,x));
}

function battleLight(bounds:BattleSpan|undefined,x:number,r:number):number {
  return bounds ? Math.max(0,Math.min(r,x-bounds[0],bounds[1]-x)) : r;
}

/** Clip authored combat paint to the two shutter faces; coordinates are local to the current render pass. */
function beginBattleClip(ctx:CanvasRenderingContext2D,bounds:BattleSpan|undefined,offsetX:number):void {
  if(!bounds)return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds[0]+offsetX,-4096,bounds[1]-bounds[0],8192);
  ctx.clip();
}

function endBattleClip(ctx:CanvasRenderingContext2D,bounds:BattleSpan|undefined):void {
  if(bounds)ctx.restore();
}

/** Снаряд босса: может лететь сквозь воду, бывает крупным. */
export class BossShot extends Entity {
  life = 0;
  /** Отбит ударом: летит в стража и ранит его. */
  friendly = false;
  // Authored attacks must obey the exact jambs, including after a parry.
  horizontalBounds?: BattleSpan;
  /** A fully enclosed authored aperture may bound the outer projectile, not only its stone probe. */
  verticalBounds?: BattleSpan;
  /** Shadow paints long trailing sparks; its bound also clips those tails. */
  clipToAperture=false;
  constructor(
    x: number,
    y: number,
    public vx: number,
    public vy: number,
    public color: string,
    readonly r = 3,
    readonly grav = 0,
    readonly water = false,
    readonly maxLife = 260,
    /** Доворот к герою (px/кадр² ); 0 — летит прямо. */
    readonly homing = 0,
    /** Сжатый воздух лопается на границе сухого колокола. */
    readonly wetOnly = false,
  ) {
    super();
    this.w = this.h = r * 2;
    this.x = x - r;
    this.y = y - r;
    this.touchDamage = 1;
    this.z = 2;
    this.hittable = true;
  }
  private outsideBattle(): boolean {
    return !!this.horizontalBounds&&(this.x<this.horizontalBounds[0]||this.x+this.w>this.horizontalBounds[1])||
      !!this.verticalBounds&&(this.y<this.verticalBounds[0]||this.y+this.h>this.verticalBounds[1]);
  }
  override update(p: Play): void {
    this.life++;
    if (this.friendly) {
      this.x += this.vx;
      this.y += this.vy;
      if (this.life % 2 === 0) p.parts.spawn(this.cx, this.cy, 0, 0, 10, '#fff3c4', 1, 0, PK.GLOW);
      if (this.outsideBattle() || deflectHit(p, this, this.r >= 5 ? 3 : 2, this.vx) || this.life > 120 || p.map.solidRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2)) {
        this.dead = true;
        p.parts.burst(this.cx, this.cy, 6, this.color, 1.5, p.rng, 14);
      }
      return;
    }
    this.vy += this.grav;
    if (this.homing > 0) {
      // мотылёк тьмы: неторопливо доворачивает к герою; сбить ударом или увести в стену
      const dx = p.player.cx - this.cx;
      const dy = p.player.cy - this.cy;
      const d = Math.hypot(dx, dy) || 1;
      this.vx += (dx / d) * this.homing;
      this.vy += (dy / d) * this.homing;
      const v = Math.hypot(this.vx, this.vy);
      if (v > HOMING_MAX) {
        this.vx *= HOMING_MAX / v;
        this.vy *= HOMING_MAX / v;
      }
    }
    this.x += this.vx;
    this.y += this.vy;
    const inWater = p.map.at(this.cx, this.cy) === T.WATER;
    if (this.outsideBattle() || this.life > this.maxLife || p.map.solidRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2) || (inWater ? !this.water : this.wetOnly)) {
      this.dead = true;
      p.parts.burst(this.cx, this.cy, 6, this.color, 1.5, p.rng, 14);
    }
  }
  override onHit(p: Play, _dmg: number, dir: number, kind: HitKind): boolean {
    if (this.friendly) return false;
    if (kind === 'melee') {
      // отбит: камни, иглы, искры, пузыри, мотыльки — всё летит обратно, в стража
      this.friendly = true;
      this.touchDamage = 0;
      this.life = 0;
      const v = deflectAim(p, this.cx, this.cy, dir, Math.max(5, Math.hypot(this.vx, this.vy) * 1.6));
      this.vx = v.vx;
      this.vy = v.vy;
      this.color = mix(this.color, '#fff3c4', 0.5);
      deflectFx(p, this.cx, this.cy);
      return true;
    }
    if (this.r > 5) return false;
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 6, this.color, 2, p.rng, 14);
    return true;
  }
  override lights(p: Play): void {
    const r=battleLight(this.clipToAperture?this.horizontalBounds:undefined,this.cx,14+this.r*3);
    if(r>0)p.lightLayer.add(this.cx,this.cy,r,this.color,0.4);
  }
  /**
   * Вид снаряда выводится из его свойств, а не из отдельного поля: так его не надо задавать
   * в бою (и не трогать логику). Мотылёк — самонаводящийся, пузырь — водный, камень — тяжёлый
   * с гравитацией, осколок — лёгкий с гравитацией, остальное — сгусток энергии.
   */
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const bounds=this.clipToAperture?this.horizontalBounds:undefined;
    beginBattleClip(ctx,bounds,x-this.x);
    const r = this.r;
    const cx = x + r;
    const cy = y + r;
    const c = this.color;
    const t = this.life;
    if (this.homing > 0) drawMoth(ctx, cx, cy, this.vx, t, c);
    else if (this.water) {
      // пузырь: тонкое кольцо, внутри — едва заметная муть, блик сверху
      const rr = r + Math.sin(t * 0.3) * 0.6;
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = c;
      disc(ctx, cx, cy, rr);
      ctx.globalAlpha = 0.9;
      ring(ctx, cx, cy, rr + 0.5, 0, 1);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(cx - rr * 0.5), Math.round(cy - rr * 0.6), 2, 1);
      ctx.fillRect(Math.round(cx - rr * 0.6), Math.round(cy - rr * 0.3), 1, 1);
    } else if (this.grav > 0 && r >= 5) drawRock(ctx, cx, cy, r, t * 0.2 * Math.sign(this.vx || 1), c, this.vx, this.vy);
    else if (this.grav > 0) {
      // осколок: вытянут по скорости, позади — тающий хвост
      const a = Math.atan2(this.vy, this.vx);
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.rotate(a);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = c;
      ctx.fillRect(-r * 5, -0.5, r * 3, 1);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#05020a';
      ctx.fillRect(-r * 2 - 1, -2, r * 3 + 2, 4);
      ctx.fillStyle = c;
      ctx.fillRect(-r * 2, -1.5, r * 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -0.5, r, 1);
      ctx.restore();
    } else {
      // сгусток: шлейф назад по скорости, ореол, ядро, белая сердцевина и пара искр по орбите
      const sp = Math.hypot(this.vx, this.vy) || 1;
      const ux = this.vx / sp;
      const uy = this.vy / sp;
      ctx.fillStyle = c;
      for (let i = 3; i >= 1; i--) {
        ctx.globalAlpha = 0.16 * (4 - i);
        disc(ctx, cx - ux * i * r * 1.1, cy - uy * i * r * 1.1, r * (1 - i * 0.2));
      }
      ctx.globalAlpha = 0.3 + 0.1 * Math.sin(t * 0.5);
      disc(ctx, cx, cy, r + 1.5);
      ctx.globalAlpha = 1;
      disc(ctx, cx, cy, r);
      ctx.fillStyle = '#ffffff';
      disc(ctx, cx, cy, Math.max(0.5, r * 0.45));
      for (let i = 0; i < 2; i++) {
        const a = t * 0.35 + i * Math.PI;
        ctx.fillRect(Math.round(cx + Math.cos(a) * (r + 2)), Math.round(cy + Math.sin(a) * (r + 2)), 1, 1);
      }
    }
    endBattleClip(ctx,bounds);
  }
}

/** Мотылёк тьмы: крылья бьются, тельце светлое, глаза-искры. */
function drawMoth(ctx: CanvasRenderingContext2D, cx: number, cy: number, vx: number, t: number, c: string): void {
  const X = Math.round(cx);
  const Y = Math.round(cy);
  const fl = Math.abs(Math.sin(t * 0.45));
  const wh = 1 + Math.round(fl * 4);
  const f = vx >= 0 ? 1 : -1;
  // крылья: верхняя пара больше, нижняя меньше
  ctx.fillStyle = '#1a0a2a';
  ctx.fillRect(X - 6, Y - wh - 1, 5, wh + 2);
  ctx.fillRect(X + 2, Y - wh - 1, 5, wh + 2);
  ctx.fillStyle = c;
  ctx.fillRect(X - 5, Y - wh, 4, wh);
  ctx.fillRect(X + 2, Y - wh, 4, wh);
  ctx.fillRect(X - 4, Y + 1, 3, 2);
  ctx.fillRect(X + 2, Y + 1, 3, 2);
  ctx.fillStyle = '#7a4aa8';
  if (wh > 2) {
    ctx.fillRect(X - 4, Y - wh + 1, 1, 1);
    ctx.fillRect(X + 4, Y - wh + 1, 1, 1);
  }
  // тельце и усики
  ctx.fillStyle = '#05020a';
  ctx.fillRect(X - 1, Y - 3, 3, 7);
  ctx.fillStyle = '#f0e0ff';
  ctx.fillRect(X, Y - 2, 1, 5);
  ctx.fillRect(X - 1 + f, Y - 5, 1, 2);
  ctx.fillRect(X + 1 + f, Y - 5, 1, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(X + f, Y - 3, 1, 1);
}

/** Камень: тёмный контур, тень снизу, блик сверху, трещины крутятся вместе с ним. */
function drawRock(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, a: number, c: string, vx: number, vy: number): void {
  // пыль позади
  const sp = Math.hypot(vx, vy);
  if (sp > 1) {
    ctx.fillStyle = c;
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.18 / i;
      disc(ctx, cx - (vx / sp) * i * 5, cy - (vy / sp) * i * 5, r * (1 - i * 0.18));
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#140a10';
  disc(ctx, cx, cy, r + 1);
  ctx.fillStyle = mix2(c, '#140a10');
  disc(ctx, cx, cy, r);
  ctx.fillStyle = c;
  disc(ctx, cx - 1, cy - 1, r - 1.5);
  ctx.fillStyle = mix2(c, '#ffffff');
  ctx.fillRect(Math.round(cx - r * 0.55), Math.round(cy - r * 0.6), Math.max(2, Math.round(r * 0.5)), 2);
  ctx.fillStyle = '#3a2418';
  for (let i = 0; i < 3; i++) {
    const b = a + i * 2.1;
    ctx.fillRect(Math.round(cx + Math.cos(b) * (r - 3)) - 1, Math.round(cy + Math.sin(b) * (r - 3)), 3, 1);
    ctx.fillRect(Math.round(cx + Math.cos(b) * (r - 3)), Math.round(cy + Math.sin(b) * (r - 3)) + 1, 1, 1);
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
    readonly battleBounds?: BattleSpan,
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
    if (this.battleBounds && (this.x<this.battleBounds[0] || this.x+this.w>this.battleBounds[1])) {
      this.dead=true;
      return;
    }
    if (this.life > 200 || p.map.solidRect(this.x, this.y, this.w, this.h - 2)) this.dead = true;
    if (this.life % 3 === 0) p.parts.spawn(this.cx, this.y + this.h, (p.rng.next() - 0.5) * 1, -p.rng.range(0.5, 2), 18, this.color, 1, 0.1, PK.SQUARE);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    beginBattleClip(ctx,this.battleBounds,x-this.x);
    // гребень волны: выше всего у переднего края, позади тает светящийся след по полу
    const X = Math.round(x);
    const floor = Math.round(y + this.h);
    const d = this.dir;
    const front = d > 0 ? X + this.w : X;
    const h = 10 + Math.sin(this.life * 0.6) * 2;
    ctx.fillStyle = this.color;
    for (let i = 0; i < 26; i++) {
      ctx.globalAlpha = 0.5 * (1 - i / 26);
      ctx.fillRect(front - d * i - (d > 0 ? 1 : 0), floor - 1, 1, 1);
    }
    for (let i = 0; i < 12; i++) {
      const k = i / 12;
      const bh = Math.max(1, Math.round(h * Math.pow(1 - k, 0.6) * (0.85 + 0.15 * Math.sin(this.life * 0.9 + i))));
      const bx = front - d * i - (d > 0 ? 1 : 0);
      ctx.globalAlpha = 0.95 - k * 0.6;
      ctx.fillStyle = this.color;
      ctx.fillRect(bx, floor - bh, 1, bh);
      ctx.fillStyle = '#ffffff';
      if (i < 7) ctx.fillRect(bx, floor - bh, 1, 1);
    }
    // брызги над гребнем
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.color;
    for (let i = 0; i < 4; i++) {
      const k = ((this.life * 2 + i * 7) % 14) / 14;
      ctx.fillRect(front - d * (2 + i * 2) - (d > 0 ? 1 : 0), Math.round(floor - h - 1 - k * 6 + i), 1, 1);
    }
    endBattleClip(ctx,this.battleBounds);
  }
  override lights(p: Play): void {
    const r=battleLight(this.battleBounds,this.cx,26);
    if(r>0)p.lightLayer.add(this.cx, this.cy, r, this.color, 0.5);
  }
}

const HOMING_MAX = 1.45;

/**
 * Луч: сперва тонкая линия-предупреждение, потом бьёт. Высокий и узкий — столб (уйти в сторону),
 * широкий и низкий — полоса (перепрыгнуть или, наоборот, не прыгать).
 */
export class Beam extends Entity {
  life = 0;
  readonly vertical: boolean;
  constructor(
    x: number,
    y: number,
    w: number,
    h: number,
    readonly color: string,
    readonly tell = 34,
    readonly burn = 14,
  ) {
    super();
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.vertical = h > w;
    this.z = 3;
    this.touchDamage = 0;
  }
  /** Сколько кадров до удара (≤ 0 — бьёт или уже отбил). */
  get eta(): number {
    return this.tell - this.life;
  }
  override update(p: Play): void {
    this.life++;
    if (this.life === this.tell) {
      sound.sfx('zap', 0.9, 0.5);
      p.shake(2, 6);
    }
    this.touchDamage = this.life >= this.tell && this.life < this.tell + this.burn ? 1 : 0;
    if (this.life > this.tell + this.burn + 6) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const X = Math.round(x);
    const Y = Math.round(y);
    const V = this.vertical;
    // вдоль и поперёк луча: L — длина, S — толщина
    const L = V ? this.h : this.w;
    const S = V ? this.w : this.h;
    const rect = (a: number, b: number, len: number, th: number): void => {
      if (V) ctx.fillRect(X + b, Y + a, th, len);
      else ctx.fillRect(X + a, Y + b, len, th);
    };
    ctx.fillStyle = this.color;
    if (this.life < this.tell) {
      // предупреждение: полоса-коридор с кромками, по оси бежит пунктир; ближе к удару — чаще мигает
      const k = this.life / this.tell;
      const blink = Math.floor(this.life / (k > 0.6 ? 2 : 4)) % 2 === 0;
      ctx.globalAlpha = 0.08 + k * 0.14;
      rect(0, 0, L, S);
      ctx.globalAlpha = 0.3 + k * 0.5;
      rect(0, 0, L, 1);
      rect(0, S - 1, L, 1);
      if (!blink) {
        ctx.globalAlpha = 0.45 + k * 0.5;
        const ph = (this.life * 2) % 10;
        for (let i = ph - 10; i < L; i += 10) rect(Math.max(0, i), (S >> 1) - 1, Math.min(6, L - Math.max(0, i)), 2);
      }
      // искры стягиваются к оси
      ctx.globalAlpha = 0.8 * k;
      ctx.fillStyle = '#ffffff';
      const n = Math.min(24, Math.ceil(L / 14));
      for (let i = 0; i < n; i++) {
        const a = (i * 53 + this.life * 3) % L;
        const off = (1 - ((this.life + i * 7) % 12) / 12) * (S / 2 + 6);
        rect(a, (S >> 1) + (i % 2 ? off : -off), 1, 1);
      }
      ctx.globalAlpha = 1;
      return;
    }
    // удар: цветное тело, белая сердцевина, кромки дрожат
    const age = this.life - this.tell;
    const fade = Math.max(0, Math.min(1, (this.tell + this.burn + 6 - this.life) / 8));
    const swell = age < 3 ? 1.5 - age * 0.17 : 1;
    const th = Math.max(2, Math.round(S * 0.4 * swell));
    ctx.globalAlpha = 0.3 * fade;
    rect(0, -2, L, S + 4);
    ctx.globalAlpha = 0.7 * fade;
    rect(0, 0, L, S);
    ctx.globalAlpha = 0.95 * fade;
    ctx.fillStyle = '#ffffff';
    rect(0, Math.round((S - th) / 2), L, th);
    ctx.fillStyle = this.color;
    for (let i = 0; i < L; i += 4) {
      const j = ((i * 7 + this.life * 5) % 5) - 2;
      rect(i, j < 0 ? j - 1 : S + j - 1, 2, 1);
    }
    ctx.globalAlpha = 1;
  }
  override lights(p: Play): void {
    if (this.life >= this.tell) p.lightLayer.add(this.cx, this.cy, Math.min(120, Math.max(this.w, this.h)), this.color, 0.7);
  }
}

/** Валун, который скачет по настилу: под высоким отскоком пробежать, низкий — перепрыгнуть. */
export class Bouncer extends Entity {
  life = 0;
  hops = 0;
  constructor(
    x: number,
    y: number,
    public vx: number,
    public vy: number,
    readonly floor: number,
    readonly color: string,
    readonly r = 8,
  ) {
    super();
    this.w = this.h = r * 2;
    this.x = x - r;
    this.y = y - r;
    this.touchDamage = 1;
    this.z = 2;
    this.hittable = true;
  }
  /** Отбит ударом: летит в стража. */
  friendly = false;
  override onHit(p: Play, _dmg: number, dir: number, kind: HitKind): boolean {
    if (this.friendly) return false;
    if (kind !== 'melee') return false;
    this.friendly = true;
    this.touchDamage = 0;
    this.life = 0;
    const v = deflectAim(p, this.cx, this.cy, dir, 5.5);
    this.vx = v.vx;
    this.vy = v.vy;
    deflectFx(p, this.cx, this.cy);
    return true;
  }
  override update(p: Play): void {
    this.life++;
    if (this.friendly) {
      this.x += this.vx;
      this.y += this.vy;
      if (this.life % 2 === 0) p.parts.spawn(this.cx, this.cy, 0, 0, 12, '#fff3c4', 2, 0, PK.GLOW);
      if (deflectHit(p, this, 3, this.vx) || this.life > 120 || p.map.solidRect(this.x + 2, this.y + 2, this.w - 4, this.h - 4)) {
        this.dead = true;
        p.parts.burst(this.cx, this.cy, 12, this.color, 2.2, p.rng, 24, 0.12, 2);
        sound.sfx('break', 1.2, 0.5);
      }
      return;
    }
    this.vy += 0.26;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y + this.h >= this.floor && this.vy > 0) {
      this.y = this.floor - this.h;
      // каждый отскок ниже: 3 высоких, потом катится
      this.vy = -[5.4, 4.6, 3.6, 2.2][Math.min(3, this.hops)]!;
      this.hops++;
      p.shake(2, 6);
      sound.sfx('land', 0.6, 0.7);
      p.parts.burst(this.cx, this.floor - 1, 6, this.color, 1.6, p.rng, 18, 0.1, 1);
    }
    if (this.life > 320 || this.hops > 5 || this.x < -30 || this.x > p.map.pw + 30 || p.map.solidRect(this.x + 2, this.y + 2, this.w - 4, this.h - 6)) {
      this.dead = true;
      p.parts.burst(this.cx, this.cy, 12, this.color, 2.2, p.rng, 24, 0.12, 2);
      sound.sfx('break', 1.2, 0.5);
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const r = this.r;
    // тень на настиле: чем ниже валун, тем она темнее и шире — видно, где он приземлится
    const fy = Math.round(y - this.y + this.floor);
    const hgt = Math.max(0, this.floor - (this.y + this.h));
    const sw = Math.max(3, Math.round(r * 1.3 - hgt * 0.08));
    ctx.globalAlpha = Math.max(0.15, 0.55 - hgt * 0.006);
    ctx.fillStyle = '#05020a';
    ctx.fillRect(Math.round(x + r - sw), fy - 1, sw * 2, 2);
    ctx.globalAlpha = 1;
    // у самого пола сплющивается
    const sq = hgt < 2 && this.vy < 0 ? 1 : 0;
    drawRock(ctx, x + r, y + r + sq, r, this.life * 0.25 * Math.sign(this.vx || 1), this.color, this.vx, this.vy);
  }
}

/** Ледяные шипы на полу: сначала иней (безопасно), потом шипы — и стоят несколько секунд. */
export class IcePatch extends Entity {
  life = 0;
  static readonly GROW = 18;
  constructor(
    cx: number,
    floor: number,
    readonly color: string,
    readonly ttl = 190,
  ) {
    super();
    this.w = 20;
    this.h = 12;
    this.x = cx - 10;
    this.y = floor - 12;
    this.z = 1;
    this.touchDamage = 0;
  }
  /** Шипы уже выросли. */
  get armed(): boolean {
    return this.life >= IcePatch.GROW && this.life < this.ttl;
  }
  override update(p: Play): void {
    this.life++;
    if (this.life === IcePatch.GROW) sound.sfx('crystal', 1.2, 0.4);
    this.touchDamage = this.armed ? 1 : 0;
    if (this.life === this.ttl) {
      p.parts.burst(this.cx, this.y + 6, 8, this.color, 1.6, p.rng, 20, 0.1, 1);
      sound.sfx('shatter', 1.4, 0.3);
    }
    if (this.life > this.ttl) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const X = Math.round(x);
    const Y = Math.round(y);
    const k = Math.min(1, this.life / IcePatch.GROW);
    // последнюю секунду мигают: скоро растают
    const B = Y + this.h;
    // иней по полу (безопасен) — ещё до шипов
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = this.color;
    ctx.fillRect(X - 3, B - 1, this.w + 6, 1);
    ctx.globalAlpha = 0.3;
    ctx.fillRect(X - 1, B - 2, this.w + 2, 1);
    ctx.globalAlpha = 1;
    if (this.life > this.ttl - 50 && Math.floor(this.life / 4) % 2 === 0) return;
    // кристаллы: светлая грань слева, тёмная справа, блик бежит по острию
    for (let i = 0; i < 5; i++) {
      const hh = Math.round((5 + ((i * 5) % 7) + (i === 2 ? 3 : 0)) * k);
      if (hh <= 0) continue;
      const sx = X + i * 4 + (i === 2 ? 0 : i > 2 ? 1 : -1);
      const lean = i < 2 ? -1 : i > 2 ? 1 : 0;
      ctx.fillStyle = '#2a5a78';
      ctx.fillRect(sx - 1, B - hh, 5, hh);
      ctx.fillStyle = this.color;
      ctx.fillRect(sx, B - hh + 1, 3, hh - 1);
      ctx.fillStyle = '#5ab0d0';
      ctx.fillRect(sx + 2, B - hh + 2, 1, hh - 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 1 + lean, B - hh - 1, 1, 2);
      ctx.fillRect(sx, B - hh + 2, 1, Math.max(1, hh - 5));
      if ((this.life + i * 9) % 40 < 3) ctx.fillRect(sx + 1, B - hh + ((this.life + i * 9) % 40) * 2, 1, 1);
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 18, this.color, 0.35);
  }
}

/** Двойник Тени: проявляется на краю арены и проносится через неё по земле или на высоте прыжка. */
export class Phantom extends Entity {
  life = 0;
  constructor(
    x: number,
    floor: number,
    readonly dir: number,
    /** Высота над полом: 0 — по земле (перепрыгнуть), иначе на высоте прыжка (остаться на земле). */
    readonly lift: number,
    readonly color: string,
    readonly tell = 34,
    readonly battleBounds?: BattleSpan,
  ) {
    super();
    this.w = 12;
    this.h = 22;
    this.x = (battleBounds ? battleClamp(battleBounds,x,6) : x) - 6;
    this.y = floor - 22 - lift;
    this.z = 2;
    this.touchDamage = 0;
  }
  get eta(): number {
    return this.tell - this.life;
  }
  override update(p: Play): void {
    this.life++;
    if (this.life === this.tell) sound.sfx('dash', 0.9, 0.7);
    if (this.life >= this.tell) {
      this.touchDamage = 1;
      this.x += this.dir * 6.2;
      if (this.battleBounds && (this.x<this.battleBounds[0] || this.x+this.w>this.battleBounds[1])) {
        this.dead=true;
        this.touchDamage=0;
        return;
      }
      if (this.life % 2 === 0) p.parts.spawn(this.cx - this.dir * 6, this.cy + p.rng.range(-8, 8), -this.dir * 0.6, 0, 14, this.color, 2, 0, PK.GLOW, 0.9);
    }
    if (this.x < -40 || this.x > p.map.pw + 40) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    beginBattleClip(ctx,this.battleBounds,x-this.x);
    const X = Math.round(x);
    const Y = Math.round(y);
    const go = this.life >= this.tell;
    const d = this.dir;
    if (!go) {
      // коридор, по которому он пронесётся: полоса высоты двойника, по ней бегут шевроны
      const k = this.life / this.tell;
      const offset=x-this.x;
      const len=this.battleBounds
        ? Math.max(0,(d>0 ? this.battleBounds[1]+offset-X : X-this.battleBounds[0]-offset))
        : 1200;
      const x0 = d > 0 ? X : X - len;
      ctx.fillStyle = this.color;
      ctx.globalAlpha = 0.06 + k * 0.1;
      ctx.fillRect(x0, Y, len, this.h);
      ctx.globalAlpha = 0.25 + k * 0.4;
      ctx.fillRect(x0, Y, len, 1);
      ctx.fillRect(x0, Y + this.h - 1, len, 1);
      if (Math.floor(this.life / 3) % 2 === 1) {
        ctx.globalAlpha = 0.5 + k * 0.4;
        const ph = (this.life * 3) % 24;
        for (let i = 0; i < 20; i++) {
          const sx = X + 6 + d * (12 + i * 24 + ph);
          if (this.battleBounds && (sx-3<x0 || sx+4>x0+len)) continue;
          for (let j = 0; j < 4; j++) {
            ctx.fillRect(sx - d * j, Y + 7 + j, 1, 1);
            ctx.fillRect(sx - d * j, Y + 15 - j, 1, 1);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = go ? 0.92 : 0.3 + 0.5 * (this.life / this.tell);
    drawShade(ctx, X + 6, Y + 22, d, this.life, go ? 1 : 0, this.color, '#0b0412', false);
    ctx.globalAlpha = 1;
    endBattleClip(ctx,this.battleBounds);
  }
  override lights(p: Play): void {
    const r=battleLight(this.battleBounds,this.cx,22);
    if(r>0)p.lightLayer.add(this.cx, this.cy, r, this.color, 0.4);
  }
}

/**
 * Запас здоровья стражей с тех пор, как у героя есть вдох света (лечение):
 * без него бой кончался раньше, чем начинался. Подобран на боте прохождения.
 */
export { BOSS_HP };

/** Сколько ударов в упор страж терпит подряд (по фазам), прежде чем ответить отпором. */
export const PRESS_LIMIT = [5, 4, 4];
/** Замах отпора, кадры: в это время страж закрыт, удары звенят. */
export const RETORT_TELL = 36;
/** За сколько кадров замаха до удара вспыхивает блик «вот сейчас» (с темпом кадр замаха бывает двойным). */
const CUE_LEAD = 6;
/** Отпор достаёт на столько пикселей от края стража. */
export const RETORT_REACH = 40;
/** Сколько ударов сверху подряд, не касаясь земли, страж терпит; дальше — стряхивает и бьёт отпором. */
export const POGO_CHAIN = 2;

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
  /** Заголовок карточки победы, если страж не «повержен», а, например, сдался. */
  victoryHead: string | undefined = undefined;
  /** Доля здоровья для фаз 2 и 3. */
  phases = [0.6, 0.3];
  /** Напор: сколько ударов страж получил подряд. Копится от ударов в упор, остывает сам. */
  press = 0;
  private pressT = 0;
  /** Замах отпора: > 0 — страж закрыт и вот-вот ударит вокруг себя. */
  retortT = 0;
  /** Ударов сверху подряд, пока герой не коснулся земли. */
  pogoChain = 0;
  /** Пауза после отбитого снаряда: пока > 0, следующее отбитое не ранит (см. deflectHit). */
  deflectT = 0;
  /** Темп боя (от сложности): 1 — как задумано, больше — время стража идёт быстрее. */
  tempo = 1;
  private tempoAcc = 0;
  /** Приёмы-«тяжёлые удары»: касание стража в этих состояниях снимает два сердца (кроме лёгкой сложности). */
  protected heavyStates: readonly number[] = [];
  /**
   * Приёмы, где два сердца снимает сам удар (укус, взрыв), а касание стража остаётся обычным:
   * замах у них тоже красный, «!!» — как обещает подсказка про тяжёлый удар.
   */
  protected heavyTells: readonly number[] = [];
  /** Стражей свет не слепит (у Тёмного сердца свой ответ на свет). */
  override onLit(_p: Play): void {}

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
    const rules = p.rules;
    this.hp = this.maxHp = Math.round(this.maxHp * (BOSS_HP[this.bossId] ?? 1) * bossHpMul(rules, this.bossId));
    this.tempo = bossTempo(rules, this.bossId);
    this.phases = bossPhases(rules, this.bossId) ?? this.phases;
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
        p.shake(2 + this.dyingT / 40, 6);
      }
      if (this.dyingT % 24 === 0) p.ring(this.cx, this.cy, 40 + this.dyingT * 0.4, this.color, 24);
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
      sound.sfx('slam', 0.7);
      // рёв: волна отбрасывает героя, если он вплотную
      p.ring(this.cx, this.cy, 150, this.color, 34);
      p.ring(this.cx, this.cy, 90, '#ffffff', 22);
      p.hitstop = Math.max(p.hitstop, 10);
      const pl = p.player;
      const d = pl.cx - this.cx;
      if (Math.abs(d) < 70 && Math.abs(pl.cy - this.cy) < 60 && pl.state !== 'dead') {
        pl.body.vx = Math.sign(d || 1) * 3.2;
        pl.body.vy = Math.min(pl.body.vy, -2.4);
      }
      this.onPhase(p);
    }
    this.pressure(p);
    this.fight(p);
    // темп: время стража идёт быстрее — раз в несколько кадров он делает лишний шаг боя
    this.tempoAcc += this.tempo - 1;
    if (this.tempoAcc >= 1) {
      this.tempoAcc -= 1;
      this.stateT++;
      if (this.windup > 1) this.windup--;
      this.fight(p);
    }
  }

  /** Сейчас идёт тяжёлый удар (замах уже кончился). */
  get heavyNow(): boolean {
    return this.windup === 0 && this.dyingT === 0 && this.heavyStates.includes(this.state);
  }
  /** Замах текущего приёма красный: «!!» и красный блик. Только картинка. */
  private get heavyTell(): boolean {
    return this.heavyStates.includes(this.state) || this.heavyTells.includes(this.state);
  }
  /** Урон приёма, который задуман тяжёлым: два сердца, на лёгкой сложности — одно. */
  hit(p: Play): number {
    return p.rules.heavy ? 2 : 1;
  }
  /** У стража свой темп (bossTempo): второй раз его не ускоряем. */
  override paced(_p: Play): boolean {
    return false;
  }
  override touchHit(p: Play): number {
    return this.touchDamage > 0 && this.heavyNow ? this.touchDamage * this.hit(p) : this.touchDamage;
  }

  /** Напор остывает; созревший отпор бьёт вокруг стража. */
  private pressure(p: Play): void {
    if (p.player.onGround || p.player.state === 'hurt') this.pogoChain = 0;
    if (this.pressT > 0) this.pressT--;
    else if (this.press > 0 && this.animT % 24 === 0) this.press--;
    if (this.deflectT > 0) this.deflectT--;
    if (this.retortT > 0 && --this.retortT === 0) this.retort(p);
  }

  /**
   * Отпор: стража нельзя «закликать». Получив серию ударов подряд, он закрывается (удары звенят),
   * сжимает кольцо и бьёт вокруг себя. Отойти, отпрыгнуть или уйти рывком — и можно возвращаться.
   */
  retort(p: Play): void {
    this.press = 0;
    this.pressT = 0;
    p.ring(this.cx, this.cy, RETORT_REACH + Math.max(this.w, this.h) / 2 + 8, '#ffffff', 14);
    p.ring(this.cx, this.cy, RETORT_REACH + Math.max(this.w, this.h) / 2, this.color, 22);
    p.parts.burst(this.cx, this.cy, 22, this.color, 3.4, p.rng, 22, 0, 2, PK.GLOW);
    p.shake(5, 14);
    sound.sfx('slam', 1.3, 0.8);
    sound.sfx('zap', 0.6, 0.6);
    const pl = p.player;
    // над стражем отпор бьёт вдвое выше: отскок по голове поднимает героя как раз за обычный радиус
    const above = pl.cy < this.y ? this.y - (this.y - pl.cy) / 2 : pl.cy;
    if (pl.state === 'dead' || this.reach(pl.cx, above) >= RETORT_REACH) return;
    const hp0 = p.hp;
    // защита отскока (пара кадров после удара вниз) отпор не гасит — от него уходят, а не перепрыгивают
    pl.pogoSafe = 0;
    p.damage(1, this.cx);
    if (p.hp < hp0) {
      pl.body.vx = Math.sign(pl.cx - this.cx || 1) * 3.6;
      pl.body.vy = Math.min(pl.body.vy, -2.6);
    }
  }

  /** Расстояние от точки до края стража. */
  reach(x: number, y: number): number {
    const dx = Math.max(this.x - x, 0, x - (this.x + this.w));
    const dy = Math.max(this.y - y, 0, y - (this.y + this.h));
    return Math.hypot(dx, dy);
  }

  idle(_p: Play): void {}
  onPhase(_p: Play): void {}
  abstract fight(p: Play): void;

  override onHit(p: Play, dmg: number, dir: number, kind: HitKind): boolean {
    if (!this.awake || this.introT > 0 || this.dyingT > 0) return false;
    // по голове можно ударить пару раз подряд, дальше страж стряхивает героя: удар звенит, следом отпор
    if (kind === 'pogo' && ++this.pogoChain > POGO_CHAIN) {
      this.flashT = 2;
      p.parts.burst(this.cx, this.y, 6, '#ffffff', 2, p.rng, 10);
      sound.sfx('clink');
      if (this.retortT <= 0) {
        this.retortT = RETORT_TELL;
        sound.sfx('windup', 1.7, 0.9);
      }
      return true;
    }
    if (this.retortT > 0 || this.shielded(dir, kind, p)) {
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
    else if (kind !== 'light') {
      // удары в упор копят напор; луч издалека — нет: он и так стоит света
      // удар сверху с отскоком копит вдвое: иначе стража безопасно «забивали» прыжками по голове
      this.press += dmg >= 3 || kind === 'pogo' ? 2 : 1;
      this.pressT = 75;
      if (this.press >= Math.max(2, PRESS_LIMIT[this.phase - 1]! + p.rules.press)) {
        this.press = 0;
        this.retortT = RETORT_TELL;
        sound.sfx('windup', 1.7, 0.9);
      }
    }
    return true;
  }

  override die(p: Play): void {
    if (this.dyingT > 0) return;
    this.dyingT = 1;
    this.hp = 0;
    this.touchDamage = 0;
    p.hitstop = 22;
    p.slowmo = 90;
    p.flash = 12;
    p.flashColor = '#ffffff';
    p.ring(this.cx, this.cy, 120, '#ffffff', 26);
    sound.sfx('kill', 0.5);
    sound.sfx('shatter', 0.6);
    sound.music(null);
    // снаряды исчезают
    this.retortT = 0;
    for (const e of p.ents)
      if (e instanceof BossShot || e instanceof Shockwave || e instanceof GiantHand || e instanceof Beam || e instanceof Bouncer || e instanceof IcePatch || e instanceof Phantom || e instanceof FallingRock)
        e.dead = true;
  }

  finish(p: Play): void {
    this.dead = true;
    if (!p.disposablePreview && p.hitsTaken === this.hitsAtWake && !(expedition&&!atlas&&!p.rush&&(this.bossId==='boar'&&isAuthoredTugaiDen(p.def)||this.bossId==='albasty'&&isAuthoredTugaiHeart(p.def)))) unlockAchievement('flawless');
    p.save.flags['boss:' + this.bossId] = 1;
    if (!p.save.bosses.includes(this.bossId)) p.save.bosses.push(this.bossId);
    p.bossActive = null;
    // в бою со стражами арена остаётся запечатанной: уйти из неё в мир нельзя
    p.lockedDoors = !!p.rush;
    p.parts.burst(this.cx, this.cy, 40, this.color, 3.5, p.rng, 50, 0, 2, PK.GLOW);
    p.parts.burst(this.cx, this.cy, 30, '#ffffff', 2.5, p.rng, 40, 0.02, 1, PK.GLOW);
    p.ring(this.cx, this.cy, 260, '#ffffff', 40);
    p.ring(this.cx, this.cy, 200, this.color, 50);
    p.flash = 14;
    p.flashColor = '#ffffff';
    p.shake(8, 40);
    if (!p.rush) this.grantVictoryCoins(p);
    // победа не лечит и не наполняет свет: до чайханы доходишь тем, что осталось
    sound.sfx('upgrade');
    sound.music(p.zone.music);
    if (!p.rush) p.victory = { title: this.title, t: 0, color: this.color, head: this.victoryHead };
    else p.toastMsg(`${this.title} — повержен.`, '#ffd46b');
    p.autosave();
    this.onDefeated(p);
    if (p.rush) p.rushNext();
  }

  protected grantVictoryCoins(p: Play): void {
    dropCoins(p, this.cx, this.cy, 40);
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

  /** Белая вспышка при ударе/телеграфе (и всё чаще — в агонии). */
  get white(): boolean {
    return (
      this.flashT > 0 ||
      (this.windup > 0 && this.windup % 8 < 3) ||
      (this.phaseFlash > 0 && this.phaseFlash % 6 < 3) ||
      (this.retortT > 0 && this.retortT % 4 < 2) ||
      (this.dyingT > 0 && this.dyingT % Math.max(3, 14 - (this.dyingT >> 3)) < 2)
    );
  }

  /** Дрожь тела в агонии, пикселей. */
  get quake(): number {
    if (this.dyingT <= 0) return 0;
    return Math.round((noise(this.dyingT, 5) - 0.5) * (2 + this.dyingT / 28));
  }

  /** Метка «!» над головой во время телеграфа. */
  bang(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // в агонии замах уже не наступит — знак не висит над гибнущим стражем
    if (this.windup <= 0 || this.dyingT > 0) return;
    this.bangX = x;
    this.bangY = y;
    this.bangT = 2;
    // пластинка не мигает, мигает знак: так метка видна весь замах
    const on = this.windup <= CUE_LEAD || this.windup % 10 < 6;
    if (this.heavyTell) {
      // тяжёлый удар: красное «!!» — два сердца
      ctx.fillStyle = '#05020a';
      ctx.fillRect(x - 6, y - 14, 13, 17);
      ctx.fillStyle = on ? '#ff2a4a' : '#7a1020';
      ctx.fillRect(x - 6, y - 14, 13, 1);
      ctx.fillRect(x - 6, y + 2, 13, 1);
      ctx.fillRect(x - 6, y - 13, 1, 15);
      ctx.fillRect(x + 6, y - 13, 1, 15);
      for (const ox of BANG2) {
        ctx.fillRect(x + ox, y - 11, 2, 8);
        ctx.fillRect(x + ox, y - 1, 2, 2);
      }
      if (!on) return;
      ctx.fillStyle = '#ffd0d8';
      for (const ox of BANG2) ctx.fillRect(x + ox, y - 11, 1, 4);
      return;
    }
    ctx.fillStyle = '#05020a';
    ctx.fillRect(x - 3, y - 12, 7, 13);
    ctx.fillStyle = this.color;
    if (!on) ctx.globalAlpha = 0.35;
    ctx.fillRect(x - 1, y - 11, 3, 7);
    ctx.fillRect(x - 1, y - 2, 3, 2);
    ctx.globalAlpha = 1;
    if (!on) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 1, y - 11, 1, 4);
  }
  private bangX = 0;
  private bangY = 0;
  private bangT = 0;

  /** Где страж нарисован в этом кадре — чтобы свечение поверх света легло точно на рисунок. */
  protected drawX = 0;
  protected drawY = 0;
  private drawn = false;
  protected mark(x: number, y: number): void {
    this.drawX = x;
    this.drawY = y;
    this.drawn = true;
  }
  /** Откуда придёт удар (глаз, пасть, остриё): здесь в последние кадры замаха вспыхнет блик. */
  private cueX = 0;
  private cueY = 0;
  private cueOn = false;
  /** Кайма блика: если задана, звезда белая с каймой этого цвета. */
  protected cueRim: string | null = null;
  protected cue(x: number, y: number): void {
    this.cueX = x;
    this.cueY = y;
    this.cueOn = true;
  }
  /** Блик-звезда «вот сейчас»: растёт к удару; тяжёлый удар — красный, обычный — цвета стража. */
  private strikeCue(ctx: CanvasRenderingContext2D): void {
    if (!this.cueOn) return;
    this.cueOn = false;
    if (this.windup <= 0 || this.windup > CUE_LEAD || this.dyingT > 0) return;
    const k = 1 - (this.windup - 1) / CUE_LEAD;
    const x = Math.round(this.cueX);
    const y = Math.round(this.cueY);
    const c = this.heavyTell ? '#ff2a4a' : this.color;
    halo(ctx, c, x + 0.5, y + 0.5, 8 + k * 10, 0.5 + 0.4 * k);
    // лучи кладутся поверх, а не прибавляются: на белом от замаха теле блик иначе пропадает
    ctx.globalCompositeOperation = 'source-over';
    const L = Math.round(5 + k * 12);
    const d = Math.round(L * 0.45);
    if (this.cueRim) {
      // белая звезда в кайме: под белыми лучами — втрое толще цветные, сердцевина шире
      ctx.globalAlpha = 0.85 + 0.15 * k;
      ctx.fillStyle = this.cueRim;
      ctx.fillRect(x - L - 1, y - 1, L * 2 + 3, 3);
      ctx.fillRect(x - 1, y - L - 1, 3, L * 2 + 3);
      ctx.fillRect(x - 2, y - 2, 5, 5);
      for (let i = 1; i <= d; i++) {
        ctx.fillRect(x - i - 1, y - i - 1, 2, 2);
        ctx.fillRect(x + i, y - i - 1, 2, 2);
        ctx.fillRect(x - i - 1, y + i, 2, 2);
        ctx.fillRect(x + i, y + i, 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - L, y, L * 2 + 1, 1);
      ctx.fillRect(x, y - L, 1, L * 2 + 1);
      for (let i = 1; i <= d; i++) {
        ctx.fillRect(x - i, y - i, 1, 1);
        ctx.fillRect(x + i, y - i, 1, 1);
        ctx.fillRect(x - i, y + i, 1, 1);
        ctx.fillRect(x + i, y + i, 1, 1);
      }
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.globalCompositeOperation = 'lighter';
      return;
    }
    ctx.globalAlpha = 0.7 + 0.3 * k;
    ctx.fillStyle = c;
    ctx.fillRect(x - L, y, L * 2 + 1, 1);
    ctx.fillRect(x, y - L, 1, L * 2 + 1);
    for (let i = 1; i <= d; i++) {
      ctx.fillRect(x - i, y - i, 1, 1);
      ctx.fillRect(x + i, y - i, 1, 1);
      ctx.fillRect(x - i, y + i, 1, 1);
      ctx.fillRect(x + i, y + i, 1, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    const l = Math.round(L * 0.6);
    ctx.fillRect(x - l, y, l * 2 + 1, 1);
    ctx.fillRect(x, y - l, 1, l * 2 + 1);
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.globalCompositeOperation = 'lighter';
  }
  /**
   * Свечение поверх карты света: неон, глаза, ядра, телеграфы. Режим 'lighter' уже включён,
   * координаты — те же, что получил render. Прозрачность каждый раз ставит сам рисующий.
   */
  protected glow(_ctx: CanvasRenderingContext2D, _p: Play, _x: number, _y: number): void {}

  override render(_ctx: CanvasRenderingContext2D, _p: Play, _x: number, _y: number): void {}

  /** Поверх света: свечение стража, отпор, при гибели — трещины и лучи. */
  renderFx(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    ctx.globalCompositeOperation = 'lighter';
    if (this.drawn) {
      this.drawn = false;
      this.glow(ctx, p, this.drawX, this.drawY);
    }
    this.strikeCue(ctx);
    if (this.bangT > 0) {
      this.bangT--;
      if (this.windup > 0) halo(ctx, this.heavyTell ? '#ff2a4a' : this.color, this.bangX + 0.5, this.bangY - 6, 12, 0.5 + 0.3 * Math.sin(this.windup * 0.6));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (this.retortT > 0) {
      // кольцо отпора сжимается к стражу: пока оно не сомкнулось — уйти
      const k = this.retortT / RETORT_TELL;
      const r0 = Math.max(this.w, this.h) / 2 + 4;
      const r = r0 + (RETORT_REACH + 10) * k;
      const cx = this.cx - camX;
      const cy = this.cy - camY;
      ctx.globalCompositeOperation = 'lighter';
      halo(ctx, this.color, cx, cy, r + 10, 0.25 + (1 - k) * 0.35);
      ctx.globalAlpha = 1;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2 + this.retortT * 0.12;
        ctx.fillStyle = i % 2 ? '#ffffff' : this.color;
        ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 1, Math.round(cy + Math.sin(a) * r) - 1, 2, 2);
        // зубцы внутрь: кольцо «кусается»
        if (i % 4 === 0) ctx.fillRect(Math.round(cx + Math.cos(a) * (r - 3)), Math.round(cy + Math.sin(a) * (r - 3)), 1, 1);
      }
      ctx.globalCompositeOperation = 'source-over';
      // и граница, до которой достанет
      ctx.fillStyle = this.color;
      ctx.globalAlpha = 0.45;
      const R = r0 + RETORT_REACH - 6;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 - this.retortT * 0.03;
        ctx.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 2, 1);
      }
      ctx.globalAlpha = 1;
    }
    if (this.dyingT <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    this.deathFx(ctx, p, this.cx - camX, this.cy - camY, Math.min(1, this.dyingT / 110));
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /**
   * Гибель поверх света (режим 'lighter' уже включён), k = 0..1 до последней вспышки.
   * По умолчанию — свет изнутри, трещины и лучи; сюжетные стражи рисуют свой финал.
   */
  /** Последняя вспышка финала (k > from): свет и два расходящихся кольца. */
  protected pop(ctx: CanvasRenderingContext2D, cx: number, cy: number, k: number, from: number, c1: string, c2: string, R: number): void {
    if (k <= from) return;
    const q = (k - from) / (1 - from);
    halo(ctx, c1, cx, cy, 10 + q * R, 0.7 * (1 - q * 0.4));
    halo(ctx, '#ffffff', cx, cy, 4 + q * 16, 0.9 * (1 - q * 0.3));
    ctx.globalAlpha = 1 - q * 0.8;
    ctx.fillStyle = c1;
    ring(ctx, cx, cy, 6 + q * R, 44);
    ctx.fillStyle = c2;
    ring(ctx, cx, cy, 3 + q * R * 0.6, 30);
  }
  protected deathFx(ctx: CanvasRenderingContext2D, _p: Play, cx: number, cy: number, k: number): void {
    const size = Math.max(this.w, this.h);
    // свет изнутри: ореол растёт, по телу бегут трещины
    halo(ctx, this.color, cx, cy, size * 0.8 + k * 90, 0.35 + k * 0.4);
    halo(ctx, '#ffffff', cx, cy, 8 + k * 30, 0.4 + k * 0.5);
    ctx.globalAlpha = Math.min(1, 0.4 + k);
    ctx.fillStyle = '#fff6dc';
    const nc = 3 + Math.floor(k * 7);
    for (let i = 0; i < nc; i++) crack(ctx, cx, cy, i * 2.39996 + 0.5, 6 + k * size * 0.9, 11 + i * 17);
    const n = 3 + Math.floor(k * 9);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + this.dyingT * 0.004 * (i % 2 ? 1 : -1);
      const len = 40 + k * 260 + ((i * 37) % 50);
      const w = 0.07 + ((i * 13) % 5) * 0.015;
      ctx.globalAlpha = (0.5 + k * 0.45) * (0.65 + 0.35 * Math.sin(this.dyingT * 0.3 + i));
      ctx.fillStyle = i % 3 === 0 ? this.color : '#fff6dc';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - w) * len, cy + Math.sin(a - w) * len);
      ctx.lineTo(cx + Math.cos(a + w) * len, cy + Math.sin(a + w) * len);
      ctx.closePath();
      ctx.fill();
    }
    // осколки разлетаются медленно — время почти стоит
    ctx.fillStyle = this.color;
    for (let i = 0; i < 18; i++) {
      const a = noise(i, 1) * Math.PI * 2;
      const d = 6 + this.dyingT * (0.3 + noise(i, 2) * 0.7);
      ctx.globalAlpha = Math.max(0, 1 - d / 120);
      ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
    }
    ctx.globalAlpha = 0.5 + k * 0.5;
    ctx.fillStyle = '#ffffff';
    const core = 4 + k * 10;
    disc(ctx, cx, cy, core / 2);
  }
}

const BANG2 = [-3, 2] as const;

/** Смешать с белым наполовину (блик). */
function mix2(a: string, b: string): string {
  const key = a + b;
  const hit = mixMemo.get(key);
  if (hit) return hit;
  const n1 = parseInt(a.slice(1), 16);
  const n2 = parseInt(b.slice(1), 16);
  const c = (sh: number): string => Math.round((((n1 >> sh) & 255) + ((n2 >> sh) & 255)) / 2).toString(16).padStart(2, '0');
  const r = '#' + c(16) + c(8) + c(0);
  mixMemo.set(key, r);
  return r;
}
const mixMemo = new Map<string, string>();

/**
 * Тёмный двойник героя: кепка с козырьком, рюкзак, шарф, обратный фонарь.
 * cx — ось, foot — низ ступней, run 0..1 — бег. Контур-кайма цветом rim отделяет его от тьмы.
 */
function drawShade(ctx: CanvasRenderingContext2D, cx: number, foot: number, f: number, t: number, run: number, rim: string, body: string, white: boolean, crouch = 0): void {
  const X = Math.round(cx);
  const F = Math.round(foot);
  const sw = Math.round(Math.sin(t * 0.42) * 2 * run);
  const lean = run > 0.5 ? 1 : 0;
  const top = F - 22 + crouch;
  const sil = (ox: number, oy: number): void => {
    // ноги — ножницы
    fr(ctx, f, X + ox, -3 + sw, F - 6 + oy, 2, 6 - Math.max(0, crouch - 2));
    fr(ctx, f, X + ox, 1 - sw, F - 6 + oy, 2, 6 - Math.max(0, crouch - 2));
    // рюкзак
    fr(ctx, f, X + ox, -7 + lean, top + 9 + oy, 4, 7);
    // торс
    fr(ctx, f, X + ox, -3 + lean, top + 8 + oy, 7, 9);
    // голова и кепка с козырьком
    fr(ctx, f, X + ox, -3 + lean, top + 1 + oy, 7, 7);
    fr(ctx, f, X + ox, -2 + lean, top + oy, 6, 2);
    fr(ctx, f, X + ox, 4 + lean, top + 2 + oy, 3, 1);
    // руки
    fr(ctx, f, X + ox, 3 + lean + Math.round(sw * 0.5), top + 10 + oy, 2, 5);
  };
  ctx.fillStyle = white ? '#ffffff' : rim;
  sil(0, -1);
  sil(f, 0);
  ctx.fillStyle = white ? '#ffffff' : body;
  sil(0, 0);
  if (white) return;
  // шарф: две ленты треплются назад
  ctx.fillStyle = rim;
  for (let i = 0; i < 9; i++) {
    const wv = Math.round(Math.sin(t * 0.3 - i * 0.7) * (1 + i * 0.25));
    fr(ctx, f, X, -4 - i + lean, top + 8 + wv + (i >> 2), 1, 2);
    if (i > 2) fr(ctx, f, X, -3 - i + lean, top + 10 + Math.round(Math.sin(t * 0.27 - i * 0.6) * (1 + i * 0.3)) + (i >> 1), 1, 1);
  }
  // глаза
  fr(ctx, f, X, 1 + lean, top + 4, 2, 1);
  fr(ctx, f, X, 4 + lean, top + 4, 1, 1);
}

/** Прямоугольник-пиксель с учётом вспышки. */
/** Решётка змея: шаг столбов, их ширина и пауза между залпами (кадры). */
export const GRID_STEP = 64;
export const GRID_W = 24;
const GRID_GAP = 52;

// ─────────────────────────────────────────────────────────────
// 1. Аждаҳо из вывесок — неоновый змей из букв. Бить в голову.
export class Serpent extends Boss {
  readonly bossId = 'serpent';
  // The expedition square has a service stair behind two locked shutters.
  private readonly west: number;
  override shouldWake(p: Play): boolean {
    return (!this.west || p.player.bottom >= 12 * TILE) && super.shouldWake(p);
  }
  protected override heavyStates: readonly number[] = [1, 2];
  /** Розовая звезда тонет в розовом неоне — у змея она белая в красной кайме. */
  protected override cueRim: string | null = '#ff2a4a';
  readonly title = 'Аждаҳо из вывесок';
  readonly sub = 'Неон, который научился кусаться';
  override readonly color = '#ff3d8b';
  segs: { x: number; y: number }[] = [];
  trail: { x: number; y: number }[] = [];
  tx = 0;
  ty = 0;
  vx2 = 0;
  vy2 = 0;
  /** Читается от хвоста к голове: «ДОРУХОНА КИНО». */
  letters = 'ДОРУХОНАКИНО';
  private gridLast = false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty - 5, 22, 20, 16);
    this.west = p.def.id === 'c_boss' && p.def.w === 5 ? 32 * TILE : 0;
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
        const cx = (this.west + p.map.pw) / 2;
        const t = this.stateT * 0.018 * sp;
        this.tx = cx + Math.sin(t) * (cx - this.west - 70);
        this.ty = 105 + Math.sin(t * 2) * 50;
        this.steer(this.tx, this.ty, sp * 1.4);
        if (this.stateT > 150 - this.phase * 20 - (p.rules.fierce ? 30 : 0)) {
          // каждый третий заход — решётка вместо тарана (и никогда два раза подряд)
          if (!this.gridLast && p.rng.chance(this.phase === 1 ? 0.3 : 0.42)) {
            this.gridLast = true;
            this.setState(5);
            this.tell(24, 1.6);
          } else {
            this.gridLast = false;
            this.setState(1);
            this.tell(40, 1.2);
          }
        }
        break;
      }
      case 5: {
        // неоновая решётка: вывески бьют столбами света через один, потом — в промежутки
        this.steer(Math.max(this.west + 80, Math.min(p.map.pw - 80, pl.cx)), 44, 1.6);
        const volleys = this.phase;
        for (let v = 0; v < volleys; v++) {
          if (this.stateT !== 24 + v * GRID_GAP) continue;
          const off = v % 2 ? GRID_STEP / 2 : 0;
          const k0 = Math.floor((pl.cx - 200) / GRID_STEP);
          for (let k = k0; k <= k0 + 7; k++) {
            const bx = k * GRID_STEP + 20 + off;
            if (bx < 22 || bx > p.map.pw - 22) continue;
            p.ents.push(new Beam(bx - GRID_W / 2, 0, GRID_W, p.map.ph - 2 * TILE, v % 2 ? '#ff3d8b' : '#3fe0d0', 44, 16));
          }
          sound.sfx('neon_off', 0.8);
        }
        if (this.stateT > 24 + volleys * GRID_GAP + 26) this.setState(0);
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
        const hit = (this.west > 0 && this.x < this.west) || p.map.solidRect(this.x, this.y, this.w, this.h);
        if (hit || this.stateT > 70) {
          if (hit) {
            p.shake(4, 12);
            sound.sfx('slam', 1.2);
            this.x -= this.vx2 * 2;
            this.y -= this.vy2 * 2;
          }
          // искры из букв
          if (this.phase >= 2 || p.rules.fierce) for (let i = 0; i < 6; i++) p.ents.push(new BossShot(this.cx, this.cy, Math.cos((i / 6) * Math.PI * 2) * 2.2, Math.sin((i / 6) * Math.PI * 2) * 2.2, this.color, 3));
          // врезался — оглушён: окно для ударов
          if (hit) this.setState(4);
          else this.setState(this.phase === 3 ? 3 : 0);
        }
        break;
      }
      case 3:
        // фаза 3: сегменты срываются и падают
        this.steer((this.west + p.map.pw) / 2, 60, 2);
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
        if (this.stateT > 70 - this.phase * 10 - (p.rules.fierce ? 12 : 0)) this.setState(this.phase === 3 ? 3 : 0);
        break;
    }
    if (this.west) this.x = Math.max(this.west, this.x);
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
  /** Гибель: вывески коротят и гаснут от хвоста к голове, срываются с провода; голова держится до вспышки. */
  protected override deathFx(ctx: CanvasRenderingContext2D, _p: Play, cx: number, cy: number, k: number): void {
    const t = this.dyingT;
    for (let i = 0; i < this.segs.length; i++) {
      const d = t - this.segDeadAt(i);
      if (d < -10 || d > 16) continue;
      const s = this.segs[i]!;
      const sx = s.x - this.cx + cx;
      const sy = s.y - this.cy + cy + this.segDrop(i);
      if (d < 0) {
        // мигает перед тем, как погаснуть
        if (noise(i, t) > 0.5) halo(ctx, i % 2 ? '#3fe0d0' : '#ff3d8b', sx, sy, 14, 0.5);
        continue;
      }
      // хлопок и искры замыкания
      halo(ctx, '#ffd23f', sx, sy, 8 + d, 0.7 * (1 - d / 16));
      ctx.fillStyle = '#fff6b0';
      ctx.globalAlpha = 1 - d / 16;
      for (let j = 0; j < 8; j++) {
        const a = noise(i * 8 + j, 3) * Math.PI * 2;
        const r = d * (1 + noise(i * 8 + j, 4) * 1.8);
        ctx.fillRect(Math.round(sx + Math.cos(a) * r), Math.round(sy + Math.sin(a) * r + d * d * 0.04), 1, 1);
      }
    }
    // голова: неон захлёбывается, но горит до последнего
    halo(ctx, '#ff3d8b', cx, cy, 18 + k * 26, (0.2 + 0.35 * k) * (noise(t >> 1, 9) > 0.3 ? 1 : 0.35));
    this.pop(ctx, cx, cy, k, 0.84, '#ff3d8b', '#3fe0d0', 80);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 64, this.color, 0.3, 0.1);
    for (let i = 0; i < this.segs.length; i += 3) p.lightLayer.add(this.segs[i]!.x, this.segs[i]!.y, 34, i % 2 ? '#3fe0d0' : this.color, 0.5);
  }
  /** Горит ли трубка сегмента i: старые лампы моргают, со второй фазы часть вывесок разбита. */
  /** Гибель: кадр, когда вывеска i гаснет (от хвоста к голове). */
  private segDeadAt(i: number): number {
    return 8 + (this.segs.length - 1 - i) * Math.floor(84 / Math.max(1, this.segs.length));
  }
  /** Погасшая вывеска срывается с провода и падает. */
  private segDrop(i: number): number {
    if (this.dyingT <= 0) return 0;
    const d = this.dyingT - this.segDeadAt(i);
    return d > 0 ? Math.min(70, Math.round(d * d * 0.03)) : 0;
  }
  private tubeOn(i: number): boolean {
    if (this.dyingT > 0) {
      // короткое замыкание: вывески мигают и гаснут одна за другой
      const d = this.segDeadAt(i) - this.dyingT;
      return d > 10 ? true : d > 0 ? noise(i, this.dyingT) > 0.45 : false;
    }
    if (this.state === 4) return noise(i, this.animT >> 1) > 0.55;
    if ((Math.floor(this.animT / 6) + i * 5) % 23 === 0) return false;
    if (this.phase >= 2 && i % 4 === 1) return noise(i, this.animT >> 1) > 0.3;
    return true;
  }
  private tubeColor(i: number): string {
    if (this.state === 5 && Math.floor(this.stateT / 3) % this.segs.length === this.segs.length - 1 - i) return '#ffffff';
    if (this.phase === 3) return i % 2 ? '#ffd23f' : '#ff2a5a';
    return i % 2 ? '#3fe0d0' : '#ff3d8b';
  }
  private segSize(i: number): number {
    return 17 - (i >> 1);
  }
  /** Render-space position shared by artwork and its light pass. */
  private signX(i: number, ox: number): number {
    const glitch = this.phase === 3 && noise(i, this.animT >> 2) < 0.18 ? (noise(i, this.animT) < 0.5 ? -2 : 2) : 0;
    return this.segs[i]!.x + ox + glitch + (this.dyingT > 0 ? Math.round((noise(i, this.dyingT) - 0.5) * 3) : 0);
  }
  private signY(i: number, oy: number): number {
    return this.segs[i]!.y + oy + this.segDrop(i);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    this.mark(x, y);
    const ox=x-this.x,oy=y-this.y,W=this.white;
    const hx=x+this.w/2+this.quake,hy=y+this.h/2+(this.state===4?2:0);
    const f=this.vx2>=0?1:-1;
    const pink=this.phase===3?'#ff2a5a':'#ff3d8b',cyan=this.phase===3?'#ffd23f':'#3fe0d0';
    // Continuous curved articulated cable, with no pixel stepping.
    ctx.save();
    ctx.beginPath();
    let px0=hx-f*10,py0=hy+2;
    ctx.moveTo(px0,py0);
    for(let i=0;i<this.segs.length;i++){
      const sx=this.signX(i,ox),sy=this.signY(i,oy);
      ctx.quadraticCurveTo((px0+sx)/2,(py0+sy)/2+5+Math.sin(this.animT*.08+i)*1.5,sx,sy);
      px0=sx;py0=sy;
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.lineWidth=3.1;ctx.strokeStyle='#0b0718';ctx.stroke();
    ctx.lineWidth=1.6;ctx.strokeStyle='#675281';ctx.stroke();
    ctx.lineWidth=.45;ctx.strokeStyle=cyan;ctx.stroke();
    ctx.restore();
    for(let i=this.segs.length-1;i>=0;i--){
      const sx=this.signX(i,ox),sy=this.signY(i,oy),on=this.tubeOn(i),c=this.tubeColor(i),sz=this.segSize(i);
      if(i===1||i===6)drawSerpentClaws(ctx,sx,sy,sz,on?c:'#4a3050',this.animT,i,W);
      const letter=this.letters[(this.letters.length-1-i+this.letters.length*4)%this.letters.length]!;
      drawSerpentSign(ctx,sx,sy,sz,letter,c,on,W,this.phase>=2&&noise(i,3)<.45);
    }
    const stun=this.state===4;
    const open=this.state===2?7:this.windup>0||this.state===1?5.5+.5*Math.sin(this.animT*Math.PI/3):stun?3:1+.5*(1+Math.sin(this.animT*.1));
    halo(ctx,'#05020a',hx,hy-2,40,1);
    ctx.globalAlpha=1;
    drawSerpentHead(ctx,hx,hy,f,pink,cyan,open,this.animT,stun,W,this.state===2);
    if(this.state===2&&this.animT%2===0)p.parts.spawn(hx-f*10,hy+8,-f*p.rng.range(.5,1.5),p.rng.range(-.4,.8),14,'#ffd23f',1,.05,PK.GLOW);
    this.bang(ctx,hx-f*4,hy-30);
  }
  protected override glow(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const ox = x - this.x;
    const oy = y - this.y;
    const f = this.vx2 >= 0 ? 1 : -1;
    const hx = x + this.w / 2 + this.quake;
    const hy = y + this.h / 2 + (this.state === 4 ? 2 : 0);
    // вывески: ореол и повторная трубка — неон горит и в темноте
    for (let i = 0; i < this.segs.length; i++) {
      if (!this.tubeOn(i)) continue;
      const c = this.tubeColor(i);
      const sx = this.signX(i, ox);
      const sy = this.signY(i, oy);
      const sz = this.segSize(i);
      // под головой вывеска не светится сквозь неё
      if (Math.abs(sx - hx) < 26 && Math.abs(sy - hy) < 20) continue;
      ctx.globalAlpha = 1;
      drawSerpentSignGlow(ctx, sx, sy, sz, c);
    }
    const pink = this.phase === 3 ? '#ff2a5a' : '#ff3d8b';
    const W = this.white;
    halo(ctx, pink, hx, hy, 30, W ? 0.05 : 0.12);
    drawSerpentHeadGlow(ctx, hx, hy, f, pink, this.phase === 3 ? '#ffd23f' : '#3fe0d0', W);
    // глаз
    halo(ctx, this.phase === 3 ? '#ffffff' : '#ffd23f', hx + f * 5, hy - 5, 6 + (this.windup > 0 ? 4 : 0), 0.8);
    this.cue(hx + f * 5, hy - 5);
    // лампочки антенн
    halo(ctx, '#3fe0d0', hx - f * 19, hy - 27, 5, 0.55);
    // пасть
    const open = this.state === 2 ? 7 : this.windup > 0 || this.state === 1 ? 5 : 0;
    if (open) halo(ctx, this.state === 2 ? '#ffd23f' : '#ff3d8b', hx + f * 2, hy + 5 + (open >> 1), 12, 0.55);
    // прицел тарана: пунктир от пасти к герою, всё плотнее
    if (this.state === 1) {
      const k = Math.min(1, this.stateT / 40);
      const tx = p.player.cx - this.x + x;
      const ty = p.player.cy - this.y + y;
      ctx.fillStyle = k > 0.75 && this.stateT % 4 < 2 ? '#ffffff' : pink;
      ctx.globalAlpha = 0.25 + k * 0.6;
      dashed(ctx, hx + f * 18, hy + 4, tx, ty, 9 - k * 4, 4, this.stateT * 0.6);
      ctx.globalAlpha = 0.5 * k;
      ring(ctx, tx, ty, 10 - k * 5, 10);
    }
    // таран: штрихи скорости позади головы
    if (this.state === 2) {
      const sp = Math.hypot(this.vx2, this.vy2) || 1;
      const ux = this.vx2 / sp;
      const uy = this.vy2 / sp;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 7; i++) {
        const o = (i - 3) * 4;
        const len = 14 + noise(i, this.animT >> 1) * 22;
        line(ctx, hx - uy * o - ux * 14, hy + ux * o - uy * 14, hx - uy * o - ux * (14 + len), hy + ux * o - uy * (14 + len));
      }
    }
  }
}

/** Поза Дева — общий объект, чтобы не создавать новый каждый кадр. */
const DEV_POSE = { c: 0, lean: 0, fx: 0, fy: 0, bx: 0, by: 0, rock: false, rx: 0, ry: 0, head: 0 };

/** Толстая конечность в системе «вперёд = f». */
function limbF(ctx: CanvasRenderingContext2D, f: number, cx: number, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void {
  ctx.fillStyle = color;
  const a = f > 0 ? cx + x0 : cx - x0;
  const b = f > 0 ? cx + x1 : cx - x1;
  line(ctx, a - w / 2, y0 - w / 2, b - w / 2, y1 - w / 2, w);
}

// ─────────────────────────────────────────────────────────────
// 2. Дев моста — рогатый великан: удар-волна, валуны, рывок.
export class Dev extends Boss {
  readonly bossId = 'dev';
  protected override heavyStates: readonly number[] = [1, 3];
  readonly title = 'Дев моста';
  readonly sub = 'Берёт плату камнями';
  override readonly color = '#ff8a3d';
  vy2 = 0;
  private rolled = false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 30, 40, 46);
  }
  private onAuthoredBridge(p: Play): boolean {
    return expedition && !p.rush && p.def.id === 'v_bridge';
  }
  override shouldWake(p: Play): boolean {
    // The new 5-cell bridge has a real return shelf in front of the fight.
    return this.onAuthoredBridge(p)
      ? canWakeOnDevBridge(p.player, p.save.flags[CLIFF.crossing], atlas)
      : super.shouldWake(p);
  }
  protected override grantVictoryCoins(p: Play): void {
    // Persist the story reward in the same save as the defeat, so quitting
    // before gathering physical coins cannot permanently forfeit 40.
    if (this.onAuthoredBridge(p) && !atlas) p.save.coins += 40;
    else super.grantVictoryCoins(p);
  }
  /** Сколько валунов в броске: по одному на фазу, на «нормальном» и выше — на один больше. */
  private rocks(p: Play): number {
    return this.phase + (p.rules.fierce ? 1 : 0);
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
          const roll = !this.rolled && p.rng.chance(0.3);
          this.rolled = roll;
          if (roll) {
            this.setState(5);
            this.tell(34, 0.5);
          } else if (Math.abs(dx) < 90 && r < 0.5) {
            this.setState(1);
            this.tell(36, 0.6);
          } else if (r < 0.75 || (this.phase === 1 && !p.rules.fierce)) {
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
          if (this.phase >= (p.rules.fierce ? 2 : 3)) p.ents.push(FallingRock.fromCeiling(p.map, pl.cx - 5, pl.y));
          this.setState(4);
        }
        break;
      case 2:
        // бросает валуны навесом
        if (this.stateT >= 30 && this.stateT < 30 + this.rocks(p) * 12 && (this.stateT - 30) % 12 === 0) {
          const t = 50;
          const vx = (pl.cx - this.cx) / t;
          p.ents.push(new BossShot(this.cx, this.y + 4, vx + p.rng.range(-0.3, 0.3), -5.2, '#c08a5a', 6, 0.2));
          sound.sfx('swing', 0.6);
        }
        if (this.stateT > 30 + this.rocks(p) * 12 + 10) this.setState(4);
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
        if (this.stateT > (p.rules.fierce ? 26 : 40)) this.setState(0);
        break;
      case 5:
        // катит валуны по мосту: под высоким отскоком пробежать, низкий перепрыгнуть
        for (let i = 0; i < (this.phase >= 2 ? 2 : 1); i++) {
          if (this.stateT !== 34 + i * 30) continue;
          p.ents.push(new Bouncer(this.cx + this.facing * 20, this.y + 12, this.facing * (2.5 + i * 0.9), -2.5, this.y + this.h, '#c08a5a'));
          sound.sfx('swing', 0.5);
          p.shake(3, 8);
        }
        if (this.stateT > 34 + (this.phase >= 2 ? 30 : 0) + 24) this.setState(4);
        break;
    }
  }
  /** Поза: присед, наклон вперёд, руки (кисти относительно оси и верха торса), камень в руке. */
  private devPose(p: Play): typeof DEV_POSE {
    const P = DEV_POSE;
    const st = this.state;
    const sw = st === 0 ? Math.sin(this.animT * 0.15) * 3 : 0;
    P.c = 0;
    P.lean = 0;
    P.head = 0;
    P.rock = false;
    // по умолчанию — руки висят до колен, качаются в шаге
    P.fx = 15 + sw;
    P.fy = 27;
    P.bx = -17 - sw;
    P.by = 26;
    if (st === 1) {
      // прыжок с ударом: руки сцеплены над головой
      P.c = this.windup > 0 ? 3 : 0;
      P.fx = 6;
      P.fy = -14;
      P.bx = 0;
      P.by = -15;
    } else if (st === 2) {
      const k = this.stateT >= 30 ? (this.stateT - 30) % 12 : 99;
      if (k < 5) {
        // бросок: дальняя рука выброшена вперёд
        P.bx = 22;
        P.by = 2;
        P.lean = 3;
      } else {
        // замах: камень над плечом позади головы
        P.bx = -12;
        P.by = -14;
        P.rock = this.stateT < 30 + this.rocks(p) * 12;
        P.rx = -12;
        P.ry = -21;
        P.lean = -2;
      }
    } else if (st === 3) {
      // рывок: голова и рога вперёд, руки отведены назад
      P.lean = this.windup > 0 ? 3 : 6;
      P.head = 4;
      P.c = this.windup > 0 ? 2 : 1;
      P.fx = -8;
      P.fy = 22;
      P.bx = -22;
      P.by = 18;
    } else if (st === 5) {
      // катит валун: присел, руки вперёд и вниз
      P.c = 4;
      P.lean = 4;
      P.fx = 22;
      P.fy = 24;
      P.bx = 18;
      P.by = 25;
      P.rock = this.windup > 0 || this.stateT < 34;
      P.rx = 26;
      P.ry = 24;
    } else if (st === 4) {
      // передышка: упёрся руками в колени, плечи ходят
      P.c = 2 + Math.round(Math.abs(Math.sin(this.animT * 0.2)));
      P.lean = 3;
      P.fx = 11;
      P.fy = 25;
      P.bx = -9;
      P.by = 25;
    }
    return P;
  }
  /** Сколько трещин-жил горит: со второй фазы тело раскалывается. */
  private get veins(): number {
    return this.phase === 1 ? 0 : this.phase === 2 ? 3 : 6;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    this.mark(x, y);
    const P=this.devPose(p),f=this.facing,t=this.animT;
    const cx=x+this.w/2+this.quake,base=y+this.h;
    const air=this.state===1&&this.stateT>36;
    const breathe=this.state===0||this.state===4?Math.sin(t*.07):0;
    const yT=base-36+P.c-breathe;
    if(!air){
      ctx.save();ctx.globalAlpha=.45;ctx.fillStyle='#05020a';
      ctx.beginPath();ctx.ellipse(cx,base,18,1.25,0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    drawDevArt(ctx,cx,yT,f,{
      pose:P,phase:this.phase,white:this.white,charge:this.windup>0,time:t,
      feet:base-yT,step:this.state===0?Math.sin(t*.15)*3:0,tuck:air?5:0,
      flap:Math.sin(t*.11)*1.5+(this.state===3&&this.windup===0?-2:0),
      rolling:this.state===5,steam:this.state===4||this.phase===3||t%90<24,
    });
    this.bang(ctx,cx+f*(P.lean+3),yT-8+P.head-14);
  }
  /** Гибель: жилы раскаляются, по камню ползут трещины, куски откалываются и падают, пыль у ног. */
  protected override deathFx(ctx: CanvasRenderingContext2D, _p: Play, cx: number, cy: number, k: number): void {
    const t = this.dyingT;
    halo(ctx, '#ff6a2a', cx, cy - 6, 18 + k * 34, 0.25 + k * 0.4);
    ctx.fillStyle = '#ffb050';
    ctx.globalAlpha = 0.45 + 0.55 * k;
    const n = 3 + Math.floor(k * 8);
    for (let i = 0; i < n; i++) crack(ctx, cx, cy - 6, i * 2.39996 + 0.4, 6 + k * 28, 31 + i);
    // куски камня: каждый срывается в свой миг и падает до пола
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const floor = cy + this.h / 2;
    for (let i = 0; i < 14; i++) {
      const t0 = 8 + noise(i, 21) * 84;
      if (t < t0) continue;
      const d = t - t0;
      const x0 = cx + (noise(i, 22) - 0.5) * this.w;
      const y0 = cy + (noise(i, 23) - 0.6) * this.h;
      const vx = (noise(i, 24) - 0.5) * 1.4;
      const yy = Math.min(floor - 2, y0 - d * 0.7 + d * d * 0.05);
      drawRock(ctx, x0 + vx * Math.min(d, 40), yy, 2 + (i % 3), d * 0.15 * (i % 2 ? 1 : -1), '#9a7050', 0, 0);
    }
    // пыль у ног
    ctx.fillStyle = '#c8b090';
    for (let i = 0; i < 10; i++) {
      const q = ((t * 0.7 + i * 13) % 40) / 40;
      ctx.globalAlpha = 0.5 * (1 - q) * Math.min(1, k * 3);
      ctx.fillRect(Math.round(cx + (i - 4.5) * 5 + (i % 2 ? q : -q) * 10), Math.round(floor - 2 - q * 8), 2, 1);
    }
    ctx.globalCompositeOperation = 'lighter';
    this.pop(ctx, cx, cy - 6, k, 0.86, '#ff8a3a', '#ffd23f', 70);
  }
  protected override glow(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = this.facing;
    const P = this.devPose(p);
    const cx = x + this.w / 2 + this.quake;
    const base = y + this.h;
    const breathe = this.state === 0 || this.state === 4 ? Math.sin(this.animT * 0.07) : 0;
    const yT = base - 36 + P.c - breathe;
    const L = P.lean;
    const hy = yT - 8 + P.head;
    const hx = cx + f * (L - 3);
    const eye = this.phase === 3 ? '#ff5a2a' : '#ffb03d';
    const heat = 0.6 + 0.4 * Math.sin(this.animT * 0.12);
    // глаза
    halo(ctx, eye, hx + f * 13, hy + 7, 7 + (this.windup > 0 ? 4 : 0), 0.7);
    this.cue(hx + f * 13, hy + 7);
    // жилы горят расплавом
    if (this.veins) {
      ctx.globalAlpha = 0.55 + 0.35 * heat;
      ctx.fillStyle = this.phase === 3 ? '#ffd23f' : '#ff8a3d';
      drawDevVeins(ctx, cx + f * L, yT, f, this.phase, heat);
      halo(ctx, '#ff6a2a', cx + f * L, yT + 10, 26, 0.12 * this.phase * heat);
    }
    const tellK = this.windup > 0 ? 1 - this.windup / 36 : 0;
    // удар о мост: раскалённые кулаки и трещины по настилу в обе стороны
    if (this.state === 1) {
      halo(ctx, '#ff8a3d', cx + f * (3 + L), yT - 15, 10 + tellK * 6, 0.35 + tellK * 0.4);
      if (this.windup > 0) {
        ctx.fillStyle = '#ff8a3d';
        for (let s = -1; s <= 1; s += 2) {
          for (let i = 0; i < 9; i++) {
            const d = 18 + i * 10 + ((this.animT * 2) % 10);
            ctx.globalAlpha = (0.15 + tellK * 0.6) * (1 - i / 9);
            ctx.fillRect(Math.round(cx + s * d), base - 1, 5, 1);
          }
        }
      }
    }
    // бросок: навесная дуга к герою — куда упадёт камень
    if (this.state === 2 && this.windup > 0) {
      const sx = cx + f * (L - 12);
      const sy = yT - 21;
      const vx = (p.player.cx - this.cx) / 50;
      ctx.fillStyle = '#ffb03d';
      for (let i = 2; i < 50; i += 3) {
        ctx.globalAlpha = 0.2 + tellK * 0.5;
        ctx.fillRect(Math.round(sx + vx * i), Math.round(sy - 5.2 * i + 0.1 * i * i), 1, 1);
      }
    }
    // рывок: стрела по настилу, куда понесётся
    if (this.state === 3 && this.windup > 0) {
      ctx.fillStyle = '#ff8a3d';
      const ph = (this.animT * 3) % 14;
      for (let i = 0; i < 12; i++) {
        const d = 20 + i * 14 + ph;
        ctx.globalAlpha = (0.2 + tellK * 0.6) * (1 - i / 12);
        for (let j = 0; j < 3; j++) {
          ctx.fillRect(Math.round(cx + f * (d - j)), base - 5 + j, 1, 1);
          ctx.fillRect(Math.round(cx + f * (d - j)), base - 5 - j, 1, 1);
        }
      }
      halo(ctx, '#ff6a2a', hx + f * 10, hy - 6, 12, 0.3 + tellK * 0.4);
    }
  }
}

/** Водоворот Наҳанга: конец тяги (кадр состояния), сила тяги, радиус укуса от края тела. */
export const SWIRL_END = 150;
const SWIRL_PULL = 1.05;
export const SWIRL_BITE = 34;

/** Длина тела Наҳанга, пикселей (рисунок длиннее хитбокса: хвост не ранит удар). */
const NAHANG_L = 76;
const TAIL_SIDES = [-1, 1] as const;

// ─────────────────────────────────────────────────────────────
// 3. Наҳанг — озёрное чудище: таран, пузыри, рыбья свита.
export class Nahang extends Boss {
  readonly bossId = 'nahang';
  protected override heavyStates: readonly number[] = [1];
  /** Укус в конце водоворота — два сердца. */
  protected override heavyTells: readonly number[] = [4];
  readonly title = 'Наҳанг';
  readonly sub = 'Помнит, кто кормил его с пирса';
  override readonly color = '#5ef0e0';
  vx2 = 0;
  vy2 = 0;
  private swirled = false;
  private readonly deepArena: boolean;
  private chargeY = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty - 3, 44, 18, 24);
    this.flies = true;
    this.deepArena = expedition && p.def.id === 'l_deep' && !p.rush;
    if (this.deepArena) this.touchDamage = 0;
  }
  override shouldWake(p: Play): boolean {
    if (this.deepArena) {
      if (p.modal || p.player.state === 'dead' || !p.input.pressed('up') || !byNahangRope(p.player)) return false;
      p.input.consume();
      if (p.has('swim') && (atlas || nahangSignalReady(p.save.flags))) return true;
      const lang = p.game.settings.lang;
      p.toastMsg(lang === 'tg' ? 'Барои ин даъват садои занги кӯҳна лозим аст.'
        : lang === 'en' ? 'The old bell must sound before you can make the call.'
          : 'Для вызова сначала должен прозвучать старый колокол.', '#96d4ce');
      return false;
    }
    // в классической воде нет «земли» — будим, как только герой отплыл от входа
    return p.player.cx > 100;
  }
  override idle(): void {
    this.y = this.homeY + Math.sin(this.animT * 0.03) * 4;
  }
  private headInWater(p: Play): boolean {
    return p.map.at(p.player.cx, p.player.body.y + 2) === T.WATER;
  }
  override retort(p: Play): void {
    // The radial pressure burst must not reach a courier breathing above
    // the copper lip, even if that burst had already been wound up.
    if (!this.deepArena || this.headInWater(p)) super.retort(p);
  }
  override fight(p: Play): void {
    const pl = p.player;
    if (this.deepArena) {
      // The copper bell is refuge, not a second combat plane. Stay submerged;
      // no body hit, pull, or new projectile if the courier stops for air.
      const below = this.headInWater(p);
      // A physical ram is heavy. During a warning or its recovery the
      // silhouette must be a useful counter window, not a second hitbox trap.
      // The whirl, bubbles and accumulated pressure have separate hits.
      this.touchDamage = below && this.state === 1 && this.stateT >= 40 ? 1 : 0;
      if (!below) {
        if (this.state !== 0) this.setState(0);
        this.windup = this.stateT = 0;
        this.vx2 *= 0.86;
        this.vy2 *= 0.86;
        return;
      }
    }
    const sp = 1 + this.phase * 0.25;
    switch (this.state) {
      case 0: {
        // кружит рядом, чуть ниже героя — достаётся и обычным ударом, и ударом вниз
        const tx = pl.cx + Math.sin(this.stateT * 0.03) * 80 - this.w / 2;
        const ty = Math.max(this.deepArena ? N.highestSwimRow * TILE : 90,
          Math.min(this.deepArena ? p.map.ph - 36 : p.map.ph - 60, pl.cy + 4 - this.h / 2));
        this.vx2 += (Math.sign(tx - this.x) * sp - this.vx2) * 0.04;
        this.vy2 += ((ty - this.y) * 0.05 - this.vy2) * 0.12;
        this.move(p, this.vx2, this.vy2);
        this.facing = this.vx2 > 0 ? 1 : -1;
        if (this.stateT > 110 - this.phase * 15 - (p.rules.fierce ? 20 : 0)) {
          if (!this.swirled && p.rng.chance(0.3)) {
            this.swirled = true;
            this.setState(4);
            this.tell(44, 0.35);
          } else {
            this.swirled = false;
            this.setState(p.rng.chance(0.55) ? 1 : 2);
            if (this.deepArena && (this.state as number) === 1) {
              this.facing = pl.cx < this.cx ? -1 : 1;
              this.chargeY = this.cy;
            }
            this.tell((this.state as number) === 1 ? 40 : 30, 0.5);
          }
        }
        break;
      }
      case 4: {
        // водоворот: тянет героя к пасти, в конце — укус. Грести прочь.
        this.vx2 *= 0.9;
        this.vy2 *= 0.9;
        this.move(p, this.vx2, this.vy2);
        this.facing = pl.cx > this.cx ? 1 : -1;
        const mx = this.cx + this.facing * 16;
        const dxm = mx - pl.cx;
        const dym = this.cy - pl.cy;
        const d = Math.hypot(dxm, dym) || 1;
        if (this.stateT >= 44 && this.stateT < SWIRL_END) {
          if (d < 190 && pl.state !== 'dead') {
            // несёт, а не разгоняет: грести прочь можно, стоять на месте — нельзя
            const f = SWIRL_PULL * (this.phase === 3 ? 1.2 : 1) * Math.min(1, d / 24);
            pl.pullX = (dxm / d) * f;
            pl.pullY = (dym / d) * f;
          }
          if (this.stateT % 2 === 0) {
            const a = this.stateT * 0.33;
            const r = 30 + ((this.stateT * 7) % 70);
            p.parts.spawn(mx + Math.cos(a) * r, this.cy + Math.sin(a) * r * 0.7, -Math.cos(a) * 1.6 - Math.sin(a) * 0.9, -Math.sin(a) * 1.1 + Math.cos(a) * 0.9, 22, '#bff8ff', 1, 0, PK.SQUARE, 0.97);
          }
          if (this.stateT % 20 === 0) sound.sfx('splash', 0.5, 0.35);
        }
        if (this.stateT === SWIRL_END) {
          p.ring(mx, this.cy, 46, '#ffffff', 16);
          p.shake(5, 12);
          sound.sfx('slam', 0.9, 0.8);
          if (this.reach(pl.cx, pl.cy) < SWIRL_BITE) p.damage(this.hit(p), this.cx);
        }
        if (this.stateT > SWIRL_END + 20) this.setState(3);
        break;
      }
      case 1:
        // таран
        if (!this.deepArena) this.facing = pl.cx > this.cx ? 1 : -1;
        if (this.stateT >= 40) {
          const [hx] = this.move(p, this.facing * (4.5 + this.phase * 0.5), this.deepArena ? 0 : (pl.cy - this.cy) * 0.03);
          if (this.stateT % 3 === 0) p.parts.spawn(this.cx - this.facing * 20, this.cy, 0, -0.5, 30, '#bff8ff', 1, -0.03, PK.SQUARE);
          if (hx || this.stateT > (this.deepArena ? 70 : 110)) {
            if (hx) p.shake(5, 14);
            this.setState(3);
            if (this.deepArena) this.touchDamage = 0;
          }
        }
        break;
      case 2:
        // пузыри-снаряды веером
        if (this.stateT === 30) {
          const n = 3 + this.phase * 2 + (p.rules.fierce ? 2 : 0);
          for (let i = 0; i < n; i++) {
            const a = Math.atan2(pl.cy - this.cy, pl.cx - this.cx) + (i - (n - 1) / 2) * 0.22;
            p.ents.push(new BossShot(this.cx + this.facing * 18, this.cy, Math.cos(a) * 1.8, Math.sin(a) * 1.8, '#bff8ff', 4, -0.004, true, 260, 0, this.deepArena));
          }
          sound.sfx('splash', 0.7);
        }
        if (this.stateT > 50) this.setState(3);
        break;
      case 3:
        this.vx2 *= 0.9;
        if (!this.deepArena) this.move(p, this.vx2, 0);
        if (this.stateT > (p.rules.fierce ? 30 : 45)) this.setState(0);
        break;
    }
  }
  override onPhase(p: Play): void {
    // свита рыб
    if (this.deepArena && !p.player.inWater) return;
    for (let i = 0; i < this.phase - 1; i++) {
      const C = new BossShot(this.cx, this.cy, (i ? 1 : -1) * 1.5, -1, '#5ef0e0', 3, 0, true, 200, 0, this.deepArena);
      p.ents.push(C);
    }
  }
  protected override grantVictoryCoins(p: Play): void {
    if (this.deepArena && !atlas) p.save.coins += N.reward; // Boss.finish writes flag and coins together.
    else super.grantVictoryCoins(p);
  }
  renderBack(ctx: CanvasRenderingContext2D, _p: Play, camX: number, camY: number): void {
    if (!this.deepArena || this.state !== 1 || this.windup <= 0 || this.introT > 0) return;
    const x0 = Math.round(this.cx + this.facing * 27 - camX);
    const y = Math.round(this.chargeY - camY);
    ctx.fillStyle = '#8ee2db';
    ctx.globalAlpha = 0.28 + 0.38 * (1 - this.windup / 40);
    for (let i = 0; i < 11; i++) {
      const x = x0 + this.facing * (i * 14 + (Math.floor(this.animT / 2) % 14));
      if (x + camX < (N.left + 1) * TILE || x + camX > N.right * TILE) break;
      ctx.fillRect(x, y - 3, 2, 1);
      ctx.fillRect(x + 2 * this.facing, y - 2, 2, 1);
      ctx.fillRect(x + 4 * this.facing, y - 1, 2, 2);
      ctx.fillRect(x + 2 * this.facing, y + 1, 2, 1);
      ctx.fillRect(x, y + 2, 2, 1);
    }
    ctx.globalAlpha = 1;
  }
  override renderFx(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    super.renderFx(ctx, p, camX, camY);
    if (this.state !== 4 || this.stateT < 30 || this.stateT > SWIRL_END || this.dyingT > 0) return;
    // водоворот: три рукава закручиваются к пасти, чем ближе укус — тем туже
    const mx = this.cx + this.facing * 16 - camX;
    const my = this.cy - camY;
    const k = Math.min(1, (this.stateT - 30) / 30);
    const tight = 1 - 0.45 * Math.max(0, (this.stateT - (SWIRL_END - 40)) / 40);
    ctx.globalCompositeOperation = 'lighter';
    halo(ctx, '#5ef0e0', mx, my, 50 * tight, 0.18 * k);
    ctx.globalCompositeOperation = 'source-over';
    for (let arm = 0; arm < 3; arm++) {
      for (let i = 0; i < 26; i++) {
        const r = (8 + i * 4.6) * tight;
        const a = arm * 2.094 + i * 0.3 - this.stateT * 0.11;
        ctx.globalAlpha = k * (0.9 - i * 0.024);
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#bff8ff';
        ctx.fillRect(Math.round(mx + Math.cos(a) * r), Math.round(my + Math.sin(a) * r * 0.62), i < 8 ? 2 : 3, 2);
      }
    }
    // граница укуса: за ней уже не достанет
    ctx.globalAlpha = 0.35 + 0.3 * Math.max(0, (this.stateT - (SWIRL_END - 30)) / 30);
    ctx.fillStyle = '#ffffff';
    const R = SWIRL_BITE + Math.max(this.w, this.h) / 2;
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + this.stateT * 0.02;
      ctx.fillRect(Math.round(this.cx - camX + Math.cos(a) * R), Math.round(my + Math.sin(a) * R * 0.7), 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  /** Гибель: тело обмякает, огни гаснут, из жабр и пасти поднимаются пузыри, последний вздох — кольцо. */
  protected override deathFx(ctx: CanvasRenderingContext2D, _p: Play, cx: number, cy: number, k: number): void {
    const t = this.dyingT;
    halo(ctx, '#5ef0e0', cx, cy, 30 + k * 20, 0.3 * (1 - k * 0.5));
    ctx.fillStyle = '#d8fff8';
    for (let i = 0; i < 22; i++) {
      const u = noise(i, 41);
      const q = ((t * (0.5 + noise(i, 42) * 0.5) + noise(i, 43) * 60) % 60) / 60;
      const bx = this.colAt(cx, u * 0.9) + Math.round(Math.sin(t * 0.1 + i) * 2);
      const by = Math.round(cy - q * 70 + (noise(i, 44) - 0.5) * 10);
      const r = i % 3 === 0 ? 2 : 1;
      ctx.globalAlpha = 0.8 * (1 - q) * Math.min(1, t / 20);
      if (r === 1) ctx.fillRect(bx, by, 1, 1);
      else {
        ctx.fillRect(bx - 1, by, 1, 1);
        ctx.fillRect(bx + 1, by, 1, 1);
        ctx.fillRect(bx, by - 1, 1, 1);
        ctx.fillRect(bx, by + 1, 1, 1);
      }
    }
    this.pop(ctx, cx, cy, k, 0.86, '#5ef0e0', '#ffffff', 80);
  }
  /** Раскрытие пасти, пикселей. */
  private get gape(): number {
    if (this.state === 4) return this.stateT >= SWIRL_END - 6 && this.stateT < SWIRL_END + 4 ? 2 : 9;
    if (this.state === 1) return this.windup > 0 ? 4 + Math.round((1 - this.windup / 40) * 5) : 8;
    if (this.state === 2) return this.stateT < 36 ? 8 : 3;
    return 2 + (Math.sin(this.animT * 0.06) > 0.7 ? 1 : 0);
  }
  /** Тело: ось через голову (k = 0) к хвосту (k = 1). */
  private colAt(cx: number, k: number): number {
    return Math.round(cx + this.facing * (26 - k * NAHANG_L));
  }
  private wave(k: number): number {
    // в замахе тарана тело сжимается пружиной
    const coil = (this.state === 1 && this.windup > 0 ? 1.8 : this.state === 1 ? 0.6 : 1) * (this.dyingT > 0 ? Math.max(0.1, 1 - this.dyingT / 80) : 1);
    return Math.round(Math.sin(this.animT * (this.state === 1 && this.windup === 0 ? 0.4 : 0.18) - k * 2.4) * 2.4 * k * coil);
  }
  private half(k: number): number {
    return k < 0.2 ? 7 + k * 35 : 14 - (k - 0.2) * 14.5;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.deepArena && !this.awake && byNahangRope(p.player)) {
      const ox = Math.round((N.ropeX + 0.5) * TILE - this.x + x);
      const oy = Math.round((N.ropeY + 0.3) * TILE - this.y + y);
      const lang = p.game.settings.lang;
      prompt(p, ox, oy - 18, lang === 'tg' ? 'Наҳангро бихон'
        : lang === 'en' ? 'Call Nahang' : 'Позвать Наҳанга');
    }
    this.mark(x, y);
    const W = this.white;
    const f = this.facing;
    const cx = Math.round(x + this.w / 2) + this.quake;
    const cy = Math.round(y + this.h / 2);
    const t = this.animT;
    const ink = '#010608';
    const back = this.phase === 3 ? '#1a1a2a' : '#071c24';
    const side = '#12505e';
    const belly = '#b8f0e8';
    const col = (c: string): string => (W ? '#ffffff' : c);
    const L = NAHANG_L;
    // хвостовой плавник — широкая полупрозрачная вилка с лучами
    const tx = this.colAt(cx, 1);
    const tw = cy + this.wave(1);
    const flap = Math.sin(t * 0.2) * 2;
    for (const s of TAIL_SIDES) {
      for (let i = 0; i < 13; i++) {
        const sp = s * (1 + i * 0.85 + (s > 0 ? flap * 0.3 : -flap * 0.3));
        ctx.fillStyle = ink;
        fr(ctx, f, tx, -i - 1, Math.round(tw + sp) - 1, 3, 3);
      }
    }
    ctx.globalAlpha = W ? 1 : 0.85;
    for (const s of TAIL_SIDES) {
      for (let i = 0; i < 13; i++) {
        const sp = s * (1 + i * 0.85 + (s > 0 ? flap * 0.3 : -flap * 0.3));
        ctx.fillStyle = col(i % 4 === 0 ? '#5ab8c8' : side);
        fr(ctx, f, tx, -i, Math.round(tw + sp), 2, 2);
        // перепонка к середине
        if (i > 2) {
          ctx.fillStyle = col('#1a5664');
          const y0 = Math.round(tw + sp * 0.45);
          fr(ctx, f, tx, -i, Math.min(y0, Math.round(tw + sp)), 1, Math.abs(Math.round(tw + sp) - y0));
        }
      }
    }
    ctx.globalAlpha = 1;
    // спинной плавник: перепонка с лучами вдоль спины
    for (let i = 6; i <= L - 14; i++) {
      const k = i / L;
      const xx = this.colAt(cx, k);
      const yy = cy + this.wave(k) - Math.round(this.half(k));
      const fh = Math.round((4 + Math.sin(k * Math.PI) * 5) * (0.8 + 0.2 * Math.sin(t * 0.15 - k * 6)));
      ctx.fillStyle = ink;
      ctx.fillRect(xx, yy - fh - 1, 1, fh + 1);
      ctx.fillStyle = col(i % 5 === 0 ? '#5ab8c8' : '#1a5664');
      ctx.fillRect(xx, yy - fh + (i % 5 === 0 ? 0 : 1), 1, fh - (i % 5 === 0 ? 0 : 1));
    }
    // тело: контур, спина темнее, бок, светлое брюхо, чешуя, ряд огоньков
    for (let i = 0; i <= L; i++) {
      const k = i / L;
      const xx = this.colAt(cx, k);
      const hh = Math.round(this.half(k));
      const yy = cy + this.wave(k);
      ctx.fillStyle = ink;
      ctx.fillRect(xx, yy - hh - 1, 1, hh * 2 + 2);
    }
    for (let i = 0; i <= L; i++) {
      const k = i / L;
      const xx = this.colAt(cx, k);
      const hh = Math.round(this.half(k));
      const yy = cy + this.wave(k);
      ctx.fillStyle = col(back);
      ctx.fillRect(xx, yy - hh, 1, hh);
      ctx.fillStyle = col(side);
      ctx.fillRect(xx, yy - Math.round(hh * 0.45), 1, Math.round(hh * 0.85));
      ctx.fillStyle = col(belly);
      ctx.fillRect(xx, yy + Math.round(hh * 0.4), 1, hh - Math.round(hh * 0.4));
      if (W) continue;
      // блик по спине
      if (k > 0.08 && k < 0.7) {
        ctx.fillStyle = '#2a7a8a';
        ctx.fillRect(xx, yy - hh, 1, 1);
      }
      // чешуя — ряды дуг
      if (k > 0.14 && k < 0.92 && i % 4 === 0) {
        ctx.fillStyle = '#0e3440';
        ctx.fillRect(xx, yy - Math.round(hh * 0.75) + ((i >> 2) % 2), 1, 2);
        ctx.fillRect(xx, yy - Math.round(hh * 0.15) + ((i >> 2) % 2), 1, 2);
      }
      // шрамы со второй фазы
      if (this.phase >= 2 && (i === 22 || i === 23 || i === 41 || i === 42 || i === 43)) {
        ctx.fillStyle = '#c8e8e8';
        ctx.fillRect(xx, yy - Math.round(hh * 0.6) + (i - 22) % 3, 1, 1);
      }
      // огоньки боковой линии (светятся в glow)
      if (k > 0.12 && k < 0.85 && i % 6 === 0) {
        ctx.fillStyle = this.phase === 3 ? '#5a1020' : '#0a4a50';
        ctx.fillRect(xx, yy - 1, 1, 2);
      }
    }
    // брюшной плавник
    const fin = Math.round(Math.sin(t * 0.25) * 2);
    const fk = 0.62;
    const fx0 = this.colAt(cx, fk);
    const fy0 = cy + this.wave(fk) + Math.round(this.half(fk));
    ctx.fillStyle = ink;
    fr(ctx, f, fx0, -6, fy0, 8, 4 + fin);
    ctx.fillStyle = col('#1a5664');
    fr(ctx, f, fx0, -5, fy0, 6, 3 + fin);
    // ── голова: длинная пасть с иглами, нижняя челюсть опускается
    const hx = this.colAt(cx, 0);
    const hy = cy + this.wave(0);
    const open = this.gape;
    // нижняя челюсть
    ctx.fillStyle = ink;
    fr(ctx, f, hx, -14, hy + 1, 17, open + 4);
    ctx.fillStyle = col('#3a0a14');
    fr(ctx, f, hx, -12, hy + 1, 14, open);
    if (!W && open > 3) {
      // глотка светится
      ctx.fillStyle = '#7a1a3a';
      fr(ctx, f, hx, -12, hy + 1 + (open >> 1) - 1, 7, 3);
    }
    ctx.fillStyle = col(belly);
    fr(ctx, f, hx, -13, hy + 1 + open, 15, 2);
    ctx.fillStyle = col(side);
    fr(ctx, f, hx, -13, hy + 3 + open, 13, 1);
    // иглы-зубы сверху и снизу
    ctx.fillStyle = col('#f4ecd8');
    for (let i = -11; i <= 1; i += 3) {
      fr(ctx, f, hx, i, hy + 1, 1, 2 + ((i + 11) % 2));
      fr(ctx, f, hx, i + 1, hy + open - 1, 1, 2);
    }
    fr(ctx, f, hx, 2, hy - 1, 1, 4);
    // верхняя челюсть-рыло
    ctx.fillStyle = ink;
    fr(ctx, f, hx, -16, hy - 8, 20, 10);
    ctx.fillStyle = col(back);
    fr(ctx, f, hx, -15, hy - 7, 17, 4);
    ctx.fillStyle = col(side);
    fr(ctx, f, hx, -15, hy - 3, 18, 3);
    ctx.fillStyle = col('#2a7a8a');
    fr(ctx, f, hx, -13, hy - 7, 12, 1);
    // жабры
    if (!W) {
      ctx.fillStyle = '#0e3440';
      for (let i = 0; i < 3; i++) fr(ctx, f, hx, -20 - i * 2, hy - 6 + i, 1, 7 - i);
    }
    // глаз: большой, с вертикальным зрачком
    const eyeC = this.phase === 3 ? '#ff4a5a' : this.windup > 0 ? '#ffffff' : '#ffd23f';
    ctx.fillStyle = ink;
    fr(ctx, f, hx, -11, hy - 8, 6, 5);
    ctx.fillStyle = col(eyeC);
    fr(ctx, f, hx, -10, hy - 7, 4, 3);
    ctx.fillStyle = '#000000';
    fr(ctx, f, hx, -8, hy - 7, 1, 3);
    // приманка на гибком усике
    const lx = 4 + Math.round(Math.sin(t * 0.07) * 1.5);
    const ly = hy - 22 + Math.round(Math.sin(t * 0.1) * 2);
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      const sx = -9 + (lx + 9) * k;
      const sy = hy - 8 + (ly - hy + 8) * k - Math.sin(k * Math.PI) * 4;
      ctx.fillStyle = col(i > 7 ? '#5ab8c8' : '#1a5664');
      fr(ctx, f, hx, Math.round(sx), Math.round(sy), 1, 1);
    }
    ctx.fillStyle = ink;
    fr(ctx, f, hx, lx - 2, ly - 2, 5, 5);
    ctx.fillStyle = col('#fff6b0');
    fr(ctx, f, hx, lx - 1, ly - 1, 3, 3);
    // грудной плавник: машет, полупрозрачный
    const pk = 0.2;
    const pfx = this.colAt(cx, pk);
    const pfy = cy + this.wave(pk) + 4;
    const pf = Math.round(Math.sin(t * 0.25) * 3);
    ctx.fillStyle = ink;
    fr(ctx, f, pfx, -10, pfy, 11, 6 + pf);
    ctx.globalAlpha = W ? 1 : 0.85;
    ctx.fillStyle = col('#2a8a9a');
    fr(ctx, f, pfx, -9, pfy + 1, 9, 4 + pf);
    ctx.fillStyle = col('#5ab8c8');
    for (let i = 0; i < 3; i++) fr(ctx, f, pfx, -8 + i * 3, pfy + 1, 1, 4 + pf);
    ctx.globalAlpha = 1;
    this.bang(ctx, hx - f * 6, hy - 28);
  }
  protected override glow(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = this.facing;
    const cx = Math.round(x + this.w / 2) + this.quake;
    const cy = Math.round(y + this.h / 2);
    const t = this.animT;
    const hx = this.colAt(cx, 0);
    const hy = cy + this.wave(0);
    // собственный подсвет поверх воды: толща красит всё в одну бирюзу — возвращаем тёмную спину,
    // светлое брюхо и контур, а приманка тёплым светом обводит рыло и загривок
    if (!this.white) {
      ctx.globalCompositeOperation = 'source-over';
      const back = this.phase === 3 ? '#1a1a2a' : '#071c24';
      for (let i = 0; i <= NAHANG_L; i++) {
        const k = i / NAHANG_L;
        const xx = this.colAt(cx, k);
        const hh = Math.round(this.half(k));
        const yy = cy + this.wave(k);
        const b = Math.round(hh * 0.4);
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = '#010608';
        ctx.fillRect(xx, yy - hh - 1, 1, 1);
        ctx.fillRect(xx, yy + hh, 1, 1);
        ctx.fillStyle = back;
        ctx.fillRect(xx, yy - hh, 1, Math.round(hh * 0.5));
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#d8fff4';
        ctx.fillRect(xx, yy + b, 1, hh - b);
      }
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#071c24';
      fr(ctx, f, hx, -15, hy - 7, 17, 3);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#fff6b0';
      for (let i = 0; i <= NAHANG_L * 0.45; i++) {
        const k = i / NAHANG_L;
        ctx.globalAlpha = 0.55 * (1 - k / 0.45);
        ctx.fillRect(this.colAt(cx, k), cy + this.wave(k) - Math.round(this.half(k)), 1, 1);
      }
      ctx.globalAlpha = 0.6;
      fr(ctx, f, hx, -15, hy - 8, 19, 1);
    }
    // огоньки боковой линии: волна света бежит от головы к хвосту
    const dot = this.phase === 3 ? '#ff4a6a' : '#5ef0e0';
    for (let i = 0; i <= NAHANG_L; i += 6) {
      const k = i / NAHANG_L;
      if (k < 0.12 || k > 0.85) continue;
      // при гибели огоньки гаснут от хвоста к голове
      const out = this.dyingT > 0 ? Math.max(0, 1 - this.dyingT / 40 - (k - 0.12) * 1.2) : 1;
      const a = (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.15 - k * 8))) * out;
      if (a <= 0.02) continue;
      const xx = this.colAt(cx, k);
      const yy = cy + this.wave(k);
      ctx.globalAlpha = a;
      ctx.fillStyle = dot;
      ctx.fillRect(xx, yy - 1, 1, 2);
      halo(ctx, dot, xx + 0.5, yy, 4, a * 0.6);
    }
    // приманка: живой огонёк
    const lx = hx + f * (4 + Math.round(Math.sin(t * 0.07) * 1.5));
    const ly = hy - 22 + Math.round(Math.sin(t * 0.1) * 2);
    // приманка: при гибели мигает и гаснет последней
    const lure = this.dyingT > 0 ? Math.max(0, 1 - this.dyingT / 95) * (noise(this.dyingT >> 1, 4) > 0.25 ? 1 : 0.2) : 1;
    halo(ctx, '#fff6b0', lx + 0.5, ly + 0.5, 14 + Math.sin(t * 0.2) * 2, 0.8 * lure);
    halo(ctx, '#ffffff', lx + 0.5, ly + 0.5, 4, 0.9 * lure);
    // глаз
    const eyeC = this.phase === 3 ? '#ff4a5a' : '#ffd23f';
    halo(ctx, eyeC, hx - f * 8, hy - 6, this.windup > 0 ? 9 : 5, 0.7);
    this.cue(hx - f * 8, hy - 6);
    // глотка
    const open = this.gape;
    if (open > 3) halo(ctx, this.phase === 3 ? '#ff4a6a' : '#5ef0e0', hx - f * 6, hy + 1 + (open >> 1), 6 + open, 0.5);
    // таран: светящаяся полоса впереди по высоте героя
    if (this.state === 1 && this.windup > 0) {
      const k = 1 - this.windup / 40;
      const ty = cy + (p.player.cy - this.cy) * 0.5;
      ctx.fillStyle = '#bff8ff';
      const ph = (this.animT * 4) % 16;
      for (let i = 0; i < 14; i++) {
        const d = 30 + i * 16 + ph;
        ctx.globalAlpha = (0.15 + k * 0.6) * (1 - i / 14);
        fr(ctx, f, cx, d, Math.round(ty), 8, 1);
        fr(ctx, f, cx, d + 2, Math.round(ty) - 3, 3, 1);
        fr(ctx, f, cx, d + 2, Math.round(ty) + 3, 3, 1);
      }
    }
  }
  override lights(p: Play): void {
    const f = this.facing;
    p.lightLayer.add(this.cx + f * 30, this.cy - 22, 44, '#fff6b0', 0.5);
    p.lightLayer.add(this.cx + f * 18, this.cy - 4, 26, this.phase === 3 ? '#ff4a5a' : '#ffd23f', 0.25);
    p.lightLayer.add(this.cx - f * 6, this.cy, 46, '#5ef0e0', 0.25);
  }
}

/** Взор Бронзового стража: сколько кадров луч предупреждает. */
export const GAZE_TELL = 38;

/** Корпус Бронзового стража: строки [dy, x0, x1] от верха груди. */
const BRONZE_TORSO = [
  0, -10, 10, 1, -12, 12, 2, -13, 13, 3, -13, 13, 4, -13, 13, 5, -13, 13, 6, -13, 13, 7, -13, 13, 8, -13, 13, 9, -12, 12, 10, -12, 12, 11, -12, 12, 12, -12, 12, 13, -12, 12, 14, -12, 12,
  15, -11, 11, 16, -11, 11, 17, -11, 11, 18, -11, 11, 19, -11, 11,
];
const BRONZE_RIVETS = [
  [-11, 1],
  [11, 1],
  [-12, 9],
  [12, 9],
  [-8, 15],
  [8, 15],
] as const;
/** Трещины корпуса: [dx, dy, угол]. */
const BRONZE_CRACK = [-9, 4, 0.9, 8, 10, 2.4, -4, 16, -0.4, 10, 3, 1.9, -11, 12, 0.2, 3, 18, -1.2];
const BRONZE_DOORS = [-1, 1] as const;
const BRONZE_SWORD = { hx: 0, hy: 0, tx: 0, ty: 0, slash: false };

// ─────────────────────────────────────────────────────────────
// 4. Бронзовый страж — уязвим, только когда сердце освещено чирогом.
// Independent 4x baked bronze parts. Drawn at the original world size so
// hit flashes, shields, gaze telegraphs and all phase logic remain unchanged.
let bronzeShieldHD: HTMLCanvasElement | undefined;
let bronzeHelmetHD: HTMLCanvasElement | undefined;
function bronzeShieldArt(): HTMLCanvasElement {
  if (bronzeShieldHD) return bronzeShieldHD;
  const c = makeCanvas(88,88);
  const g = c.getContext('2d')!;
  g.scale(4,4);
  g.translate(11,11);
  const circle = (r:number, fill:string|CanvasGradient) => {
    g.fillStyle=fill;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();
  };
  const grad=g.createLinearGradient(-7,-8,7,9);
  grad.addColorStop(0,'#f2c580');grad.addColorStop(.35,'#a86f39');grad.addColorStop(.67,'#704326');grad.addColorStop(1,'#b77d43');
  circle(10.3,'#140a04');circle(9.5,grad);circle(8.1,'#543722');circle(7.45,'#34736a');circle(6.55,grad);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    g.save();g.rotate(a);
    g.fillStyle='#3d281a';
    g.beginPath();g.moveTo(-.85,4);g.lineTo(0,6.2);g.lineTo(.85,4);g.closePath();g.fill();
    g.fillStyle='#f0c88a';g.beginPath();g.arc(0,8.7,.5,0,Math.PI*2);g.fill();
    g.restore();
  }
  circle(3.6,'#57351c');circle(2.85,'#e5b36c');circle(1.9,'#c58645');
  g.fillStyle='#fff0b6';g.beginPath();g.ellipse(-.55,-.7,.65,.45,-.6,0,Math.PI*2);g.fill();
  bronzeShieldHD=c;return c;
}
function bronzeHelmetArt(): HTMLCanvasElement {
  if (bronzeHelmetHD) return bronzeHelmetHD;
  const c=makeCanvas(64,64);
  const g=c.getContext('2d')!;
  g.scale(4,4);
  const poly=(color:string|CanvasGradient,a:number[])=>{
    g.fillStyle=color;g.beginPath();g.moveTo(a[0]!,a[1]!);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i]!,a[i+1]!);
    g.closePath();g.fill();
  };
  const grad=g.createLinearGradient(1,0,13,14);
  grad.addColorStop(0,'#f3cd88');grad.addColorStop(.5,'#b37a43');grad.addColorStop(1,'#754627');
  poly('#180e08',[0,2,2,0,12,0,15,2,15,13,12,15,3,15,0,12]);
  poly(grad,[1,2.5,3,1,11.8,1,14,2.5,14,12.5,11.5,14,3.5,14,1,11.5]);
  poly('#dfad68',[2,2.4,3.5,1.6,11,1.6,13,2.6,10.4,3.5,4,3.3]);
  poly('#643d24',[2,5,4,5,4,11,6,13,3.2,12.7,2,10.8]);
  poly('#6f482b',[10.7,8,13.7,7,13.4,12.3,11.4,13.5,9.6,13.5]);
  poly('#cfa168',[5.3,8.4,8,7.9,9.3,9.5,8.2,13,6.2,13.4,5.3,11.2]);
  poly('#315b56',[3,10,4,9,4.3,11.5,3.5,12]);
  poly('#54877b',[11.1,2.1,12,2.1,13,3.2,12.2,3.6]);
  g.strokeStyle='#f8d99d';g.lineWidth=.5;
  g.beginPath();g.moveTo(2.6,3.6);g.lineTo(5.2,4.1);g.lineTo(8.1,3.5);g.lineTo(11.8,4.2);g.stroke();
  for(const u of [3.6,11.5]){
    g.fillStyle='#f3c987';g.beginPath();g.arc(u,12,.55,0,Math.PI*2);g.fill();
  }
  bronzeHelmetHD=c;return c;
}

const BRONZE_HEART_OPEN_T = 8;

export class Bronze extends Boss {
  readonly bossId = 'bronze';
  /** Меч, щит о землю, таран и прыжок — тяжёлые удары. */
  protected override heavyStates: readonly number[] = [1, 3, 5, 7];
  readonly title = 'Бронзовый страж';
  readonly sub = 'Его сердце видно только в свете';
  override readonly color = '#ffb03d';
  litT = 0;
  private readonly authoredArena: boolean;
  private heartOpening = 0;
  private lastExposure = -Infinity;
  private gazed = false;
  private last = -1;
  /** Второй взмах связки уже был. */
  private second = false;
  private airVx = 0;
  /** За щитом он пригнулся: таран можно перепрыгнуть. */
  private low = false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 28, 48, 52);
    this.authoredArena = expedition && !atlas && !p.rush && isExpeditionBronzeRoom(p.def);
    if (this.authoredArena) this.touchDamage = 0;
  }
  override shouldWake(p: Play): boolean {
    return this.authoredArena
      ? p.has('light') && onBronzeArenaFloor(p.player)
      : super.shouldWake(p);
  }
  override update(p: Play): void {
    if (this.authoredArena && this.awake && this.introT === 0 && !this.dyingT) {
      this.touchDamage = 1;
      if (this.litT > 0) this.litT--;
      if (p.time - this.lastExposure > 1 && this.litT <= 0) this.heartOpening = 0;
    }
    super.update(p);
  }
  override onLit(p: Play): void {
    if (this.authoredArena) {
      // LightLayer is visual, and includes the passive Star outfit. Check the
      // held, earned charog and active masonry/shutters to the actual heart.
      if (!this.awake || this.introT || this.dyingT || !p.has('light') ||
          !p.input.down('light') || this.lastExposure === p.time) return;
      const x = p.player.cx + p.player.facing * 3, y = p.player.cy + 2;
      const dx = this.cx - x, dy = this.y + this.h - 32 - y;
      const steps = Math.ceil(Math.hypot(dx, dy) / 4);
      for (let i = 1; i < steps; i++)
        if (p.map.solidRect(x + dx * i / steps, y + dy * i / steps, 1, 1)) return;
      this.lastExposure = p.time;
      this.heartOpening = Math.min(BRONZE_HEART_OPEN_T, this.heartOpening + 1);
      if (this.heartOpening < BRONZE_HEART_OPEN_T) return;
    }
    this.litT = 90;
  }
  override shielded(_dir: number, kind: HitKind): boolean {
    // The native reflected eye bolts still work on a closed chest.
    return this.litT <= 0 && kind !== 'light';
  }
  override finish(p: Play): void {
    if (this.authoredArena && this.dead) return;
    super.finish(p);
  }
  protected override grantVictoryCoins(p: Play): void {
    // The win and purse reach autosave together, including an immediate reload.
    if (this.authoredArena) p.save.coins += 40;
    else super.grantVictoryCoins(p);
  }
  private crouch(on: boolean): void {
    if (on === this.low) return;
    this.low = on;
    this.y += on ? 10 : -10;
    this.h = on ? 38 : 48;
  }
  override onPhase(_p: Play): void {
    this.crouch(false);
  }
  override die(p: Play): void {
    this.crouch(false);
    super.die(p);
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    if (!this.authoredArena && this.litT > 0) this.litT--;
    this.gravity(p);
    const ground = this.onGround(p);
    switch (this.state) {
      case 0:
        this.facing = dx > 0 ? 1 : -1;
        if (Math.abs(dx) > 40) this.move(p, this.facing * (0.55 + this.phase * 0.15), 0);
        if (this.stateT > 66 - this.phase * 10) {
          const r = p.rng.next();
          if (!this.gazed && p.rng.chance(0.24)) {
            this.gazed = true;
            this.last = 4;
            this.setState(4);
            this.tell(30, 0.9);
          } else {
            this.gazed = false;
            // вблизи — меч и щит, издали — таран, болты и прыжок; один приём дважды подряд не идёт
            const near = Math.abs(dx) < 70;
            const leap = this.phase >= 2 ? 7 : near ? 3 : 5;
            let pick = near ? (r < 0.5 ? 1 : r < 0.72 ? 3 : r < 0.88 ? leap : 2) : r < 0.36 ? 5 : r < 0.6 ? 2 : r < 0.84 ? leap : 3;
            if (pick === this.last) pick = near ? (pick === 1 ? 3 : 1) : pick === 5 ? 2 : 5;
            this.last = pick;
            this.second = false;
            this.setState(pick);
            this.tell(pick === 1 ? 38 : pick === 5 ? 34 : 30, pick === 5 ? 0.5 : 0.6);
          }
        }
        break;
      case 4: {
        // взор: луч по коленям через весь зал — перепрыгнуть; со второй фазы следом луч поверху — не прыгать
        const floor = this.authoredArena ? BRONZE_ARENA.floor : this.y + this.h;
        const left = this.authoredArena ? BRONZE_ARENA.left : 16;
        const right = this.authoredArena ? BRONZE_ARENA.right : p.map.pw - 16;
        if (this.stateT === 30) p.ents.push(new Beam(left, floor - 13, right - left, 9, '#ff6a2a', GAZE_TELL, 14));
        if (this.stateT === 44 && this.phase >= 2) p.ents.push(new Beam(left, floor - 52, right - left, 16, '#ffd23f', GAZE_TELL + 44, 14));
        if (this.stateT > (this.phase >= 2 ? 150 : 96)) this.setState(0);
        break;
      }
      case 1: {
        // взмах мечом; со второй фазы — связка: шаг вперёд и второй взмах
        if (this.stateT === 38) {
          sound.sfx('swing', 0.5);
          p.shake(3, 10);
        }
        if (this.stateT >= 38 && this.stateT < 48) {
          const bx = this.facing > 0 ? this.x + this.w : this.x - 44;
          const by = this.y + 20;
          if (pl.x < bx + 44 && pl.x + pl.body.w > bx && pl.y < by + 16 && pl.y + pl.body.h > by) p.damage(this.hit(p), this.cx);
        }
        if (this.stateT === 56 && this.phase >= 2 && !this.second) {
          this.second = true;
          this.facing = dx > 0 ? 1 : -1;
          this.move(p, this.facing * 14, 0);
          this.stateT = 20;
          this.tell(18, 0.8);
        }
        if (this.stateT > 70) this.setState(0);
        break;
      }
      case 2: {
        // огненные болты из глаз: очередь в героя, в третьей фазе — ещё и веером
        const n = this.phase + 1;
        if (this.stateT >= 30 && (this.stateT - 30) % 10 === 0 && this.stateT < 30 + n * 10) {
          this.shotAt(p, this.cx + this.facing * 6, this.y + 8, 2.8, 0, 3);
          if (this.phase === 3 && (this.stateT - 30) % 20 === 0) for (const a of [-0.32, 0.32]) this.shotAt(p, this.cx + this.facing * 6, this.y + 8, 2.5, a, 3);
        }
        if (this.stateT > 40 + n * 10) this.setState(0);
        break;
      }
      case 3:
        // удар щитом о землю — волны
        if (this.stateT === 30) {
          p.shake(6, 20);
          sound.sfx('slam', 0.6);
          for (const s of [-1, 1]) p.ents.push(new Shockwave(this.cx + s * 14 - 5, this.y + this.h, s, 2.4 + this.phase * 0.3, this.color));
        }
        if (this.stateT > 56) this.setState(0);
        break;
      case 5: {
        // таран: пригнулся за щит и несётся через весь зал — перепрыгнуть или уйти на настил. В стену — и на миг оглушён
        if (this.stateT === 34) {
          this.crouch(true);
          sound.sfx('dash', 0.5);
        }
        if (this.stateT >= 34) {
          const sp = 4 + this.phase * 0.45;
          const [hx] = this.move(p, this.facing * sp, 0);
          if (this.stateT % 3 === 0) p.parts.spawn(this.cx - this.facing * 12, this.y + this.h - 1, -this.facing * 0.9, -0.7, 16, '#c8a878', 2, 0.08, PK.SQUARE);
          const left = this.authoredArena ? BRONZE_ARENA.left : 20;
          const right = this.authoredArena ? BRONZE_ARENA.right : p.map.pw - 20;
          const edge = this.facing > 0 ? this.x + this.w > right : this.x < left;
          if (hx || edge || this.stateT > 300) {
            this.crouch(false);
            p.shake(7, 16);
            sound.sfx('slam', 0.9);
            p.parts.burst(this.cx + this.facing * 14, this.cy, 14, '#ffd890', 2.6, p.rng, 22, 0.08, 2);
            this.setState(6);
          }
        }
        break;
      }
      case 6:
        // оглушён ударом о стену — окно для света и меча
        if (this.stateT % 9 === 0) p.parts.spawn(this.cx + p.vrng.range(-10, 10), this.y - 2, p.vrng.range(-0.4, 0.4), -0.8, 22, '#ffd46b', 1, 0.04, PK.GLOW);
        if (this.stateT > 62 - this.phase * 10) this.setState(0);
        break;
      case 7:
        // прыжок: взлетает и падает туда, где стоял герой (достанет и на настиле); от удара бегут две волны
        if (this.stateT === 30) {
          const left = this.authoredArena ? BRONZE_ARENA.left + this.w / 2 : 40;
          const right = this.authoredArena ? BRONZE_ARENA.right - this.w / 2 : p.map.pw - 40;
          const aim = Math.max(left, Math.min(right, pl.cx));
          this.airVx = Math.max(-4.4, Math.min(4.4, (aim - this.cx) / 46));
          this.vy = -8.4;
          sound.sfx('jump', 0.4, 0.9);
          p.parts.burst(this.cx, this.y + this.h - 2, 8, '#c8a878', 2, p.rng, 18, 0.1, 2);
        } else if (this.stateT > 30) {
          this.move(p, this.airVx, 0);
          if (ground && this.vy >= 0 && this.stateT > 40) {
            p.shake(8, 20);
            sound.sfx('slam', 0.65);
            const sp = 2.3 + this.phase * 0.3;
            p.ents.push(new Shockwave(this.x - 10, this.y + this.h, -1, sp, this.color), new Shockwave(this.x + this.w, this.y + this.h, 1, sp, this.color));
            p.parts.burst(this.cx, this.y + this.h - 2, 16, '#c8a878', 2.6, p.rng, 24, 0.1, 2);
            this.setState(8);
          }
        }
        break;
      case 8:
        // встаёт после прыжка
        if (this.stateT > 34 - this.phase * 6) this.setState(0);
        break;
    }
  }
  /** Гибель: створки груди распахнуты, из сердца бьют золотые лучи, заклёпки отлетают, визор гаснет. */
  protected override deathFx(ctx: CanvasRenderingContext2D, _p: Play, cx: number, cy: number, k: number): void {
    const t = this.dyingT;
    const hx = cx;
    const hy = cy - 2;
    halo(ctx, '#ffd23f', hx, hy, 14 + k * 40, 0.4 + k * 0.4);
    // лучи из груди — веером вперёд и вверх, всё длиннее
    ctx.fillStyle = '#fff2b0';
    const f = this.facing;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + f * (-0.9 + i * 0.3) + Math.sin(t * 0.03 + i) * 0.05;
      const len = 20 + k * 200 + (i % 3) * 20;
      const w = 0.05 + (i % 2) * 0.03;
      ctx.globalAlpha = (0.35 + k * 0.5) * (0.7 + 0.3 * Math.sin(t * 0.25 + i));
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(a - w) * len, hy + Math.sin(a - w) * len);
      ctx.lineTo(hx + Math.cos(a + w) * len, hy + Math.sin(a + w) * len);
      ctx.closePath();
      ctx.fill();
    }
    // заклёпки отлетают по дуге
    ctx.fillStyle = '#ffd890';
    for (let i = 0; i < 12; i++) {
      const t0 = 6 + noise(i, 51) * 70;
      if (t < t0) continue;
      const d = t - t0;
      const x0 = cx + (noise(i, 52) - 0.5) * this.w;
      const y0 = cy + (noise(i, 53) - 0.5) * this.h;
      const vx = (noise(i, 54) - 0.5) * 3;
      ctx.globalAlpha = Math.max(0, 1 - d / 50);
      ctx.fillRect(Math.round(x0 + vx * d), Math.round(y0 - d * 1.6 + d * d * 0.06), 2, 2);
    }
    this.pop(ctx, hx, hy, k, 0.86, '#ffd23f', '#ff6a2a', 80);
  }
  override lights(p: Play): void {
    const lit = this.litT > 0;
    p.lightLayer.add(this.cx, this.y + 22, lit ? 54 : 18, lit ? '#ffd23f' : '#ff6a2a', lit ? 0.9 : 0.3, 0.2);
    p.lightLayer.add(this.cx + this.facing * 2, this.y + 1, 20, this.phase === 3 ? '#ff3a2a' : '#ff6a2a', 0.35);
  }
  /** Насколько раскрыты створки на груди (0..1): свет чирога открывает сердце. */
  private get doors(): number {
    if (this.dyingT > 0) return Math.min(1, this.dyingT / 18);
    const t = this.litT;
    if (this.authoredArena) return t > 0 ? Math.min(1, t / 10) : this.heartOpening / BRONZE_HEART_OPEN_T;
    if (t <= 0) return 0;
    return Math.min(1, (90 - t) / 8, t / 10);
  }
  /** Кисть с мечом и остриё — в системе «вперёд = f», от верха торса T. */
  private sword(): { hx: number; hy: number; tx: number; ty: number; slash: boolean } {
    const S = BRONZE_SWORD;
    S.slash = false;
    if (this.dyingT > 0) {
      // при гибели меч выскальзывает из руки и ложится на пол
      const q = Math.min(1, this.dyingT / 36);
      const e = q * q;
      S.hx = 15 + Math.round(e * 6);
      S.hy = 16 + Math.round(e * 22);
      S.tx = 23 + Math.round(e * 30);
      S.ty = 46 - Math.round(e * 6);
      return S;
    }
    if (this.state === 1 && this.windup > 0) {
      // замах: меч над головой и назад
      const k = 1 - this.windup / 38;
      S.hx = 8;
      S.hy = -12;
      S.tx = -4 - Math.round(k * 10);
      S.ty = -38 + Math.round(k * 6);
    } else if (this.state === 1 && this.stateT >= 38 && this.stateT < 50) {
      // взмах: клинок вытянут вперёд на высоте удара
      S.hx = 18;
      S.hy = 24;
      S.tx = 58;
      S.ty = 24;
      S.slash = this.stateT < 48;
    } else if (this.state === 1 && this.stateT >= 50) {
      S.hx = 17;
      S.hy = 22;
      S.tx = 44;
      S.ty = 40;
    } else {
      // покой: меч остриём вниз перед собой
      const sw = Math.round(Math.sin(this.animT * 0.05));
      S.hx = 15;
      S.hy = 16 + sw;
      S.tx = 23;
      S.ty = 46;
    }
    return S;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    this.mark(x, y);
    const W = this.white;
    const f = this.facing;
    const cx = Math.round(x + this.w / 2) + this.quake;
    const base = Math.round(y + this.h);
    const T = base - 40;
    const t = this.animT;
    const ink = '#140a04';
    const b0 = '#4a2e14';
    const b1 = '#7a5428';
    const b2 = '#b07a38';
    const b3 = '#e0b060';
    const pat = '#3a8a6a';
    const col = (c: string): string => (W ? '#ffffff' : c);
    const wx = (dx: number): number => (f > 0 ? cx + dx : cx - dx);
    const step = this.state === 0 ? Math.round(Math.sin(t * 0.1) * 2) : 0;
    const slam = this.state === 3;
    const shieldUp = slam && this.windup > 0;
    // таран: щит выставлен вперёд; после прыжка и удара о стену — опущен
    const ram = this.state === 5;
    const down = this.state === 6 || this.state === 8;
    // тень
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#05020a';
    ctx.fillRect(cx - 17, base - 1, 34, 2);
    ctx.globalAlpha = 1;
    // ── щит на дальней руке (за телом)
    const shx = ram ? 19 : shieldUp ? -6 : slam && this.stateT >= 30 && this.stateT < 50 ? -18 : -16;
    const shy = ram ? T + 16 : down ? T + 20 : shieldUp ? T - 14 : slam && this.stateT >= 30 && this.stateT < 50 ? base - 10 : T + 12;
    ctx.fillStyle = ink;
    disc(ctx, wx(shx), shy, 10);
    ctx.fillStyle = col(b1);
    disc(ctx, wx(shx), shy, 9);
    ctx.fillStyle = col(b2);
    disc(ctx, wx(shx), shy, 7);
    ctx.fillStyle = col(b3);
    disc(ctx, wx(shx), shy, 3);
    // солнце на щите — лучи
    if (!W) {
      ctx.fillStyle = b3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.fillRect(Math.round(wx(shx) + Math.cos(a) * 5.5), Math.round(shy + Math.sin(a) * 5.5), 1, 1);
      }
      ctx.fillStyle = pat;
      ctx.fillRect(Math.round(wx(shx)) + 4, shy - 6, 2, 1);
      ctx.drawImage(bronzeShieldArt(), wx(shx) - 11, shy - 11, 22, 22);
    }
    // ── ноги-постаменты: поножи и плиты-ступни
    for (let k = 0; k < 2; k++) {
      const lx = (k ? 2 : -10) + (k ? -step : step);
      ctx.fillStyle = ink;
      fr(ctx, f, cx, lx - 1, base - 15, 10, 15);
      ctx.fillStyle = col(k ? b2 : b1);
      fr(ctx, f, cx, lx, base - 14, 8, 10);
      ctx.fillStyle = col(k ? b3 : b2);
      fr(ctx, f, cx, lx + 1, base - 14, 2, 9);
      // колено — круглая бляха
      ctx.fillStyle = col(b3);
      fr(ctx, f, cx, lx + 2, base - 14, 4, 3);
      // ступня-плита
      ctx.fillStyle = col(b0);
      fr(ctx, f, cx, lx - 1, base - 4, 11, 4);
      ctx.fillStyle = col(b2);
      fr(ctx, f, cx, lx - 1, base - 4, 11, 1);
    }
    // ── пластинчатая юбка
    ctx.fillStyle = ink;
    fr(ctx, f, cx, -13, base - 21, 26, 9);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = col(i % 2 ? b1 : b2);
      fr(ctx, f, cx, -12 + i * 4, base - 20, 4, 7 + (i % 2));
      ctx.fillStyle = col(b3);
      fr(ctx, f, cx, -12 + i * 4, base - 20, 4, 1);
    }
    // ── дальний наплечник (во второй фазе отбит)
    if (this.phase < 2) {
      ctx.fillStyle = ink;
      fr(ctx, f, cx, -19, T - 3, 10, 10);
      ctx.fillStyle = col(b1);
      fr(ctx, f, cx, -18, T - 2, 8, 8);
      ctx.fillStyle = col(b2);
      fr(ctx, f, cx, -18, T - 2, 8, 2);
    }
    // ── корпус
    ctx.fillStyle = ink;
    rows(ctx, f, cx, T, BRONZE_TORSO, 1);
    ctx.fillStyle = col(b2);
    rows(ctx, f, cx, T, BRONZE_TORSO);
    if (!W) {
      // объём: свет слева сверху, тень снизу
      ctx.fillStyle = b3;
      fr(ctx, f, cx, -11, T + 2, 3, 14);
      fr(ctx, f, cx, -8, T + 1, 16, 1);
      ctx.fillStyle = b1;
      fr(ctx, f, cx, -11, T + 16, 22, 4);
      fr(ctx, f, cx, 10, T + 3, 3, 13);
      // согдийский узор: пояс завитков и заклёпки
      ctx.fillStyle = b0;
      for (let i = 0; i < 5; i++) {
        fr(ctx, f, cx, -10 + i * 5, T + 17, 3, 1);
        fr(ctx, f, cx, -9 + i * 5, T + 18, 1, 1);
        fr(ctx, f, cx, -11 + i * 5, T + 16, 1, 1);
      }
      ctx.fillStyle = b3;
      for (const [rx, ry] of BRONZE_RIVETS) fr(ctx, f, cx, rx, T + ry, 1, 1);
      // патина
      ctx.fillStyle = pat;
      fr(ctx, f, cx, -9, T + 12, 3, 2);
      fr(ctx, f, cx, 6, T + 4, 2, 3);
      fr(ctx, f, cx, -2, T + 19, 4, 1);
      // Fine engraved ornament on the breastplate, behind the moving doors.
      ctx.save();
      ctx.translate(cx,T);
      ctx.scale(f>0?1:-1,1);
      ctx.lineWidth=.52;
      for(const side of [-1,1]){
        ctx.strokeStyle='#624226';
        ctx.beginPath();
        ctx.moveTo(side*10,3.2);ctx.quadraticCurveTo(side*7,6,side*9,9);
        ctx.quadraticCurveTo(side*11,12,side*8,15.1);ctx.stroke();
        ctx.strokeStyle='#f2c47f';
        ctx.beginPath();
        ctx.moveTo(side*10.7,3);ctx.quadraticCurveTo(side*7.8,6,side*9.7,9);
        ctx.quadraticCurveTo(side*11.5,12,side*8.7,15);ctx.stroke();
      }
      ctx.strokeStyle='#edbd78';
      for(let i=0;i<5;i++){
        const u=-9+i*4.5;
        ctx.beginPath();ctx.moveTo(u-1.1,17.7);ctx.lineTo(u,16.8);ctx.lineTo(u+1.1,17.7);ctx.lineTo(u,18.6);ctx.closePath();ctx.stroke();
      }
      ctx.restore();
      // трещины со второй фазы (горят в glow)
      ctx.fillStyle = '#1a0a02';
      for (let i = 0; i < this.cracks; i++) crack(ctx, wx(BRONZE_CRACK[i * 3]!), T + BRONZE_CRACK[i * 3 + 1]!, f > 0 ? BRONZE_CRACK[i * 3 + 2]! : Math.PI - BRONZE_CRACK[i * 3 + 2]!, 9, 50 + i);
    }
    // ── сердце за створками
    const d = this.doors;
    const open = Math.round(d * 5);
    ctx.fillStyle = ink;
    fr(ctx, f, cx, -6, T + 3, 12, 11);
    if (d > 0) {
      // нутро: шестерни вокруг ядра
      ctx.fillStyle = col('#3a1a06');
      fr(ctx, f, cx, -5, T + 4, 10, 9);
      ctx.fillStyle = col('#ffef9a');
      fr(ctx, f, cx, -2, T + 5, 4, 7);
      fr(ctx, f, cx, -3, T + 6, 6, 5);
      ctx.fillStyle = '#ffffff';
      fr(ctx, f, cx, -1, T + 6, 2, 5);
      fr(ctx, f, cx, -2, T + 7, 4, 3);
    } else {
      ctx.fillStyle = col('#5a2a10');
      fr(ctx, f, cx, -5, T + 4, 10, 9);
    }
    // створки разъезжаются в стороны
    for (const s of BRONZE_DOORS) {
      const dx0 = s < 0 ? -6 - open : open;
      ctx.fillStyle = ink;
      fr(ctx, f, cx, dx0, T + 3, 6, 11);
      ctx.fillStyle = col(b2);
      fr(ctx, f, cx, dx0 + 1, T + 4, 4, 9);
      ctx.fillStyle = col(b3);
      fr(ctx, f, cx, dx0 + 1, T + 4, 4, 1);
      ctx.fillStyle = col(b1);
      fr(ctx, f, cx, dx0 + 2, T + 7, 2, 2);
      fr(ctx, f, cx, dx0 + 1, T + 11, 4, 1);
    }
    if (d === 0 && !W) {
      // замочная щель: сквозь неё бьётся сердце
      const beat = t % 60 < 6 || (t % 60 > 10 && t % 60 < 14);
      ctx.fillStyle = beat ? '#ffd23f' : '#7a3a10';
      fr(ctx, f, cx, 0, T + 5, 1, 7);
    }
    // ── шлем: маска со щелью-визором, гребень из бронзовых перьев, нащёчники
    const hb = T - 1;
    ctx.fillStyle = ink;
    fr(ctx, f, cx, -7, hb - 14, 15, 15);
    ctx.fillStyle = col(b2);
    fr(ctx, f, cx, -6, hb - 13, 13, 13);
    ctx.fillStyle = col(b3);
    fr(ctx, f, cx, -6, hb - 13, 13, 2);
    fr(ctx, f, cx, -6, hb - 11, 2, 10);
    ctx.fillStyle = col(b1);
    fr(ctx, f, cx, -6, hb - 3, 13, 3);
    if (!W) {
      ctx.save();
      ctx.translate(cx, hb);
      ctx.scale(f > 0 ? 1 : -1, 1);
      ctx.drawImage(bronzeHelmetArt(), -7, -14, 16, 16);
      ctx.restore();
    }
    // визор
    const eye = this.phase === 3 ? '#ff3a2a' : '#ff6a2a';
    const charge = this.state === 4 || this.state === 2 || this.windup > 0;
    ctx.fillStyle = W ? '#ffffff' : '#05020a';
    fr(ctx, f, cx, -3, hb - 9, 11, 3);
    ctx.fillStyle = col(charge ? '#ffd23f' : eye);
    fr(ctx, f, cx, -2, hb - 8, 9, 1);
    if (charge && !W) {
      ctx.fillStyle = '#ffffff';
      fr(ctx, f, cx, 4, hb - 8, 2, 1);
    }
    // гребень: веер пластин, качается
    const sway = Math.round(Math.sin(t * 0.06));
    for (let i = 0; i < 6; i++) {
      const hh = 4 + (i === 2 || i === 3 ? 4 : i === 1 || i === 4 ? 2 : 0);
      ctx.fillStyle = ink;
      fr(ctx, f, cx, -6 + i * 2 + sway, hb - 15 - hh, 3, hh + 1);
      ctx.fillStyle = col(i % 2 ? b2 : b3);
      fr(ctx, f, cx, -5 + i * 2 + sway, hb - 14 - hh, 1, hh);
    }
    // ── ближний наплечник
    ctx.fillStyle = ink;
    fr(ctx, f, cx, 8, T - 3, 11, 10);
    ctx.fillStyle = col(b2);
    fr(ctx, f, cx, 9, T - 2, 9, 8);
    ctx.fillStyle = col(b3);
    fr(ctx, f, cx, 9, T - 2, 9, 2);
    ctx.fillStyle = col(b1);
    fr(ctx, f, cx, 9, T + 3, 9, 1);
    if (!W) {
      ctx.save();ctx.translate(cx,T);ctx.scale(f>0?1:-1,1);
      ctx.strokeStyle='#f2c47f';ctx.lineWidth=.6;
      ctx.beginPath();ctx.moveTo(9.4,.4);ctx.quadraticCurveTo(13,-1.7,17.4,.4);
      ctx.lineTo(17.4,2.2);ctx.quadraticCurveTo(13,4.8,9.4,2.2);ctx.closePath();ctx.stroke();
      ctx.fillStyle='#46796c';ctx.beginPath();ctx.moveTo(13.5,-.1);ctx.lineTo(15.1,1.2);ctx.lineTo(13.5,2.5);ctx.lineTo(11.9,1.2);ctx.closePath();ctx.fill();
      ctx.restore();
    }
    // ── рука с мечом
    const S = this.sword();
    limbF(ctx, f, cx, 13, T + 4, S.hx, T + S.hy, 6, ink);
    limbF(ctx, f, cx, 13, T + 4, S.hx, T + S.hy, 4, col(b1));
    // клинок
    const hX = wx(S.hx);
    const hY = T + S.hy;
    const tX = wx(S.tx);
    const tY = T + S.ty;
    ctx.fillStyle = ink;
    line(ctx, hX - 1, hY - 1, tX - 1, tY - 1, 3);
    ctx.fillStyle = col('#b8b8c8');
    line(ctx, hX, hY, tX, tY, 2);
    ctx.fillStyle = col('#ffffff');
    line(ctx, hX, hY, tX, tY, 1);
    // гарда и кисть
    ctx.fillStyle = ink;
    ctx.fillRect(hX - 4, hY - 2, 9, 5);
    ctx.fillStyle = col(b3);
    ctx.fillRect(hX - 3, hY - 1, 7, 3);
    ctx.fillStyle = col(b1);
    ctx.fillRect(hX - 1, hY - 1, 3, 3);
    this.bang(ctx, cx, hb - 26);
  }
  /** Сколько трещин по корпусу: со второй фазы он лопается. */
  private get cracks(): number {
    return this.phase === 1 ? 0 : this.phase === 2 ? 3 : 6;
  }
  protected override glow(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = this.facing;
    const cx = Math.round(x + this.w / 2) + this.quake;
    const base = Math.round(y + this.h);
    const T = base - 40;
    const wx = (dx: number): number => (f > 0 ? cx + dx : cx - dx);
    const t = this.animT;
    const d = this.doors;
    // сердце: в свете — сноп лучей из раскрытой груди, без света — удар пульса в щели
    if (d > 0) {
      halo(ctx, '#ffd23f', cx, T + 8, 26 * d, 0.7 * d);
      halo(ctx, '#ffffff', cx, T + 8, 8 * d, 0.9 * d);
      ctx.fillStyle = '#ffe9a8';
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.42 + Math.sin(t * 0.05 + i) * 0.05;
        ctx.globalAlpha = 0.25 * d;
        ctx.beginPath();
        ctx.moveTo(cx, T + 8);
        ctx.lineTo(cx + Math.cos(a - 0.06) * 34, T + 8 + Math.sin(a - 0.06) * 34 + 30);
        ctx.lineTo(cx + Math.cos(a + 0.06) * 34, T + 8 + Math.sin(a + 0.06) * 34 + 30);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const beat = t % 60 < 6 || (t % 60 > 10 && t % 60 < 14);
      halo(ctx, '#ffd23f', cx, T + 8, beat ? 10 : 6, beat ? 0.55 : 0.18);
    }
    // визор
    const charge = this.state === 4 || this.state === 2 || this.windup > 0;
    const eye = this.phase === 3 ? '#ff3a2a' : '#ff6a2a';
    halo(ctx, charge ? '#ffd23f' : eye, wx(2), T - 9, charge ? 12 : 7, charge ? 0.8 : 0.5);
    this.cue(wx(2), T - 9);
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = charge ? '#ffd23f' : eye;
    fr(ctx, f, cx, -2, T - 9, 9, 1);
    // трещины светятся расплавом
    if (this.cracks) {
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 0.13);
      ctx.fillStyle = this.phase === 3 ? '#ff5a2a' : '#ffb03d';
      for (let i = 0; i < this.cracks; i++) crack(ctx, wx(BRONZE_CRACK[i * 3]!), T + BRONZE_CRACK[i * 3 + 1]!, f > 0 ? BRONZE_CRACK[i * 3 + 2]! : Math.PI - BRONZE_CRACK[i * 3 + 2]!, 9, 50 + i);
    }
    // взор: перед лучом визор втягивает свет — сходящиеся штрихи
    if (this.state === 4 && this.stateT < 44) {
      const k = Math.min(1, this.stateT / 30);
      ctx.fillStyle = '#ffd23f';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.1;
        const r = 26 * (1 - ((t * 2 + i * 9) % 26) / 26) + 4;
        ctx.globalAlpha = 0.3 + k * 0.5;
        ctx.fillRect(Math.round(wx(2) + Math.cos(a) * r), Math.round(T - 9 + Math.sin(a) * r * 0.6), 2, 1);
      }
      halo(ctx, '#ff6a2a', wx(2), T - 9, 10 + k * 12, 0.4 + k * 0.4);
    }
    // взмах: серп света там, где режет меч
    const S = this.sword();
    if (S.slash) {
      const k = (this.stateT - 38) / 10;
      // залитый полумесяц: внешний край — ровная дуга, внутренний подрезан к концам
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? '#ffffff' : '#ffd23f';
        ctx.globalAlpha = (pass ? 0.9 : 0.55) * (1 - k * 0.7);
        for (let i = 0; i <= 36; i++) {
          const u = i / 36;
          const a = -1.25 + u * 2;
          const ro = 40 - pass * 2;
          const th = Math.sin(u * Math.PI) * (pass ? 6 : 13) * (1 - k * 0.5) + 1;
          const ox = Math.round(10 + Math.cos(a) * ro);
          const oy = Math.round(24 + Math.sin(a) * ro * 0.5);
          const ix = Math.round(10 + Math.cos(a) * (ro - th));
          const iy = Math.round(24 + Math.sin(a) * (ro - th) * 0.5);
          const x0 = Math.min(ox, ix);
          fr(ctx, f, cx, x0, T + Math.min(oy, iy), Math.max(ox, ix) - x0 + 2, Math.abs(oy - iy) + 2);
        }
      }
      halo(ctx, '#ffd23f', wx(36), T + 24, 24, 0.35 * (1 - k));
    }
    // замах меча: остриё вспыхивает
    if (this.state === 1 && this.windup > 0) {
      const k = 1 - this.windup / 38;
      halo(ctx, '#ffffff', wx(S.tx), T + S.ty, 4 + k * 6, 0.4 + k * 0.5);
    }
    // удар щитом: раскалённый край
    if (this.state === 3 && this.windup > 0) halo(ctx, '#ffb03d', wx(-6), T - 14, 14, 0.3 + (1 - this.windup / 30) * 0.4);
    void p;
  }
}

/** Щупальце тьмы из пола: шипастое, извивается, на кончике — коготь с глазом. */
function drawTentacle(ctx: CanvasRenderingContext2D, tx: number, fy: number, h: number, t: number, seed: number): void {
  if (h < 1) return;
  const n = Math.max(2, Math.round(h / 3));
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const yy = fy - k * h;
      const xx = tx + Math.sin(t * 0.25 + k * 4 + seed) * 3 * k;
      const w = Math.max(2, Math.round(10 - k * 6));
      if (pass === 0) {
        ctx.fillStyle = '#05020a';
        ctx.fillRect(Math.round(xx - w / 2) - 1, Math.round(yy) - 2, w + 2, 5);
        continue;
      }
      ctx.fillStyle = i % 2 ? '#1a0a2a' : '#2a1048';
      ctx.fillRect(Math.round(xx - w / 2), Math.round(yy) - 1, w, 4);
      ctx.fillStyle = '#a88cff';
      ctx.fillRect(Math.round(xx - w / 2), Math.round(yy) - 1, 1, 4);
      // шипы
      if (i % 3 === 1 && k < 0.85) {
        ctx.fillStyle = '#c8b8e8';
        const s = i % 2 ? 1 : -1;
        ctx.fillRect(Math.round(xx + s * (w / 2 + 1)) - (s < 0 ? 1 : 0), Math.round(yy), 2, 1);
      }
    }
  // коготь и глаз на кончике
  const ex = Math.round(tx + Math.sin(t * 0.25 + 4 + seed) * 3);
  const ey = Math.round(fy - h);
  ctx.fillStyle = '#05020a';
  ctx.fillRect(ex - 3, ey - 3, 7, 5);
  ctx.fillStyle = '#f4ecd8';
  ctx.fillRect(ex - 2, ey - 2, 5, 3);
  ctx.fillStyle = '#ff3d8b';
  ctx.fillRect(ex, ey - 2, 2, 3);
  ctx.fillStyle = '#e8dcf0';
  ctx.fillRect(ex - 3, ey - 6, 1, 3);
  ctx.fillRect(ex + 3, ey - 6, 1, 3);
  ctx.fillRect(ex, ey - 7, 1, 4);
}

// ─────────────────────────────────────────────────────────────
// 5. Сердце тьмы — видно только в свете; телепорт, щупальца из пола.
export class DarkHeart extends Boss {
  readonly bossId = 'dark';
  protected override heavyStates: readonly number[] = [3];
  readonly title = 'Сердце тьмы';
  readonly sub = 'Те, кого никто не ждал';
  override readonly color = '#a88cff';
  tentacles: { x: number; t: number }[] = [];
  alpha = 1;
  private readonly authoredExpedition: boolean;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty - 4, 26, 26, 36);
    this.flies = true;
    this.hidden = true;
    this.authoredExpedition = expedition && !atlas && !p.rush && isAuthoredFannDark(p.def);
    if (this.authoredExpedition) this.touchDamage=0;
  }
  private combatFloor(p: Play): number {
    return this.authoredExpedition ? DARK_ARENA.floor * TILE : p.map.ph - 32;
  }

  override shouldWake(p: Play): boolean {
    return this.authoredExpedition ? darkWake(p.player,p.save.flags) : super.shouldWake(p);
  }

  override update(p: Play): void {
    super.update(p);
    if (this.authoredExpedition) {
      // Zero-damage calls still stagger in Play. Suppress contact itself
      // until the introduction ends and while the teleport is invisible.
      this.touchDamage=!this.awake || this.introT>0 || this.dyingT>0 || this.alpha<.18 ? 0 : 1;
    }
  }

  protected override grantVictoryCoins(p: Play): void {
    // Don't orphan the original reward as drops if the player closes during victory.
    if (this.authoredExpedition) p.save.coins += 40;
    else super.grantVictoryCoins(p);
  }

  override idle(): void {
    this.y = this.homeY + Math.sin(this.animT * 0.04) * 5;
  }
  override fight(p: Play): void {
    const pl = p.player;
    const authored=this.authoredExpedition, floor=this.combatFloor(p), previous=p.ents.length;
    // щупальца
    for (const t of this.tentacles) {
      t.t++;
      if (t.t > 40 && t.t < 70 && Math.abs(pl.cx - t.x) < 10 && pl.y + pl.body.h > floor - 44) p.damage(1, t.x);
    }
    this.tentacles = this.tentacles.filter((t) => t.t < 80);
    switch (this.state) {
      case 0: {
        const target = pl.cx + Math.cos(this.stateT * 0.02) * 90;
        const tx = authored ? darkArenaX(target, this.w) : target;
        const ty = (authored ? floor - 78 : 128) + Math.sin(this.stateT * 0.03) * 22;
        this.x += (tx - this.cx) * 0.02;
        this.y += (ty - this.cy) * 0.02;
        if (this.stateT > 100 - this.phase * 15) {
          const r = p.rng.next();
          const moths = p.ents.filter((e) => e instanceof BossShot && e.homing > 0 && !e.dead).length;
          if (moths === 0 && p.rng.chance(0.3)) {
            this.setState(4);
            this.tell(34, 1.4);
          } else {
            this.setState(r < 0.4 ? 1 : r < 0.75 ? 2 : 3);
            this.tell(34, 0.4);
          }
        }
        break;
      }
      case 4:
        // мотыльки тьмы: летят за героем, пока их не собьёшь или не уведёшь в стену
        if (this.stateT === 34) {
          for (let i = 0; i < this.phase; i++) {
            const a = -Math.PI / 2 + (i - (this.phase - 1) / 2) * 0.9;
            p.ents.push(new BossShot(this.cx + Math.cos(a) * 14, this.cy + Math.sin(a) * 14, Math.cos(a) * 1.4, Math.sin(a) * 1.4, '#d8b8ff', 4, 0, false, 340, 0.04));
          }
          sound.sfx('zap', 1.4, 0.6);
        }
        if (this.stateT > 64) this.setState(0);
        break;
      case 1:
        // щупальца из пола под героем
        if (this.stateT === 30) {
          for (let i = 0; i < this.phase; i++) {
            const x=pl.cx + (i - (this.phase - 1) / 2) * 36;
            const at=authored ? darkArenaX(x,22) : x;
            if (!authored || !this.tentacles.some(t=>t.t===0 && Math.abs(t.x-at)<12))
              this.tentacles.push({x:at,t:0});
          }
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
          this.x = authored ? darkArenaX(this.cx, this.w) - this.w/2 : Math.max(20, Math.min(p.map.pw - 40, this.x));
          this.y = authored ? Math.max(TILE+9,Math.min(floor-60,pl.cy-60)) : pl.cy-60;
        }
        if (this.stateT > 24) this.alpha = Math.min(1, (this.stateT - 24) / 10);
        if (this.stateT === 40) for (let i = -1; i <= 1; i++) this.shotAt(p, this.cx, this.cy, 2.8, i * 0.2, 3);
        if (this.stateT > 60) {
          this.alpha = 1;
          this.setState(0);
        }
        break;
    }
    if (authored) for (let i=previous;i<p.ents.length;i++) {
      const shot=p.ents[i];
      if (shot instanceof BossShot) shot.horizontalBounds=DARK_SHOT_BOUNDS;
    }
  }
  /** Смена фазы обрывает приём — и телепорт тоже: проявиться, иначе он бьёт невидимым до следующего скачка. */
  override onPhase(_p: Play): void {
    this.alpha = 1;
  }
  /** Виден ли он: в свете героя, когда замахивается (тьма вспыхивает) и в агонии — гибель видна целиком. */
  private seen(p: Play): boolean {
    return this.isLit(p) || this.windup > 0 || this.dyingT > 0;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    this.mark(x, y);
    const t = this.animT;
    // щупальца из пола: сначала трещина и глаза в ней, потом шипастое щупальце
    const floor = this.combatFloor(p) + (y - this.y);
    for (const tn of this.tentacles) {
      const tx = Math.round(tn.x + (x - this.x));
      const fy = Math.round(floor);
      if (tn.t < 40) {
        const k = tn.t / 40;
        // трещина ширится
        const half = Math.round(3 + k * 9);
        ctx.fillStyle = '#05020a';
        ctx.fillRect(tx - half, fy - 1, half * 2, 2);
        ctx.fillStyle = '#a88cff';
        ctx.globalAlpha = 0.4 + k * 0.5;
        for (let i = -half; i < half; i += 2) if (noise(i, tn.x) > 0.4) ctx.fillRect(tx + i, fy - 1 - (noise(i, 3) > 0.7 ? 1 : 0), 1, 1);
        ctx.globalAlpha = 1;
        // глаза из щели: моргают всё чаще
        if (tn.t % (k > 0.6 ? 4 : 8) < (k > 0.6 ? 3 : 5)) {
          ctx.fillStyle = '#ff3d8b';
          ctx.fillRect(tx - 4, fy - 3, 2, 2);
          ctx.fillRect(tx + 2, fy - 3, 2, 2);
        }
        if (this.authoredExpedition) {
          // Unlike the cracks in the rock behind it, the warning marks the
          // actual 20px strike zone at the player's feet, even with no light.
          ctx.fillStyle = '#261827';
          ctx.fillRect(tx-11,fy-4,22,4);
          ctx.fillStyle = '#ffcb82';
          ctx.fillRect(tx-10,fy-2,20,1);
          ctx.fillRect(tx-10,fy-6,2,5);
          ctx.fillRect(tx+8,fy-6,2,5);
          ctx.fillStyle = '#ffe5ac';
          ctx.fillRect(tx-10,fy-6,2,1);
          ctx.fillRect(tx+8,fy-6,2,1);
        }
        // камешки подпрыгивают
        ctx.fillStyle = '#3a2a4a';
        for (let i = 0; i < 3; i++) ctx.fillRect(tx - 6 + i * 6, fy - 2 - Math.round(Math.abs(Math.sin(tn.t * 0.5 + i)) * 2 * k), 1, 1);
      } else {
        const h = Math.min(44, (tn.t - 40) * 6) * (tn.t > 66 ? (80 - tn.t) / 14 : 1);
        drawTentacle(ctx, tx, fy, h, tn.t, tn.x);
      }
    }
    if (!this.seen(p)) {
      // во тьме: только глаза и редкие отблески контура
      ctx.globalAlpha = 0.12 * this.alpha;
      ctx.fillStyle = '#4a2080';
      ring(ctx, x + this.w / 2, y + this.h / 2, 13 + Math.sin(t * 0.15) * 1.5, 24);
      ctx.globalAlpha = this.alpha;
      this.renderEyes(ctx, x + 6, y + 6);
      ctx.globalAlpha = 1;
      return;
    }
    ctx.globalAlpha = this.dyingT > 0 ? 1 : this.alpha; // убит посреди телепорта — гибель всё равно видна
    const W = this.white;
    const col = (c: string): string => (W ? '#ffffff' : c);
    const cx = Math.round(x + this.w / 2) + this.quake;
    const cy = Math.round(y + this.h / 2);
    // сердце бьётся: два удара и пауза
    const bt = t % 50;
    const beat = bt < 4 ? 2 : bt < 8 ? 0 : bt < 11 ? 1 : 0;
    // при гибели сжимается: отростки втягиваются, тело съёживается к точке
    const shrink = this.dyingT > 0 ? Math.min(1, this.dyingT / 100) : 0;
    const r = Math.max(3, Math.round((11 + beat + (this.windup > 0 ? 1 : 0)) * (1 - shrink * 0.7)));
    // отростки: шипастые лапы во все стороны, извиваются
    const n = 7 + this.phase;
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + Math.sin(t * 0.02 + i) * 0.2 + t * 0.01;
        const len = (14 + ((i * 5) % 7) + Math.sin(t * 0.07 + i * 1.7) * 3 + (this.windup > 0 ? 4 : 0)) * (1 - shrink);
        for (let j = 0; j <= 10; j++) {
          const k = j / 10;
          const a = a0 + Math.sin(t * 0.09 + i + k * 3) * 0.5 * k;
          const d = r - 2 + k * len;
          const sx = cx + Math.cos(a) * d;
          const sy = cy + Math.sin(a) * d;
          const w = Math.max(1, Math.round(5 - k * 4));
          if (pass === 0) {
            ctx.fillStyle = '#05020a';
            ctx.fillRect(Math.round(sx - w / 2) - 1, Math.round(sy - w / 2) - 1, w + 2, w + 2);
          } else {
            ctx.fillStyle = col(j > 8 ? '#ff3d8b' : j > 6 ? '#6a3aa8' : '#3a1860');
            ctx.fillRect(Math.round(sx - w / 2), Math.round(sy - w / 2), w, w);
          }
        }
      }
    // тёмная плоть с фиолетовой кромкой
    ctx.fillStyle = '#05020a';
    disc(ctx, cx, cy, r + 1);
    ctx.fillStyle = col('#6a3aa8');
    disc(ctx, cx, cy, r);
    ctx.fillStyle = col('#2a1048');
    disc(ctx, cx + 1, cy + 1, r - 1);
    ctx.fillStyle = col('#3a1860');
    disc(ctx, cx - 1, cy - 2, r - 4);
    // жилы — тлеют фиолетовым (ярче в glow)
    if (!W) {
      ctx.fillStyle = '#4a2080';
      for (let i = 0; i < 4 + this.phase; i++) crack(ctx, cx, cy, i * 1.7 + 0.3, r - 1, 70 + i);
    }
    // малые глаза: со второй фазы раскрываются по телу
    const eyes = this.phase === 1 ? 0 : this.phase === 2 ? 3 : 5;
    for (let i = 0; i < eyes; i++) {
      const a = (i / eyes) * Math.PI * 2 + 0.6;
      const ex = Math.round(cx + Math.cos(a) * (r - 4));
      const ey = Math.round(cy + Math.sin(a) * (r - 4));
      const blink = (t + i * 37) % 120 < 5;
      ctx.fillStyle = '#05020a';
      ctx.fillRect(ex - 2, ey - 1, 4, 3);
      if (!blink) {
        ctx.fillStyle = col('#f4ecd8');
        ctx.fillRect(ex - 1, ey - 1, 3, 2);
        ctx.fillStyle = col('#ff3d8b');
        ctx.fillRect(ex, ey - 1, 1, 2);
      }
    }
    // главный глаз: следит за героем, в замахе зрачок сужается
    const dx = Math.max(-3, Math.min(3, (p.player.cx - this.cx) / 30));
    const dy = Math.max(-2, Math.min(2, (p.player.cy - this.cy) / 40));
    ctx.fillStyle = '#05020a';
    ctx.fillRect(cx - 8, cy - 5, 16, 10);
    ctx.fillStyle = col('#f4ecd8');
    ctx.fillRect(cx - 7, cy - 4, 14, 8);
    ctx.fillRect(cx - 8, cy - 2, 16, 4);
    ctx.fillStyle = col('#c8b8d8');
    ctx.fillRect(cx - 7, cy + 3, 14, 1);
    const ix = Math.round(cx + dx);
    const iy = Math.round(cy + dy);
    ctx.fillStyle = col(this.phase === 3 ? '#ff2a4a' : '#ff3d8b');
    ctx.fillRect(ix - 3, iy - 3, 6, 6);
    ctx.fillStyle = col('#ffd0e0');
    ctx.fillRect(ix - 3, iy - 3, 2, 1);
    ctx.fillStyle = '#000000';
    if (this.windup > 0) ctx.fillRect(ix, iy - 3, 1, 6);
    else ctx.fillRect(ix - 1, iy - 2, 2, 4);
    // веко сверху — тяжёлое, подрагивает
    ctx.fillStyle = col('#1a0830');
    ctx.fillRect(cx - 8, cy - 5, 16, this.dyingT > 0 ? Math.min(10, 2 + Math.round(shrink * 9)) : this.windup > 0 ? 1 : 2 + (t % 200 < 6 ? 5 : 0));
    // кольцо сфер: копятся вокруг до залпа
    if (this.state === 2 && this.stateT < 34) {
      const k = this.stateT / 34;
      const m = 8 + this.phase * 2;
      ctx.fillStyle = col(this.color);
      for (let i = 0; i < m; i++) {
        const a = (i / m) * Math.PI * 2 + t * 0.05;
        const d = r + 4 + (1 - k) * 18;
        disc(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.5 + k * 1.5);
      }
    }
    // мотыльки выбираются наружу
    if (this.state === 4 && this.stateT < 34) {
      for (let i = 0; i < this.phase; i++) {
        const a = -Math.PI / 2 + (i - (this.phase - 1) / 2) * 0.9;
        const k = this.stateT / 34;
        drawMoth(ctx, cx + Math.cos(a) * (r - 2 + k * 6), cy + Math.sin(a) * (r - 2 + k * 6), Math.cos(a), t + i * 5, '#d8b8ff');
      }
    }
    ctx.globalAlpha = 1;
    this.bang(ctx, cx, cy - r - 10);
  }
  /** Гибель: тьму затягивает внутрь — пылинки летят к сердцу, оно съёживается, веко смыкается, хлопок. */
  protected override deathFx(ctx: CanvasRenderingContext2D, _p: Play, cx: number, cy: number, k: number): void {
    const t = this.dyingT;
    halo(ctx, '#a88cff', cx, cy, 50 * (1 - k * 0.7) + 8, 0.3 + k * 0.3);
    ctx.fillStyle = '#d8c8ff';
    for (let i = 0; i < 30; i++) {
      const q = ((t * 1.1 + noise(i, 61) * 40) % 40) / 40;
      const a = noise(i, 62) * Math.PI * 2 + q * 0.8;
      const d = (1 - q) * (40 + noise(i, 63) * 50);
      ctx.globalAlpha = q * 0.9;
      ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), i % 4 ? 1 : 2, 1);
    }
    // кольца сходятся к центру
    ctx.fillStyle = '#a88cff';
    for (let j = 0; j < 2; j++) {
      const q = ((t + j * 20) % 40) / 40;
      ctx.globalAlpha = 0.5 * q;
      ring(ctx, cx, cy, 6 + (1 - q) * 44, 36);
    }
    this.pop(ctx, cx, cy, k, 0.88, '#a88cff', '#ff3d8b', 90);
  }
  override renderEyes(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // во тьме: пара больших глаз и несколько малых — то открываются, то гаснут
    const t = this.animT;
    const c = this.windup > 0 ? '#ff3d8b' : '#a88cff';
    const ex = x + 7 + Math.round(Math.sin(t * 0.02) * 1);
    ctx.fillStyle = c;
    if (t % 160 > 5) {
      ctx.fillRect(ex - 4, y + 6, 3, 1);
      ctx.fillRect(ex + 2, y + 6, 3, 1);
      ctx.fillRect(ex - 3, y + 7, 1, 1);
      ctx.fillRect(ex + 3, y + 7, 1, 1);
    }
    for (let i = 0; i < this.phase + 1; i++) {
      if ((t + i * 53) % 140 > 70) continue;
      ctx.fillRect(x + 7 + Math.round(Math.cos(i * 2.3) * 11), y + 7 + Math.round(Math.sin(i * 2.3) * 9), 1, 1);
    }
  }
  protected override glow(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const t = this.animT;
    const cx = Math.round(x + this.w / 2) + this.quake;
    const cy = Math.round(y + this.h / 2);
    // щупальца: телеграф светится из трещины, кончики — розовым
    const floor = Math.round(this.combatFloor(p) + (y - this.y));
    for (const tn of this.tentacles) {
      const tx = Math.round(tn.x + (x - this.x));
      if (tn.t < 40) {
        const k = tn.t / 40;
        halo(ctx, '#a88cff', tx, floor, 8 + k * 12, 0.25 + k * 0.45);
        ctx.globalAlpha = 0.15 + k * 0.25;
        ctx.fillStyle = '#a88cff';
        ctx.fillRect(tx - 5, floor - 44, 10, 44);
      } else {
        const h = Math.min(44, (tn.t - 40) * 6) * (tn.t > 66 ? (80 - tn.t) / 14 : 1);
        halo(ctx, '#ff3d8b', tx, floor - h + 3, 8, 0.6);
      }
    }
    const a = this.dyingT > 0 ? 1 : this.alpha;
    if (!this.seen(p)) {
      // во тьме его выдают только глаза, стук сердца и пылинки, что кружат вокруг —
      // ровно столько, чтобы на тусклом экране было ясно, где он, но не как он выглядит
      const c = this.windup > 0 ? '#ff3d8b' : '#a88cff';
      const ex = x + 6 + 7 + Math.round(Math.sin(t * 0.02) * 1);
      if (t % 160 > 5) {
        halo(ctx, c, ex, y + 6 + 6, 9, 0.6 * a);
        ctx.globalAlpha = 0.9 * a;
        ctx.fillStyle = c;
        ctx.fillRect(ex - 4, y + 12, 3, 1);
        ctx.fillRect(ex + 2, y + 12, 3, 1);
        ctx.fillRect(ex - 3, y + 13, 1, 1);
        ctx.fillRect(ex + 3, y + 13, 1, 1);
      }
      const bt = t % 50;
      const beat = bt < 4 ? 1 : bt < 11 && bt >= 8 ? 0.6 : 0;
      ctx.globalAlpha = (0.1 + beat * 0.18) * a;
      ctx.fillStyle = '#a88cff';
      ring(ctx, cx, cy, 13 + beat * 2, 28);
      ctx.fillStyle = '#d8c8ff';
      for (let i = 0; i < 5; i++) {
        const ang = t * (0.03 + i * 0.006) + i * 1.26;
        const d = 15 + Math.sin(t * 0.05 + i * 2) * 3;
        ctx.globalAlpha = (0.35 + 0.3 * Math.sin(t * 0.1 + i)) * a;
        ctx.fillRect(Math.round(cx + Math.cos(ang) * d), Math.round(cy + Math.sin(ang) * d * 0.8), 1, 1);
      }
      return;
    }
    // аура тьмы: фиолетовое свечение, бьётся с сердцем
    const bt = t % 50;
    const beat = bt < 4 ? 1 : bt < 11 && bt >= 8 ? 0.6 : 0;
    halo(ctx, this.phase === 3 ? '#ff3d8b' : '#a88cff', cx, cy, 30 + beat * 6, (0.25 + beat * 0.2) * a);
    ctx.globalAlpha = 0.35 * a;
    ctx.fillStyle = '#c8a8ff';
    ring(ctx, cx, cy, 11.5 + beat * 1.5, 40);
    // жилы
    ctx.globalAlpha = (0.4 + beat * 0.4) * a;
    ctx.fillStyle = this.phase === 3 ? '#ff5aa8' : '#c8a8ff';
    for (let i = 0; i < 4 + this.phase; i++) crack(ctx, cx, cy, i * 1.7 + 0.3, 10, 70 + i);
    // зрачок
    const dx = Math.max(-3, Math.min(3, (p.player.cx - this.cx) / 30));
    const dy = Math.max(-2, Math.min(2, (p.player.cy - this.cy) / 40));
    halo(ctx, '#ff3d8b', cx + dx, cy + dy, this.windup > 0 ? 10 : 6, 0.6 * a);
    this.cue(cx + dx, cy + dy);
    // телепорт: тьма рвётся полосами
    if (this.state === 3 && this.alpha < 1 && this.dyingT === 0) {
      ctx.fillStyle = '#a88cff';
      for (let i = 0; i < 8; i++) {
        const k = 1 - this.alpha;
        ctx.globalAlpha = 0.6 * k;
        const sy = cy - 14 + i * 4;
        const off = Math.round((noise(i, t >> 1) - 0.5) * 30 * k);
        ctx.fillRect(cx - 12 + off, sy, 24, 1);
      }
    }
  }
  override lights(p: Play): void {
    if (this.windup > 0) p.lightLayer.add(this.cx, this.cy, 40, this.color, 0.5);
    for (const tn of this.tentacles) if (tn.t < 40) p.lightLayer.add(tn.x, this.combatFloor(p)-2, 18 + tn.t * 0.4, '#a88cff', 0.4);
  }
}

// ─────────────────────────────────────────────────────────────
// 6. Дух барса — прыжки-атаки, ледяные иглы, двойники.
export class Leopard extends Boss {
  readonly bossId = 'leopard';
  protected override heavyStates: readonly number[] = [1];
  readonly title = 'Дух барса';
  readonly sub = 'Снег помнит его следы';
  override readonly color = '#9ae8ff';
  ghosts: { x: number; y: number; f: number; t: number; pose: LeoPose }[] = [];
  private iced = false;
  /** Поза рисунка: каждый кадр перетекает к той, что нужна сейчас. */
  private leo: LeoPose | null = null;
  private poseT = -1;
  /** Куда шагнул за прошлый кадр относительно взгляда: +1 вперёд, −1 пятится, 0 стоит. */
  private stepDir = 0;
  private prevX = 0;
  /** Кадры после приземления: распластался на снегу. */
  private landT = 0;
  /** Опорные точки последнего рисунка — для света, дыхания и следов когтей. */
  private an: LeoAnchors | null = null;
  private readonly authoredPeak: boolean;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 40, 22, 46);
    this.authoredPeak=expedition&&!atlas&&!p.rush&&isAuthoredPamirPeak(p.def);
    if(this.authoredPeak)this.touchDamage=0;
  }

  override shouldWake(p: Play): boolean {
    return this.authoredPeak ? pamirPeakWake(p.player,p.save) : super.shouldWake(p);
  }

  override update(p: Play): void {
    super.update(p);
    if(this.authoredPeak)this.touchDamage=!this.awake||this.introT>0||this.dyingT>0 ? 0 : 1;
  }

  protected override grantVictoryCoins(p: Play): void {
    if(this.authoredPeak)p.save.coins+=40;
    else super.grantVictoryCoins(p);
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    for (const g of this.ghosts) g.t++;
    this.ghosts = this.ghosts.filter((g) => g.t < 16);
    const moved = this.x - this.prevX;
    this.stepDir = Math.abs(moved) > 0.3 ? Math.sign(moved) * this.facing : 0;
    this.prevX = this.x;
    if (this.landT > 0) this.landT--;
    const f = this.facing;
    const floor = this.y + this.h;
    /** Снег из-под лап: n хлопьев от точки dx (в системе «вперёд = f»), летят назад и вверх. */
    const snow = (dx: number, n: number, back: number, up: number): void => {
      for (let i = 0; i < n; i++)
        p.parts.spawn(this.cx + f * dx + p.vrng.range(-3, 3), floor - 1, -f * p.vrng.range(0.2, back), -p.vrng.range(0.3, up), p.vrng.range(14, 26), i % 3 ? '#ffffff' : '#bfefff', 1, 0.12, PK.SQUARE);
    };
    if (!this.onGround(p) || this.vy !== 0) {
      const [hx, hy] = this.move(p, this.vx, this.vy);
      this.vy = Math.min(this.vy + 0.32, 7);
      if (hy) this.vy = 0;
      if (hx) this.vx = 0;
    }
    if (this.animT % 3 === 0 && (Math.abs(this.vx) > 2 || this.vy < 0) && this.leo) this.ghosts.push({ x: this.x, y: this.y, f: this.facing, t: 0, pose: this.leo });
    switch (this.state) {
      case 0:
        this.facing = dx > 0 ? 1 : -1;
        this.vx *= 0.8;
        if (Math.abs(dx) > 70) this.move(p, this.facing * (1 + this.phase * 0.3), 0);
        else if (Math.abs(dx) < 40) this.move(p, -this.facing * 1.2, 0);
        if (this.stateT > 60 - this.phase * 10) {
          const r = p.rng.next();
          if (!this.iced && p.rng.chance(0.28)) {
            this.iced = true;
            this.setState(5);
            this.tell(30, 1.6);
          } else {
            this.iced = false;
            this.setState(r < 0.5 ? 1 : r < 0.8 ? 2 : 3);
            this.tell((this.state as number) === 1 ? 28 : 30, 1.3);
          }
        }
        break;
      case 5:
        // ледяной след: пробегает через арену, и там, где прошёл, из пола встают шипы
        if (this.stateT >= 30 && this.stateT < 60) {
          const [hx] = this.move(p, this.facing * 5.2, 0);
          if ((this.stateT - 30) % 8 === 4 && this.onGround(p)) p.ents.push(new IcePatch(this.cx - this.facing * 22, this.y + this.h, '#bfefff', this.phase === 3 ? 230 : 180));
          if (hx) this.stateT = 60;
          if (this.stateT % 4 === 0) snow(-18, 2, 1.6, 1.4);
        }
        if (this.stateT === 30) {
          sound.sfx('dash', 1.1);
          snow(-14, 8, 2.4, 2);
        }
        if (this.stateT === 60) this.landT = 12;
        if (this.stateT > 74) this.setState(4);
        break;
      case 1:
        // прыжок на героя
        if (this.stateT === 28) {
          this.vx = Math.max(-5, Math.min(5, (pl.cx - this.cx) / 30));
          this.vy = -6.2;
          sound.sfx('growl', 1.2);
          snow(-14, 9, 2.2, 2.4);
        }
        if (this.stateT > 30 && this.onGround(p) && this.vy === 0) {
          p.shake(3, 8);
          // приземление: снег веером в обе стороны
          this.landT = 14;
          snow(16, 8, -2.4, 2.2);
          snow(-16, 8, 2.4, 2.2);
          if (this.phase >= 2) for (const s of [-1, 1]) p.ents.push(new Shockwave(this.cx + s * 12 - 5, this.y + this.h, s, 2.6, this.color));
          this.setState(4);
        }
        break;
      case 2:
        // ледяные иглы сверху
        if (this.stateT >= 30 && (this.stateT - 30) % 8 === 0 && this.stateT < 30 + 8 * (3 + this.phase * 2)) {
          const aim = pl.cx + p.rng.range(-90, 90);
          const x0 = this.authoredPeak ? pamirPeakShotX(aim) : p.map.clampX(aim, 8);
          const spike = new BossShot(x0, Math.max(20, p.map.ceilingAbove(x0, 8, pl.y) + 2), 0, 1, '#d8f8ff', 3, 0.15);
          if(this.authoredPeak)spike.horizontalBounds=PAMIR_PEAK_SHOT_BOUNDS;
          p.ents.push(spike);
          sound.sfx('crystal', 1.5, 0.5);
        }
        // рёв: морозный выдох столбом вверх
        if (this.stateT >= 30 && this.stateT < 30 + 8 * (3 + this.phase * 2) && this.stateT % 2 === 0)
          p.parts.spawn(this.cx + f * 12 + p.vrng.range(-2, 2), this.y - 14, f * p.vrng.range(-0.2, 0.7), -p.vrng.range(1, 2.4), p.vrng.range(18, 30), this.stateT % 4 ? '#d8f8ff' : '#ffffff', 1, -0.01, PK.GLOW, 0.8);
        if (this.stateT > 30 + 8 * (3 + this.phase * 2) + 10) this.setState(4);
        break;
      case 3:
        // рывок-когти
        if (this.stateT >= 30 && this.stateT < 56) {
          const [hx] = this.move(p, this.facing * 5.5, 0);
          if (hx) this.stateT = 56;
          if (this.stateT % 4 === 0) snow(-18, 2, 1.8, 1.6);
        }
        if (this.stateT === 30) {
          sound.sfx('dash', 0.8);
          snow(-14, 8, 2.6, 2);
        }
        if (this.stateT === 56) this.landT = 12;
        if (this.stateT > 70) this.setState(4);
        break;
      case 4:
        // переводит дух: пар из пасти
        if (this.stateT % 12 === 6) p.parts.spawn(this.cx + f * 22, floor - 12, f * 0.4, -0.3, 22, '#d8f8ff', 1, -0.005, PK.GLOW, 0.5);
        if (this.stateT > 30 - this.phase * 5) this.setState(0);
        break;
    }
  }
  /** Какая поза нужна сейчас. */
  private want(): LeoPose {
    const t = this.animT;
    const bump = (P: LeoPose, i: number, d: number): void => void (P[i] = P[i]! + d);
    if (this.dyingT > 0) return LEO.tired;
    if (this.vy !== 0) {
      // в воздухе тело следует за дугой прыжка: вверх — вытянут — вниз
      const k = Math.max(-1, Math.min(1, this.vy / 4.5));
      return k < 0 ? mixPose(LEO.apex, LEO.leapUp, -k) : mixPose(LEO.apex, LEO.leapDown, k);
    }
    if (this.windup > 0) {
      if (this.state === 1) {
        // перед прыжком круп ходит из стороны в сторону — как у кошки
        const P = LEO.crouch.slice();
        bump(P, 0, Math.sin(t * 0.9) * 1.3);
        bump(P, 1, Math.abs(Math.sin(t * 0.9)) * -0.8);
        return P;
      }
      if (this.state === 2) return LEO.inhale;
      if (this.state === 3) {
        // скребёт снег передней лапой
        const P = LEO.scrape.slice();
        const k = (t % 12) / 12;
        bump(P, 16, 3 - k * 7);
        bump(P, 17, k < 0.3 ? -3 : 2);
        return P;
      }
      if (this.state === 5) return LEO.sniff;
    }
    switch (this.state) {
      case 1:
        return LEO.crouch;
      case 2: {
        const P = LEO.roar.slice();
        bump(P, 7, Math.sin(t * 0.8) * 0.06);
        bump(P, 3, Math.sin(t * 0.8) * 0.5);
        return P;
      }
      case 3:
        return this.stateT < 30 ? LEO.scrape : this.stateT < 56 ? gallopPose(t) : LEO.land;
      case 5:
        return this.stateT < 30 ? LEO.sniff : this.stateT < 60 ? gallopPose(t) : LEO.land;
      case 4: {
        if (this.landT > 0) return LEO.land;
        const P = LEO.tired.slice();
        bump(P, 1, Math.sin(t * 0.16) * 0.8);
        bump(P, 3, Math.sin(t * 0.16) * 1.2);
        return P;
      }
    }
    if (this.stepDir !== 0) return walkPose(t, this.stepDir);
    const P = LEO.idle.slice();
    bump(P, 1, Math.sin(t * 0.08) * 0.5);
    bump(P, 3, Math.sin(t * 0.08 + 0.6) * 0.7);
    bump(P, 6, Math.sin(t * 0.05) * 0.7);
    return P;
  }
  /** Текущая поза: раз в кадр подтягивается к нужной — движения перетекают, а не щёлкают. */
  private posed(): LeoPose {
    if (this.poseT !== this.animT || !this.leo) {
      const w = this.want();
      this.leo = this.leo ? mixPose(this.leo, w, 0.38) : w;
      this.poseT = this.animT;
    }
    return this.leo;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const ox = x - this.x;
    const oy = y - this.y;
    const t = this.animT;
    for (const g of this.ghosts) {
      ctx.globalAlpha = (1 - g.t / 16) * 0.4;
      drawLeo(ctx, Math.round(g.x + ox + this.w / 2), Math.round(g.y + oy + this.h), g.f, g.pose, { white: false, ghost: true, phase: this.phase, t, hot: false });
    }
    // при гибели дух тает: тело прозрачнеет, остаётся снежная пыль
    ctx.globalAlpha = this.dyingT > 0 ? Math.max(0.08, 1 - this.dyingT / 100) : 1;
    this.mark(x, y);
    this.an = drawLeo(ctx, Math.round(x + this.w / 2) + this.quake, Math.round(y + this.h), this.facing, this.posed(), {
      white: this.white,
      ghost: false,
      phase: this.phase,
      t,
      hot: this.windup > 0,
    });
    ctx.globalAlpha = 1;
    this.bang(ctx, x + this.w / 2, y - 10);
  }
  /** Гибель: дух рассыпается снегом — хлопья срываются с тела и уходят по ветру вверх. */
  protected override deathFx(ctx: CanvasRenderingContext2D, _p: Play, cx: number, cy: number, k: number): void {
    const t = this.dyingT;
    halo(ctx, '#bff8ff', cx, cy, 24 + k * 30, 0.25 + k * 0.3);
    const wind = -this.facing;
    for (let i = 0; i < 48; i++) {
      const t0 = noise(i, 71) * 90;
      if (t < t0) continue;
      const d = t - t0;
      if (d > 60) continue;
      const x0 = cx + (noise(i, 72) - 0.5) * this.w;
      const y0 = cy + (noise(i, 73) - 0.5) * this.h;
      ctx.globalAlpha = Math.max(0, 1 - d / 60);
      ctx.fillStyle = i % 4 ? '#ffffff' : '#9ae8ff';
      ctx.fillRect(Math.round(x0 + wind * d * (0.6 + noise(i, 74) * 0.8) + Math.sin(d * 0.15 + i) * 3), Math.round(y0 - d * (0.3 + noise(i, 75) * 0.4)), i % 5 ? 1 : 2, 1);
    }
    this.pop(ctx, cx, cy, k, 0.88, '#bff8ff', '#ffffff', 80);
  }
  protected override glow(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = this.facing;
    const cx = Math.round(x + this.w / 2) + this.quake;
    const base = Math.round(y + this.h);
    const t = this.animT;
    const a = this.an;
    const spirit = this.phase === 3 ? '#e8faff' : '#9ae8ff';
    if (a) {
      // дыхание духа над хребтом: редкие пряди тянутся назад и тают; с каждой фазой их больше и они выше
      a.back.forEach(([bx, by], i) => {
        if (this.phase === 1 && i % 2) return;
        const live = (t * 0.07 + i * 0.37) % 1;
        const len = 4 + this.phase * 2;
        for (let j = 0; j < len; j++) {
          const k = j / len;
          ctx.globalAlpha = (0.2 + 0.1 * this.phase) * (1 - k) * (1 - live * 0.6);
          ctx.fillStyle = j < 1 ? '#ffffff' : spirit;
          ctx.fillRect(bx - f * Math.round(j * 1.1 + live * 4 + Math.sin(t * 0.13 + i + j * 0.6) * 0.8), by - 1 - Math.round(j * 0.55 + live * 2), 1, 1);
        }
      });
      if (this.phase >= 2) {
        const mid = a.back[3] ?? a.eye;
        halo(ctx, spirit, mid[0], mid[1] + 6, 24, 0.03 * this.phase);
      }
      // иней на кончике хвоста
      halo(ctx, spirit, a.tailTip[0], a.tailTip[1], 5 + Math.sin(t * 0.3), 0.3 + 0.1 * this.phase);
      // розетки разгораются со второй фазы
      if (this.phase >= 2) {
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 0.1);
        ctx.fillStyle = spirit;
        for (const [sx, sy] of a.spots) ctx.fillRect(sx - 1, sy, 3, 1);
      }
      // глаз
      halo(ctx, '#9ae8ff', a.eye[0], a.eye[1], this.windup > 0 ? 7 : 3.5, this.windup > 0 ? 0.8 : 0.55);
      this.cue(a.eye[0], a.eye[1]);
      if (this.windup > 0) halo(ctx, '#ffffff', a.eye[0], a.eye[1], 2, 0.9);
      // рёв: из пасти бьёт свет
      if (this.state === 2 && this.windup === 0) halo(ctx, '#d8f8ff', a.mouth[0], a.mouth[1] - 3, 9 + Math.sin(t * 0.7) * 2, 0.5);
      // рывок-когти: перед мордой вспыхивают ледяные росчерки — три дуги, то сверху вниз, то снизу вверх
      if (this.state === 3 && this.stateT >= 30 && this.stateT < 58) {
        const k = ((this.stateT - 30) % 9) / 9;
        const flip = Math.floor((this.stateT - 30) / 9) % 2 ? -1 : 1;
        const ox = cx + f * 30;
        const oy = base - 11;
        for (let arc = 0; arc < 3; arc++) {
          const R = 9 + arc * 3;
          const a0 = -1.15 + k * 0.5;
          const a1 = -1.15 + Math.min(1, k * 2.2) * 2.3;
          for (let an = a0; an <= a1; an += 0.09) {
            ctx.globalAlpha = (1 - k) * (0.9 - arc * 0.2) * (0.4 + 0.6 * ((an - a0) / Math.max(0.01, a1 - a0)));
            ctx.fillStyle = arc === 0 ? '#ffffff' : '#bfefff';
            ctx.fillRect(Math.round(ox + f * (Math.cos(an) * R - 6)), Math.round(oy + flip * Math.sin(an) * R), arc === 0 ? 2 : 1, 1);
          }
        }
      }
    }
    // прыжок: пунктирная дуга до места приземления
    if (this.state === 1 && this.windup > 0) {
      const k = 1 - this.windup / 28;
      const vx = Math.max(-5, Math.min(5, (p.player.cx - this.cx) / 30));
      let px = cx;
      let py = base - 11;
      let vy = -6.2;
      ctx.fillStyle = '#bfefff';
      for (let i = 0; i < 70; i++) {
        px += vx;
        py += vy;
        vy = Math.min(vy + 0.32, 7);
        if (i % 3 === 0) {
          ctx.globalAlpha = (0.25 + k * 0.6) * (i < 6 ? i / 6 : 1);
          ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
        if (py >= base - 11 && vy > 0) break;
      }
      ctx.globalAlpha = 0.3 + k * 0.6;
      ctx.fillRect(Math.round(px) - 8, base - 1, 17, 1);
      ctx.fillRect(Math.round(px) - 3, base - 2, 7, 1);
    }
    // рывок-когти: шевроны по снегу
    if ((this.state === 3 || this.state === 5) && this.windup > 0) {
      const k = 1 - this.windup / 30;
      ctx.fillStyle = this.state === 5 ? '#bfefff' : '#ffffff';
      const ph = (t * 3) % 14;
      for (let i = 0; i < 12; i++) {
        const d = 24 + i * 14 + ph;
        ctx.globalAlpha = (0.2 + k * 0.6) * (1 - i / 12);
        for (let j = 0; j < 3; j++) {
          fr(ctx, f, cx, d - j, base - 4 + j, 1, 1);
          fr(ctx, f, cx, d - j, base - 4 - j, 1, 1);
        }
      }
    }
  }
  get grounded(): boolean {
    return this.vy === 0;
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 40, this.color, 0.12);
  }
}

/** Ладонь великой Тени: тень над колонной (телеграф) → удар сверху до пола → поднимается. */
/** Двойники Тени: сколько кадров первый проявляется, прежде чем сорваться. */
export const TWIN_TELL = 36;
/** Шаг между двойниками, кадры: полный прыжок успевает кончиться. */
const TWIN_GAP = 50;

const HAND_SIDES = [-1, 1] as const;

export class GiantHand extends Entity {
  life = 0;
  /** Колонна, от которой бот и человек должны уйти. */
  avoidX: number;
  readonly floor: number;
  constructor(
    x: number,
    floor: number,
    readonly color: string,
    readonly tell = 52,
    readonly battleBounds?: BattleSpan,
  ) {
    super();
    this.avoidX = battleBounds ? battleClamp(battleBounds,x,18) : x;
    this.floor = floor;
    this.w = 34;
    this.h = 30;
    this.x = this.avoidX - 17;
    this.y = -60;
    this.z = 3;
    this.touchDamage = 0;
  }
  /** Ладонь Тени — тяжёлый удар. */
  override touchHit(p: Play): number {
    return this.touchDamage * (p.rules.heavy ? 2 : 1);
  }
  override update(p: Play): void {
    this.life++;
    const T0 = this.tell;
    if (this.life === 1) sound.sfx('windup', 0.6, 0.9);
    if (this.life < T0) this.y = -40 + (this.life / T0) * 20;
    else if (this.life < T0 + 6) {
      this.y = -20 + ((this.life - T0) / 6) * (this.floor - this.h + 20);
      this.touchDamage = 1;
    } else if (this.life === T0 + 6) {
      this.y = this.floor - this.h;
      p.shake(6, 16);
      sound.sfx('slam', 0.8);
      p.ring(this.cx,this.floor,battleLight(this.battleBounds,this.cx,70),this.color,26);
      for (const s of [-1,1]) {
        const wx=this.cx+s*18-5;
        const safeX=this.battleBounds ? battleClamp(this.battleBounds,wx+5,5)-5 : wx;
        p.ents.push(new Shockwave(safeX,this.floor,s,2.4,this.color,this.battleBounds));
      }
      p.parts.burst(this.cx, this.floor - 2, 18, '#2a1a30', 3, p.rng, 30, 0.12, 2);
    } else if (this.life > T0 + 16) {
      this.touchDamage = 0;
      this.y -= 3;
    }
    if (this.life > T0 + 60) this.dead = true;
  }
  override lights(p: Play): void {
    const r=battleLight(this.battleBounds,this.avoidX,30+this.life*.5);
    if (this.life < this.tell && r>0) p.lightLayer.add(this.avoidX,this.floor-8,r,this.color,0.25+(this.life/this.tell)*0.4);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    beginBattleClip(ctx,this.battleBounds,x-this.x);
    const T0 = this.tell;
    const t = this.life;
    const cx = Math.round(x + this.w / 2);
    const floorY = Math.round(y - this.y + this.floor);
    const c = this.color;
    // телеграф: столб тусклого света и прицел на полу, сжимающийся до ширины ладони
    if (t < T0 + 6) {
      const k = Math.min(1, t / T0);
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.07 + k * 0.18;
      ctx.fillRect(cx - 17, 0, 34, floorY);
      ctx.globalAlpha = 0.25 + k * 0.45;
      ctx.fillRect(cx - 17, 0, 1, floorY);
      ctx.fillRect(cx + 16, 0, 1, floorY);
      const hw = Math.round(17 + (1 - k) * 34);
      ctx.globalAlpha = 0.5 + k * 0.5;
      for (const s of HAND_SIDES) {
        const ex = cx + s * hw;
        ctx.fillRect(s < 0 ? ex : ex - 6, floorY - 1, 7, 1);
        ctx.fillRect(ex, floorY - 5, 1, 4);
      }
      ctx.globalAlpha = 1;
      if (t % 10 < 6) {
        ctx.fillRect(cx - 1, floorY - 30, 3, 8);
        ctx.fillRect(cx - 1, floorY - 20, 3, 3);
      }
    }
    // после удара: трещины в полу, медленно гаснут
    if (t >= T0 + 6) {
      ctx.fillStyle = c;
      ctx.globalAlpha = Math.max(0, 1 - (t - T0 - 6) / 54) * 0.8;
      for (let i = 0; i < 4; i++) crack(ctx, cx + (i < 2 ? -6 : 6), floorY - 1, i < 2 ? Math.PI - 0.15 * i : 0.15 * (i - 2), 16 + i * 4, 40 + i);
      ctx.globalAlpha = 1;
    }
    // ладонь: тёмная, пальцы когтями вниз, кайма и прожилки светятся
    const hx = cx - 17;
    const hy = Math.round(y);
    const shape = (g: number): void => {
      ctx.fillRect(hx + 6 - g, hy - 200, 22 + g * 2, 202); // предплечье уходит за край экрана
      ctx.fillRect(hx + 2 - g, hy - 2 - g, 30 + g * 2, 3);
      ctx.fillRect(hx - g, hy + 1, 34 + g * 2, 14 + g);
      for (let i = 0; i < 4; i++) {
        const fl = i === 1 || i === 2 ? 11 : 8;
        ctx.fillRect(hx + 1 + i * 8 - g, hy + 15, 6 + g * 2, fl + g);
      }
    };
    ctx.fillStyle = c;
    shape(1);
    ctx.fillStyle = '#05020a';
    shape(0);
    // лохмотья рукава: дым по краям предплечья
    ctx.fillStyle = c;
    for (let i = 0; i < 10; i++) {
      const k = ((t * 0.8 + i * 11) % 26) / 26;
      ctx.globalAlpha = 0.6 * (1 - k);
      const s = i % 2 ? 1 : -1;
      ctx.fillRect(cx + s * (12 + Math.round(k * 5)), hy - 8 - i * 9 - Math.round(k * 6), 1, 2);
    }
    ctx.globalAlpha = 1;
    // костяшки и когти
    for (let i = 0; i < 4; i++) {
      const fx = hx + 1 + i * 8;
      const tip = hy + 15 + (i === 1 || i === 2 ? 11 : 8);
      ctx.fillStyle = '#1c0c24';
      ctx.fillRect(fx + 1, hy + 13, 4, 2);
      ctx.fillRect(fx + 1, hy + 20, 4, 1);
      ctx.fillStyle = '#ffd0e4';
      ctx.fillRect(fx + 1, tip, 4, 2);
      ctx.fillRect(fx + 2, tip + 2, 2, 2);
    }
    // прожилки от запястья к пальцам, свет бежит вниз
    const pulse = (t * 2) % 30;
    for (let i = 0; i < 3; i++) {
      const vx = hx + 9 + i * 8;
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(vx, hy - 20, 1, 22 + (i === 1 ? 10 : 8));
      ctx.fillRect(vx + (i === 1 ? 0 : i === 0 ? -1 : 1), hy + 6, 1, 6);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx, hy - 20 + pulse, 1, 3);
    }
    void p;
    endBattleClip(ctx,this.battleBounds);
  }
}

/** Великая Тень: правая половина силуэта [x, y] от верха капюшона; плечи — хребты. */
const GREAT_SHADOW = [
  0, 0, 8, 8, 18, 20, 27, 36, 33, 54, 36, 72, 44, 80, 56, 74, 64, 66, 72, 78, 84, 70, 96, 86, 110, 82, 124, 102, 138, 96, 150, 124, 160, 150, 166, 184, 170, 230,
];
/** Вершины хребтов на плечах — снежные гребни. */
const SHADOW_PEAKS = [64, 66, 84, 70, 110, 82, 138, 96];
const SIDES = [-1, 1] as const;
/** Запечённая великая Тень: размер холста, ось и отступ сверху, ядро и трещины. */
const GS_OX = 180;
const GS_OY = 8;
const GS_W = GS_OX * 2;
const GS_H = 290;
const GS_CORE = 130;
const GS_CR = 70;
let gsBake: { k: number; glow: HTMLCanvasElement; body: HTMLCanvasElement; rim: HTMLCanvasElement; cracks: HTMLCanvasElement } | null = null;

/** Слои великой Тени печём один раз: путь силуэта и трещины в кадре стоили бы несколько миллисекунд. */
function greatShadow(): NonNullable<typeof gsBake> {
  const k = bakeScale();
  if (gsBake && gsBake.k === k) return gsBake;
  const P = GREAT_SHADOW;
  const layer = (draw: (c: CanvasRenderingContext2D) => void, w = GS_W, h = GS_H): HTMLCanvasElement => {
    const cv = makeCanvas(w * k, h * k);
    const c = cv.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0);
    draw(c);
    return cv;
  };
  const path = (c: CanvasRenderingContext2D, grow: number): void => {
    const n = P.length;
    c.beginPath();
    c.moveTo(GS_OX - P[n - 2]! - grow, GS_OY + P[n - 1]!);
    for (let i = n - 2; i >= 0; i -= 2) c.lineTo(GS_OX - P[i]! - (i ? grow : 0), GS_OY + P[i + 1]! - (i ? 0 : grow));
    for (let i = 0; i < n; i += 2) c.lineTo(GS_OX + P[i]! + (i ? grow : 0), GS_OY + P[i + 1]! - (i ? 0 : grow));
    c.lineTo(GS_OX + P[n - 2]! + grow, GS_H);
    c.lineTo(GS_OX - P[n - 2]! - grow, GS_H);
    c.closePath();
  };
  gsBake = {
    k,
    glow: layer((c) => {
      c.fillStyle = '#ff3d8b';
      path(c, 4);
      c.fill();
    }),
    body: layer((c) => {
      c.fillStyle = '#07030c';
      path(c, 0);
      c.fill();
      // снежные шапки на плечах-хребтах: от вершины вниз по обоим склонам, рваный нижний край,
      // теневая сторона темнее; потом — пара языков снега в ложбинах
      for (let i = 0; i < SHADOW_PEAKS.length; i += 2) {
        const px = SHADOW_PEAKS[i]!;
        const py = SHADOW_PEAKS[i + 1]!;
        let j = 0;
        while (j < P.length && (P[j] !== px || P[j + 1] !== py)) j += 2;
        const lx = P[j - 2]!;
        const ly = P[j - 1]!;
        const rx = P[j + 2]!;
        const ry = P[j + 3]!;
        const depth = 7 + (i % 4);
        // точка на склоне на глубине d ниже вершины
        const onL = (d: number): number => px + ((lx - px) * d) / Math.max(1, ly - py);
        const onR = (d: number): number => px + ((rx - px) * d) / Math.max(1, ry - py);
        for (const s of SIDES) {
          for (let d = 0; d <= depth; d++) {
            const a = onL(d);
            const b = onR(d);
            const x0 = Math.min(a, b);
            const x1 = Math.max(a, b);
            // рваный край: нижние строки — зубцами
            const cut = d > depth - 3 ? noise(i * 31 + d, s) * (x1 - x0) * 0.6 : 0;
            const w = Math.max(1, Math.round(x1 - x0 - cut));
            const xs = GS_OX + s * (s > 0 ? x0 : x0 + w);
            c.globalAlpha = 0.9;
            c.fillStyle = '#e8d4e4';
            c.fillRect(Math.round(xs), GS_OY + py + d, w, 1);
            // теневая сторона (к центру арены)
            c.fillStyle = '#9a7a96';
            const sh = Math.max(1, Math.round(w * 0.35));
            c.fillRect(Math.round(s > 0 ? GS_OX + x0 : GS_OX - x0 - sh), GS_OY + py + d, sh, 1);
          }
          // искра на самой вершине
          c.fillStyle = '#ffffff';
          c.fillRect(GS_OX + s * px - (s > 0 ? 0 : 1), GS_OY + py, 1, 1);
          // языки снега ниже по склону
          c.fillStyle = '#c8b0c4';
          c.globalAlpha = 0.6;
          for (let k = 0; k < 3; k++) {
            const d = depth + 2 + k * 3;
            const x = s > 0 ? onR(d) - 1 - k : onL(d) + k;
            c.fillRect(Math.round(GS_OX + s * x) - (s > 0 ? 0 : 1), GS_OY + py + d, 1, 2);
          }
        }
      }
      // пустота под капюшоном
      c.globalAlpha = 1;
      c.fillStyle = '#010003';
      c.beginPath();
      c.ellipse(GS_OX, GS_OY + 54, 22, 26, 0, 0, Math.PI * 2);
      c.fill();
    }),
    rim: layer((c) => {
      c.strokeStyle = '#ff3d8b';
      c.lineWidth = 1;
      path(c, 0);
      c.stroke();
    }),
    cracks: layer(
      (c) => {
        c.fillStyle = '#ff7ab0';
        for (let i = 0; i < 7; i++) crack(c, GS_CR, GS_CR, i * 0.9 + 0.2, 30 + (i % 3) * 14, 90 + i);
      },
      GS_CR * 2,
      GS_CR * 2,
    ),
  };
  return gsBake;
}
const SHADE_POSE = { run: 0, crouch: 0 };
/** Кисти двойника в жесте, «вперёд = f» от плеча: передняя (ax, ay) и задняя (bx, by; 99 — висит вдоль тела). */
const GEST = { ax: 0, ay: 0, bx: 99, by: 0 };
function gest(ax: number, ay: number, bx = 99, by = 0): void {
  GEST.ax = ax;
  GEST.ay = ay;
  GEST.bx = bx;
  GEST.by = by;
}

// ─────────────────────────────────────────────────────────────
// 7. Тень Памира — тёмный двойник героя с его же умениями.
export class Shadow extends Boss {
  readonly bossId = 'shadow';
  protected override heavyStates: readonly number[] = [2];
  readonly title = 'Тень Памира';
  readonly sub = 'Всё, что ты взял, она взяла тоже';
  override readonly color = '#ff3d8b';
  trail: { x: number; y: number; t: number }[] = [];
  override phases = [0.66, 0.33];
  /** Великая Тень за ареной: 0 — нет, растёт до 1 со второй фазы. */
  rise = 0;
  handT = 0;
  floorY = 0;
  private mirrored = false;
  private readonly battleBounds?: BattleSpan;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 22, 80);
    this.floorY = this.y + this.h;
    if (expedition && !atlas && !p.rush && isAuthoredHisorThrone(p.def)) {
      this.battleBounds=HISOR_THRONE_ARENA_X;
      this.floorY=HISOR_THRONE_LAYOUT.arena.floor*TILE;
      this.touchDamage=0;
    }
  }

  private focusX(p:Play):number {
    return this.battleBounds ? HISOR_THRONE_LAYOUT.arena.focusX*TILE : p.map.pw/2;
  }

  override shouldWake(p:Play):boolean {
    return this.battleBounds ? hisorShadowWake(p.player,p.save) : super.shouldWake(p);
  }

  override update(p:Play):void {
    if(this.dead && this.battleBounds)return;
    super.update(p);
    if(this.battleBounds)this.touchDamage=this.awake&&!this.introT&&!this.dyingT&&!this.dead?1:0;
  }

  override move(p:Play,vx:number,vy:number):[boolean,boolean] {
    const moved=super.move(p,vx,vy);
    if(this.battleBounds){
      const x=battleClamp(this.battleBounds,this.cx,this.w/2)-this.w/2;
      if(this.x!==x){this.x=x;this.rx=0;moved[0]=true;}
    }
    return moved;
  }

  override shotAt(p:Play,x:number,y:number,speed:number,spread=0,r=3,grav=0,water=false):void {
    const i=p.ents.length;
    super.shotAt(p,this.battleBounds?battleClamp(this.battleBounds,x,r):x,y,speed,spread,r,grav,water);
    const shot=p.ents[i];
    if(this.battleBounds&&shot instanceof BossShot){
      shot.horizontalBounds=this.battleBounds;
      shot.clipToAperture=true;
    }
  }

  private shock(p:Play,x:number,y:number,dir:number):void {
    const at=this.battleBounds?battleClamp(this.battleBounds,x+5,5)-5:x;
    p.ents.push(new Shockwave(at,y,dir,3,this.color,this.battleBounds));
  }

  override onPhase(p: Play): void {
    if (this.phase === 2) {
      p.toastMsg('За тобой встаёт что-то большее.', '#ff3d8b');
      sound.sfx('growl', 0.5);
    }
    this.handT = 60;
  }
  override fight(p: Play): void {
    const pl = p.player;
    const dx = pl.cx - this.cx;
    // великая Тень поднимается и бьёт ладонями по колонне героя
    if (this.phase >= 2) {
      this.rise = Math.min(1, this.rise + 0.006);
      if (this.handT > 0) this.handT--;
      else if (this.state !== 6 && this.rise > 0.6) {
        const aim=this.battleBounds?pl.cx:Math.max(30,Math.min(p.map.pw-30,pl.cx));
        p.ents.push(new GiantHand(aim,this.floorY,'#ff3d8b',this.phase===3?44:54,this.battleBounds));
        this.handT = this.phase === 3 ? 200 : 270;
      }
    }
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
          const twins = p.ents.some((e) => e instanceof Phantom && !e.dead);
          if (!twins && !this.mirrored && p.rng.chance(0.24)) {
            this.mirrored = true;
            this.setState(7);
            this.tell(30, 0.7);
          } else {
            this.mirrored = false;
            this.setState(this.phase === 3 && r > 0.85 ? 6 : pick);
            this.tell((this.state as number) === 6 ? 40 : this.phase === 3 ? 18 : 22, 1.1);
          }
        }
        break;
      case 7:
        // двойники: первый несётся по земле (перепрыгнуть), второй — на высоте прыжка (остаться на земле)
        if (this.stateT === 22) {
          this.vx = -this.facing * 2.4;
          this.vy = -3.6;
        }
        if (this.stateT === 30) {
          const fromL=pl.cx>this.focusX(p);
          const x=this.battleBounds
            ? (fromL?this.battleBounds[0]+12:this.battleBounds[1]-12)
            : (fromL?12:p.map.pw-12);
          const dir=fromL?1:-1;
          p.ents.push(new Phantom(x,this.floorY,dir,0,'#ff3d8b',TWIN_TELL,this.battleBounds));
          // все с дальней стороны и с ровным шагом: «прыжок — стой — прыжок»
          if(this.phase>=2)p.ents.push(new Phantom(x,this.floorY,dir,30,'#a88cff',TWIN_TELL+TWIN_GAP,this.battleBounds));
          if(this.phase===3)p.ents.push(new Phantom(x,this.floorY,dir,0,'#ff3d8b',TWIN_TELL+TWIN_GAP*2,this.battleBounds));
          sound.sfx('growl', 1.3, 0.6);
        }
        if (this.stateT > 30 + TWIN_TELL + (this.phase === 3 ? 80 : this.phase === 2 ? 40 : 6)) this.setState(0);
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
          for (const s of [-1,1]) this.shock(p,this.cx+s*8-5,this.battleBounds?this.floorY:this.y+this.h,s);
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
          // искры — из-под свода зала, а не из толщи потолка: оттуда они гасли, не успев упасть
          const box=this.battleBounds;
          const sx=box?p.rng.range(box[0]+12,box[1]-12):p.rng.range(30,p.map.pw-30);
          // Sample the whole falling spark from a known clear row, not the hero's head under the vault.
          const sy=box ? p.map.ceilingAbove(sx-3,6,this.floorY-32)+4 : p.map.ceilingAbove(sx,8,pl.y)+2;
          const spark=new BossShot(sx,Math.max(8,sy),0,1,'#a88cff',3,0.12);
          if(box){spark.horizontalBounds=box;spark.clipToAperture=true;}
          p.ents.push(spark);
        }
        if (this.stateT > 140) this.setState(0);
        break;
    }
  }
  /** Поза двойника: бег, присед, в воздухе — поджат. */
  private shadePose(): { run: number; crouch: number } {
    const S = SHADE_POSE;
    const air = this.vy !== 0;
    S.run = this.state === 1 && this.stateT >= 22 && this.stateT < 34 ? 1 : Math.abs(this.vx) > 0.4 && !air ? 0.6 : 0;
    S.crouch = this.windup > 0 && !air ? 2 : air ? (this.vy > 3 ? 0 : 2) : this.state === 4 ? 1 : 0;
    return S;
  }
  /**
   * Жесты приёмов: руки двойника поверх силуэта. Замах читается заранее — рука уходит назад,
   * в выстреле вытянута с отдачей, в прыжке вскинута, в дожде искр обе руки к небу.
   */
  private gesture(ctx: CanvasRenderingContext2D, cx: number, foot: number, crouch: number, rimC: string): void {
    const T = this.stateT;
    const wind = this.windup > 0;
    const G = gest;
    switch (this.state) {
      case 1:
        if (wind) G(-5, 3);
        else if (T < 34) G(8, 0);
        else if (this.phase >= 2 && T < 46) G(7, -2);
        else return;
        break;
      case 2:
        if (wind) G(-3, 5, -5, 4);
        else if (this.vy < 0) G(2, -9, -3, -8);
        else G(4, 6, -3, 6);
        break;
      case 3:
        if (wind) G(1, 1);
        else G(T >= 22 && (T - 22) % 9 < 3 ? 5 : 8, -1);
        break;
      case 4:
        G(5, 8);
        break;
      case 5:
        if (T < 34) G(6, -5, -6, -4);
        else G(8, -1, -5, -6);
        break;
      case 6:
        if (wind) G(6, -5, -5, -5);
        else G(6, -11, -5, -11);
        break;
      case 7:
        G(8, -3, -7, 1);
        break;
      default:
        return;
    }
    const { ax, ay, bx, by } = GEST;
    const f = this.facing;
    const sy = foot - 22 + crouch + 10;
    const W = this.white;
    for (let arm = 0; arm < 2; arm++) {
      const hx = arm ? bx : ax;
      if (hx === 99) continue;
      const hy = arm ? by : ay;
      const x0 = cx + f * (arm ? -2 : 2);
      const x1 = cx + f * hx;
      const y1 = sy + hy;
      ctx.fillStyle = W ? '#ffffff' : rimC;
      line(ctx, x0 - 1, sy - 1, x1 - 1, y1 - 1, 3);
      ctx.fillStyle = W ? '#ffffff' : '#0a0612';
      line(ctx, x0, sy, x1, y1, 1);
      // кисть
      ctx.fillStyle = W ? '#ffffff' : rimC;
      ctx.fillRect(x1 - 1, y1 - 1, 2, 2);
    }
  }
  private renderLegacy(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    beginBattleClip(ctx,this.battleBounds,x-this.x);
    this.mark(x, y);
    const ox = x - this.x;
    const oy = y - this.y;
    const f = this.facing;
    const t = this.animT;
    // шлейф рывка — розовые отпечатки
    for (const tr of this.trail) {
      ctx.globalAlpha = (1 - tr.t / 14) * 0.5;
      drawShade(ctx, tr.x + ox + 6, tr.y + oy + 22, f, t, 1, '#ff3d8b', '#ff3d8b', false);
    }
    const S = this.shadePose();
    const cx = Math.round(x + 6) + this.quake;
    const foot = Math.round(y + 22);
    // тёмный дым поднимается с плеч
    ctx.fillStyle = '#0a0612';
    for (let i = 0; i < 8; i++) {
      const k = ((t * 0.7 + i * 13) % 30) / 30;
      ctx.globalAlpha = 0.8 * (1 - k);
      const sx = cx + Math.round(Math.sin(t * 0.08 + i * 2) * 4) - 3 + (i % 4) * 2;
      ctx.fillRect(sx, Math.round(foot - 20 - k * 16), k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1);
    }
    // сбой: со второй фазы её контур рвётся на розовый и бирюзовый
    if (this.dyingT > 0 || (this.phase >= 2 && noise(t >> 1, 7) < 0.3)) {
      // при гибели сбой не отпускает и рвёт её всё шире
      const d = (noise(t, 8) < 0.5 ? 1 : -1) * (2 + Math.round(this.dyingT / 14));
      ctx.globalAlpha = this.dyingT > 0 ? 0.55 : 0.4;
      drawShade(ctx, cx + d, foot, f, t, S.run, '#3fe0d0', '#3fe0d0', false, S.crouch);
      drawShade(ctx, cx - d, foot, f, t, S.run, '#ff3d8b', '#ff3d8b', false, S.crouch);
    }
    ctx.globalAlpha = 1;
    const rimC = this.phase === 3 ? '#ff7ab0' : '#ff3d8b';
    drawShade(ctx, cx, foot, f, t, S.run, rimC, '#0a0612', this.white, S.crouch);
    this.gesture(ctx, cx, foot, S.crouch, rimC);
    // обратный фонарь у пояса: гасит свет вокруг
    const lx = f > 0 ? cx - 6 : cx + 5;
    const ly = foot - 10 + S.crouch + Math.round(Math.sin(t * 0.12));
    ctx.fillStyle = '#05020a';
    ctx.fillRect(lx - 1, ly - 1, 4, 6);
    ctx.fillStyle = this.white ? '#ffffff' : '#3a1030';
    ctx.fillRect(lx, ly, 2, 4);
    ctx.fillStyle = '#ff3d8b';
    ctx.fillRect(lx, ly + 1, 2, 2);
    // глаза
    ctx.fillStyle = this.phase === 3 ? '#ffffff' : '#ff3d8b';
    fr(ctx, f, cx, 1, foot - 18 + S.crouch, 2, 1);
    fr(ctx, f, cx, 4, foot - 18 + S.crouch, 1, 1);
    this.bang(ctx, x + this.w / 2, y - 8 + S.crouch);
    endBattleClip(ctx,this.battleBounds);
  }
  private glowLegacy(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = this.facing;
    const t = this.animT;
    const S = this.shadePose();
    const cx = Math.round(x + 6) + this.quake;
    const foot = Math.round(y + 22);
    const pink = this.phase === 3 ? '#ff7ab0' : '#ff3d8b';
    // кайма и глаза
    halo(ctx, pink, cx, foot - 11, 16, 0.1 + 0.04 * this.phase);
    halo(ctx, pink, cx + f * 3, foot - 18 + S.crouch, this.windup > 0 ? 7 : 4, 0.8);
    this.cue(cx + f * 3, foot - 18 + S.crouch);
    // фонарь: тёмно-розовое пламя
    const lx = f > 0 ? cx - 5 : cx + 6;
    halo(ctx, '#a88cff', lx, foot - 8 + S.crouch, 6 + Math.sin(t * 0.3), 0.5);
    // свет в руке перед выстрелом
    if ((this.state === 3 || this.state === 5 || (this.state === 1 && this.phase >= 2 && this.stateT > 30)) && this.windup === 0) {
      halo(ctx, '#ff3d8b', cx + f * 8, foot - 12, 6 + Math.sin(t * 0.6) * 2, 0.7);
      halo(ctx, '#ffffff', cx + f * 8, foot - 12, 2, 0.9);
    }
    // дождь искр: столб в небо из поднятых рук
    if (this.state === 6) {
      const k = Math.min(1, this.stateT / 40);
      ctx.globalAlpha = 0.3 * k;
      ctx.fillStyle = '#a88cff';
      ctx.fillRect(cx - 1, 0, 3, foot - 22);
      halo(ctx, '#a88cff', cx, foot - 24, 14, 0.5 * k);
    }
    // рывок: линия, куда понесётся
    if (this.state === 1 && this.windup > 0) {
      const k = 1 - this.windup / 22;
      ctx.fillStyle = '#ff3d8b';
      const ph = (t * 4) % 12;
      for (let i = 0; i < 9; i++) {
        ctx.globalAlpha = (0.2 + k * 0.6) * (1 - i / 9);
        fr(ctx, f, cx, 8 + i * 12 + ph, foot - 11, 6, 1);
      }
    }
    // прыжок с ударом вниз: метка на полу под ней
    if (this.state === 2 && this.stateT > 22 && this.vy !== 0) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ff3d8b';
      const fy = Math.round(this.floorY - this.y + y);
      ctx.fillRect(cx - 10, fy - 1, 21, 1);
      ctx.fillRect(cx - 4, fy - 2, 9, 1);
    }
    void p;
  }
  /** Read-only presentation state; never advance timers, trails, or simulation RNG here. */
  private shadowFrame(): ShadowFrame {
    return {
      time:this.animT, attack:this.state, tick:this.stateT, windup:this.windup, phase:this.phase,
      phaseFlash:this.phaseFlash, intro:this.introT, hurt:this.flashT, dying:this.dyingT,
      retort:this.retortT, dx:this.x-this.px, vy:this.vy, white:this.white,
    };
  }

  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if(!this.battleBounds){this.renderLegacy(ctx,x,y);return;}
    beginBattleClip(ctx,this.battleBounds,x-this.x);
    this.mark(x, y);
    const ox = x - this.x;
    const oy = y - this.y;
    const f = this.facing;
    for (const tr of this.trail)
      drawShadowAfterimage(ctx,tr.x+ox+this.w/2,tr.y+oy+this.h,f,tr.t);
    const s=this.shadowFrame(),pose=shadowPose(s);
    const cx=Math.round(x+this.w/2)+this.quake;
    const foot=Math.round(y+this.h);
    drawShadow(ctx,cx,foot,f,s,pose);
    // Same true telegraph, above the raised hood rather than through its crown.
    this.bang(ctx,cx+f*pose.lean,foot-32+pose.sink);
    endBattleClip(ctx,this.battleBounds);
  }
  override renderFx(ctx:CanvasRenderingContext2D,p:Play,camX:number,camY:number):void {
    beginBattleClip(ctx,this.battleBounds,-camX);
    super.renderFx(ctx,p,camX,camY);
    endBattleClip(ctx,this.battleBounds);
  }
  protected override glow(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if(!this.battleBounds){this.glowLegacy(ctx,p,x,y);return;}
    const f = this.facing;
    const t = this.animT;
    const s=this.shadowFrame(),pose=shadowPose(s);
    const cx = Math.round(x + 6) + this.quake;
    const foot = Math.round(y + 22);
    const pink = this.phase === 3 ? '#ff7ab0' : '#ff3d8b';
    // кайма и глаза
    halo(ctx, pink, cx, foot - 11, 16, 0.1 + 0.04 * this.phase);
    halo(ctx, pink, cx+f*(pose.lean+3), foot-19+pose.sink, this.windup > 0 ? 7 : 4, 0.8);
    this.cue(cx+f*(pose.lean+3), foot-19+pose.sink);
    // фонарь: тёмно-розовое пламя
    const lx=cx+f*(pose.lean-5-Math.abs(Math.round(Math.sin(t*.16))));
    halo(ctx,'#a88cff',lx,foot-7+pose.sink,5+Math.sin(t*.3),0.38*(1-pose.fall));
    // свет в руке перед выстрелом
    if (pose.palm && (this.state === 3 || this.state === 5 || (this.state === 1 && this.phase >= 2))) {
      const px=cx+f*pose.front[0],py=foot+pose.front[1];
      halo(ctx,'#ff3d8b',px,py,pose.palm===2?7:4,.54);
      if(pose.palm===2)halo(ctx,'#ffffff',px,py,2,.87);
    }
    // дождь искр: столб в небо из поднятых рук
    if (this.state === 6) {
      const k = Math.min(1, this.stateT / 40);
      ctx.globalAlpha = 0.3 * k;
      ctx.fillStyle = '#a88cff';
      ctx.fillRect(cx - 1, 0, 3, foot - 22);
      halo(ctx, '#a88cff', cx, foot - 24, 14, 0.5 * k);
    }
    // рывок: линия, куда понесётся
    if (this.state === 1 && this.windup > 0) {
      const k = 1 - this.windup / 22;
      ctx.fillStyle = '#ff3d8b';
      const ph = (t * 4) % 12;
      for (let i = 0; i < 9; i++) {
        ctx.globalAlpha = (0.2 + k * 0.6) * (1 - i / 9);
        fr(ctx, f, cx, 8 + i * 12 + ph, foot - 11, 6, 1);
      }
    }
    // прыжок с ударом вниз: метка на полу под ней
    if (this.state === 2 && this.stateT > 22 && this.vy !== 0) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ff3d8b';
      const fy = Math.round(this.floorY - this.y + y);
      ctx.fillRect(cx - 10, fy - 1, 21, 1);
      ctx.fillRect(cx - 4, fy - 2, 9, 1);
    }
    void p;
  }
  override lights(p: Play): void {
    const r=battleLight(this.battleBounds,this.cx,26);
    if(r>0)p.lightLayer.add(this.cx,this.cy,r,this.color,0.3);
    if (this.rise > 0) {
      const gx = this.focusX(p);
      const gy = this.floorY + 10 - 210 * this.rise + 52;
      p.lightLayer.add(gx - 16, gy, 34, '#ff3d8b', 0.45 * this.rise);
      p.lightLayer.add(gx + 16, gy, 34, '#ff3d8b', 0.45 * this.rise);
      if (this.phase === 3) p.lightLayer.add(gx, gy + 70, 60, '#ff3d8b', 0.35);
    }
  }

  /**
   * За стенами арены — великая Тень: капюшон, плечи-хребты Памира со снежными гребнями,
   * глаза следят за героем. Поднимается из-под пола; в третьей фазе грудь трескается светом.
   */
  renderBack(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    if (this.rise <= 0) return;
    beginBattleClip(ctx,this.battleBounds,-camX);
    const r = this.rise;
    const t = this.animT;
    const B = greatShadow();
    const gx = Math.round(this.focusX(p) - camX);
    const base = Math.round(this.floorY - camY + 10);
    // выходит из-под пола: верх силуэта — на высоте 210 при полном подъёме; дышит на пиксель-два
    const br = Math.round(Math.sin(t * 0.04) * 1.5);
    // при гибели великая Тень оседает обратно под пол, глаза гаснут, грудь трескается светом
    const die = this.dyingT > 0 ? Math.min(1, this.dyingT / 110) : 0;
    const top = base - Math.round(210 * r) + br + Math.round(die * die * 150);
    const X = gx - GS_OX;
    const Y = top - GS_OY;
    if(this.battleBounds)drawShadowSeal(ctx,gx,top+45,t,r,this.phase,this.dyingT);
    // ореол, силуэт со снегом на гребнях, раскалённая кайма — три готовых слоя
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 * r;
    ctx.drawImage(B.glow, X, Y, GS_W, GS_H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.96;
    ctx.drawImage(B.body, X, Y, GS_W, GS_H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (0.5 + 0.2 * Math.sin(t * 0.07)) * r;
    ctx.drawImage(B.rim, X, Y, GS_W, GS_H);
    // дым срывается с краёв
    const P = GREAT_SHADOW;
    ctx.fillStyle = '#ff3d8b';
    for (let i = 0; i < 24; i++) {
      const k = ((t * 0.5 + i * 17) % 60) / 60;
      const j = (i * 2) % (P.length - 2);
      const s = i % 2 ? 1 : -1;
      ctx.globalAlpha = 0.4 * (1 - k) * r;
      ctx.fillRect(Math.round(gx + s * (P[j]! + 2 + k * 6)), Math.round(top + P[j + 1]! - k * 20), 1, 1);
    }
    // глаза: смотрят на героя, моргают; в третьей фазе — белые
    const look = Math.round(Math.max(-6, Math.min(6, (p.player.cx-this.focusX(p))/30)));
    const ey = top + 50;
    const eye = this.phase === 3 ? '#ffffff' : '#ff3d8b';
    if (t % 240 >= 6) {
      for (const s of SIDES) {
        const ex = gx + s * 11 + look;
        halo(ctx, '#ff3d8b', ex, ey + 1, 16, 0.55 * r * (1 - die));
        ctx.globalAlpha = r * (1 - die);
        ctx.fillStyle = eye;
        ctx.fillRect(ex - 5, ey, 10, 2);
        ctx.fillRect(ex - 3 + (s > 0 ? 0 : 1), ey + 2, 6, 1);
        // блик-полоса
        ctx.globalAlpha = 0.25 * r * (1 - die);
        ctx.fillRect(ex - 26, ey, 52, 1);
      }
    }
    // третья фаза: грудь трескается светом, внутри бьётся ядро
    if (this.phase === 3 || die > 0) {
      const beat = 0.6 + 0.4 * Math.sin(t * 0.15);
      halo(ctx, '#ff3d8b', gx, top + GS_CORE, 40 * beat + 10, 0.4 * r);
      halo(ctx, '#ffffff', gx, top + GS_CORE, 8 + beat * 4, 0.6 * r);
      ctx.globalAlpha = (0.5 + 0.4 * beat) * r;
      ctx.drawImage(B.cracks, gx - GS_CR, top + GS_CORE - GS_CR, GS_CR * 2, GS_CR * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    endBattleClip(ctx,this.battleBounds);
  }
  /** Гибель Тени: общий свет и лучи, плюс сбой рвёт кадр розовыми и бирюзовыми полосами. */
  protected override deathFx(ctx: CanvasRenderingContext2D, p: Play, cx: number, cy: number, k: number): void {
    super.deathFx(ctx,p,cx,cy,k);
    const t = this.dyingT;
    for (let i = 0; i < 9; i++) {
      if (noise(i, t >> 1) > 0.35 + k * 0.4) continue;
      const yy = Math.round(cy + (noise(i, (t >> 1) + 7) - 0.5) * 120);
      const w = 40 + noise(i, (t >> 1) + 3) * 200 * (0.3 + k);
      const xx = Math.round(cx - w / 2 + (noise(i, t) - 0.5) * 60);
      ctx.globalAlpha = 0.25 + 0.35 * k;
      ctx.fillStyle = i % 2 ? '#3fe0d0' : '#ff3d8b';
      ctx.fillRect(xx, yy, Math.round(w), 1 + (i % 3 === 0 ? 1 : 0));
    }
    this.pop(ctx, cx, cy, k, 0.88, '#ff3d8b', '#3fe0d0', 120);
  }

  protected override grantVictoryCoins(p:Play):void {
    if(this.battleBounds)p.save.coins+=Math.round(40*coinLuck());
    else super.grantVictoryCoins(p);
  }

  override finish(p:Play):void {
    if(this.battleBounds&&(this.dead||hisorShadowWon(p.save)))return;
    super.finish(p);
  }

  override onDefeated(p: Play): void {
    // The authored Shadow only records victory; a fresh Keeper interaction is a different action.
    if(!this.battleBounds)p.startEnding();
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
  if(id==='tigran'&&expedition&&!atlas&&!p.rush&&isAuthoredUnderStage(p.def)){
    const [x,y]=UNDER_STAGE_LAYOUT.boss;
    if(tx!==x||ty!==y||underStageWon(p.save))return null;
    const C=BOSS_TYPES.tigran;
    return C?new C(p,tx,ty):null;
  }
  if(id==='khurshed'&&expedition&&!atlas&&!p.rush&&isAuthoredAshtFold(p.def)){
    const [x,y]=ASHT_FOLD_LAYOUT.boss;
    if(tx!==x||ty!==y||ashtFoldKhurshedWon(p.save))return null;
    const C=BOSS_TYPES.khurshed;
    return C?new C(p,tx,ty):null; // Malformed negative raw flags must not suppress the optional fight.
  }
  const authoredDark = id==='dark' && expedition && !atlas && !p.rush && isAuthoredFannDark(p.def);
  const authoredPeak = id==='leopard' && expedition && !atlas && !p.rush && isAuthoredPamirPeak(p.def);
  const authoredShadow = id==='shadow' && expedition && !atlas && !p.rush && isAuthoredHisorThrone(p.def);
  const authoredBoar=id==='boar'&&expedition&&!atlas&&!p.rush&&isAuthoredTugaiDen(p.def);
  const authoredAlbasty=id==='albasty'&&expedition&&!atlas&&!p.rush&&isAuthoredTugaiHeart(p.def);
  if (authoredAlbasty?tugaiAlbastyWon(p.save):authoredBoar?tugaiBoarWon(p.save):authoredDark ? darkWon(p.save.flags,p.save.bosses)
    : authoredPeak ? pamirLeopardWon(p.save) : authoredShadow ? hisorShadowWon(p.save)||hasHisorThroneEnding(p.save) : p.save.flags['boss:' + id]) return null;
  // Direct room reloads and list-only older Expedition slots agree, even
  // when the constructor migration has not rehydrated the equivalent flag.
  if (expedition && !atlas && p.save.bosses.includes(id) &&
      ((id === 'nahang' && p.def.id === 'l_deep') || (id === 'bronze' && !p.rush && isExpeditionBronzeRoom(p.def)))) return null;
  const C = BOSS_TYPES[id];
  return C ? new C(p, tx, ty) : null;
}

/** Ширина тайла — для расчётов арены снаружи. */
export const ARENA_MARGIN = TILE * 3;
