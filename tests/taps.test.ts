import { describe, expect, it } from 'vitest';
import { addTap, beginTapFrame, hitTap, tapPlan, type TapItem } from '../src/ui/taps';

const item = (ax: number, ay: number, sel: boolean, extra: Partial<TapItem> = {}): TapItem => ({ x0: ax - 20, x1: ax + 20, y0: ay, y1: ay + 10, ax, ay, sel, ...extra });

describe('касания по меню', () => {
  it('вертикальный список: вниз до пункта и выбрать', () => {
    beginTapFrame();
    [0, 1, 2, 3].forEach((i) => addTap(item(100, 50 + i * 15, i === 1)));
    beginTapFrame();
    expect(tapPlan(hitTap(100, 98)!, 100)).toEqual(['down', 'down', 'confirm']);
    expect(tapPlan(hitTap(100, 52)!, 100)).toEqual(['up', 'confirm']);
    expect(tapPlan(hitTap(100, 67)!, 100)).toEqual(['confirm']);
  });
  it('строка «Да / Нет»: влево-вправо', () => {
    beginTapFrame();
    addTap(item(200, 120, false));
    addTap(item(260, 120, true));
    beginTapFrame();
    expect(tapPlan(hitTap(200, 122)!, 200)).toEqual(['left', 'confirm']);
  });
  it('лавка: первое касание выделяет, второе покупает; вкладки не подтверждают', () => {
    beginTapFrame();
    addTap(item(100, 50, true, { twoStep: true }));
    addTap(item(100, 65, false, { twoStep: true }));
    addTap(item(300, 20, true, { noConfirm: true }));
    addTap(item(400, 20, false, { noConfirm: true }));
    beginTapFrame();
    expect(tapPlan(hitTap(100, 67)!, 100)).toEqual(['down']);
    expect(tapPlan(hitTap(100, 52)!, 100)).toEqual(['confirm']);
    expect(tapPlan(hitTap(400, 22)!, 400)).toEqual(['right']);
  });
  it('ползунок: касание по значению двигает его', () => {
    beginTapFrame();
    addTap(item(100, 50, true, { x1: 380, valueX: 300 }));
    beginTapFrame();
    expect(tapPlan(hitTap(310, 52)!, 310)).toEqual(['left']);
    expect(tapPlan(hitTap(370, 52)!, 370)).toEqual(['right']);
    expect(hitTap(5, 5)).toBeUndefined();
  });
});
