import { describe, expect, it } from 'vitest';
import { fannBackAlpha, fannForegroundTop } from '../src/gfx/fann-visual';

describe('Fann mine visual continuity', () => {
  it('covers a one-tile opening surrounded by marked back wall', () => {
    for (let d = 0; d <= 8; d++) expect(fannBackAlpha(d, 100, 20, 0.5)).toBe(255);
  });

  it('fades larger openings gradually and leaves the distant grotto visible', () => {
    for (const noise of [0, 0.5, 1]) {
      let prev = 255;
      for (let d = 0; d <= 60; d++) {
        const alpha = fannBackAlpha(d, 100, 20, noise);
        expect(alpha).toBeLessThanOrEqual(prev);
        expect(prev - alpha).toBeLessThan(24);
        prev = alpha;
      }
      expect(prev).toBe(0);
    }
    expect(fannBackAlpha(20, 100, 20, 0.5)).toBeGreaterThan(0);
    expect(fannBackAlpha(20, 100, 20, 0.5)).toBeLessThan(255);
  });

  it('preserves the natural rock fringe independently of the mask', () => {
    expect(fannBackAlpha(100, 4, 30, 0.5)).toBe(255);
    expect(fannBackAlpha(100, 60, 30, 0.5)).toBe(0);
  });

  it.each([270, 360, 480])('keeps the bottom edge below a %i px viewport', (height) => {
    for (const top of [-120, 0, 100, 250]) {
      const y = fannForegroundTop(top, 100, height);
      expect(y).toBeGreaterThanOrEqual(top + 16);
      expect(y + 100).toBeGreaterThanOrEqual(height + 12);
    }
  });
});
