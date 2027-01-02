import { afterEach, describe, expect, it } from 'vitest';
import { setView, SAFE_H, SAFE_W } from '../src/config';
import { Camera } from '../src/engine/camera';
import { crispText, crispZoom, HD, snap } from '../src/gfx/hd';
import { overlap } from '../src/ui/layout';
import { fitScreen } from '../src/ui/screen';
import { addPrompt, addTap, beginTapFrame, dropTaps, hitPrompt, hitTap, tapPlan, type TapItem } from '../src/ui/taps';
import { fitTopToast } from '../src/ui/toastfit';

const show = (...items: TapItem[]): void => {
  dropTaps();
  items.forEach(addTap);
  beginTapFrame();
};
afterEach(() => {
  HD.s = 1;
  HD.grid = 1;
  setView(480, 270);
  show();
});

describe('касание достаётся тому пункту, на который показывает палец', () => {
  const row = (i: number, step: number, h = 12): TapItem => ({ x0: 30, x1: 200, y0: 50 + i * step, y1: 50 + i * step + h, ax: 40, ay: i, sel: i === 0 });
  it.each([14, 15, 16, 19, 23])('строки списка с шагом %i: каждая точка строки — её собственная', (step) => {
    const rows = [0, 1, 2, 3].map((i) => row(i, step));
    show(...rows);
    for (const r of rows) for (let y = r.y0; y <= r.y1; y++) expect(hitTap(100, y)?.ay).toBe(r.ay);
  });
  it('вкладки: левый край вкладки не открывает соседнюю', () => {
    const tabs = [0, 1, 2, 3, 4].map((i): TapItem => ({ x0: 22 + i * 88, x1: 106 + i * 88, y0: 21, y1: 44, ax: 64 + i * 88, ay: 28, sel: i === 0, noConfirm: true }));
    show(...tabs);
    for (const t of tabs) for (const x of [t.x0, t.x0 + 2, t.ax, t.x1]) expect(hitTap(x, 30)?.ax).toBe(t.ax);
    expect(tapPlan(hitTap(tabs[3]!.x0, 30)!, tabs[3]!.x0)).toEqual(['right', 'right', 'right']);
  });
  it('крестовина карты: стрелка «влево» не меняет масштаб', () => {
    const btn = (x: number, y: number, sel: boolean): TapItem => ({ x0: x - 13, x1: x + 13, y0: y - 13, y1: y + 13, ax: x, ay: y, sel, noConfirm: !sel });
    show(btn(100, 100, true), btn(100, 75, false), btn(100, 125, false), btn(75, 100, false), btn(125, 100, false));
    for (const x of [63, 70, 80, 86]) expect(tapPlan(hitTap(x, 100)!, x)).toEqual(['left']);
    expect(tapPlan(hitTap(100, 100)!, 100)).toEqual(['confirm']);
  });
  it('стрелка значения в невыбранной строке сразу двигает значение', () => {
    const value = (i: number): TapItem => ({ x0: 24, x1: 232, y0: 30 + i * 30, y1: 60 + i * 30, ax: 0, ay: i, sel: i === 0, preciseY: true, valueX: 166 });
    show(value(0), value(1), value(2));
    expect(tapPlan(hitTap(170, 100)!, 170)).toEqual(['down', 'down', 'left']);
    expect(tapPlan(hitTap(228, 100)!, 228)).toEqual(['down', 'down', 'right']);
    expect(tapPlan(hitTap(60, 100)!, 60)).toEqual(['down', 'down', 'confirm']);
  });
  it('подпись над предметом нажимается, пока она на экране', () => {
    addPrompt(200, 80, 60, 13);
    expect(hitPrompt(230, 86)).toBe(false);
    beginTapFrame();
    expect(hitPrompt(230, 86)).toBe(true);
    expect(hitPrompt(230, 110)).toBe(false);
    beginTapFrame();
    expect(hitPrompt(230, 86)).toBe(false);
  });
});

describe('чёткость: пиксель мира и буквы — целое число пикселей экрана', () => {
  it.each([
    [4, 586, 270],
    [4, 600, 270],
    [3, 586, 270],
    [3, 600, 270],
    [3, 480, 360],
  ])('холст ×%i, кадр %i×%i: комната в один экран без дробного растяжения и без пустых краёв', (s, w, h) => {
    HD.s = s;
    setView(w, h);
    const cam = new Camera();
    cam.setBounds(480, 272);
    cam.snap(240, 136);
    expect(cam.zoom * s).toBeCloseTo(Math.round(cam.zoom * s), 9);
    expect(cam.zoom).toBeGreaterThanOrEqual(Math.max(w / 480, h / 272) - 1e-9);
    expect(cam.zoom).toBeLessThanOrEqual(Math.max(w / 480, h / 272) * 1.1);
    expect(cam.minX).toBeGreaterThanOrEqual(0);
    expect(cam.viewW).toBeLessThanOrEqual(480);
    expect(cam.viewH).toBeLessThanOrEqual(272);
  });
  it('на мелком холсте вид не срезается ради ровных пикселей', () => {
    HD.s = 1;
    expect(crispZoom(1.22)).toBe(1.22);
    expect(crispZoom(1)).toBe(1);
  });
  it('сменился масштаб холста — камера пересчитывает увеличение', () => {
    setView(586, 270);
    HD.s = 3;
    const cam = new Camera();
    cam.setBounds(480, 272);
    expect(cam.zoom).toBeCloseTo(4 / 3);
    HD.s = 4;
    cam.fit();
    expect(cam.zoom).toBe(1.25);
  });
  it('экран «почти 16:9» не растягивает мир на доли процента', () => {
    expect(fitScreen(667, 375, 2, false, true)).toMatchObject({ w: 480, h: 270 });
    expect(fitScreen(832, 384, 2.8125, false, true)).toMatchObject({ w: 586, h: 270 });
  });
  it('шрифт и сетка мира', () => {
    HD.s = 4;
    expect([crispText(1), crispText(1.34), crispText(1.1), crispText(0.8), crispText(2)]).toEqual([1, 1.25, 1, 0.8, 2]);
    HD.s = 3;
    expect(crispText(1.34)).toBeCloseTo(4 / 3);
    HD.s = 4;
    HD.grid = 5;
    expect(snap(0.39)).toBeCloseTo(0.4);
    HD.grid = 1;
    expect(snap(0.39)).toBe(0.5);
  });
});

describe('подсказка на телефоне — наверху', () => {
  it.each([
    [586, 270, 0],
    [480, 270, 0],
    [640, 270, 16],
  ])('кадр %i×%i: между сердцами и картой, выше середины, мимо занятых мест', (w, h, inset) => {
    setView(w, h, inset, 0, inset, 0);
    const zones = [
      { x: 0, y: 0, w: 92, h: 58 },
      { x: SAFE_W - 120, y: 4, w: 82, h: 48 },
      { x: SAFE_W - 35, y: 1, w: 34, h: 64 },
    ];
    const blocked = (x: number, y: number, bw: number, bh: number): number | null => {
      const z = zones.find((b) => overlap(x, y, bw, bh, b.x, b.y, b.w, b.h));
      return z ? z.y + z.h : null;
    };
    for (const text of ['Удар — и стена поддастся.', 'Замах: держи Удар и отпусти — получится тяжёлый удар, он ломает щиты и треснувшие стены.']) {
      const f = fitTopToast(text, 1, 96, SAFE_W - 128, 12, 66, blocked)!;
      expect(f).not.toBeNull();
      expect(f.lines.join(' ')).toBe(text);
      expect(f.y + f.h).toBeLessThanOrEqual(SAFE_H / 2);
      expect(f.x).toBeGreaterThanOrEqual(6);
      expect(f.x + f.w).toBeLessThanOrEqual(SAFE_W - 6);
      expect(blocked(f.x, f.y, f.w, f.h)).toBeNull();
    }
  });
  it('наверху всё занято — место не выдумывается', () => {
    expect(fitTopToast('Удар', 1, 90, 350, 12, 66, () => 300)).toBeNull();
  });
});
