import { describe, expect, it } from 'vitest';
import { drawLeo, gallopPose, LEO, mixPose, walkPose, type LeoLook, type LeoPose } from '../src/gfx/leopardart';

/** Холст-заглушка: запоминает закрашенные пиксели и их цвет. */
function canvas(): { ctx: CanvasRenderingContext2D; px: Map<string, string>; calls: () => number } {
  const px = new Map<string, string>();
  let n = 0;
  const ctx = {
    fillStyle: '#000000',
    globalAlpha: 1,
    fillRect(x: number, y: number, w: number, h: number): void {
      n++;
      expect(Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(w) && Number.isInteger(h), `целые пиксели: ${x},${y},${w},${h}`).toBe(true);
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) px.set(`${x + i},${y + j}`, this.fillStyle);
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, px, calls: () => n };
}
const LOOK: LeoLook = { white: false, ghost: false, phase: 1, t: 7, hot: false };
function draw(P: LeoPose, f = 1, look: Partial<LeoLook> = {}): { px: Map<string, string>; box: [number, number, number, number]; calls: number; an: ReturnType<typeof drawLeo> } {
  const c = canvas();
  const an = drawLeo(c.ctx, 100, 100, f, P, { ...LOOK, ...look });
  let x0 = 1e9;
  let x1 = -1e9;
  let y0 = 1e9;
  let y1 = -1e9;
  for (const k of c.px.keys()) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { px: c.px, box: [x0, y0, x1, y1], calls: c.calls(), an };
}
const GROUND = ['idle', 'crouch', 'roar', 'inhale', 'land', 'tired', 'scrape', 'sniff'] as const;

describe('дух барса: рисунок по скелету', () => {
  it('каждая поза — 21 число, и рисуется целыми пикселями в разумной рамке', () => {
    for (const [name, P] of Object.entries(LEO)) {
      expect(P.length, name).toBe(21);
      for (const v of P) expect(Number.isFinite(v), name).toBe(true);
      const { box, calls, an } = draw(P);
      expect(box[2] - box[0], `${name}: ширина`).toBeLessThan(96);
      expect(box[3] - box[1], `${name}: высота`).toBeLessThan(64);
      // рисуется каждый кадр, плюс следы духа: строками одного цвета, а не кругами внахлёст
      expect(calls, `${name}: прямоугольников`).toBeLessThan(520);
      for (const pt of [an.eye, an.mouth, an.tailTip, an.paw, ...an.back, ...an.spots]) for (const v of pt) expect(Number.isFinite(v), name).toBe(true);
      expect(an.back.length).toBeGreaterThan(4);
    }
  });
  it('на земле лапы стоят на снегу: не висят и не проваливаются', () => {
    for (const name of GROUND) {
      const { box } = draw(LEO[name]);
      expect(box[3], name).toBeGreaterThanOrEqual(99);
      expect(box[3], name).toBeLessThanOrEqual(101);
    }
  });
  it('в прыжке отрывается от земли, в рёве — выше, чем крадётся', () => {
    expect(draw(LEO.apex).box[3]).toBeLessThan(98);
    expect(draw(LEO.roar).box[1]).toBeLessThan(draw(LEO.idle).box[1] - 3);
    expect(draw(LEO.crouch).an.eye[1]).toBeGreaterThan(draw(LEO.idle).an.eye[1] + 3);
    // в галопе растянут заметно длиннее, чем собран
    const wide = draw(LEO.extend).an;
    const tight = draw(LEO.gather).an;
    expect(wide.paw[0] - 100).toBeGreaterThan(tight.paw[0] - 100 + 10);
  });
  it('позы атак не похожи друг на друга: силуэты заметно расходятся', () => {
    const names = Object.keys(LEO) as (keyof typeof LEO)[];
    const sil = names.map((n) => new Set(draw(LEO[n]).px.keys()));
    for (let i = 0; i < names.length; i++)
      for (let j = i + 1; j < names.length; j++) {
        let diff = 0;
        for (const k of sil[i]!) if (!sil[j]!.has(k)) diff++;
        for (const k of sil[j]!) if (!sil[i]!.has(k)) diff++;
        expect(diff, `${names[i]} и ${names[j]}`).toBeGreaterThan(60);
      }
  });
  it('влево — зеркало того, что вправо', () => {
    for (const name of ['idle', 'extend', 'roar'] as const) {
      const r = draw(LEO[name], 1).box;
      const l = draw(LEO[name], -1).box;
      expect(l[1], name).toBe(r[1]);
      expect(l[3], name).toBe(r[3]);
      expect(Math.abs(100 - l[0] - (r[2] - 100)), name).toBeLessThanOrEqual(1);
    }
    expect(draw(LEO.idle, 1).an.eye[0]).toBeGreaterThan(100);
    expect(draw(LEO.idle, -1).an.eye[0]).toBeLessThan(100);
  });
  it('позы перетекают: смесь лежит между крайними, шаг и галоп — живые', () => {
    expect(mixPose(LEO.idle, LEO.roar, 0)).toEqual(LEO.idle);
    expect(mixPose(LEO.idle, LEO.roar, 1)).toEqual(LEO.roar);
    const half = mixPose(LEO.idle, LEO.roar, 0.5);
    half.forEach((v, i) => expect(v).toBeCloseTo((LEO.idle[i]! + LEO.roar[i]!) / 2, 6));
    let lifted = 0;
    for (let t = 0; t < 120; t++) {
      const P = walkPose(t, 1);
      const up = [11, 13, 15, 17].filter((i) => P[i]! < -0.5).length;
      // в шаге на снегу всегда хотя бы две лапы
      expect(up, `кадр ${t}`).toBeLessThanOrEqual(2);
      lifted += up;
      expect(P).not.toEqual(LEO.idle);
    }
    expect(lifted).toBeGreaterThan(60);
    // вперёд и пятясь лапы идут в разные стороны
    expect(walkPose(9, 1)).not.toEqual(walkPose(9, -1));
    const span = (P: LeoPose): number => P[16]! - P[10]!;
    let lo = 1e9;
    let hi = -1e9;
    for (let t = 0; t < 30; t++) {
      const s = span(gallopPose(t));
      lo = Math.min(lo, s);
      hi = Math.max(hi, s);
    }
    expect(hi - lo).toBeGreaterThan(25);
  });
  it('вспышка оставляет контур, след духа — без контура и пятен', () => {
    const INK = '#0b101c';
    const flash = [...draw(LEO.crouch, 1, { white: true }).px.values()];
    expect(flash.filter((c) => c === '#ffffff').length).toBeGreaterThan(300);
    expect(flash.filter((c) => c === INK).length).toBeGreaterThan(80);
    const ghost = new Set(draw(LEO.extend, 1, { ghost: true }).px.values());
    expect(ghost.has(INK)).toBe(false);
    expect(ghost.size).toBeLessThanOrEqual(5);
    // со второй фазы на хребте лёд, в третьей его больше
    const ice = (ph: number): number => [...draw(LEO.idle, 1, { phase: ph }).px.values()].filter((c) => c === '#9ae8ff').length;
    expect(ice(2)).toBeGreaterThan(ice(1));
    expect(ice(3)).toBeGreaterThan(ice(2));
  });
});
