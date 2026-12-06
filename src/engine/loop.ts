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
      this.frameMs = performance.now() - t0;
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
