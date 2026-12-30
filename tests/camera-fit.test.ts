import { afterEach, expect, test } from 'vitest';
import { setView, VIEW_H, VIEW_W } from '../src/config';
import { Camera } from '../src/engine/camera';
import { Rng } from '../src/engine/rng';

afterEach(() => setView(480, 270));

test.each([
  [640, 270, 480, 272, 4 / 3],
  [480, 360, 960, 272, 360 / 272],
  [480, 270, 480, 272, 1],
  [640, 270, 960, 272, 1],
  [480, 360, 480, 544, 1],
])('frame %i × %i covers only real room pixels in %i × %i', (w, h, rw, rh, zoom) => {
  setView(w, h);
  const cam = new Camera();
  cam.setBounds(rw, rh);
  cam.snap(0, 0);
  expect(cam.zoom).toBeCloseTo(zoom);
  expect(cam.viewW * zoom).toBeCloseTo(VIEW_W);
  expect(cam.viewH * zoom).toBeCloseTo(VIEW_H);
  const rng = new Rng(51);
  for (const [x, y] of [
    [0, 0],
    [rw, rh],
    [0, rh],
    [rw, 0],
  ]) {
    cam.snap(x, y);
    cam.shake(16, 18);
    for (let n = 0; n < 20; n++) {
      cam.update(x, y, -1, 3, rng);
      for (const a of [0, 0.5, 1]) {
        expect(cam.rx(a)).toBeGreaterThanOrEqual(0);
        expect(cam.ry(a)).toBeGreaterThanOrEqual(0);
        expect(cam.rx(a) + cam.viewW).toBeLessThanOrEqual(rw);
        expect(cam.ry(a) + cam.viewH).toBeLessThanOrEqual(rh);
      }
    }
  }
});

test('resize while paused preserves centre and resets interpolation', () => {
  const c = new Camera();
  c.setBounds(960, 272);
  c.snap(714, 136);
  for (const [w, h] of [
    [480, 360],
    [480, 270],
    [530, 270],
    [480, 339],
  ]) {
    const previous = c.x + c.viewW / 2;
    setView(w, h);
    c.fit();
    expect(c.rx(0)).toBe(c.rx(1));
    expect(c.ry(0)).toBe(c.ry(1));
    expect(c.x + c.viewW / 2).toBeCloseTo(Math.min(previous, 960 - c.viewW / 2));
    c.snap(714, 136);
  }
});
