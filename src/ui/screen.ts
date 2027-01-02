/**
 * Как кадр игры лежит в окне браузера: размер, сдвиг и поворот холста.
 * Считает main.ts при каждой смене окна; тач и поле ввода пересчитывают по нему координаты.
 */
import { UI_H, UI_W, VIEW_MAX_H, VIEW_MAX_W } from '../config';

export interface ScreenFit {
  /** Логический кадр. */
  w: number;
  h: number;
  /** Настоящих пикселей экрана на логический. */
  fit: number;
  /** Холст в CSS-пикселях (до поворота). */
  cw: number;
  ch: number;
  /** Игра повёрнута на 90° по часовой: телефон держат вертикально, а поворот экрана не сработал. */
  rot: boolean;
}

/**
 * Подобрать кадр под окно ww×wh (CSS-пиксели). Масштаб тот же, что у вписанных 480×270, а кадр
 * дорастает до краёв окна: шире на вытянутых экранах, выше на «квадратных». Больше предела
 * (21:9 и 4:3) кадр не растёт — там остаются поля.
 */
export function fitScreen(ww: number, wh: number, dpr: number, rot: boolean, adaptive: boolean): ScreenFit {
  const sw = Math.max(1, rot ? wh : ww);
  const sh = Math.max(1, rot ? ww : wh);
  const fit = Math.min((sw * dpr) / UI_W, (sh * dpr) / UI_H);
  let w = UI_W;
  let h = UI_H;
  if (adaptive) {
    // чётная добавка — опорный кадр остаётся ровно по центру; округление вверх — без щелей по краям
    w = Math.min(VIEW_MAX_W, UI_W + 2 * Math.ceil(((sw * dpr) / fit - UI_W) / 2 - 0.01));
    h = Math.min(VIEW_MAX_H, UI_H + 2 * Math.ceil(((sh * dpr) / fit - UI_H) / 2 - 0.01));
    // «почти 16:9» (667×375): ради полоски в пиксель-другой мир пришлось бы растянуть в 1,004 раза и смазать
    if (w - UI_W <= 4) w = UI_W;
    if (h - UI_H <= 4) h = UI_H;
  }
  return { w, h, fit, cw: (w * fit) / dpr, ch: (h * fit) / dpr, rot };
}

/** Текущая раскладка (её выставляет main.ts). */
export const screenFit: ScreenFit & { ww: number; wh: number } = { w: UI_W, h: UI_H, fit: 1, cw: UI_W, ch: UI_H, rot: false, ww: UI_W, wh: UI_H };

/** Точка окна → точка логического кадра. */
export function toView(clientX: number, clientY: number, out: { x: number; y: number } = { x: 0, y: 0 }): { x: number; y: number } {
  const s = screenFit;
  const dx = clientX - s.ww / 2;
  const dy = clientY - s.wh / 2;
  // поворот на 90° по часовой: правая сторона кадра смотрит вниз экрана
  const u = s.rot ? dy : dx;
  const v = s.rot ? -dx : dy;
  out.x = (u / s.cw + 0.5) * s.w;
  out.y = (v / s.ch + 0.5) * s.h;
  return out;
}

/** Прямоугольник кадра → стиль для элемента страницы поверх холста (поле ввода). */
export function viewBoxStyle(x: number, y: number, w: number, h: number): { left: number; top: number; width: number; height: number; rot: boolean } {
  const s = screenFit;
  const k = s.cw / s.w;
  const u = (x + w / 2 - s.w / 2) * k;
  const v = (y + h / 2 - s.h / 2) * k;
  const cx = s.ww / 2 + (s.rot ? -v : u);
  const cy = s.wh / 2 + (s.rot ? u : v);
  return { left: Math.round(cx - (w * k) / 2), top: Math.round(cy - (h * k) / 2), width: Math.round(w * k), height: Math.round(h * k), rot: s.rot };
}
