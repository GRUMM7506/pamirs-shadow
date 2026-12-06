import { VIEW_H, VIEW_W } from '../config';
import { clamp } from '../engine/math';
import { sound } from '../audio/sound';
import { drawText } from '../gfx/font';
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
      if (this.t > 3 && (inp.pressed('back') || inp.pressed('pause'))) {
        this.exit(p);
        return;
      }
      if (inp.pressed('attack')) {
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
    const a = this.t < 120 ? 1 : 0.55;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(13,7,22,0.7)';
    ctx.fillRect(0, VIEW_H - 15, VIEW_W, 15);
    drawText(ctx, `ФОТО · фильтр: ${FILTERS[this.filter]}`, 6, VIEW_H - 12, { color: '#ffcf6a' });
    drawText(ctx, fillKeys('{attack} фильтр  {jump} скрыть  {back} выход', p.input), VIEW_W - 6, VIEW_H - 12, { align: 'right', color: '#c8bfd8' });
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
