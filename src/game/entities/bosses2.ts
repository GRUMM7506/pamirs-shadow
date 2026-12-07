/**
 * Стражи вне песни — Тигровая балка. Они не нужны для концовки: это испытание для тех, кто свернул с тропы.
 * Секач берёт напором (таран, комья, клыки, подсвинки), Албасты — хитростью (нырок, огни, трясина, колья).
 */
import { sound } from '../../audio/sound';
import { rgba } from '../../gfx/canvas';
import { PK } from '../../gfx/particles';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Beam, Boss, BOSS_HP, BOSS_TYPES, BossShot, IcePatch } from './bosses';
import { FallingRock } from './items';

/** Прямоугольник-пиксель с учётом вспышки. */
function px(ctx: CanvasRenderingContext2D, white: boolean, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = white ? '#ffffff' : color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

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
    const X = Math.round(x);
    const Y = Math.round(y) - (Math.floor(this.life / 4) % 2);
    const f = this.dir;
    const step = Math.floor(this.life / 3) % 2;
    ctx.fillStyle = '#2a1c12';
    ctx.fillRect(X + 2 + step, Y + 8, 2, 2);
    ctx.fillRect(X + 9 - step, Y + 8, 2, 2);
    ctx.fillStyle = '#7a5a3a';
    ctx.fillRect(X + 1, Y + 2, 12, 7);
    // полоски подсвинка
    ctx.fillStyle = '#d8b880';
    ctx.fillRect(X + 2, Y + 3, 10, 1);
    ctx.fillRect(X + 3, Y + 6, 8, 1);
    // рыло и глаз
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(f > 0 ? X + 12 : X - 1, Y + 4, 3, 4);
    ctx.fillStyle = '#ffd46b';
    ctx.fillRect(f > 0 ? X + 10 : X + 3, Y + 4, 1, 1);
  }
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
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 46, 30, 62);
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
              if (this.phase === 3) for (const o of [-44, 36]) p.ents.push(new FallingRock(pl.cx + o, 0));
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
          p.ents.push(new Piglet(fromL ? 150 : p.map.pw - 40, floor, fromL ? 1 : -1));
          this.squeals++;
          sound.sfx('screech', 1.8, 0.4);
        }
        if (this.stateT > 34 + n * 32) this.setState(0);
        break;
      }
      case 5:
        // оглушён: искры из глаз, окно для ударов
        if (this.stateT % 8 === 0) p.parts.spawn(this.cx + this.facing * 12 + p.rng.range(-6, 6), this.y - 2, p.rng.range(-0.5, 0.5), -0.9, 24, '#ffd46b', 1, 0.04, PK.GLOW);
        if (this.stateT > 74 - this.phase * 8) this.setState(0);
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
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    const w = this.white;
    const f = this.facing;
    const cx = Math.round(x + this.w / 2);
    const base = Math.round(y + this.h);
    const run = this.state === 1 && this.stateT >= 36;
    const t = this.animT;
    const leg = run ? Math.round(Math.sin(t * 0.7) * 3) : this.state === 0 ? Math.round(Math.sin(t * 0.2) * 1.5) : 0;
    const dazed = this.state === 5;
    const low = this.windup > 0 || run ? 2 : 0; // голова опущена перед броском
    /** Полоса в системе «вперёд = f». */
    const K = 1.25; // рисунок задан в мелкой сетке и растянут до роста стража
    const span = (a0: number, b0: number, y0: number, h0: number, col: string): void => {
      const a = Math.round(a0 * K);
      const b = Math.round(b0 * K);
      px(ctx, w, col, f > 0 ? cx + a : cx - b, base + Math.round(y0 * K), b - a, Math.max(1, Math.round(h0 * K)));
    };
    // ноги
    span(-14 + leg, -10 + leg, -7, 7, '#1c120c');
    span(-7 - leg, -3 - leg, -7, 7, '#2a1c12');
    span(5 + leg, 9 + leg, -7, 7, '#1c120c');
    span(11 - leg, 15 - leg, -7, 7, '#2a1c12');
    // туша: круп ниже, холка горбом
    span(-19, 15, -20, 14, '#140c08');
    span(-18, 14, -19, 12, '#4a3220');
    span(-6, 16, -25, 8, '#140c08');
    span(-5, 15, -24, 7, '#5a3e28');
    span(-16, 10, -11, 3, '#6a4c30');
    // щетина по хребту
    for (let i = -16; i < 14; i += 3) span(i, i + 2, i > -6 ? -27 - ((i + 20) % 2) : -22 - ((i + 20) % 2), 2, i % 2 ? '#c8a060' : '#8a6a3a');
    // хвост
    span(-22, -18, -17, 2, '#2a1c12');
    span(-23, -21, -19, 3, '#c8a060');
    // голова: клин с рылом
    span(12, 24, -20 + low, 12, '#140c08');
    span(13, 23, -19 + low, 10, '#4a3220');
    span(20, 27, -14 + low, 7, '#140c08');
    span(21, 26, -13 + low, 5, '#7a5a3a');
    span(25, 27, -12 + low, 3, '#c89a80');
    // ухо
    span(11, 15, -24 + low, 4, '#2a1c12');
    // глаз: горит на замахе, гаснет в оглушении
    span(17, 20, -17 + low, 2, dazed ? '#3a2a1c' : this.windup > 0 ? '#ffffff' : this.color);
    // клыки
    span(22, 24, -11 + low, 2, '#f4ecd8');
    span(23, 25, -15 + low, 5, '#f4ecd8');
    span(24, 26, -17 + low, 3, '#f4ecd8');
    this.bang(ctx, cx, y - 8);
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
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 22, 36, 58);
    this.flies = true;
    let fy = this.y + this.h;
    while (fy < p.map.ph && !p.map.solidRect(this.x, fy, this.w, 1)) fy++;
    this.floorY = fy;
  }
  override idle(): void {
    this.y = this.homeY + Math.sin(this.animT * 0.04) * 5;
  }
  override onHit(p: Play, dmg: number, dir: number, kind: Parameters<Boss['onHit']>[3]): boolean {
    if (this.sunk) return false;
    return super.onHit(p, dmg, dir, kind);
  }
  private glide(tx: number, ty: number, k: number): void {
    this.x += (tx - this.cx) * k;
    this.y += (ty - this.cy) * k;
  }
  override fight(p: Play): void {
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
  override die(p: Play): void {
    this.sunk = false;
    this.alpha = 1;
    this.wisps = [];
    super.die(p);
  }
  override lights(p: Play): void {
    if (!this.sunk) p.lightLayer.add(this.cx, this.cy, 54, this.color, 0.5 * this.alpha, 0.1);
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.alpha <= 0.02) return;
    const w = this.white;
    const f = this.facing;
    const t = this.animT;
    const cx = Math.round(x + this.w / 2);
    const Y = Math.round(y);
    const swoop = this.state === 1 && this.stateT >= 34;
    ctx.globalAlpha = this.alpha;
    // космы: длинные пряди тянутся назад и вниз
    for (let s = 0; s < 6; s++) {
      const x0 = cx - f * 3 + (s - 2.5) * 2;
      const len = swoop ? 46 : 30 + (s % 3) * 5;
      for (let k = 0; k < len; k += 2) {
        const back = swoop ? k * 0.85 : k * 0.25 + Math.sin(t * 0.08 + s + k * 0.12) * (2 + k * 0.08);
        const down = swoop ? k * 0.35 : k * 0.95;
        px(ctx, w, k % 6 < 4 ? '#e8e0a0' : '#a8a060', x0 - f * back, Y + 5 + down, 1, 2);
      }
    }
    // платье: тёмное, книзу рвётся в туман
    for (let r = 0; r < 26; r += 2) {
      const half = 5 + Math.round(r * 0.22 + Math.sin(t * 0.1 + r * 0.4) * 1.2);
      ctx.fillStyle = w ? '#ffffff' : rgba(r < 14 ? '#1c2a14' : '#26381a', r < 16 ? 1 : 1 - (r - 16) / 12);
      ctx.fillRect(cx - half, Y + 11 + r, half * 2, 2);
    }
    px(ctx, w, '#3a5226', cx - 4, Y + 12, 2, 12);
    // руки: тонкие, с когтями; на замахе вскинуты
    const up = this.windup > 0 ? -8 : swoop ? -2 : 0;
    for (const s of [-1, 1]) {
      px(ctx, w, '#c8d8a0', cx + s * 6, Y + 13 + up, 2, 9);
      px(ctx, w, '#c8d8a0', cx + s * 7 + (s > 0 ? 0 : -1), Y + 21 + up, 3, 2);
      px(ctx, w, '#f4ffd8', cx + s * 8 + (s > 0 ? 1 : -1), Y + 23 + up, 1, 2);
    }
    // лицо под спутанной чёлкой
    px(ctx, false, '#10180c', cx - 5, Y + 1, 10, 11);
    px(ctx, w, '#d8e0b8', cx - 4, Y + 2, 8, 9);
    px(ctx, w, '#e8e0a0', cx - 6, Y, 12, 3);
    px(ctx, w, '#a8a060', cx - 6, Y + 3, 2, 7);
    px(ctx, w, '#a8a060', cx + 4, Y + 3, 2, 7);
    px(ctx, w, '#e8e0a0', cx - 4 + ((t >> 4) & 1), Y + 3, 1, 2);
    px(ctx, w, '#e8e0a0', cx + 2, Y + 3, 1, 3);
    px(ctx, w, this.windup > 0 ? '#ffffff' : this.color, cx - 3 + f, Y + 5, 2, 2);
    px(ctx, w, this.windup > 0 ? '#ffffff' : this.color, cx + 1 + f, Y + 5, 2, 2);
    px(ctx, w, '#10180c', cx - 2 + f, Y + 9, 4, this.windup > 0 || swoop ? 2 : 1);
    ctx.globalAlpha = 1;
    this.bang(ctx, cx, Y - 6);
  }
  override renderFx(ctx: CanvasRenderingContext2D, p: Play, camX: number, camY: number): void {
    super.renderFx(ctx, p, camX, camY);
    if (!this.sunk || this.dyingT > 0) return;
    // круги на топи: она где-то под ногами
    const pl = p.player;
    const r = 6 + (this.animT % 30) * 0.6;
    ctx.fillStyle = rgba(this.color, 0.5 - (this.animT % 30) / 70);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.fillRect(Math.round(pl.cx - camX + Math.cos(a) * r * 1.6), Math.round(this.floorY - camY - 2 + Math.sin(a) * r * 0.35), 2, 1);
    }
  }
}

BOSS_TYPES.boar = Boar;
BOSS_TYPES.albasty = Albasty;
BOSS_HP.boar = 1;
BOSS_HP.albasty = 1;
