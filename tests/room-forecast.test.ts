import { describe, expect, it } from 'vitest';
import { RoomForecast, type PixelWorker } from '../src/gfx/room-forecast';
import { bakePixels, pixelBytes, type PixelJob } from '../src/gfx/room-pixels';
import { ZONES, type ZoneId } from '../src/world/zones';
import { pixelHash, sample } from './helpers/room-pixels';

/** Отпечатки сняты с запечки ДО выноса в фоновый поток: улица и помещение каждой зоны. */
const GOLDEN: Record<ZoneId, [string, string]> = {
  city: ['167e7bed', 'c40edee9'],
  varzob: ['d2dbe8d8', 'f2dfc9de'],
  ruins: ['b6ff5bdd', 'ca1b12e8'],
  caves: ['56ca4695', 'c05d3dc8'],
  lake: ['ca06a73d', 'b7aa48c2'],
  pamir: ['5867b207', '768e8407'],
  hisor: ['e8a2872b', '2d2c0015'],
  under: ['f09c089a', '5f0a749f'],
  tugai: ['252d25ba', '492469f8'],
  asht: ['a4c46899', 'aa0870ad'],
};

class FakeWorker implements PixelWorker {
  onmessage: PixelWorker['onmessage'] = null;
  onerror: PixelWorker['onerror'] = null;
  queue: { id: number; job: PixelJob }[] = [];
  closed = false;
  postMessage(m: { id: number; job: PixelJob }): void { this.queue.push(m); }
  terminate(): void { this.closed = true; }
  /** Закончить одно задание, как это сделал бы поток. */
  finish(): void {
    const m = this.queue.shift()!;
    this.onmessage?.({ data: { id: m.id, pixels: bakePixels(m.job) } });
  }
}
const setup = (budget = 1e9): { worker: FakeWorker; forecast: RoomForecast } => {
  const worker = new FakeWorker();
  return { worker, forecast: new RoomForecast(() => worker, budget) };
};
const copy = (j: PixelJob): PixelJob => ({ ...j, rock: j.rock.slice(), back: j.back?.slice() ?? null });

describe('пиксели стен', () => {
  it.each(Object.keys(ZONES) as ZoneId[])('%s: картинка та же, что до переноса расчёта', (zid) => {
    expect([pixelHash(bakePixels(sample(zid, false))), pixelHash(bakePixels(sample(zid, true)))]).toEqual(GOLDEN[zid]);
  });

  it('оценка памяти совпадает с настоящей', () => {
    for (const job of [sample('city', false), sample('caves', true), sample('ruins', false)]) {
      const p = bakePixels(job);
      expect(pixelBytes(job)).toBe(p.front.byteLength + (p.back?.byteLength ?? 0) + (p.fake?.byteLength ?? 0) + p.din.byteLength);
    }
  });
});

describe('заготовки соседних комнат', () => {
  const a = sample('ruins', false), b = sample('city', false), c = sample('lake', false);

  it('считает по одной, ближайшую первой, и отдаёт готовое один раз', () => {
    const { worker, forecast } = setup();
    forecast.want([a, b]);
    expect(worker.queue.map((m) => m.job)).toEqual([a]);
    worker.finish();
    expect(worker.queue.map((m) => m.job)).toEqual([b]);
    worker.finish();
    expect(forecast.idle).toBe(true);
    expect(pixelHash(forecast.take(copy(a)))).toBe(GOLDEN.ruins[0]);
    expect([forecast.hits, forecast.misses]).toEqual([1, 0]);
    expect(pixelHash(forecast.take(a))).toBe(GOLDEN.ruins[0]);
    expect([forecast.hits, forecast.misses]).toEqual([1, 1]);
  });

  it('сломанная стена делает заготовку негодной: расчёт идёт по новым тайлам', () => {
    const { worker, forecast } = setup();
    forecast.want([a]);
    worker.finish();
    const broken = copy(a);
    broken.rock[broken.rock.indexOf(1)] = 0;
    expect(pixelHash(forecast.take(broken))).toBe(pixelHash(bakePixels(broken)));
    expect(forecast.hits).toBe(0);
  });

  it('повторы не считает, лишнее отпускает, за бюджет не выходит', () => {
    const { worker, forecast } = setup(pixelBytes(a) + pixelBytes(b));
    forecast.want([a, copy(a), b, c]);
    worker.finish();
    worker.finish();
    expect(worker.queue).toHaveLength(0); // c не влезла
    forecast.want([c]);
    expect(worker.queue.map((m) => m.job)).toEqual([c]);
    forecast.take(a);
    expect(forecast.misses).toBe(1);
  });

  it('ближайший огромный зал готовится, даже если один больше бюджета', () => {
    const { worker, forecast } = setup(pixelBytes(a) * 0.6);
    forecast.want([a, b]);
    worker.finish();
    expect(worker.queue).toHaveLength(0); // второй уже не помещается
    forecast.take(a);
    expect(forecast.hits).toBe(1);
    const tiny = setup(pixelBytes(a) * 0.4);
    tiny.forecast.want([a]);
    expect(tiny.worker.queue).toHaveLength(0);
  });

  it('ответ для уже ненужной комнаты не хранится', () => {
    const { worker, forecast } = setup();
    forecast.want([a]);
    forecast.want([b]);
    worker.finish();
    forecast.take(a);
    expect(forecast.hits).toBe(0);
    worker.finish();
    forecast.take(b);
    expect(forecast.hits).toBe(1);
  });

  it('два потока берут разные комнаты и не заводятся зря', () => {
    const workers: FakeWorker[] = [];
    const forecast = new RoomForecast(() => { const w = new FakeWorker(); workers.push(w); return w; }, 1e9, 2);
    forecast.want([a]);
    expect(workers).toHaveLength(1);
    forecast.want([a, b, c]);
    expect(workers.map((w) => w.queue.map((m) => m.job.zid))).toEqual([['ruins'], ['city']]);
    workers[1]!.finish();
    workers[0]!.finish();
    workers[1]!.finish();
    expect(forecast.idle).toBe(true);
    for (const job of [a, b, c]) forecast.take(job);
    expect([forecast.hits, forecast.misses]).toEqual([3, 0]);
  });

  it('без фонового потока всё работает как раньше', () => {
    for (const forecast of [new RoomForecast(() => null, 1e9), new RoomForecast(() => { throw new Error('нельзя'); }, 1e9)]) {
      forecast.want([a]);
      expect(forecast.idle).toBe(true);
      expect(pixelHash(forecast.take(a))).toBe(GOLDEN.ruins[0]);
    }
  });

  it('ошибка потока выключает его, а не игру', () => {
    const { worker, forecast } = setup();
    forecast.want([a, b]);
    worker.onerror?.({});
    expect(worker.closed).toBe(true);
    forecast.want([b]);
    expect(worker.queue).toHaveLength(1);
    expect(pixelHash(forecast.take(b))).toBe(GOLDEN.city[0]);
  });
});
