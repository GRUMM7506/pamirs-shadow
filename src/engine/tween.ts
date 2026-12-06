/** Простые таймеры/твины на тиках. */
export interface Tween {
  t: number;
  dur: number;
  fn: (k: number) => void;
  done?: () => void;
}

export class Tweens {
  list: Tween[] = [];
  add(dur: number, fn: (k: number) => void, done?: () => void): void {
    this.list.push({ t: 0, dur, fn, done });
  }
  wait(dur: number, done: () => void): void {
    this.add(dur, () => {}, done);
  }
  update(): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const tw = this.list[i]!;
      tw.t++;
      tw.fn(Math.min(1, tw.t / tw.dur));
      if (tw.t >= tw.dur) {
        this.list.splice(i, 1);
        tw.done?.();
      }
    }
  }
  clear(): void {
    this.list.length = 0;
  }
}
