/**
 * Тач-управление: плавающий стик слева (появляется там, где коснулся), кнопки справа,
 * пауза и карта сверху. Мультитач по pointerId. Размер, прозрачность и сдвиг — в настройках.
 */
import { VIEW_H, VIEW_W } from '../config';
import { BIT, type Action } from '../engine/input';
import type { Game } from '../game/game';
import { drawText } from '../gfx/font';
import { hitTap, tapItems, tapPlan } from './taps';



interface Btn {
  id: string;
  label: string;
  bits: number;
  x: number;
  y: number;
  r: number;
  color: string;
}

export class TouchControls {
  private stick: { id: number; ox: number; oy: number; x: number; y: number } | null = null;
  private held = new Map<number, Btn>();
  active = false;
  constructor(
    readonly game: Game,
    readonly canvas: HTMLCanvasElement,
  ) {}

  /** Меню: пункты на экране или вообще не игра (титул, титры, концовка). */
  menuMode(): boolean {
    return tapItems().length > 0 || this.game.scene?.id !== 'Play';
  }

  buttons(): Btn[] {
    const s = this.game.settings;
    const k = s.touchSize;
    const ox = s.touchOffsetX;
    const oy = s.touchOffsetY;
    const R = 19 * k;
    const bx = VIEW_W - 36 * k + ox;
    const by = VIEW_H - 34 * k + oy;
    const b = (id: string, label: string, acts: Action[], x: number, y: number, r: number, color: string): Btn => ({
      id,
      label,
      bits: acts.reduce((m, a) => m | BIT[a], 0),
      x,
      y,
      r,
      color,
    });
    // в меню — только «назад»: пункты нажимаются прямо пальцем
    if (this.menuMode()) return [b('back', '‹', ['back'], VIEW_W - 14, 14, 10, '#8a7aa8')];
    // кнопки способностей появляются, когда способность найдена
    const sc = this.game.scene as unknown as { has?: (a: string) => boolean };
    const has = (a: string): boolean => !sc.has || sc.has(a);
    return [
      b('jump', 'Прыжок', ['jump', 'confirm'], bx, by, R, '#3fe0d0'),
      b('attack', 'Удар', ['attack'], bx - 50 * k, by + 4 * k, R, '#ff7a5a'),
      ...(has('dash') || has('hook') ? [b('dash', 'Рывок', ['dash'], bx - 40 * k, by - 42 * k, R * 0.85, '#c8a0ff')] : []),
      ...(has('light') ? [b('light', 'Свет', ['light'], bx + 2 * k, by - 46 * k, R * 0.85, '#ffd46b')] : []),
      b('cast', 'Луч', ['cast'], bx - 82 * k, by - 22 * k, R * 0.7, '#9ae8ff'),
      b('heal', 'Вдох', ['heal'], bx - 90 * k, by + 18 * k, R * 0.7, '#ffb0c8'),
      b('pause', 'II', ['pause', 'back'], VIEW_W - 14, 14, 10, '#8a7aa8'),
      b('map', '◆', ['map'], VIEW_W - 14, 40, 10, '#8a7aa8'),
    ];
  }

  attach(): void {
    const c = this.canvas;
    const pos = (e: PointerEvent): { x: number; y: number } => {
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * VIEW_W, y: ((e.clientY - r.top) / r.height) * VIEW_H };
    };
    const down = (e: PointerEvent): void => {
      const p = pos(e);
      // меню: касание (или клик мышью) по пункту — перейти к нему и выбрать
      const item = this.menuMode() ? hitTap(p.x, p.y) : undefined;
      if (item) {
        e.preventDefault();
        const inp = this.game.input;
        if (inp.queue.length === 0) for (const a of tapPlan(item, p.x)) inp.queue.push(BIT[a], 0);
        if (e.pointerType !== 'mouse') {
          this.active = true;
          inp.device = 'touch';
          if (this.game.settings.vibrate) navigator.vibrate?.(8);
        }
        return;
      }
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      this.active = true;
      this.game.input.device = 'touch';
      const hit = this.buttons().find((b) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < (b.r + 6) ** 2);
      if (hit) {
        this.held.set(e.pointerId, hit);
        if (this.game.settings.vibrate) navigator.vibrate?.(8);
      } else if (this.menuMode()) {
        // мимо пунктов меню — ничего, чтобы случайно не выбрать; экран без пунктов — «дальше»
        if (tapItems().length === 0) this.held.set(e.pointerId, { id: 'tap', label: '', bits: BIT.confirm, x: p.x, y: p.y, r: 0, color: '' });
      } else if (p.x < VIEW_W * 0.45 && !this.stick) {
        this.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
      } else {
        // тап в пустое место справа — «выбор» в меню
        this.held.set(e.pointerId, { id: 'tap', label: '', bits: BIT.confirm, x: p.x, y: p.y, r: 0, color: '' });
      }
      c.setPointerCapture?.(e.pointerId);
      this.sync();
    };
    const move = (e: PointerEvent): void => {
      if (e.pointerType === 'mouse') return;
      const p = pos(e);
      if (this.stick && this.stick.id === e.pointerId) {
        this.stick.x = p.x;
        this.stick.y = p.y;
        // стик «едет» за пальцем, если ушёл далеко
        const dx = p.x - this.stick.ox;
        const dy = p.y - this.stick.oy;
        const d = Math.hypot(dx, dy);
        const max = 30 * this.game.settings.touchSize;
        if (d > max) {
          this.stick.ox = p.x - (dx / d) * max;
          this.stick.oy = p.y - (dy / d) * max;
        }
      } else if (this.held.has(e.pointerId)) {
        // скольжение пальца между кнопками
        const hit = this.buttons().find((b) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < (b.r + 4) ** 2);
        const cur = this.held.get(e.pointerId)!;
        if (hit && hit.id !== cur.id && cur.id !== 'tap') this.held.set(e.pointerId, hit);
      }
      this.sync();
    };
    const up = (e: PointerEvent): void => {
      if (this.stick?.id === e.pointerId) this.stick = null;
      this.held.delete(e.pointerId);
      this.sync();
    };
    c.addEventListener('pointerdown', down, { passive: false });
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    window.addEventListener('keydown', () => {
      this.active = false;
    });
    this.game.overlay = (ctx) => this.render(ctx);
  }

  private sync(): void {
    let m = 0;
    for (const b of this.held.values()) m |= b.bits;
    const s = this.stick;
    if (s) {
      const dx = s.x - s.ox;
      const dy = s.y - s.oy;
      const dead = 7;
      // сектора: «вверх/вниз» — только когда палец заметно ушёл по вертикали (иначе при беге
      // случайно срабатывали удар вверх и спрыгивание с настила), «влево/вправо» — не при чистой вертикали
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (ax > dead && ax > ay * 0.45) m |= dx < 0 ? BIT.left : BIT.right;
      if (ay > dead * 1.6 && ay > ax * 0.6) m |= dy < 0 ? BIT.up : BIT.down;
    }
    const inp = this.game.input;
    inp.latchBits(m & ~inp.touchMask);
    inp.touchMask = m;
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.active || this.game.input.device !== 'touch') return;
    const a = this.game.settings.touchOpacity;
    ctx.save();
    for (const b of this.buttons()) {
      const pressed = [...this.held.values()].some((h) => h.id === b.id);
      ctx.globalAlpha = a * (pressed ? 1 : 0.6);
      ctx.fillStyle = pressed ? b.color : 'rgba(20,12,36,0.8)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = Math.min(1, a * 1.4);
      drawText(ctx, b.label, b.x, b.y - 4, { align: 'center', color: pressed ? '#0d0716' : b.color, shadow: null });
    }
    const s = this.stick;
    if (this.menuMode()) {
      ctx.restore();
      return;
    }
    const k = this.game.settings.touchSize;
    const sx = s ? s.ox : 60 + this.game.settings.touchOffsetX * -1;
    const sy = s ? s.oy : VIEW_H - 50;
    ctx.globalAlpha = a * (s ? 0.8 : 0.35);
    ctx.strokeStyle = '#f4ecd8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 28 * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.arc(s ? Math.max(sx - 28 * k, Math.min(sx + 28 * k, s.x)) : sx, s ? Math.max(sy - 28 * k, Math.min(sy + 28 * k, s.y)) : sy, 11 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
