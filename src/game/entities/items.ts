/** Предметы, точки сохранения, святилища, надписи, снаряды. */
import { TILE, VIEW_W } from '../../config';
import { animFrame, drawFrame, drawSprite, getAtlas } from '../../gfx/atlas';
import { rgba } from '../../gfx/canvas';
import { drawText, textWidth, wrapText } from '../../gfx/font';
import { Pix } from '../../gfx/pixels';
import { PK } from '../../gfx/particles';
import { drawShot, shotCore } from '../../gfx/mobfx';
import { sound } from '../../audio/sound';
import { T } from '../../engine/tilemap';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import type { Ability } from '../player';
import { amuletOn } from '../amulets';

export function itemKey(p: Play, x: number, y: number, kind: string): string {
  return `${kind}:${p.def.id}:${x},${y}`;
}

/** Подпись «↑ Действие» над объектом. */
export function prompt(p: Play, x: number, y: number, text: string): void {
  const label = p.game.input.device === 'touch' ? text : `↑ ${text}`;
  const w = textWidth(label);
  // поверх всего и целиком на экране
  const cx = Math.max(Math.ceil(w / 2) + 6, Math.min(VIEW_W - Math.ceil(w / 2) - 6, Math.round(x)));
  const cy = Math.max(6, Math.round(y));
  p.label((ctx) => {
    ctx.fillStyle = 'rgba(7,4,13,0.7)';
    ctx.fillRect(Math.round(cx - w / 2 - 3), cy - 2, w + 6, 13);
    drawText(ctx, label, cx, cy, { align: 'center', color: '#ffe9a8', shadow: null });
  });
}

/** Стрелка-указатель 7×8, по умолчанию смотрит вниз. */
const ARROW = ['..###..', '..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'];
function drawArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, dir: 'down' | 'up' | 'left' | 'right'): void {
  for (let r = 0; r < ARROW.length; r++)
    for (let c = 0; c < 7; c++) {
      if (ARROW[r]![c] !== '#') continue;
      const u = c - 3;
      const v = r - 4;
      const dx = dir === 'down' || dir === 'up' ? u : dir === 'right' ? v : -v - 1;
      const dy = dir === 'down' ? v : dir === 'up' ? -v - 1 : u;
      ctx.fillRect(cx + dx, cy + dy, 1, 1);
    }
}

// ─────────── Чайхана (точка сохранения) ───────────
const chaiCache = new Map<string, HTMLCanvasElement>();
function chaykhanaArt(accent: string): HTMLCanvasElement {
  const hit = chaiCache.get(accent);
  if (hit) return hit;
  const p = new Pix(96, 56);
  // ковёр-сюзане на стене
  const cx = 48;
  const cy = 18;
  p.rect(cx - 26, 2, 52, 30, '#7a1a2a');
  p.rect(cx - 25, 3, 50, 28, '#a82a3a');
  for (let i = 0; i < 52; i += 4) {
    p.set(cx - 26 + i, 2, '#ffd27a');
    p.set(cx - 24 + i, 31, '#ffd27a');
  }
  const rosette = (rx: number, ry: number, r: number, c1: string, c2: string): void => {
    p.circle(rx, ry, r, c1);
    p.circle(rx, ry, r - 2, c2);
    p.circle(rx, ry, Math.max(1, r - 4), c1);
    for (let a = 0; a < 8; a++) p.set(rx + Math.round(Math.cos((a * Math.PI) / 4) * (r + 1)), ry + Math.round(Math.sin((a * Math.PI) / 4) * (r + 1)), '#ffd27a');
  };
  rosette(cx, cy, 8, '#2a3d8a', '#ffd27a');
  rosette(cx - 17, cy - 4, 4, '#1f8f6a', '#ff8a5a');
  rosette(cx + 17, cy - 4, 4, '#1f8f6a', '#ff8a5a');
  rosette(cx - 17, cy + 8, 4, '#ff8a5a', '#2a3d8a');
  rosette(cx + 17, cy + 8, 4, '#ff8a5a', '#2a3d8a');
  // топчан
  p.rect(6, 40, 84, 4, '#8a5a32');
  p.rect(6, 40, 84, 1, '#c08a52');
  p.rect(8, 44, 4, 12, '#5a3418');
  p.rect(84, 44, 4, 12, '#5a3418');
  p.rect(46, 44, 4, 12, '#5a3418');
  // курпачи
  p.rect(8, 36, 80, 4, '#c8283a');
  for (let i = 8; i < 88; i += 6) p.rect(i, 37, 3, 2, i % 12 ? '#ffd27a' : '#3a6ac8');
  // подушки
  p.rect(10, 31, 10, 5, '#e85a2a');
  p.rect(11, 32, 8, 1, '#ffb05a');
  p.rect(76, 31, 10, 5, '#3a8a6a');
  p.rect(77, 32, 8, 1, '#7ad8a8');
  // столик-дастархан
  p.rect(30, 33, 22, 3, '#6a3a1a');
  p.rect(30, 33, 22, 1, '#a86a3a');
  // чайник и пиалы
  p.rect(36, 28, 6, 5, '#e8e8f0');
  p.rect(35, 30, 1, 2, '#e8e8f0');
  p.rect(42, 29, 2, 1, '#e8e8f0');
  p.rect(37, 29, 4, 1, '#3a6ac8');
  p.rect(46, 31, 3, 2, '#e8e8f0');
  p.set(47, 31, '#3a6ac8');
  p.rect(26, 31, 3, 2, '#e8e8f0');
  // лепёшка
  p.ellipse(56, 31, 4, 1, '#e8a85a');
  p.set(56, 31, '#c87a3a');
  p.outline('#0d0716');
  const c = p.toCanvas();
  chaiCache.set(accent, c);
  return c;
}

export class SavePoint extends Entity {
  sitting = false;
  steam = 0;
  constructor(
    tx: number,
    ty: number,
    readonly saveId: string,
  ) {
    super();
    this.w = 96;
    this.h = 40;
    this.x = tx * TILE + TILE / 2 - 48;
    this.y = (ty + 1) * TILE - 40;
  }
  get near(): boolean {
    return false;
  }
  override update(p: Play): void {
    const pl = p.player;
    const near = Math.abs(pl.cx - this.cx) < 36 && Math.abs(pl.bottom - (this.y + this.h)) < 20;
    if (this.sitting) {
      if (p.input.axisX() !== 0 || p.input.pressed('jump') || p.input.pressed('down')) {
        this.sitting = false;
        pl.state = 'normal';
        sound.intensity(0);
      }
      return;
    }
    if (near && pl.onGround && p.input.pressed('up') && pl.state === 'normal') this.rest(p);
    if (this.t % 6 === 0) {
      p.parts.spawn(this.cx + 30 + p.rng.range(-1, 1), this.y + 14, p.rng.range(-0.1, 0.1), -0.35, 50, 'rgba(255,255,255,0.35)', 1, -0.002);
    }
  }
  rest(p: Play): void {
    const pl = p.player;
    this.sitting = true;
    pl.state = 'sit';
    pl.anim = 'hero_sit';
    pl.animT = 0;
    pl.body.vx = 0;
    pl.body.x = Math.round(this.cx - pl.body.w / 2 - 10);
    pl.facing = 1;
    p.hp = p.save.maxHp + (amuletOn(p, 'pomegranate') ? 1 : 0);
    p.light = p.save.lightMax;
    p.save.room = p.def.id;
    p.save.saveId = this.saveId;
    p.autosave();
    p.toastMsg('Чай налит. Игра сохранена.', '#ffd46b');
    sound.sfx('save');
    sound.intensity(-1);
    p.parts.burst(this.cx, this.y + 20, 20, '#ffd46b', 1.5, p.rng, 40, -0.02, 1, PK.GLOW);
    void import('../../ui/chaykhana').then((m) => {
      if (this.sitting) p.modal = new m.ChaykhanaMenu(this);
    });
  }
  standUp(p: Play): void {
    this.sitting = false;
    p.player.state = 'normal';
  }
  /** Приехал тропой чайханщиков: отдохнувший, игра сохранена здесь, но садиться заново не нужно. */
  arrive(p: Play): void {
    p.hp = p.save.maxHp + (amuletOn(p, 'pomegranate') ? 1 : 0);
    p.light = p.save.lightMax;
    p.save.room = p.def.id;
    p.save.saveId = this.saveId;
    p.autosave();
    sound.sfx('save');
    p.parts.burst(this.cx, this.y + 20, 20, '#ffd46b', 1.5, p.rng, 40, -0.02, 1, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    ctx.drawImage(chaykhanaArt(p.zone.accent), x, y - 16);
    drawSprite(ctx, 'samovar', x + 78, y + 21);
    // фонарь
    ctx.fillStyle = '#c8a040';
    ctx.fillRect(x + 47, y - 18, 1, 4);
    ctx.fillStyle = '#ffd46b';
    ctx.fillRect(x + 45, y - 14, 5, 5);
    const pl = p.player;
    if (!this.sitting && Math.abs(pl.cx - this.cx) < 36 && Math.abs(pl.bottom - (this.y + this.h)) < 20)
      prompt(p, x + this.w / 2, y - 32, 'Отдохнуть');
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.y - 6, 120, '#ffb05a', 0.45, 0.08);
  }
}

// ─────────── Монеты ───────────
export class Coin extends Entity {
  vx: number;
  vy: number;
  life = 0;
  value: number;
  /** Летит к герою сама (см. lost). */
  back = false;
  private backT = 0;
  constructor(x: number, y: number, vx: number, vy: number, value = 1) {
    super();
    this.x = x;
    this.y = y;
    this.w = 6;
    this.h = 6;
    this.vx = vx;
    this.vy = vy;
    this.value = value;
    this.z = 1;
  }
  override update(p: Play): void {
    this.life++;
    const pl = p.player;
    const magnet = amuletOn(p, 'magnet');
    const dx = pl.cx - this.cx;
    const dy = pl.cy - this.cy;
    const d = Math.hypot(dx, dy) || 1;
    // монета не теряется: из шипов, лавы, глубины, провала в полу и просто залежавшаяся — летит к герою сама
    if (!this.back && this.life > 20 && (this.life > 60 * 20 || this.lost(p))) {
      this.back = true;
      p.parts.spawn(this.cx, this.cy, 0, -0.6, 16, '#fff0a0', 1, 0, PK.GLOW);
    }
    if (this.back) {
      const sp = Math.min(7, 2.5 + this.backT++ * 0.15);
      this.x += (dx / d) * sp;
      this.y += (dy / d) * sp;
      return;
    }
    if (this.life > 20 && d < (magnet ? 90 : 24)) {
      this.vx += (dx / d) * 0.6;
      this.vy += (dy / d) * 0.6;
      this.vx *= 0.9;
      this.vy *= 0.9;
      this.x += this.vx;
      this.y += this.vy;
      return;
    }
    this.vy = Math.min(this.vy + 0.25, 5);
    this.vx *= 0.97;
    const nx = this.x + this.vx;
    if (p.map.solidRect(nx, this.y, this.w, this.h)) this.vx *= -0.5;
    else this.x = nx;
    const ny = this.y + this.vy;
    // настил ловим по пересечению за шаг: дробная скорость почти никогда не ставит монету ровно на его верх
    const plank = this.vy > 0 ? p.map.oneWayCross(this.x, this.y + this.h, ny + this.h, this.w) : null;
    if (plank !== null || p.map.solidRect(this.x, ny, this.w, this.h)) {
      if (plank !== null) this.y = plank - this.h;
      this.vy *= -0.45;
      if (Math.abs(this.vy) < 0.8) this.vy = 0;
      this.vx *= 0.8;
    } else this.y = ny;
  }
  /** Монета там, откуда её не достать. */
  private lost(p: Play): boolean {
    const m = p.map;
    if (this.y + this.h >= m.ph - 1 || this.x < 0 || this.x + this.w > m.pw) return true;
    if (m.spikeHit(this.x, this.y, this.w, this.h) || m.touches(this.x, this.y, this.w, this.h, T.LAVA)) return true;
    return !p.has('swim') && m.at(this.cx, this.cy) === T.WATER && m.at(this.cx, this.cy - TILE) === T.WATER;
  }
  override onTouch(p: Play): void {
    if (this.life < 12) return;
    this.dead = true;
    p.save.coins += this.value;
    sound.sfx('coin', 1 + Math.min(0.5, p.rng.next() * 0.3));
    p.parts.spawn(this.cx, this.cy, 0, -0.5, 12, '#fff0a0', 1, 0, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const a = getAtlas().anims.get('coin')!;
    drawFrame(ctx, animFrame(a, this.life + this.value * 7), x + 3, y + 6);
  }
}

export function dropCoins(p: Play, x: number, y: number, total: number): void {
  let left = total;
  while (left > 0) {
    const v = left >= 10 ? 5 : 1;
    left -= v;
    p.ents.push(new Coin(x, y, p.rng.range(-1.8, 1.8), p.rng.range(-4, -1.5), v));
  }
}

/** Мешочек/россыпь монет на уровне (одноразово). */
export class CoinCache extends Entity {
  constructor(
    tx: number,
    ty: number,
    readonly amount: number,
    readonly key: string,
  ) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE + 6;
    this.w = 10;
    this.h = 10;
    this.hittable = true;
  }
  override onHit(p: Play): boolean {
    this.open(p);
    return true;
  }
  override onTouch(p: Play): void {
    this.open(p);
  }
  open(p: Play): void {
    if (this.dead) return;
    this.dead = true;
    p.save.collected.push(this.key);
    dropCoins(p, this.cx, this.cy - 4, this.amount);
    sound.sfx('chest');
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    // кувшин с монетами
    ctx.fillStyle = '#0d0716';
    ctx.fillRect(x - 1, y - 1, 12, 12);
    ctx.fillStyle = '#b8642a';
    ctx.fillRect(x, y + 2, 10, 8);
    ctx.fillRect(x + 2, y, 6, 2);
    ctx.fillStyle = '#e8944a';
    ctx.fillRect(x + 1, y + 3, 3, 4);
    ctx.fillStyle = '#ffd46b';
    ctx.fillRect(x + 3, y, 4, 1);
    ctx.fillStyle = '#3fe0d0';
    ctx.fillRect(x, y + 6, 10, 1);
  }
}

// ─────────── Улучшения ───────────
export class Upgrade extends Entity {
  constructor(
    tx: number,
    ty: number,
    readonly kind: 'heart' | 'vessel',
    readonly key: string,
  ) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE + 3;
    this.w = 10;
    this.h = 10;
  }
  override onTouch(p: Play): void {
    if (this.dead) return;
    this.dead = true;
    p.save.collected.push(this.key);
    sound.sfx('upgrade');
    p.flash = 6;
    p.flashColor = '#ffffff';
    p.hitstop = 10;
    p.parts.burst(this.cx, this.cy, 30, this.kind === 'heart' ? '#ff5a8a' : '#ffd46b', 3, p.rng, 40, 0, 1, PK.GLOW);
    if (this.kind === 'heart') {
      p.save.heartShards++;
      if (p.save.heartShards % 2 === 0) {
        p.save.maxHp++;
        p.hp = p.save.maxHp;
        p.toastMsg('Сердце стало крепче! +1 к здоровью', '#ff7aa0');
      } else p.toastMsg('Осколок сердца (1/2). Найди ещё один.', '#ff7aa0');
    } else {
      p.save.lightMax++;
      p.light = p.save.lightMax;
      p.toastMsg('Сосуд света: свет чароға вмещает больше', '#ffd46b');
    }
    p.autosave();
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const bob = Math.round(Math.sin(this.t * 0.08) * 2);
    drawSprite(ctx, this.kind === 'heart' ? 'heart_shard' : 'vessel', x + 5, y + 10 + bob);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 40, this.kind === 'heart' ? '#ff5a8a' : '#ffd46b', 0.5, 0.2);
  }
}

export const ABILITY_INFO: Record<Ability, { name: string; hint: string; action: string }> = {
  dash: { name: 'Рывок', hint: 'Резкий рывок вперёд. Работает и в прыжке.', action: 'dash' },
  pogo: { name: 'Звонкий клинок', hint: 'Удар вниз теперь отскакивает и от шипов.', action: 'attack' },
  wall: { name: 'Цепкие руки', hint: 'Прижмись к стене — скользишь. Прыжок — отталкиваешься.', action: 'jump' },
  swim: { name: 'Дыхание озера', hint: 'Плавай и ныряй. Следи за воздухом.', action: 'jump' },
  light: { name: 'Свет чароға', hint: 'Держи — чароғ светит ярко и будит механизмы.', action: 'light' },
  double: { name: 'Крылья симурга', hint: 'Второй прыжок прямо в воздухе.', action: 'jump' },
  hook: { name: 'Нить света', hint: 'Рывок рядом с кольцом — притянешься к нему.', action: 'dash' },
};

export class Shrine extends Entity {
  taken: boolean;
  constructor(
    tx: number,
    ty: number,
    readonly ability: Ability,
    p: Play,
  ) {
    super();
    this.w = 24;
    this.h = 28;
    this.x = tx * TILE + TILE / 2 - 12;
    this.y = (ty + 1) * TILE - 28;
    this.taken = p.has(ability);
  }
  override update(p: Play): void {
    if (!this.taken && this.t % 4 === 0) {
      p.parts.spawn(this.cx + p.rng.range(-6, 6), this.y + 8, 0, -0.4, 40, '#ffd46b', 1, 0, PK.GLOW);
    }
  }
  override onTouch(p: Play): void {
    if (this.taken) return;
    this.taken = true;
    p.save.abilities.push(this.ability);
    p.hitstop = 30;
    p.flash = 6;
    p.flashColor = '#fff3c4';
    p.shake(3, 30);
    p.parts.burst(this.cx, this.y + 6, 60, '#ffd46b', 4, p.rng, 60, 0, 1, PK.GLOW);
    sound.sfx('ability');
    p.autosave();
    void import('../../ui/dialog').then((m) => {
      p.modal = m.abilityModal(p, this.ability);
    });
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawSprite(ctx, 'shrine', x + 12, y + 28);
    if (!this.taken) {
      const bob = Math.round(Math.sin(this.t * 0.06) * 2);
      drawSprite(ctx, 'orb', x + 12, y + 7 + bob);
    }
  }
  override lights(p: Play): void {
    if (!this.taken) p.lightLayer.add(this.cx, this.y + 6, 70, '#ffd46b', 0.6, 0.15);
  }
}

// ─────────── Крюк, кристалл, табличка ───────────
export class Anchor extends Entity {
  anchor = true;
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE + 4;
    this.y = ty * TILE + 4;
    this.w = 8;
    this.h = 8;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const pl = p.player;
    const near = p.has('hook') && Math.hypot(pl.cx - this.cx, pl.cy - this.cy) < 110;
    const aim = near ? pl.aimAnchor(p) : null;
    if (aim && aim.x === this.cx && aim.y === this.cy) {
      // цель следующего броска: пунктир от героя и яркая рамка — видно, куда полетишь
      const hx = x + 4 + (pl.cx - this.cx);
      const hy = y + 4 + (pl.cy - this.cy);
      const n = Math.floor(Math.hypot(hx - x - 4, hy - y - 4) / 7);
      ctx.fillStyle = rgba('#bff8ff', 0.55);
      for (let i = 2; i < n; i++) {
        const k = (i + ((this.t / 6) % 1)) / n;
        ctx.fillRect(Math.round(hx + (x + 4 - hx) * k), Math.round(hy + (y + 4 - hy) * k), 1, 1);
      }
      const g = 4 + Math.round(Math.abs(Math.sin(this.t * 0.12)) * 2);
      ctx.strokeStyle = '#bff8ff';
      ctx.strokeRect(x + 4 - g - 0.5, y + 4 - g - 0.5, g * 2 + 1, g * 2 + 1);
    } else if (near && this.t % 30 < 15) {
      ctx.strokeStyle = rgba('#3fe0d0', 0.5);
      ctx.strokeRect(x - 2.5, y - 2.5, 13, 13);
    }
    drawSprite(ctx, 'anchor', x + 4, y + 4);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 36, '#3fe0d0', 0.5, 0.3);
  }
}

export class Crystal extends Entity {
  glow = 0;
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE + 3;
    this.y = ty * TILE + 6;
    this.w = 10;
    this.h = 10;
    this.hittable = true;
  }
  override onHit(p: Play): boolean {
    this.glow = 600;
    p.gainLight(1);
    sound.sfx('crystal');
    p.parts.burst(this.cx, this.cy, 10, '#c0a8ff', 2, p.rng, 30, 0.05, 1, PK.GLOW);
    return true;
  }
  override onLit(): void {
    this.glow = Math.max(this.glow, 300);
  }
  override update(): void {
    if (this.glow > 0) this.glow--;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawSprite(ctx, 'crystal', x + 5, y + 10);
  }
  override lights(p: Play): void {
    const k = this.glow > 0 ? 1 : 0.35;
    p.lightLayer.add(this.cx, this.cy, 34 + (this.glow > 0 ? 50 : 0), '#a88cff', 0.4 * k, 0.15);
  }
}

/** Надпись на стене/табличка — текст появляется рядом. */
export class Sign extends Entity {
  lines: string[];
  private boxW: number;
  show = 0;
  constructor(
    tx: number,
    ty: number,
    readonly text: string,
    readonly wall: boolean,
    /** Указатель: стрелка над табличкой видна издалека. */
    readonly dir: 'down' | 'up' | 'left' | 'right' | null = null,
  ) {
    super();
    this.w = 14;
    this.h = 16;
    this.x = tx * TILE + 1;
    this.y = ty * TILE;
    this.lines = wrapText(text, 170);
    this.boxW = Math.max(...this.lines.map((l) => textWidth(l))) + 10;
  }
  override update(p: Play): void {
    const near = Math.abs(p.player.cx - this.cx) < 30 && Math.abs(p.player.cy - this.cy) < 30;
    this.show += ((near ? 1 : 0) - this.show) * 0.15;
  }
  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.wall) {
      // процарапанная надпись
      ctx.fillStyle = rgba('#f4ecd8', 0.35);
      ctx.fillRect(x + 1, y + 5, 12, 1);
      ctx.fillRect(x + 3, y + 8, 9, 1);
      ctx.fillRect(x + 2, y + 11, 7, 1);
    } else drawSprite(ctx, 'sign', x + 7, y + 16);
    if (this.dir && this.show < 0.6) {
      // стрелка покачивается в свою сторону; рядом с табличкой уступает место тексту
      const bob = Math.round(Math.sin(p.time * 0.1) * 2);
      const vert = this.dir === 'down' || this.dir === 'up';
      const sgn = this.dir === 'down' || this.dir === 'right' ? 1 : -1;
      const ax = Math.round(x + 7 + (vert ? 0 : sgn * bob));
      const ay = Math.round(y - 10 + (vert ? sgn * bob : 0));
      ctx.globalAlpha = 1 - this.show / 0.6;
      ctx.fillStyle = 'rgba(12,6,22,0.9)';
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) drawArrow(ctx, ax + ox, ay + oy, this.dir);
      ctx.fillStyle = '#ffd46b';
      drawArrow(ctx, ax, ay, this.dir);
      ctx.globalAlpha = 1;
    }
    if (this.show > 0.05) {
      const show = this.show;
      const w = this.boxW;
      const h = this.lines.length * 11 + 6;
      // текст — поверх стен и темноты, и у края комнаты не уезжает за экран
      const bx = Math.max(4, Math.min(VIEW_W - w - 4, Math.round(x + 7 - w / 2)));
      const by = Math.max(4, Math.round(y - h - 6));
      p.label((c) => {
        c.globalAlpha = show;
        c.fillStyle = 'rgba(12,6,22,0.88)';
        c.fillRect(bx, by, w, h);
        c.fillStyle = '#c8a040';
        c.fillRect(bx, by, w, 1);
        c.fillRect(bx, by + h - 1, w, 1);
        this.lines.forEach((l, i) => drawText(c, l, bx + 5, by + 3 + i * 11, { color: '#f4ecd8' }));
        c.globalAlpha = 1;
      });
    }
  }
}

// ─────────── Тень героя с монетами ───────────
export class ShadeCoins extends Entity {
  constructor(
    x: number,
    y: number,
    readonly amount: number,
  ) {
    super();
    this.x = x;
    this.y = y;
    this.w = 12;
    this.h = 16;
    this.hittable = true;
  }
  override onTouch(p: Play): void {
    this.take(p);
  }
  override onHit(p: Play): boolean {
    this.take(p);
    return true;
  }
  take(p: Play): void {
    if (this.dead) return;
    this.dead = true;
    p.save.dropped = null;
    p.save.coins += this.amount;
    p.toastMsg(`Вернул монеты: ${this.amount}`, '#ffe9a8');
    sound.sfx('chest');
    p.parts.burst(this.cx, this.cy, 20, '#ffd46b', 2.5, p.rng, 30, 0, 1, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const bob = Math.round(Math.sin(this.t * 0.05) * 2);
    ctx.globalAlpha = 0.85;
    drawSprite(ctx, 'shade', x + 6, y + 16 + bob);
    ctx.globalAlpha = 1;
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 30, '#ffd46b', 0.3, 0.3);
  }
}

// ─────────── Снаряды ───────────
export class LightBolt extends Entity {
  life = 0;
  constructor(
    x: number,
    y: number,
    readonly dir: number,
  ) {
    super();
    this.x = x - 4;
    this.y = y - 3;
    this.w = 8;
    this.h = 6;
    this.z = 1;
  }
  override update(p: Play): void {
    this.life++;
    this.x += this.dir * 6;
    if (this.life % 2 === 0) p.parts.spawn(this.cx, this.cy + p.rng.range(-2, 2), -this.dir * 0.5, p.rng.range(-0.3, 0.3), 14, '#ffd46b', 1, 0, PK.GLOW);
    if (this.life > 50 || p.map.solidRect(this.x, this.y, this.w, this.h)) {
      this.pop(p);
      return;
    }
    for (const e of p.ents) {
      if (e === this || !e.hittable || e.dead) continue;
      if (this.x < e.x + e.w && this.x + this.w > e.x && this.y < e.y + e.h && this.y + this.h > e.y) {
        if (e.onHit(p, 2, this.dir, 'light' as HitKind)) {
          p.hitstop = Math.max(p.hitstop, 3);
          this.pop(p);
          return;
        }
      }
    }
  }
  pop(p: Play): void {
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 10, '#fff3c4', 2, p.rng, 16, 0, 1, PK.GLOW);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawFrame(ctx, animFrame(getAtlas().anims.get('bolt')!, this.life), x + 4, y + 3, this.dir < 0);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 48, '#ffcf6a', 0.6);
  }
}

export class Shot extends Entity {
  life = 0;
  /** Отбит ударом: летит обратно и бьёт врагов. */
  friendly = false;
  constructor(
    x: number,
    y: number,
    public vx: number,
    public vy: number,
    readonly grav = 0,
    public color = '#ff3d8b',
  ) {
    super();
    this.x = x - 3;
    this.y = y - 3;
    this.w = 6;
    this.h = 6;
    this.touchDamage = 1;
    this.z = 1;
    this.hittable = true;
  }
  override update(p: Play): void {
    this.life++;
    this.vy += this.grav;
    this.x += this.vx;
    this.y += this.vy;
    if (this.friendly) {
      if (this.life % 2 === 0) p.parts.spawn(this.cx, this.cy, 0, 0, 10, '#fff3c4', 1, 0, PK.GLOW);
      for (const e of p.ents) {
        if (!e.enemy || e.dead || !e.hittable) continue;
        if (this.x < e.x + e.w && this.x + this.w > e.x && this.y < e.y + e.h && this.y + this.h > e.y) {
          if (e.onHit(p, 2, Math.sign(this.vx), 'light')) {
            this.dead = true;
            p.impact(this.cx, this.cy, Math.sign(this.vx));
            p.parts.burst(this.cx, this.cy, 8, '#fff3c4', 2, p.rng, 14, 0, 1, PK.GLOW);
            return;
          }
        }
      }
    }
    if (this.life > 240 || p.map.solidRect(this.x + 1, this.y + 1, this.w - 2, this.h - 2) || p.map.at(this.cx, this.cy) === T.WATER) {
      this.dead = true;
      p.parts.burst(this.cx, this.cy, 5, this.color, 1.5, p.rng, 12);
    }
  }
  override onHit(p: Play, _dmg: number, dir: number, kind: HitKind): boolean {
    if (this.friendly) return false;
    if (kind === 'melee') {
      // отбит: возвращается быстрее, чем прилетел
      this.friendly = true;
      this.touchDamage = 0;
      this.life = 0;
      const sp = Math.max(4, Math.hypot(this.vx, this.vy) * 1.6);
      if (dir !== 0) {
        this.vx = dir * sp;
        this.vy = this.vy * -0.3;
      } else {
        const d = Math.hypot(this.vx, this.vy) || 1;
        this.vx = (-this.vx / d) * sp;
        this.vy = (-this.vy / d) * sp;
      }
      this.color = '#fff3c4';
      p.ring(this.cx, this.cy, 14, '#fff3c4', 12);
      sound.sfx('deflect');
      p.hintOnce('hint:deflect', 'Отбито! Снаряды можно возвращать ударом.', '#fff3c4');
      return true;
    }
    this.dead = true;
    p.parts.burst(this.cx, this.cy, 6, this.color, 1.5, p.rng, 12);
    return true;
  }
  override onTouch(): void {
    if (!this.friendly) this.dead = true;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawShot(ctx, x + 3, y + 3, this.vx, this.vy, this.color, this.life, this.friendly);
  }
  /** Ядро светится и в темноте (проход свечения врагов). */
  renderEmit(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    shotCore(ctx, x + 3, y + 3, this.color, this.life);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 24, this.color, 0.5);
  }
}

/** Падающий камень (ущелье Варзоб). */
export class FallingRock extends Entity {
  vy = 0;
  warn = 50;
  constructor(x: number, y: number) {
    super();
    this.x = x;
    this.y = y;
    this.w = 10;
    this.h = 10;
    this.z = 1;
  }
  override update(p: Play): void {
    if (this.warn > 0) {
      this.warn--;
      if (this.warn % 8 === 0) p.parts.spawn(this.cx + p.rng.range(-4, 4), this.y + 10, 0, 1, 20, '#75625c', 1, 0.1);
      return;
    }
    this.touchDamage = 1;
    this.vy = Math.min(this.vy + 0.3, 7);
    this.y += this.vy;
    if (p.map.solidRect(this.x, this.y, this.w, this.h) || this.y > p.map.ph) {
      this.dead = true;
      p.parts.burst(this.cx, this.cy, 8, '#75625c', 2, p.rng, 24, 0.15, 2);
      sound.sfx('rock', 1, 0.5);
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.warn > 0) {
      ctx.fillStyle = rgba('#ffffff', 0.15 + 0.1 * Math.sin(this.warn));
      ctx.fillRect(x + 3, y + 10, 4, 200);
    }
    drawSprite(ctx, 'rock', x + 5, y + 10);
  }
}
