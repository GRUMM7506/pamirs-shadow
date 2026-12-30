/**
 * Тигран. Его нет в песне, о нём не знает ни один житель, и на карте его места нет.
 * Он стоит под картой, на сцене, спиной к залу — и говорит по одному.
 *
 * Бой — три раунда и овертайм. Приёмы собраны в связки; связки берутся из колоды и не повторяются,
 * пока колода не кончится. С каждым раундом приёмы растут (больше волн, проходов, колец),
 * а передышки между связками — короче. Каждый удар объявлен заранее: замахом, меткой или светом.
 * Когда кажется, что всё кончено, — ещё нет: он встаёт, говорит и достаёт мяч.
 * В овертайме к прежним приёмам добавляются шесть новых — с мячом. Мяч можно отбить ударом: он летит в хозяина.
 */
import { TILE, VIEW_H, VIEW_W } from '../../config';
import { sound } from '../../audio/sound';
import { PK } from '../../gfx/particles';
import { LOOKS } from '../../gfx/looks';
import { registerFace } from '../../gfx/portraits';
import { T } from '../../engine/tilemap';
import { actionLabel } from '../../engine/input';
import { promptLabel } from '../../ui/labels';
import { atlas, expedition } from '../../world/expedition-mode';
import { isAuthoredUnderStage, UNDER_STAGE_LAYOUT } from '../../world/under-stage-route';
import { underStageWon, UNDER_STAGE_WORDS } from '../../story/expedition-under-stage';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { coinLuck } from '../skins';
import { Beam, Boss, BOSS_TYPES, BossShot, Shockwave } from './bosses';
import { deflectAim, deflectFx, deflectHit } from './items';
import { ASH, CYAN, noise2, RED, RED2 } from './under';

type StageDeck = Readonly<{x:readonly [number,number];top:number;floor:number;pad:number}>;
const STAGE_DECK:StageDeck = {
  x:[UNDER_STAGE_LAYOUT.lane[0] * TILE, (UNDER_STAGE_LAYOUT.lane[1] + 1) * TILE],
  top:UNDER_STAGE_LAYOUT.retreat[1] * TILE, floor:UNDER_STAGE_LAYOUT.lane[2] * TILE,
  pad:(UNDER_STAGE_LAYOUT.wake + .5) * TILE,
};
function stageX(deck:StageDeck,x:number,pad=0):number {
  return Math.max(deck.x[0]+pad,Math.min(deck.x[1]-pad,x));
}
function stageY(deck:StageDeck,y:number,pad=0):number {
  return Math.max(deck.top+pad,Math.min(deck.floor-pad,y));
}
function stageClip(ctx:CanvasRenderingContext2D,deck:StageDeck|undefined,offsetX:number,offsetY:number):void {
  if(!deck)return;
  ctx.save();ctx.beginPath();
  ctx.rect(deck.x[0]+offsetX,deck.top+offsetY,deck.x[1]-deck.x[0],deck.floor-deck.top);
  ctx.clip();
}
function stageUnclip(ctx:CanvasRenderingContext2D,deck:StageDeck|undefined):void {
  if(deck)ctx.restore();
}
function stageLight(deck:StageDeck|undefined,x:number,r:number):number {
  return deck ? Math.max(0,Math.min(r,x-deck.x[0],deck.x[1]-x)) : r;
}
function stageShot(shot:BossShot,deck:StageDeck|undefined):BossShot {
  if(deck){
    shot.x=stageX(deck,shot.cx,shot.r)-shot.r;
    shot.y=stageY(deck,shot.cy,shot.r)-shot.r;
    shot.horizontalBounds=deck.x;
    shot.verticalBounds=[deck.top,deck.floor];
    shot.clipToAperture=true;
  }
  return shot;
}
function stageWave(x:number,y:number,dir:number,speed:number,color:string,deck?:StageDeck):Shockwave {
  const start=deck?Math.max(deck.x[0],Math.min(deck.x[1]-10,x)):x;
  return new Shockwave(start,y,dir,speed,color,deck?.x);
}
class StageBeam extends Beam {
  constructor(x:number,y:number,w:number,h:number,color:string,tell:number,burn:number,private readonly deck:StageDeck){
    super(x,y,w,h,color,tell,burn);
  }
  override render(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    stageClip(ctx,this.deck,x-this.x,y-this.y);
    super.render(ctx,p,x,y);
    stageUnclip(ctx,this.deck);
  }
  override lights(p:Play):void {
    const radius=stageLight(this.deck,this.cx,Math.min(120,Math.max(this.w,this.h)));
    if(this.life>=this.tell&&radius>0)p.lightLayer.add(this.cx,this.cy,radius,this.color,.7);
  }
}

/** Приёмы. 0 — передышка: он стоит, руки в карманах, и ждёт. */
const M = { rest: 0, line: 1, rhyme: 2, dash: 3, slam: 4, rain: 5, ring: 6, spiral: 7, echo: 8, silence: 9, lag: 10, mines: 11, under: 12, pull: 13, fake: 14, dribble: 15, three: 16, dunk: 17, spin: 18, pass: 19, halo: 20 } as const;

/** Откат: во сколько раз замедляются снаряды, пока картинка «висит». */
const LAG_SLOW = 0.15;
/** Keep all native moves but shorten the two long health bars on the authored Stage. */
const STAGE_OPENING_HP = 90;
const STAGE_OVERTIME_HP = 0.75;

/** Связки по раундам. Первая — знакомство по одному приёму, дальше — сцепки. */
const COMBOS: readonly (readonly number[][])[] = [
  [[M.line], [M.rhyme, M.dash], [M.slam, M.ring], [M.rain], [M.mines, M.dash], [M.under], [M.spiral]],
  [[M.dash, M.slam, M.ring], [M.line, M.rhyme], [M.rain, M.under], [M.spiral, M.dash], [M.echo, M.slam], [M.pull, M.ring], [M.mines, M.line], [M.lag, M.rhyme]],
  [[M.silence], [M.echo, M.slam, M.ring], [M.spiral, M.under], [M.rain, M.rhyme, M.dash], [M.pull, M.slam, M.line], [M.mines, M.spiral], [M.lag, M.line, M.dash], [M.under, M.echo]],
  // овертайм: мяч в каждой связке, старые приёмы — между бросками
  [
    [M.dribble, M.dash, M.three],
    [M.spin, M.rhyme, M.dunk],
    [M.pass, M.silence],
    [M.halo, M.dribble, M.slam],
    [M.three, M.under, M.spin],
    [M.dunk, M.echo, M.pass],
    [M.lag, M.halo, M.three, M.dash],
    [M.spiral, M.dribble, M.pull],
    [M.line, M.dunk, M.rain],
  ],
];
/** Передышка после связки и пауза между приёмами внутри неё — по раундам. */
const REST = [74, 58, 46, 34];
const GAP = [16, 12, 9, 6];
const ROUND_NAME = ['Раунд первый', 'Раунд второй', 'Раунд третий', 'Овертайм'];
const ROUND_LINE = ['Свет гаснет не сразу. Сначала — в глазах.', 'Я строил из слов. Ты пришёл с фонарём.', 'Ниже карты нет дна. Есть только я.', 'Слова кончились. Остался счёт.'];
/** Что он говорит, когда встаёт. Курьер отвечает один раз. */
const TALK: readonly (readonly [string, string])[] = [
  ['tigran', 'Три раунда. Ты слушал лучше, чем те, кто хлопал.'],
  ['tigran', 'Думаешь, я упал? Я поклонился. Это разные вещи.'],
  ['hero', 'Мне нечего тебе доставить. Я просто провалился.'],
  ['tigran', 'Сюда все просто проваливаются. Остаются — не все.'],
  ['tigran', 'Слова я потратил. Остался мяч. Он не рифмуется — он попадает.'],
  ['tigran', 'Овертайм.'],
];
/** Второй раз он не повторяется: кто вернулся после поражения, слышит две строки. */
const TALK_AGAIN: readonly (readonly [string, string])[] = [
  ['tigran', 'Снова ты. Тогда без предисловий.'],
  ['tigran', 'Овертайм.'],
];
const HEARD = 'seen:overtime';
/** Дриблинг: скорость по полу и высота отскока (скорость вверх) — у каждого мяча свои. */
const DRIBBLE: readonly (readonly [number, number])[] = [
  [2.7, 4.4],
  [2.0, 6.2],
  [3.3, 3.8],
  [2.4, 5.3],
];
/** Мяч: шов, тень, тело, блик. Серо-зелёный, тёртый. */
const BALL = ['#23281c', '#58623f', '#7c8760', '#aab58c'] as const;
const BALL_HW = [3, 4, 5, 6, 6, 6, 6, 6, 6, 5, 4, 3];

// лицо под капюшоном видно только в разговоре
registerFace('tigran', { portrait: 'tigran', skin: '#c89a76', hair: '#17131c', eyes: '#2a160e', hat: 'hood', hatColor: '#0d0d11', hatColor2: '#2a2c36', beard: 'none', cloth: '#0d0d11', cloth2: RED }, RED);
LOOKS.tigran = { build: 'guard', garment: 'coat', prop: 'none', scarf: RED, brows: 'thick', face: 'soft', bg: 'stars' };

/** Мяч 12×12 с центром в (cx, cy): швы вращаются вместе с ним. */
export function drawBall(ctx: CanvasRenderingContext2D, cx: number, cy: number, spin: number, hot = false, lit = false): void {
  const X = Math.round(cx);
  const Y = Math.round(cy);
  for (let i = 0; i < 12; i++) {
    const hw = BALL_HW[i]!;
    ctx.fillStyle = lit ? '#fff3c4' : i < 6 ? BALL[2] : BALL[1];
    ctx.fillRect(X - hw, Y - 6 + i, hw * 2, 1);
  }
  ctx.fillStyle = lit ? '#ffffff' : BALL[3];
  ctx.fillRect(X - 3, Y - 5, 3, 1);
  ctx.fillRect(X - 4, Y - 4, 2, 2);
  ctx.fillStyle = hot ? RED : BALL[0];
  for (let k = 0; k < 2; k++) {
    const a = spin + (k * Math.PI) / 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    for (let d = -5; d <= 5; d++) ctx.fillRect(X + Math.floor(c * d), Y + Math.floor(sn * d), 1, 1);
  }
}

/**
 * Мяч. Летит по дуге или по прямой, скачет по полу, отскакивает от стен арены.
 * Удар героя отбивает его: мяч летит в хозяина и ранит его сильнее, чем удар.
 */
export class Ball extends Entity {
  life = 0;
  friendly = false;
  private spin = 0;
  /** Куда упадёт (px) — метка на полу, пока мяч в первом полёте. */
  markX = -1;
  /** При первом ударе о пол пускает волны по полу. */
  wave = false;
  /** Раскалён: швы красные. */
  hot = false;
  constructor(
    x: number,
    y: number,
    public vx: number,
    public vy: number,
    private readonly floor: number,
    /** Сколько раз отскочит от пола; потом лопается. */
    public bounces = 0,
    /** Скорость вверх после отскока (0 — упругий: теряет немного). */
    public rebound = 0,
    private readonly grav = 0.24,
    /** Сколько раз отскочит от стен арены. */
    private walls = 0,
    private readonly lo = 16,
    private readonly hi = 944,
    private readonly maxLife = 480,
    private readonly deck?: StageDeck,
  ) {
    super();
    this.w = this.h = 12;
    this.x = (deck?stageX(deck,x,6):x) - 6;
    this.y = (deck?stageY(deck,y,6):y) - 6;
    this.touchDamage = 1;
    this.z = 2;
    this.hittable = true;
  }
  /** Навесной бросок: через T кадров мяч ляжет на пол в точке tx. */
  static lob(x: number, y: number, tx: number, floor: number, T: number, g: number, lo: number, hi: number, deck?:StageDeck): Ball {
    const b = new Ball(x, y, (tx - x) / T, (floor - 6 - y) / T - (g * (T + 1)) / 2, floor, 0, 0, g, 0, lo, hi, 480, deck);
    b.markX = deck ? stageX(deck,tx,6) : tx;
    return b;
  }
  private pop(p: Play): void {
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 8, BALL[2], 2, p.vrng, 16);
    sound.sfx('slam', 2, 0.2);
  }
  override update(p: Play): void {
    this.life++;
    if (this.friendly) {
      this.x += this.vx;
      this.y += this.vy;
      if(this.deck&&(this.x<this.lo||this.x+this.w>this.hi||this.y<this.deck.top||this.y+this.h>this.deck.floor)){
        this.dead=true;
        return;
      }
      this.spin += 0.5;
      if (this.life % 2 === 0) p.parts.spawn(this.cx, this.cy, 0, 0, 10, '#fff3c4', 1, 0, PK.GLOW);
      if (deflectHit(p, this, 3, this.vx) || this.life > 120 || this.x < this.lo - 20 || this.x > this.hi + 8 || this.y < 0 || this.y > this.floor) this.pop(p);
      return;
    }
    if (this.life > this.maxLife) {
      // долетел (пас пойман) или выдохся
      this.dead = true;
      return;
    }
    this.vy += this.grav;
    this.x += this.vx;
    this.y += this.vy;
    if(this.deck&&(this.y<this.deck.top||this.y+this.h>this.deck.floor&&this.floor!==this.deck.floor)){
      this.dead=true;
      return;
    }
    this.spin += this.vx * 0.11 + 0.05;
    if (this.x < this.lo || this.x + this.w > this.hi) {
      if (this.walls-- <= 0) return this.pop(p);
      this.x = this.x < this.lo ? this.lo : this.hi - this.w;
      this.vx = -this.vx;
      sound.sfx('slam', 1.7, 0.3);
    }
    if (this.vy > 0 && this.y + this.h >= this.floor) {
      this.y = this.floor - this.h;
      this.markX = -1;
      if (this.wave) {
        this.wave = false;
        p.shake(3, 8);
        p.ents.push(stageWave(this.cx + 2, this.floor, 1, 2.6, RED,this.deck), stageWave(this.cx - 12, this.floor, -1, 2.6, RED,this.deck));
      }
      if (this.bounces-- <= 0) return this.pop(p);
      this.vy = -(this.rebound || this.vy * 0.86);
      sound.sfx('slam', 1.5, 0.3);
      p.parts.burst(this.cx, this.floor - 1, 3, ASH[3], 1.2, p.vrng, 10, 0.05, 1);
    }
  }
  override onHit(p: Play, _dmg: number, dir: number, kind: HitKind): boolean {
    if (this.friendly || kind !== 'melee') return false;
    // отбит: летит в хозяина
    this.friendly = true;
    this.touchDamage = 0;
    this.life = 0;
    this.markX = -1;
    const v = deflectAim(p, this.cx, this.cy, dir, 7);
    this.vx = v.vx;
    this.vy = v.vy;
    deflectFx(p, this.cx, this.cy);
    return true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    stageClip(ctx,this.deck,x-this.x,y-this.y);
    if (this.markX >= 0 && !this.friendly) {
      // куда ляжет: скобки на полу сходятся, пока мяч летит
      const mx = Math.round(x + 6 + this.markX - this.cx);
      const my = Math.round(y + this.floor - this.y);
      const g = 6 + ((this.life >> 1) % 4);
      ctx.fillStyle = this.life % 6 < 3 ? RED : ASH[4];
      ctx.fillRect(mx - g - 3, my - 1, 4, 1);
      ctx.fillRect(mx + g, my - 1, 4, 1);
      ctx.fillRect(mx - g - 3, my - 4, 1, 3);
      ctx.fillRect(mx + g + 3, my - 4, 1, 3);
    }
    drawBall(ctx, x + 6, y + 6, this.spin, this.hot, this.friendly);
    stageUnclip(ctx,this.deck);
  }
  override lights(p: Play): void {
    const radius=stageLight(this.deck,this.cx,18);
    if(radius>0)p.lightLayer.add(this.cx, this.cy, radius, this.friendly ? '#fff3c4' : this.hot ? RED : ASH[3], 0.45);
  }
}

/** Разрез во тьме: сначала тлеет красным, потом бьёт. Его свет — единственное предупреждение. */
export class Slash extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    w: number,
    h: number,
    readonly tell = 20,
    readonly burn = 8,
    private readonly deck?:StageDeck,
  ) {
    super();
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.z = 3;
  }
  override update(p: Play): void {
    this.life++;
    if (this.life === this.tell) {
      sound.sfx('swing', 0.7, 0.8);
      p.shake(3, 6);
    }
    this.touchDamage = this.life >= this.tell && this.life < this.tell + this.burn ? 1 : 0;
    if (this.life > this.tell + this.burn + 5) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    stageClip(ctx,this.deck,x-this.x,y-this.y);
    const X = Math.round(x);
    const Y = Math.round(y);
    if (this.life < this.tell) {
      // тлеющая рамка: чем ближе удар, тем плотнее
      const k = this.life / this.tell;
      ctx.globalAlpha = 0.25 + k * 0.5;
      ctx.fillStyle = RED;
      ctx.fillRect(X, Y, this.w, 1);
      ctx.fillRect(X, Y + this.h - 1, this.w, 1);
      const m = Math.round((this.w / 2) * (1 - k));
      ctx.fillRect(X + m, Y + (this.h >> 1), this.w - m * 2, 1);
      ctx.globalAlpha = 1;
      stageUnclip(ctx,this.deck);
      return;
    }
    const k = Math.max(0, 1 - (this.life - this.tell) / (this.burn + 5));
    ctx.globalAlpha = k;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(X, Y + Math.round((this.h * (1 - k)) / 2), this.w, Math.max(1, Math.round(this.h * k)));
    ctx.fillStyle = RED;
    ctx.fillRect(X, Y, this.w, 2);
    ctx.fillRect(X, Y + this.h - 2, this.w, 2);
    ctx.globalAlpha = 1;
    stageUnclip(ctx,this.deck);
  }
  override lights(p: Play): void {
    const hot = this.life >= this.tell;
    const radius=stageLight(this.deck,this.cx,hot ? this.w * 0.7 : 26 + (this.life / this.tell) * 22);
    if(radius>0)p.lightLayer.add(this.cx,this.cy,radius,hot ? '#ffffff' : RED,hot ? 0.9 : 0.55);
  }
}

/** Отзвук рывка: повторяет путь хозяина с опозданием. */
export class Shade extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    readonly vx: number,
    readonly delay: number,
    readonly dist: number,
    private readonly deck?:StageDeck,
  ) {
    super();
    this.w = 14;
    this.h = 28;
    this.x = x;
    this.y = y;
    this.z = 2;
  }
  private gone = 0;
  override update(p: Play): void {
    this.life++;
    if (this.life < this.delay) return;
    this.touchDamage = 1;
    this.x += this.vx;
    if(this.deck&&(this.x<this.deck.x[0]||this.x+this.w>this.deck.x[1])){
      this.dead=true;
      return;
    }
    this.gone += Math.abs(this.vx);
    if (this.life % 2 === 0) p.parts.spawn(this.cx, this.y + p.vrng.range(2, this.h), -this.vx * 0.1, 0, 12, RED2, 2, 0, PK.SQUARE, 0.9);
    if (this.gone >= this.dist) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    stageClip(ctx,this.deck,x-this.x,y-this.y);
    const wait = this.life < this.delay;
    // пока ждёт — мерцающий контур на старте: видно, сколько их и когда пойдут
    ctx.globalAlpha = wait ? 0.2 + 0.25 * (this.life / this.delay) + (this.life % 4 < 2 ? 0.1 : 0) : 0.8;
    figure(ctx, x + this.w / 2, y + this.h, Math.sign(this.vx) || 1, 2, this.life, false, wait ? RED2 : RED);
    ctx.globalAlpha = 1;
    stageUnclip(ctx,this.deck);
  }
  override lights(p: Play): void {
    const radius=stageLight(this.deck,this.cx,24);
    if (radius>0&&this.life>=this.delay)p.lightLayer.add(this.cx,this.cy,radius,RED,0.5);
  }
}

/** Слово, брошенное под ноги: мигает, потом рвётся веером вверх. */
export class Mine extends Entity {
  life = 0;
  private readonly x0: number;
  private readonly y0: number;
  constructor(
    x: number,
    y: number,
    private readonly tx: number,
    private readonly floor: number,
    private readonly fuse: number,
    private readonly deck?:StageDeck,
  ) {
    super();
    this.w = 8;
    this.h = 8;
    this.x = this.x0 = x - 4;
    this.y = this.y0 = y - 4;
    this.z = 2;
  }
  override update(p: Play): void {
    this.life++;
    const fly = 30;
    if (this.life <= fly) {
      const k = this.life / fly;
      this.x = this.x0 + (this.tx - 4 - this.x0) * k;
      this.y = this.y0 + (this.floor - 8 - this.y0) * k - Math.sin(k * Math.PI) * 46;
      if(this.deck)this.y=Math.max(this.deck.top,this.y);
      return;
    }
    const left = fly + this.fuse - this.life;
    if (left === 12) sound.sfx('windup', 1.8, 0.3);
    if (left > 0) return;
    this.dead = true;
    sound.sfx('fire', 1.1, 0.6);
    p.shake(2, 6);
    p.parts.burst(this.cx, this.cy, 10, RED, 2.4, p.vrng, 18, 0.05, 2, PK.GLOW);
    for (let i = -2; i <= 2; i++) p.ents.push(stageShot(new BossShot(this.cx, this.cy - 4, i * 0.85, -3.5 + Math.abs(i) * 0.35, i === 0 ? ASH[4] : RED, 3, 0.12, false, 150),this.deck));
    const pl = p.player;
    if ((!this.deck||pl.cx>=this.deck.x[0]&&pl.cx<this.deck.x[1])&&Math.hypot(pl.cx - this.cx, pl.cy - this.cy) < 18) p.damage(1, this.cx);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const X = Math.round(x);
    const Y = Math.round(y);
    const left = 30 + this.fuse - this.life;
    const hot = this.life > 30 && this.life % (left < 16 ? 4 : 10) < 2;
    ctx.fillStyle = ASH[0];
    ctx.fillRect(X, Y, 8, 8);
    ctx.fillStyle = hot ? ASH[4] : RED;
    ctx.fillRect(X + 1, Y + 1, 6, 6);
    ctx.fillStyle = ASH[0];
    ctx.fillRect(X + 2, Y + 3, 4, 1);
    ctx.fillRect(X + 2, Y + 5, 3, 1);
  }
  override lights(p: Play): void {
    const radius=stageLight(this.deck,this.cx,16);
    if(radius>0)p.lightLayer.add(this.cx,this.cy,radius,RED,0.4);
  }
}

/**
 * Фигура: капюшон, длинное пальто, красный шарф по ветру. Лица нет — только один красный огонёк.
 * pose: 0 — стоит, руки в карманах; 1 — рука поднята (замах); 2 — рывок; 3 — на колене; 4 — руки в стороны;
 * 5 — рука вперёд-вверх, палец выставлен: на нём крутится мяч (сам мяч рисует хозяин).
 */
function figure(ctx: CanvasRenderingContext2D, cx: number, foot: number, f: number, pose: number, t: number, white: boolean, tint?: string): void {
  const X = Math.round(cx);
  const F = Math.round(foot);
  const c0 = white ? '#ffffff' : (tint ?? ASH[0]);
  const c1 = white ? '#ffffff' : (tint ?? ASH[1]);
  const rim = white ? '#ffffff' : (tint ?? ASH[2]);
  const R = (x: number, y: number, w: number, h: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.fillRect(X + x, F + y, w, h);
  };
  const kneel = pose === 3 ? 7 : 0;
  const lean = pose === 2 ? f * 3 : 0;
  // шарф: пять звеньев, каждое качается чуть позже предыдущего
  if (!tint) {
    for (let i = 0; i < 6; i++) {
      const sx = -f * (4 + i * 3) + lean;
      const sy = -22 + kneel + Math.round(Math.sin(t * 0.16 - i * 0.7) * (1 + i * 0.5)) + (pose === 2 ? -i : i >> 1);
      R(sx - 1, sy, 3, 2, white ? '#ffffff' : i < 4 ? RED : RED2);
    }
  }
  // плащ за спиной: полотнища отстают одно от другого; в рывке вытягиваются в струну
  if (pose !== 3) {
    for (let i = 0; i < 4; i++) {
      const sx = pose === 2 ? -f * (7 + i * 3) : -f * (5 + i * 2) + (lean >> 1);
      const sy = pose === 2 ? -19 + i : -15 + i * 3 + Math.round(Math.sin(t * 0.11 - i * 0.8) * (0.5 + i * 0.4));
      R(sx - 1, sy, 3, pose === 2 ? 3 : 5, c0);
    }
  }
  // ноги
  if (pose === 3) {
    R(-5, -5, 5, 5, c1);
    R(1, -3, 6, 3, c1);
  } else if (pose === 2) {
    R(-f * 6 - 1, -5, 3, 5, c1);
    R(f * 2 - 1, -4, 3, 4, c1);
  } else {
    R(-4, -6, 3, 6, c1);
    R(1, -6, 3, 6, c1);
  }
  // пальто: плечи, корпус, расклешённый низ, пола по ветру
  R(-6 + lean, -22 + kneel, 12, 15 - kneel, c0);
  R(-7 + (lean >> 1), -9, 14, 4, c0);
  const fl = Math.round(Math.sin(t * 0.13) * 1.5);
  R(-f * 8 + fl, -8, 3, 3, c0);
  R(f * 5 + lean, -21 + kneel, 1, 14 - kneel, rim);
  // капюшон
  R(-5 + lean, -31 + kneel, 10, 10, c0);
  R(-4 + lean, -32 + kneel, 8, 1, c0);
  R(-f * 6 + lean, -28 + kneel, 2, 6, c0);
  R(f * 4 + lean, -30 + kneel, 1, 8, rim);
  if (!white && !tint) {
    // лицо — провал; в нём один огонёк и бледный отсвет второго глаза
    R(-3 + f + lean, -28 + kneel, 6, 5, '#000000');
    R(f * 2 + lean, -26 + kneel, 2, 1, RED);
    R(-f + lean, -26 + kneel, 1, 1, ASH[2]);
  }
  // руки
  if (pose === 1) {
    R(f * 6 + lean, -22 + kneel, 2, 2, c0);
    R(f * 7 + lean, -27 + kneel, 2, 6, c0);
    R(f * 7 + lean, -29 + kneel, 2, 2, white ? '#ffffff' : ASH[3]);
  } else if (pose === 4) {
    R(-11, -22, 5, 2, c0);
    R(6, -22, 5, 2, c0);
    R(-12, -23, 2, 2, white ? '#ffffff' : ASH[3]);
    R(10, -23, 2, 2, white ? '#ffffff' : ASH[3]);
  } else if (pose === 2) {
    R(f * 6 + lean, -20, 6, 2, c0);
    R(f * 12 + lean, -21, 3, 3, white ? '#ffffff' : ASH[4]);
  } else if (pose === 5) {
    // вторая рука в кармане, первая держит мяч на пальце
    R(-f * 6 - 1, -17, 2, 6, c1);
    R(f * 6, -22, 2, 2, c0);
    R(f * 7, -27, 2, 6, c0);
    R(f * 8, -30, 1, 3, white ? '#ffffff' : ASH[3]);
  } else {
    R(-7 + lean, -17 + kneel, 2, 6, c1);
    R(5 + lean, -17 + kneel, 2, 6, c1);
  }
}

export class Tigran extends Boss {
  readonly bossId = 'tigran';
  readonly title = 'Тигран';
  readonly sub = 'Тише. Здесь говорят по одному';
  override readonly color = RED;
  override victoryHead: string | undefined = 'Занавес';
  readonly battleDeck?:StageDeck;
  protected override heavyStates: readonly number[] = [M.dash, M.slam, M.echo, M.dunk];
  /** Взрыв в конце притяжения — два сердца. */
  protected override heavyTells: readonly number[] = [M.pull];
  /** Для окна разговора: кто говорит и где он стоит. */
  readonly id = 'tigran';
  talking = false;

  /** Верх пола арены и её края (px). */
  private readonly floor: number;
  private readonly left: number;
  private readonly right: number;
  /** Раунд 1–3 — по здоровью, 4 — овертайм. */
  private encore = false;
  private get round(): number {
    return this.encore ? 4 : this.phase;
  }
  private queue: number[] = [];
  private bag: number[][] = [];
  private lastCombo = -1;
  private restT = 50;
  /** Кадры текущего приёма. */
  private mt = 0;
  private opened = false;
  /** Проявленность фигуры после скачка 0..1 и «его нет» (тишина). */
  private vis = 1;
  private gone = false;
  private stance = 0;
  private jit = 0;
  /** Темнота комнаты до его вмешательства. */
  private dark0 = -1;
  /** Где герой был раньше: 96 кадров истории для отката. */
  private readonly hist = new Float32Array(192);
  private hi = 0;
  private histCount = 0;
  private histTick = -1;
  private lagPoint:readonly [number,number]|null=null;
  get lagDestination():readonly [number,number]|null {
    return this.state===M.lag&&this.mt<36?this.lagPoint:null;
  }
  // рабочие переменные приёмов
  private side = 1;
  private ax = 0;
  private ay = 0;
  private bx = 0;
  private n = 0;
  private pass = 0;
  private lastPick = -1;
  private slowed: BossShot[] = [];
  private eyeX = 0;
  private eyeY = 0;
  private by = 0;
  private t0 = 0;
  private t1 = 0;
  private low = false;
  /** Разговор после ложного финала: 0 — не было, 1 — идёт, 2 — сказано. */
  private talkS = 0;
  private dlg: typeof import('../../ui/dialog') | null = null;

  private readonly play: Play;
  constructor(p: Play, tx: number, ty: number) {
    const deck=expedition&&!atlas&&!p.rush&&isAuthoredUnderStage(p.def)?STAGE_DECK:undefined;
    super(p,tx,ty,16,30,deck?STAGE_OPENING_HP:120);
    this.play=p;
    this.battleDeck=deck;
    this.floor=this.battleDeck?.floor??this.y+this.h;
    this.left=this.battleDeck?this.battleDeck.x[0]+this.w/2+1:30;
    this.right=this.battleDeck?this.battleDeck.x[1]-this.w/2-1:p.map.pw-30;
    if(this.battleDeck){
      this.victoryHead=UNDER_STAGE_WORDS[p.game.settings.lang].victory;
      this.touchDamage=0;
      this.hittable=false;
    }
    this.facing = 1;
  }

  /** Тяжёл только сам удар — рывок и падение; пока он встаёт с колена, касание обычное. */
  override get heavyNow(): boolean {
    return super.heavyNow && this.stance === 2;
  }

  /** Он не начинает, пока к нему не подойдут. */
  private atPad(p:Play):boolean {
    const pl=p.player;
    return !!this.battleDeck&&pl.state==='normal'&&pl.onGround&&
      Math.abs(pl.bottom-this.floor)<=1&&!pl.inWater&&Math.abs(pl.cx-this.battleDeck.pad)<TILE*1.5;
  }
  override shouldWake(p: Play): boolean {
    if(this.battleDeck)return this.atPad(p)&&p.input.pressed('up')&&!underStageWon(p.save);
    return p.player.onGround && Math.abs(p.player.cx - this.cx) < 250;
  }

  override wake(p: Play): void {
    super.wake(p);
    this.dark0 = p.lightLayer.darkness;
    p.glitch = Math.max(p.glitch, 0.7);
    // окно разговора понадобится нескоро — подгружаем заранее
    void import('../../ui/dialog').then((m) => {
      m.registerSpeaker('tigran', this.title, RED, 0.55);
      this.dlg = m;
    });
  }

  override update(p:Play):void {
    const wasIntro=this.introT>0;
    super.update(p);
    if(this.battleDeck&&wasIntro&&this.introT===0)this.show();
  }

  override idle(p: Play): void {
    // до боя стоит спиной; на заставке медленно оборачивается
    const away = p.player.cx < this.cx ? 1 : -1;
    this.facing = this.introT > 0 && this.introT < 90 ? -away : away;
    this.stance = 0;
  }

  // ─────────── помощники ───────────
  /** Стены арены для мяча. */
  private get wallL(): number {
    return this.battleDeck?.x[0]??16;
  }
  private get wallR(): number {
    return this.battleDeck?.x[1]??this.right+14;
  }
  private get mid():number {return this.battleDeck?(this.wallL+this.wallR)/2:this.play.map.pw/2;}
  private clampX(x: number): number {
    return Math.max(this.left, Math.min(this.right, x));
  }
  private put(cx: number, foot: number): void {
    const nextX=(this.battleDeck?this.clampX(cx):cx)-this.w/2;
    const nextY=(this.battleDeck?Math.max(this.battleDeck.top+this.h,Math.min(this.floor,foot)):foot)-this.h;
    if(this.battleDeck&&this.play.map.solidRect(nextX,nextY,this.w,this.h))return;
    this.x=nextX;
    this.y=nextY;
  }
  /** Скачок: был там — стал здесь. */
  private blink(p: Play, cx: number, foot: number): void {
    const v = p.vrng;
    for (let i = 0; i < 8; i++) p.parts.spawn(this.cx + v.range(-6, 6), this.cy + v.range(-14, 14), v.range(-0.4, 0.4), v.range(-0.4, 0.4), 16, i & 1 ? ASH[3] : RED, 2, 0, PK.SQUARE, 0.9);
    this.put(this.clampX(cx), Math.min(this.floor, foot));
    this.vis = 0;
    this.jit = 10;
    sound.sfx('zap', 1.3, 0.35);
    p.glitch = Math.max(p.glitch, 0.25);
  }
  private shot(p: Play, x: number, y: number, vx: number, vy: number, color: string = ASH[4], r = 3, grav = 0, life = 260): BossShot {
    const s=stageShot(new BossShot(x,y,vx,vy,color,r,grav,false,life),this.battleDeck);
    p.ents.push(s);
    return s;
  }
  private wave(x:number,dir:number,speed:number,color:string):Shockwave {
    return stageWave(x,this.floor,dir,speed,color,this.battleDeck);
  }
  private beam(x:number,y:number,w:number,h:number,color:string,tell:number,burn:number):Beam {
    const d=this.battleDeck;
    return d?new StageBeam(x,y,w,h,color,tell,burn,d):new Beam(x,y,w,h,color,tell,burn);
  }
  private ring(p:Play,x:number,y:number,r:number,color:string,life:number):void {
    const radius=stageLight(this.battleDeck,x,r);
    if(radius>0)p.ring(x,y,radius,color,life);
  }
  private actorInDeck(p:Play):boolean {
    return !this.battleDeck||p.player.cx>=this.wallL&&p.player.cx<this.wallR;
  }
  private safeRecall(p:Play,x:number,y:number,checkThreats:boolean):boolean {
    const deck=this.battleDeck;
    const {w,h}=p.player.body;
    if(!deck||!Number.isFinite(x)||!Number.isFinite(y)||x<deck.x[0]+4||x+w>deck.x[1]-4||
      y<deck.top||Math.abs(y+h-deck.floor)>.5||p.map.solidRect(x,y,w,h)||
      !p.map.solidRect(x+1,y+h,w-2,1)||
      p.map.touches(x,y,w,h,T.SPIKE)||p.map.touches(x,y,w,h,T.WATER))return false;
    if(!checkThreats)return true;
    const pad=8;
    return !p.ents.some(e=>{
      if(e.dead||(e instanceof Ball||e instanceof BossShot)&&e.friendly)return false;
      if(e.touchDamage<=0&&!(e instanceof Beam||e instanceof Slash||e instanceof Mine||e instanceof Shade))return false;
      return e.x<x+w+pad&&e.x+e.w>x-pad&&e.y<y+h+pad&&e.y+e.h>y-pad;
    });
  }
  private recordHistory(p:Play):void {
    const b=p.player.body;
    if(this.battleDeck&&this.histTick===p.time)return;
    this.histTick=p.time;
    const valid=!this.battleDeck||p.player.onGround&&p.player.state==='normal'&&this.safeRecall(p,b.x,b.y,false);
    this.hist[this.hi*2]=valid?b.x:NaN;
    this.hist[this.hi*2+1]=valid?b.y:NaN;
    this.hi=(this.hi+1)%96;
    this.histCount=Math.min(this.histCount+1,96);
  }
  private chooseRecall(p:Play):readonly [number,number]|null {
    // If the exact old sample was airborne, use the nearest earlier supported
    // sample in the same short replay window. Never invent a point across the gate.
    for(const [start,end] of [[70,96],[58,69]] as const){
      for(let age=start;age<=Math.min(end,this.histCount);age++){
        const j=((this.hi-age+96)%96)*2;
        const x=this.hist[j]!,y=this.hist[j+1]!;
        if(this.safeRecall(p,x,y,true))return [x,y];
      }
    }
    return null;
  }
  private fireAt(p: Play, tx: number, ty: number, speed: number, color: string, r = 3): void {
    const dx = tx - this.cx;
    const dy = ty - (this.y + 8);
    const d = Math.hypot(dx, dy) || 1;
    this.shot(p, this.cx, this.y + 8, (dx / d) * speed, (dy / d) * speed, color, r);
  }
  /** Случайный вариант из n, не тот, что был в прошлый раз. */
  private pick(p: Play, n: number): number {
    let k = Math.floor(p.rng.next() * n);
    if (k === this.lastPick) k = (k + 1 + Math.floor(p.rng.next() * (n - 1))) % n;
    this.lastPick = k;
    return k;
  }
  private setDark(p: Play, k: number): void {
    if (this.dark0 < 0) return;
    p.lightLayer.darkness = this.dark0 + (0.97 - this.dark0) * k;
  }
  private show(): void {
    this.gone = false;
    this.hittable = true;
    this.touchDamage = 1;
  }
  private hide(): void {
    this.gone = true;
    this.hittable = false;
    this.touchDamage = 0;
  }
  private announce(p: Play): void {
    const r = this.round - 1;
    const words=this.battleDeck?UNDER_STAGE_WORDS[p.game.settings.lang]:undefined;
    p.banner={title:(words?.roundNames??ROUND_NAME)[r]!,sub:(words?.roundLines??ROUND_LINE)[r]!,t:0};
  }

  // ─────────── колода ───────────
  private next(p: Play): void {
    if (this.queue.length === 0) {
      const r = this.round - 1;
      if (this.bag.length === 0) this.bag = COMBOS[r]!.map((c) => [...c]);
      let i = Math.floor(p.rng.next() * this.bag.length);
      // та же связка дважды подряд не идёт (на стыке колод)
      if (this.bag.length > 1 && this.bag[i]![0] === this.lastCombo) i = (i + 1) % this.bag.length;
      const combo = this.bag.splice(i, 1)[0]!;
      this.lastCombo = combo[0]!;
      this.queue = combo;
    }
    this.start(p, this.queue.shift()!);
  }

  /** Включить приём по номеру (для кадров и проверок). */
  begin(m: number): void {
    this.queue = [];
    if (m >= M.fake) {
      this.encore = true;
      this.phase = 3;
    }
    if (m === M.fake) this.y = this.floor - this.h;
    this.start(this.play, m);
  }

  /** Начать приём: встать куда нужно и объявить удар. */
  private start(p: Play, m: number): void {
    const pl = p.player;
    const mid=this.mid;
    const k = this.round;
    this.setState(m);
    this.mt = 0;
    this.n = 0;
    this.pass = 0;
    this.stance = 1;
    this.show();
    switch (m) {
      case M.line:
        // встаёт у дальнего края кадра: стене слов нужен разбег
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 210, this.floor);
        this.facing = -this.side;
        this.tell(30, 0.9);
        break;
      case M.rhyme:
        this.side = pl.cx < this.cx ? -1 : 1;
        this.blink(p, pl.cx - this.side * 130, this.floor - 44);
        this.tell(20, 1.3);
        break;
      case M.dash:
      case M.echo:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 200, this.floor);
        this.facing = -this.side;
        this.ax = this.clampX(pl.cx - this.side * 200);
        this.tell(26, 0.7);
        if (m === M.echo) {
          const delays = k >= 3 ? [12, 24, 44, 56, 76] : [12, 24, 36];
          const dist = Math.abs(this.ax - this.cx);
          for (const d of delays) p.ents.push(new Shade(this.x, this.y, -this.side * 8, 26 + d, dist,this.battleDeck));
        }
        break;
      case M.slam:
        this.blink(p, pl.cx, this.floor - 112);
        this.tell(24, 0.6);
        break;
      case M.rain:
        this.blink(p, pl.cx, this.floor - 122);
        // сетка колонн привязана к месту, а не к герою: шаг в сторону — и ты в просвете
        this.ax = Math.round((pl.cx - 224) / 32) * 32;
        this.stance = 4;
        this.tell(30, 0.8);
        break;
      case M.ring:
        this.side = p.rng.next() < 0.5 ? 1 : -1;
        this.blink(p, pl.cx + this.side * 96, this.floor - 66);
        this.ay = p.rng.range(0, Math.PI * 2);
        this.stance = 4;
        this.tell(24, 1);
        break;
      case M.spiral:
        this.blink(p, pl.cx + p.rng.range(-50, 50), this.floor - 100);
        this.side = p.rng.next() < 0.5 ? 1 : -1;
        this.stance = 4;
        this.tell(28, 1.1);
        break;
      case M.silence:
        this.stance = 0;
        this.tell(26, 0.5);
        sound.sfx('neon_off', 0.6, 0.9);
        break;
      case M.lag: {
        // куда вернёт: где герой стоял чуть больше секунды назад
        const j = ((this.hi - 70 + 96) % 96) * 2;
        this.lagPoint=this.battleDeck?this.chooseRecall(p):null;
        this.ax=this.battleDeck?(this.lagPoint?.[0]??Number.NaN):this.hist[j]!;
        this.ay=this.battleDeck?(this.lagPoint?.[1]??Number.NaN):this.hist[j+1]!;
        this.slowed = [];
        for (const e of p.ents)
          if(e instanceof BossShot&&!e.friendly&&(!this.battleDeck||e.horizontalBounds===this.battleDeck.x)){
            e.vx *= LAG_SLOW;
            e.vy *= LAG_SLOW;
            this.slowed.push(e);
          }
        this.tell(36, 1.6);
        sound.sfx('neon_off', 1.4, 0.7);
        break;
      }
      case M.mines:
        this.side = pl.cx < this.cx ? -1 : 1;
        this.blink(p, pl.cx - this.side * 84, this.floor - 58);
        this.bx = pl.cx;
        this.tell(22, 1.2);
        break;
      case M.under:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 150, this.floor - 30);
        this.facing = -this.side;
        this.bx = pl.cx;
        this.tell(24, 0.9);
        break;
      case M.pull:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 118, this.floor);
        this.stance = 4;
        this.tell(20, 0.5);
        break;
      case M.dribble:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 190, this.floor);
        this.facing = -this.side;
        this.ay = Math.floor(p.rng.next() * 4);
        this.stance = 5;
        this.tell(24, 1.4);
        break;
      case M.three:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 200, this.floor - 96);
        this.facing = -this.side;
        this.stance = 5;
        this.tell(26, 1.1);
        break;
      case M.dunk:
        this.blink(p, pl.cx, this.floor - 126);
        this.tell(22, 0.55);
        break;
      case M.spin:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 160, this.floor);
        this.facing = -this.side;
        this.stance = 5;
        this.t0 = 18;
        this.tell(18, 1.6);
        break;
      case M.pass:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 170, this.floor - 60);
        this.facing = -this.side;
        this.stance = 5;
        this.t0 = 20;
        this.tell(20, 1.2);
        break;
      case M.halo:
        this.side = pl.cx < mid ? 1 : -1;
        this.blink(p, pl.cx + this.side * 120, this.floor - 112);
        this.stance = 4;
        this.tell(26, 0.45);
        break;
    }
  }

  /** Один кадр приёма. true — приём кончился. */
  private run(p: Play, t: number): boolean {
    const pl = p.player;
    const k = this.round;
    switch (this.state) {
      case M.line: {
        const walls = k >= 4 ? 3 : k >= 2 ? 2 : 1;
        if (t >= 30 && (t - 30) % 36 === 0 && this.n < walls) {
          this.n++;
          // просвет в три слова: на полу, на прыжке или с настила
          const g = [0, 1, 3, 4, 6][this.pick(p, 5)]!;
          const dir = -this.side;
          const sp = 2.3 + k * 0.2;
          for (let j = 0; j < 9; j++) if (j < g || j > g + 2) this.shot(p, this.cx + dir * 10, this.floor - 8 - j * 13, dir * sp, 0, j & 1 ? RED : ASH[4], 4, 0, 320);
          sound.sfx('shoot', 0.6, 0.8);
          p.shake(2, 5);
          if (this.n < walls) this.tell(22, 0.9);
        }
        this.stance = this.windup > 0 ? 1 : 0;
        return t > 30 + walls * 36 + 6;
      }
      case M.rhyme: {
        const pairs = k + 2;
        this.facing = pl.cx > this.cx ? 1 : -1;
        const u = t - 20;
        if (u >= 0 && this.n < pairs * 2) {
          const ph = u % 26;
          if (ph === 0) {
            // первая строка — в героя
            this.fireAt(p, pl.cx, pl.cy, 3.2, ASH[4]);
            sound.sfx('shoot', 1.2, 0.6);
            this.n++;
          } else if (ph === 9) {
            // вторая, в рифму, — туда, куда он бежит
            const d = Math.hypot(pl.cx - this.cx, pl.cy - this.cy) / 3.4;
            this.fireAt(p, pl.cx + pl.body.vx * d, pl.cy + Math.max(-1.5, Math.min(1.5, pl.body.vy)) * d * 0.5, 3.4, RED);
            sound.sfx('shoot', 0.9, 0.6);
            this.n++;
            if (k >= 3 && this.n < pairs * 2) this.blink(p, pl.cx - this.side * (this.n % 4 === 0 ? 130 : -130), this.floor - 44);
          }
        }
        return u > pairs * 26;
      }
      case M.dash:
      case M.echo: {
        if (t < 26) return false;
        this.stance = 2;
        const passes = this.state === M.echo ? 1 : k >= 3 ? 3 : k >= 2 ? 2 : 1;
        if (this.windup > 0) return false;
        if (this.pass < 2) {
          // проход: первый — по полу, второй — на высоте прыжка
          const dir = Math.sign(this.ax - this.cx) || -this.side;
          this.facing = dir;
          this.x += dir * 8;
          if (t % 2 === 0) p.parts.spawn(this.cx - dir * 6, this.y + p.vrng.range(4, this.h), -dir * 0.6, 0, 14, RED, 2, 0, PK.SQUARE, 0.9);
          if (t % 6 === 0) sound.sfx('dash', 0.8, 0.4);
          if ((this.ax - this.cx) * dir <= 0) {
            this.pass++;
            if (this.pass >= passes) return true;
            if (this.pass === 1) {
              this.put(this.cx, this.floor - 44);
              this.ax = this.clampX(pl.cx - dir * 200);
              this.tell(16, 1);
            } else {
              // третий — наискось, в то место, где герой сейчас
              this.put(this.cx, this.floor - 96);
              this.ax=this.battleDeck?this.clampX(pl.cx):pl.cx;
              this.ay=this.battleDeck?stageY(this.battleDeck,pl.cy,this.h/2):pl.cy;
              this.tell(16, 1.3);
            }
          }
          return false;
        }
        const dx = this.ax - this.cx;
        const dy = this.ay - this.cy;
        const d = Math.hypot(dx, dy) || 1;
        this.facing = dx > 0 ? 1 : -1;
        this.x += (dx / d) * 8;
        this.y = Math.min(this.floor - this.h, this.y + (dy / d) * 8);
        if (d < 10 || this.y >= this.floor - this.h) {
          p.shake(3, 8);
          sound.sfx('slam', 1.2, 0.5);
          return true;
        }
        return false;
      }
      case M.slam: {
        if (t < 16) this.x += (pl.cx - this.cx) * 0.2;
        if (t < 24) return false;
        if (this.pass === 0) {
          this.stance = 2;
          this.facing = pl.cx > this.cx ? 1 : -1;
          this.y += 9;
          if (this.y + this.h >= this.floor) {
            this.y = this.floor - this.h;
            this.pass = 1;
            this.n = t;
            p.shake(6, 14);
            sound.sfx('slam', 0.7, 0.9);
            p.parts.burst(this.cx, this.floor - 2, 16, ASH[3], 2.6, p.vrng, 22, 0.1, 2);
            p.ents.push(this.wave(this.cx + 6, 1, 3.2, RED), this.wave(this.cx - 16, -1, 3.2, RED));
            if (k >= 2) for (let i = -2; i <= 2; i++) this.shot(p, this.cx, this.floor - 10, i * 1.1, -4.3 + Math.abs(i) * 0.4, i & 1 ? RED : ASH[4], 3, 0.14, 170);
            if (k >= 4) p.ents.push(this.wave(this.cx + 6, 1, 1.9, ASH[3]), this.wave(this.cx - 16, -1, 1.9, ASH[3]));
          }
          return false;
        }
        // встаёт с колена: здесь его можно достать
        this.stance = 3;
        return t - this.n > 24;
      }
      case M.rain: {
        const waves = k + 1;
        const u = t - 30;
        if (u >= 0 && u % 30 === 0 && this.n < waves) {
          const w = this.n++;
          const step = k >= 3 ? 3 : 2;
          for (let j = 0; j < 15; j++) {
            if ((j + w) % step === 0) continue;
            const x = this.ax + j * 32;
            if(this.battleDeck?x<this.wallL||x+16>this.wallR:x<16||x>p.map.pw-32)continue;
            const top=this.battleDeck?.top??16;
            p.ents.push(this.beam(x,top,16,this.floor-top,j&1?RED:ASH[3],30,12));
          }
          sound.sfx('charge', 1.2, 0.5);
        }
        return u > waves * 30 + 34;
      }
      case M.ring: {
        const rings = 1 + (k >= 2 ? 1 : 0) + (k >= 4 ? 1 : 0);
        const u = t - 24;
        if (u >= 0 && u % 22 === 0 && this.n < rings) {
          const i = this.n++;
          const cnt = 14 + k * 2;
          const sp = i % 2 ? 2.6 : 2;
          for (let j = 0; j < cnt; j++) {
            const a = this.ay + ((j + (i % 2) * 0.5) / cnt) * Math.PI * 2;
            this.shot(p, this.cx, this.cy, Math.cos(a) * sp, Math.sin(a) * sp, i % 2 ? RED : ASH[4], 3, 0, 220);
          }
          this.ring(p,this.cx,this.cy, 40, RED, 16);
          sound.sfx('fire', 0.8 + i * 0.15, 0.7);
        }
        return u > rings * 22 + 10;
      }
      case M.spiral: {
        const dur = 100 + k * 20;
        const u = t - 28;
        if (u >= 0 && u < dur && u % 4 === 0) {
          const arms = k >= 3 ? 3 : 2;
          const a = u * 0.085 * this.side;
          for (let j = 0; j < arms; j++) {
            const b = a + (j * Math.PI * 2) / arms;
            this.shot(p, this.cx, this.cy, Math.cos(b) * 1.8, Math.sin(b) * 1.8, j === 0 ? RED : ASH[4], 3, 0, 200);
          }
          if (u % 16 === 0) sound.sfx('shoot', 1.5, 0.3);
        }
        return u > dur + 8;
      }
      case M.silence: {
        const strikes = k >= 4 ? 5 : 3;
        const end = 40 + strikes * 34;
        if (t <= 24) this.setDark(p, t / 24);
        if (t === 24) this.hide();
        const u = t - 36;
        if (u >= 0 && u % 34 === 0 && this.n < strikes) {
          this.n++;
          // низом — перепрыгнуть, верхом — не прыгать. Подряд одно и то же не бывает.
          const low = this.pick(p, 2) === 0;
          const l=this.battleDeck?Math.max(this.wallL,pl.cx-50):pl.cx-50;
          const r=this.battleDeck?Math.min(this.wallR,pl.cx+50):pl.cx+50;
          if(r>l)p.ents.push(new Slash(l,low?this.floor-20:this.floor-76,r-l,low?20:32,22,8,this.battleDeck));
          sound.sfx('windup', low ? 0.7 : 1.5, 0.5);
        }
        if (t > end) this.setDark(p, Math.max(0, 1 - (t - end) / 20));
        if (t === end) {
          this.show();
          this.blink(p, pl.cx + (pl.cx < this.mid ? 120 : -120), this.floor);
          this.stance = 0;
        }
        return t > end + 20;
      }
      case M.lag: {
        p.glitch = Math.max(p.glitch, 0.35 + (Math.min(t, 36) / 36) * 0.5);
        if (t === 36) {
          // откат: героя возвращает туда, где он был. Снаряды «догоняют» пропущенное время.
          const b = pl.body;
          const safe=this.battleDeck?!!this.lagPoint&&this.safeRecall(p,this.ax,this.ay,true):
            !p.map.solidRect(this.ax,this.ay,b.w,b.h);
          if(pl.state==='normal'&&safe){
            p.parts.burst(pl.cx, pl.cy, 10, CYAN, 2, p.vrng, 14, 0, 2);
            b.x = this.ax;
            b.y = this.ay;
            b.vx = 0;
            b.vy = 0;
            p.parts.burst(pl.cx, pl.cy, 10, RED, 2, p.vrng, 14, 0, 2);
          }
          for (const e of this.slowed)
            if (!e.dead && !e.friendly) {
              const rebound=this.battleDeck?1/LAG_SLOW:8;
              e.vx*=rebound;
              e.vy*=rebound;
            }
          this.slowed = [];
          this.lagPoint=null;
          p.glitch = 1;
          p.shake(4, 10);
          sound.sfx('zap', 0.6, 0.8);
        }
        if (t === 52 || (k >= 3 && t === 60)) {
          for (let i = -1; i <= 1; i++) {
            const a = Math.atan2(pl.cy - this.cy, pl.cx - this.cx) + i * 0.22;
            this.shot(p, this.cx, this.cy, Math.cos(a) * 3, Math.sin(a) * 3, i === 0 ? RED : ASH[4]);
          }
          sound.sfx('shoot', 1, 0.6);
        }
        return t > 66;
      }
      case M.mines: {
        const cnt = 3 + k;
        const u = t - 22;
        if (u >= 0 && u % 8 === 0 && this.n < cnt) {
          const i = this.n++;
          const target=this.bx+(i-(cnt-1)/2)*44+p.rng.range(-8,8);
          const tx=this.battleDeck?stageX(this.battleDeck,target,12):Math.max(24,Math.min(p.map.pw-24,target));
          p.ents.push(new Mine(this.cx,this.y+6,tx,this.floor,44+i*5,this.battleDeck));
          sound.sfx('swing', 1.3, 0.4);
        }
        this.stance = u >= 0 && u < cnt * 8 ? 1 : 0;
        return u > cnt * 8 + 16;
      }
      case M.under: {
        const cnt = 2 + k;
        const u = t - 24;
        if (u >= 0 && u % 30 === 0 && this.n < cnt) {
          this.n++;
          // три линии: по полу, по пояс прыжку, по верхним настилам
          const v = this.pick(p, 3);
          const y = v === 0 ? this.floor - 16 : v === 1 ? this.floor - 68 : this.floor - 116;
          const h = v === 0 ? 16 : 30;
          const x0=Math.max(this.wallL,this.bx-270);
          const x1=Math.min(this.battleDeck?this.wallR:p.map.pw-16,this.bx+270);
          if(x1>x0)p.ents.push(this.beam(x0,y,x1-x0,h,v===0?RED:ASH[3],28,12));
          sound.sfx('charge', 0.8 + v * 0.25, 0.5);
        }
        this.stance = 1;
        return u > cnt * 30 + 30;
      }
      case M.pull: {
        if (t < 20) return false;
        if (t < 92) {
          // тянет к себе: уйти можно рывком или просто не стоять
          const d = this.cx - pl.cx;
          if (this.actorInDeck(p)&&Math.abs(d)<320) pl.pullX = Math.sign(d) * (1.05 + k * 0.08);
          if (t % 3 === 0) {
            const a = p.vrng.range(0, Math.PI * 2);
            p.parts.spawn(this.cx + Math.cos(a) * 80, this.cy + Math.sin(a) * 50, -Math.cos(a) * 2.6, -Math.sin(a) * 1.6, 26, t % 6 ? ASH[3] : RED, 2, 0, PK.SQUARE, 1);
          }
          if (t === 70) this.tell(22, 1.7);
          return false;
        }
        if (t === 92) {
          const reach = 62;
          this.ring(p,this.cx,this.cy, reach + 12, '#ffffff', 14);
          this.ring(p,this.cx,this.cy, reach, RED, 22);
          p.shake(6, 14);
          sound.sfx('slam', 1.1, 0.9);
          if (this.actorInDeck(p)&&pl.state!=='dead'&&this.reach(pl.cx,pl.cy)<reach) {
            p.damage(this.hit(p), this.cx);
            pl.body.vx = Math.sign(pl.cx - this.cx || 1) * 3.8;
            pl.body.vy = Math.min(pl.body.vy, -2.6);
          }
          if (k >= 3) for (let j = 0; j < 12; j++) this.shot(p, this.cx, this.cy, Math.cos((j * Math.PI) / 6) * 2.2, Math.sin((j * Math.PI) / 6) * 2.2, j & 1 ? RED : ASH[4], 3, 0, 200);
        }
        // выдохся: стоит на колене
        this.stance = 3;
        return t > 92 + 44 - k * 4;
      }
      case M.fake:
        return this.runFake(p, t);
      case M.dribble: {
        // четыре мяча скачут по полу — у каждого своя скорость и своя высота: низкий перепрыгни, под высоким пробеги
        const cnt = 4;
        const u = t - 24;
        if (u >= 0 && u % 22 === 0 && this.n < cnt) {
          const i = this.n++;
          const dir = -this.side;
          const [sp, rb] = DRIBBLE[(i + this.ay) % 4]!;
          p.ents.push(new Ball(this.cx + dir * 10, this.floor - 22, dir * sp, 2, this.floor, 12, rb, 0.24, 0, this.wallL, this.wallR, 480, this.battleDeck));
          sound.sfx('swing', 0.9, 0.5);
        }
        this.stance = 5;
        return u > cnt * 22 + 6;
      }
      case M.three: {
        // три навесных: в героя, на упреждение и рядом. Где мяч ляжет — по полу идут волны.
        const u = t - 26;
        if (u >= 0 && u % 24 === 0 && this.n < 3) {
          const i = this.n++;
          const T = 60;
          const tx = Math.max(this.wallL + 12, Math.min(this.wallR - 12, i === 0 ? pl.cx : i === 1 ? pl.cx + pl.body.vx * T * 0.7 : pl.cx + p.rng.range(-36, 36)));
          const b = Ball.lob(this.cx + this.facing * 9, this.y - 2, tx, this.floor, T, 0.2, this.wallL, this.wallR,this.battleDeck);
          b.wave = true;
          p.ents.push(b);
          sound.sfx('swing', 0.7, 0.6);
        }
        this.facing = pl.cx > this.cx ? 1 : -1;
        this.stance = 5;
        return u > 3 * 24 + 8;
      }
      case M.dunk: {
        if (t < 14) this.x += (pl.cx - this.cx) * 0.22;
        if (t < 22) return false;
        if (this.pass === 0) {
          this.stance = 2;
          this.facing = pl.cx > this.cx ? 1 : -1;
          this.y += 10;
          if (this.y + this.h >= this.floor) {
            this.y = this.floor - this.h;
            this.pass = 1;
            this.n = t;
            p.shake(7, 16);
            sound.sfx('slam', 0.6, 1);
            p.parts.burst(this.cx, this.floor - 2, 18, ASH[3], 2.8, p.vrng, 22, 0.1, 2);
            p.ents.push(this.wave(this.cx + 6, 1, 3.4, RED), this.wave(this.cx - 16, -1, 3.4, RED));
            // мяч отлетает от пола и идёт за героем: ещё два скачка
            const T = 54;
            const b = Ball.lob(this.cx, this.floor - 12, Math.max(this.wallL + 12, Math.min(this.wallR - 12, pl.cx + pl.body.vx * T * 0.6)), this.floor, T, 0.22, this.wallL, this.wallR,this.battleDeck);
            b.hot = true;
            b.bounces = 2;
            b.rebound = 4.6;
            b.vx = b.vx || this.facing * 0.8;
            p.ents.push(b);
          }
          return false;
        }
        // встаёт с колена: здесь его можно достать
        this.stance = 3;
        return t - this.n > 22;
      }
      case M.spin: {
        // крутит мяч на пальце и бросает, когда захочет: по полу — прыгай, на высоте прыжка — стой
        const total = 3;
        this.facing = -this.side;
        this.stance = 5;
        if (this.pass === 0 && t >= this.t0) {
          const wait = [14, 30, 46][this.pick(p, 3)]!;
          this.low = this.n === 0 ? p.rng.next() < 0.5 : p.rng.next() < 0.65 ? !this.low : this.low;
          this.t1 = t + wait;
          this.pass = 1;
        } else if (this.pass === 1) {
          if (t === this.t1 - 12) this.tell(12, this.low ? 0.8 : 1.5);
          if (t >= this.t1) {
            const y = this.low ? this.floor - 9 : this.floor - 42;
            // от дальней стены мяч вернётся: увернуться надо дважды
            p.ents.push(new Ball(this.cx + this.facing * 10, y, this.facing * 5.4, 0, this.floor + 999, 0, 0, 0, 1, this.wallL, this.wallR, 300,this.battleDeck));
            sound.sfx('shoot', 0.7, 0.7);
            this.n++;
            this.pass = 0;
            this.t0 = t + 8;
            if (this.n >= total) {
              this.pass = 2;
              this.t1 = t + 18;
            }
          }
        }
        if (this.pass !== 1 && t < this.t0) this.stance = 1;
        return this.pass === 2 && t >= this.t1;
      }
      case M.pass: {
        // пас самому себе: линия идёт через героя, на том конце он же и ловит
        const total = 5;
        if (this.pass === 0 && t >= this.t0) {
          const sx = this.cx + this.facing * 8;
          const sy = this.y - 6;
          let dx = pl.cx - sx;
          let dy = pl.cy - sy;
          const d = Math.hypot(dx, dy) || 1;
          dx /= d;
          dy /= d;
          const len = Math.max(150, d + 100);
          this.ax = sx;
          this.ay = sy;
          this.bx = this.clampX(sx + dx * len);
          this.by = Math.max(this.floor - 150, Math.min(this.floor - 14, sy + dy * len));
          this.pass = 1;
          this.t0 = t + 16;
          this.tell(16, 1.2 + this.n * 0.1);
        } else if (this.pass === 1 && t >= this.t0) {
          const dx = this.bx - this.ax;
          const dy = this.by - this.ay;
          const F = Math.max(4, Math.ceil(Math.hypot(dx, dy) / 9));
          p.ents.push(new Ball(this.ax, this.ay, dx / F, dy / F, this.floor + 999, 0, 0, 0, 0, this.wallL, this.wallR, F,this.battleDeck));
          sound.sfx('swing', 1.4, 0.5);
          this.pass = 2;
          this.t1 = t + F;
        } else if (this.pass === 2 && t >= this.t1) {
          this.blink(p, this.bx, this.by + 30);
          this.facing = pl.cx > this.cx ? 1 : -1;
          this.n++;
          this.pass = 0;
          this.t0 = t + 10;
          if (this.n >= total) {
            this.pass = 3;
            this.t1 = t + 14;
          }
        }
        this.stance = this.pass === 2 ? 1 : 5;
        return this.pass === 3 && t >= this.t1;
      }
      case M.halo: {
        // ореол: кольцо сжимается вокруг героя, просвет — сбоку, каждый раз с другой стороны
        const rings = 3;
        const u = t - 26;
        if (u >= 0 && u % 38 === 0 && this.n < rings) {
          const i = this.n++;
          const cx = pl.cx;
          const cy = Math.min(pl.cy, this.floor - 12);
          const R = 132;
          const cnt = 18;
          const sp = 1.9;
          const gap = (i % 2 === 0) === this.side > 0 ? -0.12 : Math.PI + 0.12;
          for (let j = 0; j < cnt; j++) {
            const a = (j / cnt) * Math.PI * 2;
            let da = Math.abs(a - gap) % (Math.PI * 2);
            if (da > Math.PI) da = Math.PI * 2 - da;
            if (da < 0.44) continue;
            const x = cx + Math.cos(a) * R;
            const y = cy + Math.sin(a) * R;
            if (y > this.floor - 4 || y < (this.battleDeck?this.battleDeck.top+3:20) || x < this.wallL || x > this.wallR) continue;
            this.shot(p, x, y, -Math.cos(a) * sp, -Math.sin(a) * sp, j & 1 ? RED : ASH[4], 3, 0, Math.ceil(R / sp) + 8);
          }
          this.ring(p,cx,cy,R, ASH[3], 18);
          sound.sfx('charge', 0.6 + i * 0.2, 0.6);
        }
        this.stance = 4;
        return u > rings * 38 + 20;
      }
    }
    return true;
  }

  /** Сказать своё: окно разговора. Пока оно открыто, игра стоит. */
  private speak(p: Play): void {
    const m = this.dlg;
    if (!m) return;
    this.talkS = 1;
    this.talking = true;
    p.input.consume();
    const words=this.battleDeck?UNDER_STAGE_WORDS[p.game.settings.lang]:undefined;
    const lines=(this.battleDeck?(p.save.flags[HEARD]??0)>0:!!p.save.flags[HEARD])
      ?words?.again??TALK_AGAIN:words?.first??TALK;
    p.modal = new m.DialogModal(
      lines.map(([who, text]) => ({ who, text })),
      () => {
        p.save.flags[HEARD] = 1;
        this.talkS = 2;
        this.talking = false;
      },
    );
  }

  /** Ложный финал: упал, занавес почти закрылся — картинка рвётся, он встаёт, говорит и достаёт мяч. */
  private runFake(p: Play, t: number): boolean {
    const pl = p.player;
    if (t < 170) this.stance = 3;
    if(t===76&&!p.rush){
      if(this.battleDeck)p.banner={title:UNDER_STAGE_WORDS[p.game.settings.lang].interlude,sub:'',t:0};
      else p.victory={title:this.title,t:0,color:this.color,head:'Страж повержен'};
    }
    if (t > 120 && t < 170) p.glitch = Math.max(p.glitch, (t - 120) / 50);
    if (t === 170) {
      p.victory = null;
      p.glitch = 1;
      p.flash = 10;
      p.flashColor = '#000000';
      p.shake(6, 20);
      sound.sfx('neon_off', 0.5, 1);
    }
    if (t >= 170 && t <= 200) {
      // встаёт молча и поворачивается к залу
      this.stance = 0;
      this.facing = pl.cx > this.cx ? 1 : -1;
    }
    if (t >= 200 && this.talkS !== 2) {
      if (p.rush) this.talkS = 2;
      else if (this.talkS === 0) this.speak(p);
      // ждём, пока договорит (и пока окно подгрузится)
      this.mt = 200;
      return false;
    }
    if (t === 201) {
      p.glitch = 1;
      p.flash = 10;
      p.flashColor = '#000000';
      p.shake(8, 30);
      sound.sfx('screech', 0.5, 1);
      sound.music('boss11');
      // в овертайме он быстрее
      this.tempo *= 1.1;
      this.announce(p);
      this.ring(p,this.cx,this.cy, 180, RED, 40);
      p.parts.burst(this.cx + this.facing * 8, this.y - 6, 14, BALL[3], 2.2, p.vrng, 20, 0, 2, PK.GLOW);
    }
    if (t > 200) {
      this.stance = 5;
      // здоровье возвращается на глазах
      this.hp = Math.min(this.maxHp, this.hp + Math.ceil(this.maxHp * 0.024));
      if (t % 4 === 0) p.parts.spawn(this.cx + p.vrng.range(-40, 40), this.floor, 0, -p.vrng.range(1, 2.4), 30, RED, 2, 0, PK.GLOW);
    }
    if (t < 248) return false;
    this.show();
    return true;
  }

  override fight(p: Play): void {
    const pl = p.player;
    if (!this.opened) {
      this.opened = true;
      this.announce(p);
    }
    // история положений героя (для отката)
    this.recordHistory(p);
    if (this.vis < 1) this.vis = Math.min(1, this.vis + 0.14);
    if (this.jit > 0) this.jit--;
    if (this.state === M.rest) {
      // в овертайме он ждёт с мячом на пальце
      this.stance = this.encore ? 5 : 0;
      this.facing = pl.cx > this.cx ? 1 : -1;
      // опускается на пол и ждёт
      const want = this.floor - this.h;
      this.y += (want - this.y) * 0.25;
      if (--this.restT <= 0) this.next(p);
      return;
    }
    this.mt++;
    const done=this.run(p,this.mt);
    if(this.battleDeck){
      this.x=this.clampX(this.cx)-this.w/2;
      this.y=Math.max(this.battleDeck.top,Math.min(this.floor-this.h,this.y));
    }
    if(done){
      const r = this.round - 1;
      this.setState(M.rest);
      this.restT = this.queue.length ? GAP[r]! : REST[r]!;
      this.windup = 0;
    }
  }

  override onPhase(p: Play): void {
    this.reset(p);
    this.restT = 60;
    this.announce(p);
    p.glitch = 1;
  }

  /** Оборвать приём: свет вернуть, себя показать, колоду — заново. */
  private reset(p: Play): void {
    this.queue = [];
    this.bag = [];
    this.lagPoint=null;
    // откат оборван на полпути: замедленные снаряды летят дальше как летели, а не ползут
    for (const e of this.slowed)
      if (!e.dead && !e.friendly) {
        e.vx /= LAG_SLOW;
        e.vy /= LAG_SLOW;
      }
    this.slowed = [];
    this.setDark(p, 0);
    this.show();
    this.y = Math.min(this.y, this.floor - this.h);
    for (const e of p.ents) if (e instanceof Slash || e instanceof Mine || e instanceof Shade || e instanceof Ball) e.dead = true;
  }

  override onHit(p: Play, dmg: number, dir: number, kind: Parameters<Boss['onHit']>[3]): boolean {
    if (this.gone || this.state === M.fake) return false;
    return super.onHit(p, dmg, dir, kind);
  }

  override die(p: Play): void {
    if (this.dyingT > 0 || this.state === M.fake) return;
    if (!this.encore) {
      // первый раз он падает не до конца
      this.encore = true;
      if(this.battleDeck)this.maxHp=Math.round(this.maxHp*STAGE_OVERTIME_HP);
      this.reset(p);
      for (const e of p.ents) if (e instanceof BossShot || e instanceof Shockwave || e instanceof Beam) e.dead = true;
      this.hp = 1;
      this.phase = 3;
      this.retortT = 0;
      this.setState(M.fake);
      this.mt = 0;
      this.hittable = false;
      this.touchDamage = 0;
      this.y = this.floor - this.h;
      p.hitstop = 22;
      p.slowmo = 90;
      p.flash = 12;
      p.flashColor = '#ffffff';
      this.ring(p,this.cx,this.cy, 120, '#ffffff', 26);
      sound.sfx('kill', 0.5);
      sound.sfx('shatter', 0.6);
      sound.music(null);
      return;
    }
    this.reset(p);
    super.die(p);
  }

  protected override grantVictoryCoins(p:Play):void {
    // The same 40-coin legacy reward takes part in the actual victory save;
    // leaving the dark room before gathering drops cannot spend it forever.
    if(this.battleDeck)p.save.coins+=Math.round(40*coinLuck());
    else super.grantVictoryCoins(p);
  }

  override finish(p: Play): void {
    if(this.battleDeck&&(!this.encore||this.dyingT<=110||this.dead||underStageWon(p.save)))return;
    this.setDark(p, 0);
    super.finish(p);
  }

  protected override glow(): void {
    if (!this.gone) this.cue(this.eyeX, this.eyeY);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.gone) return;
    // The dormant boss is in the ordinary entity layer, not bossActive/renderFx.
    // Register the cue before clipping the figure; Play draws these labels in the HUD layer.
    if(this.battleDeck&&!this.awake&&this.atPad(p)){
      const words=UNDER_STAGE_WORDS[p.game.settings.lang];
      const touch=p.input.device==='touch';
      promptLabel(p,Math.round(this.battleDeck.pad+x-this.x),Math.round(this.floor+y-this.y-40),
        touch?words.challengeTouch:words.challenge,touch?null:actionLabel(p.input,'up'));
    }
    stageClip(ctx,this.battleDeck,x-this.x,y-this.y);
    const cx = x + this.w / 2;
    const foot = y + this.h;
    const t = this.animT;
    const dying = this.dyingT > 0;
    // свет софита: он всегда стоит в луче, даже если луча неоткуда взять
    if (this.awake && this.state === M.rest && !dying) {
      ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 0.05);
      ctx.fillStyle = ASH[4];
      ctx.beginPath();
      const top=this.battleDeck?this.battleDeck.top+y-this.y:0;
      ctx.moveTo(cx - 5, top);
      ctx.lineTo(cx + 5, top);
      ctx.lineTo(cx + 22, foot);
      ctx.lineTo(cx - 22, foot);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    const pose = dying ? 3 : this.stance;
    const over = this.encore && !dying && (this.state !== M.fake || this.mt > 200);
    if (over) {
      // ореол за головой: чёрный диск в тонком белом кольце и наклонное красное
      const hy = foot - 26 + (pose === 3 ? 7 : 0);
      ctx.globalAlpha = 0.55 * this.vis;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(cx, hy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.globalAlpha = (0.6 + 0.25 * Math.sin(t * 0.07)) * this.vis;
      ctx.strokeStyle = ASH[4];
      ctx.beginPath();
      ctx.arc(cx, hy, 12.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.7 * this.vis;
      ctx.strokeStyle = RED;
      ctx.beginPath();
      ctx.ellipse(cx, hy, 20, 4.5, -0.22 + Math.sin(t * 0.03) * 0.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // рассинхрон: красный и бирюзовый силуэты отстают от фигуры
    const j = this.jit > 0 ? 3 : this.round >= 3 && noise2(t >> 2, 3) > 0.86 ? 2 : 0;
    if (j) {
      ctx.globalAlpha = 0.5 * this.vis;
      figure(ctx, cx - j, foot, this.facing, pose, t, false, RED);
      figure(ctx, cx + j, foot, this.facing, pose, t, false, CYAN);
    }
    if (!this.white) {
      // бледная кромка: чёрное пальто не тонет в чёрной комнате
      ctx.globalAlpha = 0.55 * this.vis;
      figure(ctx, cx - 1, foot, this.facing, pose, t, false, ASH[2]);
      figure(ctx, cx + 1, foot, this.facing, pose, t, false, ASH[2]);
      figure(ctx, cx, foot - 1, this.facing, pose, t, false, ASH[2]);
    }
    ctx.globalAlpha = this.vis;
    figure(ctx, cx, foot, this.facing, pose, t, this.white);
    // мяч: на пальце — крутится; перед данком — над головой, в падении — в вытянутой руке
    if (over && pose === 5) drawBall(ctx, cx + this.facing * 8, foot - 37, t * 0.45, false, this.white);
    else if (this.state === M.dunk && this.pass === 0 && !dying) drawBall(ctx, cx + this.facing * (pose === 2 ? 13 : 8), foot - (pose === 2 ? 20 : 36), t * 0.2, true, this.white);
    ctx.globalAlpha = 1;
    this.eyeX = Math.round(cx) + this.facing * 3;
    this.eyeY = Math.round(foot) - 26 + (pose === 3 ? 7 : 0);
    this.mark(x, y);
    if (!dying) this.bang(ctx, cx, y - 10);
    stageUnclip(ctx,this.battleDeck);
    void p;
  }

  override renderFx(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    stageClip(ctx,this.battleDeck,-camX,-camY);
    super.renderFx(ctx,p,camX,camY);
    ctx.globalCompositeOperation = 'source-over';
    const t = this.animT;
    if (this.state === M.lag && this.mt < 36 && (!this.battleDeck||this.lagPoint)) {
      // куда вернёт: мерцающий контур героя на прежнем месте
      const b = p.player.body;
      const x = Math.round(this.ax - camX);
      const y = Math.round(this.ay - camY);
      ctx.globalAlpha = 0.4 + 0.4 * (this.mt / 36);
      ctx.strokeStyle=this.battleDeck?CYAN:t%4<2?RED:CYAN;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 1.5, y - 1.5, b.w + 3, b.h + 3);
      ctx.fillStyle=this.battleDeck?CYAN:t%4<2?CYAN:RED;
      if(this.battleDeck){
        ctx.fillRect(x-3,y+b.h+1,b.w+6,2);
        ctx.fillRect(x+(b.w>>1)-1,y-5,2,4);
      }else ctx.fillRect(x+(t%6<3?-2:2),y+((t*3)%b.h),b.w,2);
      ctx.globalAlpha = 1;
    }
    if ((this.state === M.slam || this.state === M.dunk) && this.pass === 0) {
      // метка на полу под ним
      const x = Math.round(this.cx - camX);
      const y = Math.round(this.floor - camY);
      ctx.fillStyle = t % 4 < 2 ? RED : ASH[4];
      ctx.fillRect(x - 12, y - 1, 24, 1);
      ctx.fillRect(x - 6, y - 2, 12, 1);
    }
    if ((this.state === M.dash || this.state === M.echo) && this.windup > 0 && !this.gone) {
      // линия рывка
      const y = Math.round(this.cy - camY);
      const x0 = Math.round(this.cx - camX);
      const x1 = this.pass < 2 ? Math.round(this.ax - camX) : x0;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = RED;
      for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x += 8) ctx.fillRect(x, y, 4, 1);
      ctx.globalAlpha = 1;
      if (this.pass >= 2) {
        ctx.strokeStyle = RED;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(Math.round(this.ax - camX), Math.round(this.ay - camY));
        ctx.stroke();
      }
    }
    if (this.state === M.spin && this.pass === 1 && this.t1 - this.mt <= 12) {
      // куда пойдёт мяч: линия на высоте броска
      const y = Math.round((this.low ? this.floor - 9 : this.floor - 42) - camY);
      const x0 = Math.round(this.cx - camX);
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = t % 4 < 2 ? RED : ASH[4];
      for (let i = 1; i < 40; i++) ctx.fillRect(x0 + this.facing * i * 10, y, 5, 1);
      ctx.globalAlpha = 1;
    }
    if (this.state === M.pass && this.pass === 1) {
      // линия паса и место, где он его поймает
      const x0 = this.ax - camX;
      const y0 = this.ay - camY;
      const x1 = this.bx - camX;
      const y1 = this.by - camY;
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9));
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = t % 4 < 2 ? RED : ASH[4];
      for (let i = 0; i <= n; i += 2) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 2, 2);
      ctx.globalAlpha = 0.35;
      figure(ctx, x1, y1 + 30, x0 > x1 ? 1 : -1, 1, t, false, RED2);
      ctx.globalAlpha = 1;
    }
    if (this.state === M.silence && this.gone && this.mt % 34 > 6) {
      // в темноте — только два огонька где-то у края
      ctx.fillStyle = RED;
      const ex=this.battleDeck?Math.round(stageX(this.battleDeck,p.player.cx+(noise2(this.mt>>5,1)-.5)*180,8)-camX):
        (noise2(this.mt>>5,1)*(VIEW_W-40)+20)|0;
      const ey=this.battleDeck?Math.round(this.battleDeck.top+12+noise2(this.mt>>5,2)*44-camY):
        (noise2(this.mt>>5,2)*(VIEW_H*.4)+30)|0;
      ctx.fillRect(ex, ey, 2, 1);
      ctx.fillRect(ex + 5, ey, 1, 1);
    }
    stageUnclip(ctx,this.battleDeck);
  }

  override lights(p: Play): void {
    if (this.gone) return;
    const radius=stageLight(this.battleDeck,this.cx,this.state===M.rest?54:40);
    if(radius>0)p.lightLayer.add(this.cx,this.cy-4,radius,this.windup>0?RED:ASH[3],.5);
  }
}

BOSS_TYPES.tigran = Tigran;
