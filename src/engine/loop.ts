import { DT } from '../config';

/**
 * Темп отрисовки. Логика всегда идёт 60 раз в секунду; на экранах 90–144 Гц кадр рисуется чаще,
 * чем меняется мир (между шагами — интерполяция). Это плавнее, но вдвое дороже, а отрисовка —
 * почти вся работа кадра. Пока машине легко, рисуем каждый кадр экрана; если работа занимает
 * заметную долю интервала или кадры начинают опаздывать — рисуем только после шага логики (60 в секунду).
 */
export class Pace {
  /** Рисовать только кадры, в которых мир сделал шаг. */
  half = false;
  /** Оценка интервала экрана, мс (тянется к коротким кадрам: опоздавшие её почти не сдвигают). */
  interval = 16.7;
  /** Доля интервала, занятая работой кадра, и доля опоздавших кадров (сглаженные). */
  load = 0;
  late = 0;
  private hot = 0;
  private cool = 0;
  /** Сколько спокойных кадров нужно, чтобы снова попробовать полную частоту; растёт с каждой неудачей. */
  private coolNeed = 240;

  /** dt — время с прошлого кадра экрана, work — работа этого кадра (если он рисовался), мс. */
  feed(dt: number, work: number, drawn: boolean): void {
    const d = Math.max(4, Math.min(50, dt));
    this.interval += (d - this.interval) * (d < this.interval ? 0.2 : 0.01);
    // обычный экран (до ~77 Гц): шаг логики есть почти в каждом кадре, пропускать нечего
    if (this.interval > 13) {
      this.half = false;
      this.hot = this.cool = 0;
      return;
    }
    this.late += ((d > this.interval * 1.45 ? 1 : 0) - this.late) * 0.03;
    if (drawn) this.load += (work / this.interval - this.load) * 0.05;
    if (!this.half) {
      this.hot = this.load > 0.5 || this.late > 0.3 ? this.hot + 1 : 0;
      if (this.hot > 60) {
        this.half = true;
        this.hot = this.cool = 0;
        this.late = 0;
      }
    } else {
      // работа кадра та же, а интервалов на неё теперь два: возвращаемся, только когда запас большой
      this.cool = this.load < 0.28 && this.late < 0.05 ? this.cool + 1 : 0;
      if (this.cool > this.coolNeed) {
        this.half = false;
        this.cool = this.hot = 0;
        this.coolNeed = Math.min(this.coolNeed * 2, 60 * 120 * 10);
      }
    }
  }
}

/** Игровой цикл: фиксированный шаг 60 Гц + интерполяция рендера. */
export class Loop {
  readonly pace = new Pace();
  private acc = 0;
  private last = 0;
  private raf = 0;
  running = false;
  /** Время последних кадров для счётчика FPS. */
  fps = 60;
  frameMs = 0;
  /** Полное время работы кадра (логика + рендер), кольцевой буфер для бенчмарка. */
  readonly work = new Float32Array(1024);
  readonly updateWork = new Float32Array(1024);
  readonly renderWork = new Float32Array(1024);
  workN = 0;
  /** Интервалы между началом нарисованных кадров (rAF), отдельно от CPU-работы. */
  readonly intervals = new Float32Array(1024);
  intervalN = 0;
  private lastDraw = 0;
  private readonly resetDrawClock = (): void => {
    this.lastDraw = 0;
  };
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
    this.lastDraw = 0;
    document.addEventListener('visibilitychange', this.resetDrawClock);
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
      const drawn = steps > 0 || !this.pace.half;
      const t0 = performance.now();
      if (drawn) this.render(this.acc / DT);
      const t1 = performance.now();
      this.pace.feed(dt, t1 - w0, drawn);
      this.fpsAcc += dt;
      if (drawn) {
        this.frameMs = t1 - t0;
        const slot = this.workN++ & 1023;
        this.work[slot] = t1 - w0;
        this.updateWork[slot] = t0 - w0;
        this.renderWork[slot] = t1 - t0;
        if (!document.hidden) {
          if (this.lastDraw > 0) this.intervals[this.intervalN++ & 1023] = now - this.lastDraw;
          this.lastDraw = now;
        } else this.lastDraw = 0;
        this.fpsFrames++;
      }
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
    document.removeEventListener('visibilitychange', this.resetDrawClock);
    this.lastDraw = 0;
  }
}

export interface FrameStats {
  avg: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
  frames: number;
}

/** Статистика кольцевого буфера; вызов по запросу, без сортировки в каждом кадре. */
export function frameStats(values: Float32Array, count: number, n: number): FrameStats {
  const k = Math.min(Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0, count, values.length);
  if (k === 0) return { avg: 0, p50: 0, p95: 0, p99: 0, max: 0, frames: 0 };
  const arr: number[] = [];
  for (let i = 1; i <= k; i++) arr.push(values[(count - i) % values.length]!);
  arr.sort((a, b) => a - b);
  const avg = arr.reduce((a, b) => a + b, 0) / k;
  return {
    avg,
    p50: arr[Math.floor(k * 0.5)]!,
    p95: arr[Math.floor(k * 0.95)]!,
    p99: arr[Math.floor(k * 0.99)]!,
    max: arr[k - 1]!,
    frames: k,
  };
}

export function workStats(l: Loop, n: number): FrameStats {
  return frameStats(l.work, l.workN, n);
}

export function intervalStats(l: Loop, n: number): FrameStats {
  return frameStats(l.intervals, l.intervalN, n);
}
