/**
 * Обитатели Изнанки — то, что осталось от недорисованного мира.
 * Помеха: ходит рывками сквозь пустоту. Эхо: бьёт дважды — туда, где ты есть, и туда, где будешь.
 * Битый пиксель: висит на месте и стреляет то крестом, то косым крестом.
 * Рисуют себя сами, прямоугольниками: кадров в общем атласе у них нет — и не должно быть.
 */
import { sound } from '../../audio/sound';
import { PK } from '../../gfx/particles';
import type { Play } from '../play';
import { Enemy, ENEMY_TYPES } from './enemies';
import { Shot } from './items';

export const ASH = ['#0d0d11', '#24262e', '#63646f', '#c9c9d4', '#f4f4fa'] as const;
export const RED = '#e23a4b';
export const RED2 = '#7a1420';
export const CYAN = '#3fe0d0';

/** Шум без состояния: одно и то же число на один и тот же вход (картинка не трогает игровой RNG). */
export function noise2(a: number, b: number): number {
  let n = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n ^= n >>> 13;
  return (n >>> 0) / 4294967296;
}

/** Помеха: столб шума. Копит рывок — и оказывается ближе, чем была. */
export class Static extends Enemy {
  private ghostX = 0;
  private ghostT = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 18, 5);
    this.coins = 4;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    if (this.ghostT > 0) this.ghostT--;
    this.gravity(p);
    if (this.state === 0) {
      this.facing = dx > 0 ? 1 : -1;
      const near = Math.abs(dx) < 150 && Math.abs(pl.cy - this.cy) < 70;
      if (near && this.onGround(p) && !this.edgeAhead(p, this.facing) && !this.wallAhead(p, this.facing)) this.move(p, this.facing * 0.4 * this.ngMul, 0);
      if (near && this.stateT > 80 / this.ngMul) {
        this.setState(1);
        this.windup = 22;
        sound.sfx('windup', 1.6, 0.4);
      }
    } else if (this.stateT >= 22) {
      // рывок сквозь пустоту: ищем ближайшее к цели место, где можно стоять
      const want = Math.sign(dx || 1) * Math.min(64, Math.max(24, Math.abs(dx) - 10));
      let to = 0;
      for (let d = Math.abs(want); d >= 8; d -= 4) {
        const nx = this.x + Math.sign(want) * d;
        const free = !p.map.solidRect(nx, this.y, this.w, this.h);
        const floor = p.map.solidRect(nx, this.y + 2, this.w, this.h) || p.map.oneWayBelow(nx, this.y + this.h, this.w);
        if (free && floor) {
          to = Math.sign(want) * d;
          break;
        }
      }
      if (to !== 0) {
        this.ghostX = this.x;
        this.ghostT = 14;
        this.x += to;
        sound.sfx('zap', 1.5, 0.3);
        for (let i = 0; i < 6; i++) p.parts.spawn(this.cx + p.vrng.range(-5, 5), this.cy + p.vrng.range(-8, 8), 0, p.vrng.range(-0.6, 0.6), 14, i & 1 ? ASH[3] : RED, 2, 0, PK.SQUARE, 0.9);
      }
      this.setState(0);
    }
  }
  private column(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, a: number): void {
    const X = Math.round(x);
    const Y = Math.round(y);
    for (let r = 0; r < 9; r++) {
      const n = noise2(r, t >> 2);
      const sh = Math.round((n - 0.5) * (this.windup > 0 ? 8 : 3));
      const wd = r === 0 || r === 8 ? 8 : 12;
      ctx.globalAlpha = a;
      ctx.fillStyle = n > 0.82 ? ASH[4] : n > 0.5 ? ASH[3] : n > 0.22 ? ASH[2] : ASH[1];
      ctx.fillRect(X + (12 - wd) / 2 + sh, Y + r * 2, wd, 2);
    }
    // «глаз»: красная строка на уровне лица
    ctx.fillStyle = this.windup > 0 && this.windup % 4 < 2 ? ASH[4] : RED;
    ctx.fillRect(X + 2 + (this.facing > 0 ? 3 : 0), Y + 5, 5, 1);
    ctx.globalAlpha = 1;
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.offscreen(x, y)) return;
    if (this.ghostT > 0) this.column(ctx, x + (this.ghostX - this.x), y, this.animT - 9, (this.ghostT / 14) * 0.5);
    if (this.flashT > 2) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(x), Math.round(y), this.w, this.h);
      return;
    }
    this.column(ctx, x, y, this.animT, 1);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 20, ASH[3], 0.25);
  }
}

/** Эхо: кольцо в воздухе. Стреляет парой: первый раз в героя, второй — туда, куда он идёт. */
export class Echo extends Enemy {
  private shots = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 12, 3);
    this.flies = true;
    this.light = true;
    this.coins = 4;
  }
  override update(p: Play): void {
    if (!this.base(p)) return;
    const pl = p.player;
    const dx = pl.cx - this.cx;
    const dy = pl.cy - 44 - this.cy;
    const d = Math.hypot(dx, pl.cy - this.cy);
    this.facing = dx > 0 ? 1 : -1;
    // держится над героем и чуть в стороне, покачиваясь
    if (d < 190) {
      const tx = dx - Math.sign(dx || 1) * 56;
      this.vx += Math.sign(tx) * 0.035;
      this.vy += Math.sign(dy) * 0.03;
    } else {
      this.vx += Math.sign(this.homeX - this.x) * 0.02;
      this.vy += Math.sign(this.homeY - this.y) * 0.02;
    }
    this.vx = Math.max(-1.1, Math.min(1.1, this.vx)) * 0.97;
    this.vy = Math.max(-0.9, Math.min(0.9, this.vy)) * 0.97;
    this.move(p, this.vx, this.vy + Math.sin(this.animT * 0.07) * 0.15);
    if (this.state === 0) {
      if (d < 170 && this.stateT > 110 / this.ngMul) {
        this.setState(1);
        this.shots = 0;
        this.windup = 26;
        sound.sfx('windup', 1.9, 0.35);
      }
    } else {
      // 26-й кадр — в героя; 44-й — с упреждением
      if (this.stateT === 26 || this.stateT === 44) {
        const lead = this.shots === 0 ? 0 : 26;
        const ax = pl.cx + pl.body.vx * lead - this.cx;
        const ay = pl.cy + Math.max(-2, Math.min(2, pl.body.vy)) * lead * 0.4 - this.cy;
        const l = Math.hypot(ax, ay) || 1;
        const sp = 2.1;
        p.ents.push(new Shot(this.cx, this.cy, (ax / l) * sp, (ay / l) * sp, 0, this.shots === 0 ? ASH[4] : RED));
        sound.sfx('shoot', this.shots === 0 ? 1.3 : 0.9, 0.5);
        this.shots++;
        if (this.shots === 1) this.windup = 18;
      }
      if (this.stateT > 50) this.setState(0);
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.offscreen(x, y)) return;
    const cx = Math.round(x + this.w / 2);
    const cy = Math.round(y + this.h / 2);
    const white = this.flashT > 2;
    const tell = this.windup > 0;
    // расходящиеся квадратные кольца: само эхо и два его отзвука
    for (let k = 2; k >= 0; k--) {
      const r = 4 + ((this.animT * 0.18 + k * 3) % 9);
      ctx.globalAlpha = k === 0 ? 1 : 0.5 - k * 0.15;
      ctx.strokeStyle = white ? '#ffffff' : tell && k === 0 ? RED : ASH[3];
      ctx.lineWidth = 1;
      const rr = k === 0 ? 5 : Math.round(r);
      ctx.strokeRect(cx - rr + 0.5, cy - rr + 0.5, rr * 2 - 1, rr * 2 - 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = white ? '#ffffff' : tell && this.windup % 4 < 2 ? ASH[4] : RED;
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
    ctx.fillStyle = ASH[0];
    ctx.fillRect(cx - 1 + (this.facing > 0 ? 1 : -1), cy - 1, 2, 2);
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 18, this.windup > 0 ? RED : ASH[3], 0.3);
  }
}

/** Битый пиксель: квадрат, который не на своём месте. Стреляет четырьмя — прямым и косым крестом по очереди. */
export class DeadPixel extends Enemy {
  private turn = 0;
  constructor(p: Play, tx: number, ty: number) {
    super(p, tx, ty, 12, 12, 6);
    this.flies = true;
    this.coins = 5;
    this.y -= 6;
    this.homeY = this.y;
  }
  override update(p: Play): void {
    if (!this.base(p)) {
      // оглушение не сдвигает: он прибит к месту
      this.x += (this.homeX - this.x) * 0.3;
      this.y += (this.homeY - this.y) * 0.3;
      return;
    }
    this.x = this.homeX;
    this.y = this.homeY;
    const d = this.distToPlayer(p);
    if (this.state === 0) {
      if (d < 210 && this.stateT > 96 / this.ngMul) {
        this.setState(1);
        this.windup = 30;
        sound.sfx('windup', 0.8, 0.4);
      }
    } else if (this.stateT >= 30) {
      const diag = this.turn++ % 2 === 1;
      const sp = 1.9;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + (diag ? Math.PI / 4 : 0);
        p.ents.push(new Shot(this.cx + Math.cos(a) * 8, this.cy + Math.sin(a) * 8, Math.cos(a) * sp, Math.sin(a) * sp, 0, diag ? RED : ASH[4]));
      }
      sound.sfx('shoot', 0.7, 0.55);
      p.parts.burst(this.cx, this.cy, 6, RED, 1.5, p.vrng, 12, 0, 1, PK.GLOW);
      this.setState(0);
    }
  }
  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    if (this.offscreen(x, y)) return;
    const X = Math.round(x);
    const Y = Math.round(y);
    const tell = this.windup > 0;
    const j = tell ? (this.windup % 4 < 2 ? 1 : -1) : noise2(this.animT >> 3, 7) > 0.9 ? 1 : 0;
    const diag = this.turn % 2 === 1;
    // цветная бахрома: красный и бирюзовый слои съехали, как на битом экране
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = RED;
    ctx.fillRect(X - 1 - j, Y, 12, 12);
    ctx.fillStyle = CYAN;
    ctx.fillRect(X + 1 + j, Y, 12, 12);
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.flashT > 2 ? '#ffffff' : tell && this.windup % 6 < 3 ? ASH[4] : ASH[0];
    ctx.fillRect(X, Y, 12, 12);
    // куда выстрелит: метки по сторонам или по углам
    if (tell) {
      ctx.fillStyle = diag ? RED : ASH[4];
      const k = 9 + Math.round((1 - this.windup / 30) * 5);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + (diag ? Math.PI / 4 : 0);
        ctx.fillRect(X + 5 + Math.round(Math.cos(a) * k), Y + 5 + Math.round(Math.sin(a) * k), 2, 2);
      }
    } else {
      ctx.fillStyle = RED;
      ctx.fillRect(X + 5, Y + 5, 2, 2);
    }
  }
  override lights(p: Play): void {
    p.lightLayer.add(this.cx, this.cy, 22, this.windup > 0 ? RED : CYAN, 0.3);
  }
}

ENEMY_TYPES.static = Static;
ENEMY_TYPES.echo = Echo;
ENEMY_TYPES.pixel = DeadPixel;
