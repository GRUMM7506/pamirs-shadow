import { afterEach, describe, expect, it } from 'vitest';
import { FRAME, SAFE_H, SAFE_W, setView, UI_H, UI_W, VIEW_H, VIEW_MAX_H, VIEW_MAX_W, VIEW_W } from '../src/config';
import { fitScreen, screenFit, toView, viewBoxStyle } from '../src/ui/screen';
import { addTap, beginTapFrame, hitTap, setTapOffset } from '../src/ui/taps';

afterEach(() => {
  setView(UI_W, UI_H);
  Object.assign(screenFit, { w: UI_W, h: UI_H, fit: 1, cw: UI_W, ch: UI_H, rot: false, ww: UI_W, wh: UI_H });
});

describe('кадр под экран', () => {
  it('16:9 — ровно опорный кадр', () => {
    for (const [w, h] of [
      [960, 540],
      [1920, 1080],
      [1280, 720],
    ] as const) {
      const f = fitScreen(w, h, 1, false, true);
      expect([f.w, f.h]).toEqual([UI_W, UI_H]);
      expect(f.cw).toBeCloseTo(w);
      expect(f.ch).toBeCloseTo(h);
    }
  });

  it('вытянутый телефон: кадр шире, полос по бокам нет', () => {
    for (const [w, h, dpr] of [
      [844, 390, 3],
      [900, 405, 2.75],
      [915, 412, 2.625],
      [800, 360, 3],
    ] as const) {
      const f = fitScreen(w, h, dpr, false, true);
      expect(f.h).toBe(UI_H);
      expect(f.w).toBeGreaterThan(UI_W);
      expect(f.w % 2).toBe(0);
      // холст закрывает окно целиком и вылезает за край меньше чем на 2 логических пикселя
      expect(f.cw).toBeGreaterThanOrEqual(w - 0.01);
      expect(f.cw - w).toBeLessThan((2 * f.fit) / dpr + 0.01);
      expect(f.ch).toBeCloseTo(h);
    }
  });

  it('планшет 4:3 и ноутбук 16:10: кадр выше, полос сверху и снизу нет', () => {
    for (const [w, h] of [
      [1024, 768],
      [1280, 800],
      [1180, 820],
    ] as const) {
      const f = fitScreen(w, h, 2, false, true);
      expect(f.w).toBe(UI_W);
      expect(f.h).toBeGreaterThan(UI_H);
      expect(f.ch).toBeGreaterThanOrEqual(h - 0.01);
      expect(f.cw).toBeCloseTo(w);
    }
  });

  it('предел: шире 21:9 и выше 4:3 кадр не растёт', () => {
    expect(fitScreen(2000, 500, 1, false, true).w).toBe(VIEW_MAX_W);
    expect(fitScreen(600, 600, 1, false, true).h).toBe(VIEW_MAX_H);
  });

  it('настройка выключена — строго 16:9, как раньше', () => {
    const f = fitScreen(900, 405, 2, false, false);
    expect([f.w, f.h]).toEqual([UI_W, UI_H]);
    expect(f.cw).toBeCloseTo(720);
  });

  it('портрет на телефоне: кадр считается по повёрнутому экрану', () => {
    const f = fitScreen(390, 844, 3, true, true);
    expect(f.rot).toBe(true);
    expect(f.h).toBe(UI_H);
    expect(f.w).toBeGreaterThan(UI_W);
    // до поворота холст шире окна: после поворота на 90° он ложится во весь экран
    expect(f.ch).toBeCloseTo(390);
    expect(f.cw).toBeGreaterThanOrEqual(844 - 0.01);
  });
});

describe('setView', () => {
  it('опорный кадр стоит по центру видимого, номер раскладки растёт', () => {
    const e = FRAME.epoch;
    setView(600, 270);
    expect([VIEW_W, VIEW_H, FRAME.ox, FRAME.oy]).toEqual([600, 270, 60, 0]);
    expect(FRAME.epoch).toBe(e + 1);
    setView(600, 270);
    expect(FRAME.epoch).toBe(e + 1);
    setView(480, 360);
    expect([VIEW_W, VIEW_H, FRAME.ox, FRAME.oy]).toEqual([480, 360, 0, 45]);
  });

  it('вырезы экрана сужают кадр HUD, но не больше шестой части с каждой стороны', () => {
    setView(600, 270, 33, 0, 33, 15);
    expect([SAFE_W, SAFE_H]).toEqual([534, 255]);
    setView(600, 270, 400, 0, 0, 0);
    expect(FRAME.il).toBe(100);
    expect(SAFE_W).toBe(500);
  });
});

describe('точка окна → точка кадра', () => {
  it('обычный экран', () => {
    Object.assign(screenFit, { w: 600, h: 270, cw: 900, ch: 405, rot: false, ww: 900, wh: 405 });
    expect(toView(0, 0)).toEqual({ x: 0, y: 0 });
    expect(toView(900, 405)).toEqual({ x: 600, y: 270 });
    expect(toView(450, 202.5)).toEqual({ x: 300, y: 135 });
  });

  it('повёрнутый кадр: верх игры — у правого края экрана', () => {
    Object.assign(screenFit, { w: 600, h: 270, cw: 900, ch: 405, rot: true, ww: 405, wh: 900 });
    // левый верхний угол кадра — правый верхний угол экрана
    const a = toView(405, 0);
    expect(a.x).toBeCloseTo(0);
    expect(a.y).toBeCloseTo(0);
    // правый нижний угол кадра — левый нижний угол экрана
    const b = toView(0, 900);
    expect(b.x).toBeCloseTo(600);
    expect(b.y).toBeCloseTo(270);
    // левый нижний угол кадра (стик) — левый верхний угол экрана
    const c = toView(0, 0);
    expect(c.x).toBeCloseTo(0);
    expect(c.y).toBeCloseTo(270);
  });

  it('поле ввода ложится на своё место и в повёрнутом кадре', () => {
    Object.assign(screenFit, { w: 480, h: 270, cw: 960, ch: 540, rot: false, ww: 960, wh: 540 });
    expect(viewBoxStyle(70, 72, 340, 92)).toEqual({ left: 140, top: 144, width: 680, height: 184, rot: false });
    Object.assign(screenFit, { w: 480, h: 270, cw: 960, ch: 540, rot: true, ww: 540, wh: 960 });
    const b = viewBoxStyle(70, 72, 340, 92);
    // центр поля — там же, куда toView отображает центр прямоугольника кадра
    const c = toView(b.left + b.width / 2, b.top + b.height / 2);
    expect(c.x).toBeCloseTo(240, 0);
    expect(c.y).toBeCloseTo(118, 0);
    expect(b.rot).toBe(true);
  });
});

describe('меню в опорном кадре', () => {
  it('пункт помнит сдвиг кадра: касание пересчитывается в его координаты', () => {
    beginTapFrame();
    setTapOffset(60, 0);
    addTap({ x0: 200, x1: 280, y0: 100, y1: 110, ax: 240, ay: 100, sel: false });
    setTapOffset(0, 0);
    beginTapFrame();
    expect(hitTap(240, 105)).toBeUndefined();
    expect(hitTap(300, 105)).toBeDefined();
  });
});
