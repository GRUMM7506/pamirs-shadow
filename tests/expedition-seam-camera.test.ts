import { expect, test } from 'vitest';
import { Camera } from '../src/engine/camera';

test('a seam cannot reveal the opposite edge or alter the default small-room centre', () => {
  const c = new Camera();
  c.boundsW = 400;
  c.viewW = 480;
  c.boundsH = 400;
  c.viewH = 272;
  expect(c.rx(1)).toBe(-40);
  expect(c.extendsView).toBe(false);
  c.setSeamMargin(-64, 0);
  expect(c.rx(1)).toBe(-40);
  expect(c.extendsView).toBe(false);

  c.boundsW = c.viewW;
  c.setSeamMargin(-64, 0);
  c.x = -80;
  expect(c.rx(1)).toBe(-64);
  c.x = 80;
  expect(c.rx(1)).toBe(0);
  c.setSeamMargin(40, 0);
  expect(c.rx(1)).toBe(40);
  c.x = -80;
  expect(c.rx(1)).toBe(0);

  c.px = -40;
  c.setSeamMargin(0, 0);
  expect(c.extendsView).toBe(false);
  expect(c.rx(0.5)).toBe(0);
});
