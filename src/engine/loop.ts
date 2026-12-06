import { DT } from '../config';

/** Игровой цикл: фиксированный шаг 60 Гц + интерполяция рендера. */
export class Loop {
  private acc = 0;
  private last = 0;
  private raf = 0;
  running = false;
  /** Время последних кадров для счётчика FPS. */
  fps = 60;
  frameMs = 0;
  /** Полное время работы кадра (логика + рендер), кольцевой буфер для бенчмарка. */
  readonly work = new Float32Array(1024);
  workN = 0;
  private fpsAcc = 0;
  private fpsFrames = 0;

  constructor(
    private readonly update: () => void,
    private readonly render: (alpha: number) => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number): void => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      const w0 = performance.now();
      let dt = now - this.last;
      this.last = now;
      if (dt > 250) dt = 250;
      this.acc += dt;
      let steps = 0;
      while (this.acc >= DT && steps < 5) {
        this.update();
        this.acc -= DT;
        steps++;
      }
      if (steps === 5) this.acc = 0;
      const t0 = performance.now();
      this.render(this.acc / DT);
      const t1 = performance.now();
      this.frameMs = t1 - t0;
      this.work[this.workN++ & 1023] = t1 - w0;
      this.fpsAcc += dt;
      this.fpsFrames++;
      if (this.fpsAcc >= 500) {
        this.fps = Math.round((this.fpsFrames * 1000) / this.fpsAcc);
        this.fpsAcc = 0;
        this.fpsFrames = 0;
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
}

/** Статистика по последним n кадрам: среднее, 95-й перцентиль, максимум. */
export function workStats(l: Loop, n: number): { avg: number; p95: number; max: number; frames: number } {
  const k = Math.min(n, l.workN, 1024);
  if (k === 0) return { avg: 0, p95: 0, max: 0, frames: 0 };
  const arr: number[] = [];
  for (let i = 1; i <= k; i++) arr.push(l.work[(l.workN - i) & 1023]!);
  arr.sort((a, b) => a - b);
  const avg = arr.reduce((a, b) => a + b, 0) / k;
  return { avg, p95: arr[Math.floor(k * 0.95)]!, max: arr[k - 1]!, frames: k };
}
