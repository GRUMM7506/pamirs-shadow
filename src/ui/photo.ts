import { VIEW_H, VIEW_W } from '../config';
import { clamp } from '../engine/math';
import { sound } from '../audio/sound';
import { drawText, textWidth } from '../gfx/font';
import { drawIcon } from './icons';
import { fillKeys } from '../engine/input';
import type { Play } from '../game/play';
import type { Modal } from './modal';

const FILTERS = ['Обычный', 'Сепия', 'Ночь', 'Ч/Б', 'Закат'] as const;

/**
 * Фоторежим: мир замирает, интерфейс прячется, камера свободно летает по комнате.
 * Стрелки/стик — камера (с рывком быстрее), удар — фильтр, прыжок — спрятать подсказку.
 */
export class PhotoMode implements Modal {
  done = false;
  hidesHud = true;
  fullView = true;
  filter = 0;
  clean = false;
  t = 0;
  private readonly x0: number;
  private readonly y0: number;
  constructor(p: Play) {
    this.x0 = p.cam.x;
    this.y0 = p.cam.y;
    p.cam.ox = 0;
    p.cam.oy = 0;
    p.cam.px = p.cam.x;
    p.cam.py = p.cam.y;
  }

  update(p: Play): void {
    this.t++;
    const inp = p.input;
    const cam = p.cam;
    if (this.clean) {
      // любая кнопка возвращает подсказку, камера при этом продолжает слушаться
      if (inp.pressed('jump') || inp.pressed('confirm') || inp.pressed('attack')) {
        this.clean = false;
        p.game.hideOverlay = false;
        inp.consume();
        return;
      }
    } else {
      // на клавиатуре X — и «удар», и «назад»: здесь это фильтр, а выход — пауза или «назад» без удара
      const flt = inp.pressed('attack');
      if (this.t > 3 && (inp.pressed('pause') || (inp.pressed('back') && !flt))) {
        this.exit(p);
        return;
      }
      if (flt) {
        this.filter = (this.filter + 1) % FILTERS.length;
        sound.sfx('blip', 1 + this.filter * 0.1, 0.4);
      }
      if (inp.pressed('jump') || inp.pressed('confirm')) {
        this.clean = true;
        p.game.hideOverlay = true;
        sound.sfx('menu', 1.4, 0.4);
      }
    }
    const sp = inp.down('dash') ? 6 : 2;
    let dx = 0;
    let dy = 0;
    if (inp.down('left')) dx -= sp;
    if (inp.down('right')) dx += sp;
    if (inp.down('up')) dy -= sp;
    if (inp.down('down')) dy += sp;
    const mx = Math.max(0, p.map.pw - VIEW_W);
    const my = Math.max(0, p.map.ph - VIEW_H);
    cam.x = p.map.pw <= VIEW_W ? cam.x : clamp(cam.x + dx, 0, mx);
    cam.y = p.map.ph <= VIEW_H ? cam.y : clamp(cam.y + dy, 0, my);
    cam.px = cam.x;
    cam.py = cam.y;
  }

  exit(p: Play): void {
    this.done = true;
    p.game.hideOverlay = false;
    p.cam.x = p.cam.px = this.x0;
    p.cam.y = p.cam.py = this.y0;
    p.input.consume();
    sound.sfx('menu', 0.8, 0.4);
  }

  render(ctx: CanvasRenderingContext2D, p: Play): void {
    applyFilter(ctx, this.filter);
    if (this.clean) return;
    const a = this.t < 120 ? 1 : 0.6;
    ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, VIEW_H - 22, 0, VIEW_H);
    g.addColorStop(0, 'rgba(13,7,22,0)');
    g.addColorStop(1, 'rgba(13,7,22,0.85)');
    ctx.fillStyle = g;
    ctx.fillRect(0, VIEW_H - 22, VIEW_W, 22);
    drawIcon(ctx, 'camera', 11, VIEW_H - 7);
    // фильтры — фишками, текущий светится
    let x = 22;
    FILTERS.forEach((f, i) => {
      const on = i === this.filter;
      const w = textWidth(f) + 8;
      ctx.fillStyle = on ? 'rgba(255,207,106,0.2)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, VIEW_H - 13, w, 11);
      if (on) {
        ctx.fillStyle = '#ffcf6a';
        ctx.fillRect(x, VIEW_H - 3, w, 1);
      }
      drawText(ctx, f, x + 4, VIEW_H - 12, { color: on ? '#ffcf6a' : '#8a7aa8', shadow: null });
      x += w + 3;
    });
    drawText(ctx, fillKeys('{attack} фильтр  {jump} скрыть  {back} выход', p.input), VIEW_W - 6, VIEW_H - 12, { align: 'right', color: '#c8bfd8' });
    // уголки видоискателя
    ctx.fillStyle = 'rgba(244,236,216,0.5)';
    for (const [cx, cy, dx, dy] of [
      [6, 6, 1, 1],
      [VIEW_W - 7, 6, -1, 1],
      [6, VIEW_H - 27, 1, -1],
      [VIEW_W - 7, VIEW_H - 27, -1, -1],
    ] as const) {
      ctx.fillRect(dx > 0 ? cx : cx - 9, cy, 10, 1);
      ctx.fillRect(cx, dy > 0 ? cy : cy - 9, 1, 10);
    }
    ctx.globalAlpha = 1;
  }
}

/** Цветовые фильтры через режимы смешивания — дёшево и работает во всех браузерах. */
export function applyFilter(ctx: CanvasRenderingContext2D, f: number): void {
  if (f === 0) return;
  ctx.save();
  if (f === 1 || f === 3) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (f === 1) {
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#a0703c';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else if (f === 2) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#5a6cb8';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#304070';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else if (f === 3) {
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else if (f === 4) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#ff9a50');
    g.addColorStop(1, '#7a3a8a');
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.3;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.1;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}
