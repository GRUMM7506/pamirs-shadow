/**
 * Опорный кадр меню. Мир, HUD и тач-кнопки занимают весь видимый кадр (он подстраивается под экран),
 * а меню и окна свёрстаны под 480×270 и рисуются в этом кадре по центру: enterFrame сдвигает начало
 * координат, fillFrame заливает весь экран из-под сдвига.
 */
import { FRAME, VIEW_H, VIEW_W } from '../config';
import { setTapOffset } from './taps';

let depth = 0;

export function enterFrame(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(FRAME.ox, FRAME.oy);
  if (depth++ === 0) setTapOffset(FRAME.ox, FRAME.oy);
}

export function leaveFrame(ctx: CanvasRenderingContext2D): void {
  ctx.restore();
  if (--depth === 0) setTapOffset(0, 0);
}

/** Залить весь видимый кадр (вызывается внутри опорного кадра). */
export function fillFrame(ctx: CanvasRenderingContext2D): void {
  ctx.fillRect(-FRAME.ox, -FRAME.oy, VIEW_W, VIEW_H);
}

/** Полоса во всю ширину видимого кадра на высоте y опорного. */
export function fillRow(ctx: CanvasRenderingContext2D, y: number, h: number): void {
  ctx.fillRect(-FRAME.ox, y, VIEW_W, h);
}
