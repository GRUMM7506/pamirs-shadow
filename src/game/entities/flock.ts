import {isAuthoredAshtCamp} from '../../world/asht-camp-route';
import {drawPastureHoofTell} from '../../gfx/expedition-asht-pasture';
import {isAuthoredAshtPasture} from '../../world/asht-pasture-route';
import {atlas,expedition} from '../../world/expedition-mode';
import {ashtTrailLambNote} from '../../story/expedition-asht-trail';
import {Body,T} from '../../engine/tilemap';
/**
 * Отара Ашта: овцы (на спину можно запрыгнуть — подбросит), потерянные ягнята, загон в коше и баран-кочкор.
 * Овцы и ягнята — не враги: их нельзя убить, и свет с них не копится.
 */
import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { ASHT_WATER } from '../../world/asht-water';
import { PK } from '../../gfx/particles';
import { drawText } from '../../gfx/font';
import { halo, mobTell } from '../../gfx/mobfx';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { LAMB_IDS, lambCount } from '../lore';
import { Enemy, ENEMY_TYPES } from './enemies';
import { drawFluffy, penAt, penWhite } from './wildart';

/** С какой скоростью овечья спина подбрасывает героя (обычный прыжок — 5,7). */
export const SHEEP_BOUNCE = 7.4;

export interface SheepLook {
  wool: string;
  shade: string;
  skin: string;
  horn?: string;
  hornShade?: string;
}
export const WOOL: SheepLook = { wool: '#f4ecd8', shade: '#c8b89a', skin: '#4a3428' };
const WOOL_RAM: SheepLook = { wool: '#a8947a', shade: '#7a664e', skin: '#22160f', horn: '#e8d8a0', hornShade: '#9a8458' };

/**
 * Гиссарская овца: облако шерсти, тёмная морда и курдюк.
 * cx/base — середина и земля; k — размер; squash — сплющивание 0..1; head — на сколько опущена голова.
 */
export function drawSheep(
  ctx: CanvasRenderingContext2D,
  cx: number,
  base: number,
  f: number,
  t: number,
  o: { k?: number; walk?: boolean; white?: boolean; squash?: number; head?: number; look?: SheepLook; alpha?: number } = {},
): void {
  const k = o.k ?? 1;
  const sq = o.squash ?? 0;
  const kx = k * (1 + sq * 0.22);
  const ky = k * (1 - sq * 0.3);
  const L = o.look ?? WOOL;
  const hd = o.head ?? 0;
  const X = Math.round(cx);
  const B = Math.round(base);
  const P = (x0: number, y0: number, w: number, h: number, col: string): void => {
    const a = Math.round(x0 * kx);
    const b = Math.round((x0 + w) * kx);
    const ya = Math.round(y0 * ky);
    const yb = Math.round((y0 + h) * ky);
    ctx.fillStyle = o.white ? '#ffffff' : col;
    ctx.fillRect(f > 0 ? X + a : X - b, B + ya, Math.max(1, b - a), Math.max(1, yb - ya));
  };
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  const step = o.walk ? Math.floor(t / 5) % 2 : 0;
  // ноги
  P(-6, -3 + step, 2, 3 - step, L.skin);
  P(-3, -3 + (1 - step) * (o.walk ? 1 : 0), 2, 3 - (1 - step) * (o.walk ? 1 : 0), L.skin);
  P(3, -3 + step, 2, 3 - step, L.skin);
  P(6, -3 + (1 - step) * (o.walk ? 1 : 0), 2, 3 - (1 - step) * (o.walk ? 1 : 0), L.skin);
  // шерсть: контур, облако, кудри
  P(-9, -12, 17, 10, '#2a1c16');
  P(-8, -11, 15, 8, L.wool);
  P(-7, -13, 4, 2, L.wool);
  P(-2, -14, 5, 3, L.wool);
  P(4, -13, 3, 2, L.wool);
  P(-8, -5, 15, 2, L.shade);
  P(-5, -9, 2, 1, L.shade);
  P(0, -8, 2, 1, L.shade);
  P(4, -10, 1, 1, L.shade);
  P(-6, -12, 2, 1, '#ffffff');
  P(-1, -13, 2, 1, '#ffffff');
  // курдюк
  P(-11, -10, 3, 5, L.wool);
  P(-11, -6, 3, 1, L.shade);
  // голова
  P(7, -11 + hd, 5, 6, L.skin);
  P(10, -8 + hd, 3, 3, L.skin);
  P(6, -10 + hd, 2, 2, '#2a1c16');
  P(9, -9 + hd, 1, 1, '#fff6d8');
  if (L.horn) {
    // тяжёлые рога спиралью: виток назад и вниз, кончик вперёд
    const hs = L.hornShade ?? L.horn;
    P(5, -14 + hd, 6, 2, L.horn);
    P(3, -13 + hd, 3, 2, L.horn);
    P(2, -12 + hd, 2, 4, L.horn);
    P(3, -9 + hd, 3, 2, L.horn);
    P(6, -10 + hd, 1, 2, L.horn);
    P(5, -11 + hd, 1, 1, L.horn);
    P(4, -12 + hd, 1, 1, hs);
    P(3, -10 + hd, 1, 1, hs);
    P(5, -13 + hd, 1, 1, hs);
    P(8, -13 + hd, 1, 1, hs);
  }
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
}

/** Клок шерсти. */
function puff(p: Play, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) p.parts.spawn(x + p.vrng.range(-6, 6), y + p.vrng.range(-4, 2), p.vrng.range(-0.8, 0.8), p.vrng.range(-1.2, -0.2), 26 + i * 3, i % 3 ? '#f4ecd8' : '#ffffff', i % 2 ? 2 : 1, 0.02, PK.SQUARE, 0.94);
}

/**
 * Герой падает на овечью спину — подбросить. Возвращает true, если подбросило.
 * После отскока герой 12 кадров не получает урон от касания (как после удара вниз).
 */
export function springOff(p: Play, e: Entity): boolean {
  const pl = p.player;
  if (pl.state === 'dead' || pl.body.vy <= 0.4) return false;
  if (pl.x + pl.body.w <= e.x + 1 || pl.x >= e.x + e.w - 1) return false;
  if (pl.bottom < e.y - 3 || pl.bottom > e.y + 7) return false;
  pl.pogo();
  pl.body.vy = -SHEEP_BOUNCE;
  pl.pogoSafe = 12;
  p.save.flags['sheep:bounce'] = 1;
  sound.sfx('boing', 0.95 + p.vrng.range(0, 0.2));
  if (p.vrng.chance(0.5)) sound.sfx('bleat', 0.9 + p.vrng.range(0, 0.4), 0.7);
  puff(p, e.cx, e.y, 6);
  p.hintOnce('hint:sheep', 'Овечья спина пружинит. Барашек не в обиде.');
  return true;
}

/** Овца: пасётся, бродит у своего места. Прыгни на спину — подбросит выше обычного прыжка. */
export class Sheep extends Enemy {
  /** Сколько кадров прошло с последнего подбрасывания (для анимации и чтобы не срабатывать дважды). */
  sprung = 99;
  private dir = 0;
  private until = 0;
  look: SheepLook = WOOL;
  k = 1;
  /** Только вид: овца из боя с Хуршедом (прилетела из его рук) — пушистая, как в его отаре. */
  fluffy = false;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 18, 12, 99);
    this.enemy = false;
    this.touchDamage = 0;
    this.coins = 0;
    this.hittable = true;
    this.z = -1;
    this.facing = (tx * 7 + ty * 3) % 2 ? 1 : -1;
    this.until = 40 + ((tx * 37) % 90);
  }
  override update(p: Play): void {
    this.animT++;
    this.stateT++;
    this.sprung++;
    this.squash *= 0.82;
    if (this.flashT > 0) this.flashT--;
    this.vy = Math.min(this.vy + 0.35, 6);
    const [, hy] = this.move(p, 0, this.vy);
    if (hy) this.vy = 0;
    if (Math.abs(this.vx) > 0.05) {
      const [hx] = this.move(p, this.vx, 0);
      this.vx = hx ? 0 : this.vx * 0.86;
    } else this.wander(p);
    this.spring(p);
    if (this.y > p.map.ph + 40) this.dead = true;
  }
  /** Пастись, пройтись, снова пастись. Далеко от своего места не уходит. */
  private wander(p: Play): void {
    if (this.stateT > this.until) {
      this.setState(this.state === 0 ? 1 : 0);
      this.until = this.state === 0 ? 70 + p.rng.int(0, 120) : 30 + p.rng.int(0, 50);
      if (this.state === 1) this.dir = this.x > this.homeX + 30 ? -1 : this.x < this.homeX - 30 ? 1 : p.rng.chance(0.5) ? 1 : -1;
    }
    if (this.state !== 1) return;
    this.facing = this.dir;
    if (this.edgeAhead(p, this.dir) || this.wallAhead(p, this.dir)) this.dir = -this.dir;
    else this.move(p, this.dir * 0.35, 0);
  }
  /** Герой падает на спину — пружина. */
  private spring(p: Play): void {
    if (this.sprung < 10 || !springOff(p, this)) return;
    this.sprung = 0;
    this.squash = 1;
  }
  /** Удар овцу не ранит: отскочит и обидится. Свет с неё не копится — поэтому «не засчитан». */
  override onHit(p: Play, _dmg: number, dir: number, _kind: HitKind): boolean {
    if (this.flashT > 0) return false;
    this.flashT = 5;
    this.squash = 0.8;
    this.vx = dir * 1.8;
    this.vy = -2.4;
    sound.sfx('bleat', 1.1 + p.vrng.range(0, 0.3), 0.8);
    puff(p, this.cx, this.cy, 5);
    return false;
  }
  override die(): void {}
  /** Свет овцу не слепит: она не враг, и в луче ей незачем вспыхивать, искрить и звенеть. */
  override onLit(_p: Play): void {}
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.fluffy) {
      penAt(ctx, x + this.w / 2, y + this.h, this.facing, this.flashT > 0);
      drawFluffy(0, 0, 1, this.animT, 0.9, this.squash, false, false, this.state === 1);
      penWhite(false);
      return;
    }
    const graze = this.state === 0 && this.stateT > 20 && Math.abs(this.vx) < 0.05;
    drawSheep(ctx, x + this.w / 2, y + this.h, this.facing, this.animT, { k: this.k, walk: this.state === 1, white: this.flashT > 0, squash: this.squash, head: graze ? 4 : 0, look: this.look });
  }
}

/** Потерянный ягнёнок: коснись — побежит домой, в загон у коша. */
export class Lamb extends Entity {
  private found = 0;
  private vy = 0;
  private dir = 1;
  private departure:Body|null=null;
  constructor(
    tx: number,
    ty: number,
    readonly id: string,
    readonly groundedRescue=false,
  ) {
    super();
    this.w = 12;
    this.h = 9;
    this.x = tx * TILE + 2;
    this.y = (ty + 1) * TILE - this.h;
    this.z = -1;
  }
  override update(p: Play): void {
    if (this.found > 0) {
      if(this.departure){
        const b=this.departure;
        this.found++;
        b.moveX(p.map,1.6);
        this.vy=Math.min(this.vy+0.3,4);
        if(b.moveY(p.map,this.vy))this.vy=this.found%16<3?-1.65:0;
        this.x=b.x;this.y=b.y;
        if(this.found>70)this.dead=true;
        return;
      }
      // вприпрыжку прочь и тает
      this.found++;
      this.x += this.dir * 1.6;
      this.vy += 0.3;
      this.y += this.vy;
      if (this.vy > 0 && this.found % 16 === 0) this.vy = -2.6;
      if (this.found > 70) this.dead = true;
      return;
    }
    // зовёт, когда герой рядом
    if (this.t % 150 === 40 && Math.abs(p.player.cx - this.cx) < 150 && Math.abs(p.player.cy - this.cy) < 90) sound.sfx('bleat', 1.5, 0.5);
  }
  override onTouch(p: Play): void {
    if (this.found > 0) return;
    if(this.groundedRescue){
      if(!p.player.onGround||p.player.inWater||p.player.bottom!==this.y+this.h||(p.save.flags['lamb:'+this.id]??0)>0)return;
      this.departure=new Body(this.w,this.h);
      this.departure.x=this.x;this.departure.y=this.y;
    }
    this.found = 1;
    this.vy = -2.6;
    this.dir = this.groundedRescue||p.player.cx < this.cx ? 1 : -1;
    p.save.flags['lamb:' + this.id] = 1;
    const n = lambCount(p.save);
    sound.sfx('bleat', 1.6, 0.9);
    sound.sfx('chest');
    p.ring(this.cx, this.cy, 26, '#ffd8e4', 20);
    for (let i = 0; i < 8; i++) p.parts.spawn(this.cx + p.vrng.range(-8, 8), this.y, p.vrng.range(-0.5, 0.5), p.vrng.range(-1.4, -0.5), 40, i % 2 ? '#ff9ab8' : '#fff4f0', 2, 0.01, PK.GLOW, 0.96);
    p.toastMsg(this.groundedRescue?ashtTrailLambNote(p.game.settings.lang,n,LAMB_IDS.length):n >= LAMB_IDS.length ? 'Вся отара дома! Загляни в кош к Умеду.' : `Ягнёнок побежал домой: ${n} из ${LAMB_IDS.length}`, '#ffd8e4');
    p.autosave();
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const hop = this.found > 0 ? 0 : Math.max(0, Math.sin(this.t * 0.16)) * 2;
    const f = this.found > 0 ? this.dir : p.player.cx < this.cx ? -1 : 1;
    drawSheep(ctx, x + this.w / 2, y + this.h - hop, f, this.t, { k: 0.62, walk: this.found > 0, alpha: this.found > 40 ? Math.max(0, 1 - (this.found - 40) / 30) : undefined });
    if (this.found === 0) {
      // «я тут!»
      const b = Math.round(Math.sin(this.t * 0.1));
      ctx.fillStyle = '#ffd8e4';
      ctx.fillRect(Math.round(x + this.w / 2) - 1, Math.round(y) - 11 + b, 2, 4);
      ctx.fillRect(Math.round(x + this.w / 2) - 1, Math.round(y) - 6 + b, 2, 1);
    }
  }
}

/** Загон у коша: плетень и найденные ягнята. Чем больше нашёл — тем теснее. */
export class LambPen extends Entity {
  private n = 0;
  private watering = 0;
  constructor(tx: number, ty: number, tw: number) {
    super();
    this.x = tx * TILE;
    this.w = tw * TILE;
    this.h = TILE * 2;
    this.y = (ty + 1) * TILE - this.h;
    this.z = -2;
  }
  override update(p: Play): void {
    const camp=expedition&&!atlas&&!p.rush&&!!p.def&&isAuthoredAshtCamp(p.def);
    const flow=p.save.flags[ASHT_WATER.flowing]??0;
    if ((camp?flow>0:!!flow) && this.watering < 1) this.watering = Math.min(1, this.watering + 0.014);
    if (this.t % 30 === 1) this.n = camp?LAMB_IDS.filter(id=>(p.save.flags['lamb:'+id]??0)>0).length:lambCount(p.save);
    if (this.n > 0 && this.t % 240 === 120 && Math.abs(p.player.cx - this.cx) < 140) sound.sfx('bleat', 1.5 + (this.t % 7) * 0.05, 0.35);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const X = Math.round(x);
    const B = Math.round(y + this.h);
    const lamb = (i: number) => {
      const slot = (i + 0.5) / LAMB_IDS.length;
      const hop = Math.max(0, Math.sin(this.t * 0.11 + i * 1.9)) * (i % 2 ? 2 : 3);
      const x0 = X + 10 + slot * (this.w - 20);
      const drinking = i < 2 ? this.watering : 0;
      const atTrough = X + this.w - (i === 0 ? 65 : 12);
      drawSheep(ctx, x0 + (atTrough - x0) * drinking, B - hop * (1 - drinking), drinking > 0.2 ? (i === 0 ? 1 : -1) : i % 2 ? 1 : -1, this.t + i * 9, {
        k: 0.62, head: drinking > 0.9 ? 3 + Math.sin(this.t * 0.1 + i) * 0.7 : 0,
      });
    };
    // Остальные пасутся за плетнём; у поилки две морды видны перед жердью.
    const drinking = this.watering > 0.3 ? Math.min(2, this.n) : 0;
    for (let i = drinking; i < this.n; i++) lamb(i);
    // плетень: колья и две жерди
    for (let px = 0; px <= this.w; px += 12) {
      const hh = 13 + ((px * 7) % 4);
      ctx.fillStyle = '#3a2a22';
      ctx.fillRect(X + px, B - hh, 3, hh);
      ctx.fillStyle = '#6a4c36';
      ctx.fillRect(X + px, B - hh, 1, hh);
    }
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(X - 2, B - 10, this.w + 6, 2);
    ctx.fillRect(X - 2, B - 5, this.w + 6, 2);
    ctx.fillStyle = '#3a2a22';
    ctx.fillRect(X - 2, B - 8, this.w + 6, 1);
    for (let i = 0; i < drinking; i++) lamb(i);
    // счёт на дощечке
    const tag = `${this.n}/${LAMB_IDS.length}`;
    ctx.fillStyle = '#2a1c16';
    ctx.fillRect(X + this.w / 2 - 12, B - 26, 24, 12);
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(X + this.w / 2 - 11, B - 25, 22, 10);
    ctx.fillStyle = '#3a2a22';
    ctx.fillRect(X + this.w / 2 - 1, B - 15, 2, 6);
    drawText(ctx, tag, X + this.w / 2, B - 25, { align: 'center', color: this.n >= LAMB_IDS.length ? '#fff6a8' : '#f4ecd8', shadow: null });
  }
}

/**
 * Кочкор — баран-вожак. Роет копытом и несётся лбом вперёд до стены или обрыва.
 * На бегу лоб каменный: удар в лоб отскакивает. Перепрыгни и бей сзади — или дождись, пока врежется.
 */
export class Ram extends Enemy {
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 22, 14, 6);
    this.coins = 7;
    this.facing = tx % 2 ? 1 : -1;
  }
  override shielded(dir: number): boolean {
    return this.state === 2 && dir === -this.facing;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    switch (this.state) {
      case 0:
        // пасётся; заметил героя на своей высоте — разворачивается и роет землю
        if (this.stateT > 50 && Math.abs(dx) < 150 && Math.abs(pl.cy - this.cy) < 34) {
          this.facing = dx > 0 ? 1 : -1;
          this.setState(1);
          this.windup = 34;
          sound.sfx('bleat', 0.6, 0.8);
        } else if (this.stateT % 120 < 40 && !this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing)) this.move(p, this.facing * 0.4, 0);
        else if (this.stateT % 120 === 40) this.facing = -this.facing;
        break;
      case 1:
        if (this.stateT % 7 === 0) p.parts.spawn(this.cx - this.facing * 8, this.y + this.h, -this.facing * 1.1, -1, 16, '#c8a878', 2, 0.1, PK.SQUARE);
        if (this.stateT >= 34) this.setState(2);
        break;
      case 2: {
        const stop = this.edgeAhead(p, this.facing);
        const [hx] = stop ? [false] : this.move(p, this.facing * 3.3 * Math.min(1.25, this.ngMul), 0);
        if (this.stateT % 4 === 0) p.parts.spawn(this.cx - this.facing * 10, this.y + this.h, -this.facing * 0.6, -0.7, 14, '#c8a878', 1, 0.08, PK.SQUARE);
        if (hx) {
          // лбом в стену: оглушён
          p.shake(3, 8);
          sound.sfx('slam', 1.4, 0.5);
          this.stun = 0;
          this.setState(3);
        } else if (stop || this.stateT > 80) this.setState(4);
        break;
      }
      case 3:
        if (this.stateT % 9 === 0) p.parts.spawn(this.cx + this.facing * 8 + p.vrng.range(-4, 4), this.y - 2, p.vrng.range(-0.4, 0.4), -0.8, 22, '#ffd46b', 1, 0.03, PK.GLOW);
        if (this.stateT > 70) this.setState(0);
        break;
      default:
        if (this.stateT > 26) this.setState(0);
    }
    this.gravity(p);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if(expedition&&!atlas&&!p.rush&&isAuthoredAshtPasture(p.def)&&this.state===1&&this.windup>0){
      drawPastureHoofTell(ctx,x+this.w/2,y+this.h,this.cx,this.y+this.h,this.facing,this.stateT,
        (wx,wy)=>p.map.at(wx,wy+1)===T.SOLID&&p.map.at(wx,wy-2)===T.EMPTY);
    }
    const white = this.flashT > 0 || (this.windup > 0 && this.windup % 8 < 3);
    const low = this.state === 1 || this.state === 2 ? 3 : this.state === 3 ? 5 : 0;
    const ox = this.windup > 0 ? (this.windup % 4 < 2 ? 1 : -1) : 0;
    // тень у копыт
    ctx.fillStyle = 'rgba(20,12,6,0.3)';
    ctx.beginPath();
    ctx.ellipse(x + this.w / 2, y + this.h - 0.5, this.w * 0.6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSheep(ctx, x + this.w / 2 + ox, y + this.h, this.facing, this.animT * (this.state === 2 ? 2 : 1), { k: 1.2, walk: this.state === 2 || (this.state === 0 && this.stateT % 120 < 40), white, squash: this.squash, head: low, look: WOOL_RAM });
    // фыркает паром, пока роет землю
    if (this.state === 1) {
      const nx = x + this.w / 2 + this.facing * 15;
      const ny = y + this.h - 6;
      for (let i = 0; i < 3; i++) {
        const k = ((this.stateT + i * 7) % 21) / 21;
        ctx.globalAlpha = 0.5 * (1 - k);
        ctx.fillStyle = '#f4ecd8';
        ctx.beginPath();
        ctx.arc(nx + this.facing * k * 6, ny - k * 3, 1 + k * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  /** Злые глаза и знак удара светятся поверх темноты. */
  override renderEmit(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.dead) return;
    const angry = this.state === 1 || this.state === 2;
    if (angry) {
      const low = 3;
      const ex = x + this.w / 2 + this.facing * 10.5 * 1.2;
      const ey = y + this.h + (-8.5 + low) * 1.2;
      ctx.fillStyle = '#ff5a3a';
      ctx.fillRect(Math.round(ex) - 1, Math.round(ey), 2, 1);
      halo('#ff5a3a', ex, ey, 6, 0.7);
    }
    if (this.windup > 0) mobTell(ctx, x + this.w / 2, y - 4, this.windup, 1 - this.windup / 34);
  }
}

ENEMY_TYPES.ram = Ram;
