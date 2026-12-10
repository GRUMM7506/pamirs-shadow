import { describe, expect, it, vi } from 'vitest';
import { GHOST_STEP, GhostTrail } from '../src/game/ghost';
import { Rng } from '../src/engine/rng';

function walk(frames: number, seed = 1): GhostTrail {
  const g = new GhostTrail();
  const r = new Rng(seed);
  let x = 100;
  let y = 200;
  let room = 'a';
  for (let t = 1; t <= frames; t++) {
    x += (r.next() - 0.5) * 8;
    y += (r.next() - 0.5) * 6;
    if (t % 700 === 0) {
      room = room === 'a' ? 'b' : 'a';
      x = 10;
    }
    if (t % 1500 === 0) y += 900; // большой скачок — опорная точка
    g.record(t, room, x, y, t % 200 < 100 ? 'run' : 'jump', t % 300 < 150 ? 1 : -1);
  }
  return g;
}

describe('призрак рекорда', () => {
  it('пишет отсчёт раз в GHOST_STEP кадров', () => {
    const g = walk(1000);
    expect(g.n).toBe(Math.floor(1000 / GHOST_STEP) + 1);
  });

  it('сериализация без потерь (дельты, смена комнат, скачки)', () => {
    const g = walk(5000, 7);
    const back = GhostTrail.parse(g.serialize())!;
    expect(back.n).toBe(g.n);
    for (let i = 0; i < g.n; i++) {
      expect(back.x[i]).toBe(g.x[i]);
      expect(back.y[i]).toBe(g.y[i]);
      expect(back.rooms[back.room[i]!]).toBe(g.rooms[g.room[i]!]);
      expect(back.code[i]).toBe(g.code[i]);
    }
  });

  it('интерполирует внутри комнаты и знает анимацию и разворот', () => {
    const g = new GhostTrail();
    g.record(GHOST_STEP, 'r', 0, 0, 'run', 1);
    g.record(GHOST_STEP * 2, 'r', 10, 20, 'run', -1);
    const s = g.at(GHOST_STEP * 1.5)!;
    expect(s.x).toBeCloseTo(5);
    expect(s.y).toBeCloseTo(10);
    expect(s.anim).toBe('run');
    expect(g.at(GHOST_STEP * 2)!.flip).toBe(true);
    expect(g.at(GHOST_STEP * 50)).toBeNull();
  });

  it('подгоняет длину, если сохранение и след разошлись', () => {
    const g = walk(1000);
    g.record(500, 'z', 1, 1, 'idle', 1); // откат назад (загрузка старого сохранения)
    expect(g.n).toBe(500 / GHOST_STEP + 1);
    g.record(800, 'z', 2, 2, 'idle', 1); // пропуск вперёд — дополняем последним отсчётом
    expect(g.n).toBe(800 / GHOST_STEP + 1);
    expect(g.at(700)!.room).toBe('z');
  });

  it('повторная запись старого длинного слота не кодирует готовые блоки', () => {
    // Тот же v1, в том числе старые записи: d содержит 4 символа на отсчёт.
    const g = walk(42_000);
    const saved = g.serialize();
    expect(JSON.parse(saved).v).toBe(1);
    expect(JSON.parse(saved).d).toHaveLength(g.n * 4);
    const loaded = GhostTrail.parse(saved)!;
    const encode = vi.spyOn(globalThis, 'btoa');
    try {
      expect(loaded.serialize()).toBe(saved);
      expect(encode).toHaveBeenCalledTimes(1);
      expect(encode.mock.calls[0]![0].length).toBe(3 * (g.n % 1024));
    } finally {
      encode.mockRestore();
    }
  });

  it('перемотка и продолжение пересобирают только изменённые блоки', () => {
    const g = GhostTrail.parse(walk(42_000).serialize())!;
    const at = 2500 * GHOST_STEP;
    const prefix = g.at(at - GHOST_STEP);
    g.record(at, 'rewound', 160, 172, 'idle', -1);
    g.record(4300 * GHOST_STEP, 'next', 69, 80, 'jump', 1);
    const restored = GhostTrail.parse(g.serialize())!;
    expect(restored.at(at - GHOST_STEP)).toEqual(prefix);
    expect(restored.at(at)).toEqual({ room: 'rewound', x: 160, y: 172, anim: 'idle', flip: true });
    expect(restored.at(3500 * GHOST_STEP)).toEqual(restored.at(at));
    expect(restored.at(4300 * GHOST_STEP)?.room).toBe('next');
  });

  it('битые данные не роняют игру', () => {
    expect(GhostTrail.parse('{oops')).toBeNull();
    expect(GhostTrail.parse(null)).toBeNull();
  });
});
