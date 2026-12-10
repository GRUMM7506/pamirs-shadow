import { describe, expect, it } from 'vitest';
import { RenderProfiler, RENDER_STAGES } from '../src/gfx/render-profile';

describe('CPU-профиль рендера', () => {
  it('разделяет этапы, включая повторный вход в один этап', () => {
    let t = 0;
    const p = new RenderProfiler(true, () => t);
    p.begin('room', 4);
    t = 2;
    p.mark('lighting');
    t = 7;
    p.mark('ui');
    t = 8;
    p.mark('lighting');
    t = 10;
    p.end();
    const s = p.snapshot();
    expect(s.stages.prepare.avg).toBe(2);
    expect(s.stages.lighting.avg).toBe(7);
    expect(s.stages.ui.avg).toBe(1);
    expect(RENDER_STAGES.reduce((sum, stage) => sum + s.stages[stage].avg, 0)).toBe(10);
  });

  it('не смешивает комнаты и масштаб, хранит не более 120 кадров', () => {
    let t = 0;
    const p = new RenderProfiler(true, () => t);
    for (let i = 0; i < 140; i++) {
      p.begin('a', 4);
      t += i < 20 ? 100 : 2;
      p.end();
    }
    expect(p.snapshot().frames).toBe(120);
    expect(p.snapshot().stages.prepare.max).toBe(2);
    p.begin('b', 4);
    t += 3;
    p.end();
    expect(p.snapshot().frames).toBe(1);
    expect(p.snapshot().stages.prepare.avg).toBe(3);
    p.begin('b', 2);
    t += 5;
    p.end();
    expect(p.snapshot().frames).toBe(1);
    expect(p.snapshot().stages.prepare.avg).toBe(5);
  });

  it('без opt-in не вызывает часы и не собирает кадры', () => {
    const p = new RenderProfiler(false, () => {
      throw new Error('timer called');
    });
    p.begin('room', 4);
    p.mark('post');
    p.end();
    expect(p.snapshot().frames).toBe(0);
    expect(p.snapshot().enabled).toBe(false);
  });
});
