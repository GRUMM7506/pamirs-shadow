/**
 * Стены соседних комнат считаются заранее в фоновом потоке. Раньше их расчёт целиком приходился
 * на кадр перехода: игра замирала в среднем на 140 мс, в больших залах — больше чем на полсекунды.
 *
 * Заготовка — только пиксели (room-pixels.ts). Она подходит, лишь если совпали все исходные данные:
 * сломанная стена или открытый проход меняют тайлы, и тогда расчёт идёт на месте, как прежде.
 */
import { bakePixels, pixelBytes, type PixelJob, type RoomPixels } from './room-pixels';

const MiB = 1024 * 1024;
interface Ready { job: PixelJob; pixels: RoomPixels }

const same = (a: Uint8Array | null, b: Uint8Array | null): boolean => {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};
const sameJob = (a: PixelJob, b: PixelJob): boolean =>
  a.w === b.w && a.h === b.h && a.zid === b.zid && a.seed === b.seed && a.soften === b.soften && same(a.rock, b.rock) && same(a.back, b.back);

/** Минимум от Worker, который нужен прогнозу: в тестах его заменяет простая очередь. */
export interface PixelWorker {
  postMessage(message: { id: number; job: PixelJob }): void;
  onmessage: ((e: { data: { id: number; pixels: RoomPixels } }) => void) | null;
  onerror: ((e: unknown) => void) | null;
  terminate(): void;
}

interface Lane { worker: PixelWorker; id: number; job: PixelJob | null }

export class RoomForecast {
  private lanes: Lane[] = [];
  private broken = false;
  private wanted: PixelJob[] = [];
  private ready: Ready[] = [];
  private serial = 0;
  hits = 0;
  misses = 0;

  constructor(private readonly create: () => PixelWorker | null, readonly budget: number, private readonly threads = 1) {}

  /** Что может понадобиться: ближайшее — первым. Лишнее отпускается. */
  want(jobs: readonly PixelJob[]): void {
    if (this.broken) return;
    let used = 0;
    this.wanted = [];
    for (const job of jobs) {
      if (this.wanted.some((w) => sameJob(w, job))) continue;
      const bytes = pixelBytes(job);
      // Огромный зал важнее всего приготовить заранее: ближайшему можно выйти за бюджет вдвое,
      // его холсты при входе займут столько же, а заготовка тут же освободится.
      if (used + bytes > this.budget && (used > this.budget / 4 || bytes > this.budget * 2)) continue;
      used += bytes;
      this.wanted.push(job);
    }
    this.ready = this.ready.filter((r) => this.wanted.some((job) => sameJob(job, r.job)));
    this.next();
  }

  /** Пиксели комнаты: готовые или посчитанные тут же. Заготовка отдаётся один раз — дальше живут холсты. */
  take(job: PixelJob): RoomPixels {
    const i = this.ready.findIndex((r) => sameJob(job, r.job));
    if (i >= 0) {
      this.hits++;
      const [hit] = this.ready.splice(i, 1);
      this.wanted = this.wanted.filter((w) => !sameJob(w, job));
      return hit!.pixels;
    }
    this.misses++;
    return bakePixels(job);
  }

  /** Все желаемые заготовки готовы (для измерений и тестов). */
  get idle(): boolean {
    return this.broken || (this.lanes.every((l) => !l.job) && !this.pending());
  }

  private pending(): PixelJob | undefined {
    return this.wanted.find((job) => !this.ready.some((r) => sameJob(job, r.job)) && !this.lanes.some((l) => l.job && sameJob(job, l.job)));
  }

  private next(): void {
    for (let job = this.pending(); job && !this.broken; job = this.pending()) {
      const lane = this.lanes.find((l) => !l.job) ?? this.open();
      if (!lane) return;
      lane.job = job;
      lane.id = ++this.serial;
      lane.worker.postMessage({ id: lane.id, job });
    }
  }

  /** Потоки заводятся по мере надобности: второй — только если первый занят. */
  private open(): Lane | undefined {
    if (this.lanes.length >= this.threads) return undefined;
    const worker = this.start();
    if (!worker) {
      this.fail();
      return undefined;
    }
    const lane: Lane = { worker, id: 0, job: null };
    worker.onerror = () => this.fail();
    worker.onmessage = ({ data }) => {
      const job = lane.job;
      if (!job || data.id !== lane.id) return;
      lane.job = null;
      // Пока считали, комната могла смениться: ненужное не храним.
      if (this.wanted.some((w) => sameJob(w, job))) this.ready.push({ job, pixels: data.pixels });
      this.next();
    };
    this.lanes.push(lane);
    return lane;
  }

  /** Старый браузер или запрет страницы — null вместо ошибки. */
  private start(): PixelWorker | null {
    try {
      return this.create();
    } catch {
      return null;
    }
  }

  /** Нет фонового потока — не беда: стены считаются при входе, как раньше. */
  private fail(): void {
    this.broken = true;
    for (const l of this.lanes) l.worker.terminate();
    this.lanes = [];
    this.wanted = [];
    this.ready = [];
  }
}

const memory = typeof navigator === 'undefined' ? 0 : ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4);
export const roomForecast = new RoomForecast(
  () => typeof Worker === 'undefined' ? null
    : new Worker(new URL('./room-pixels.worker.ts', import.meta.url), { type: 'module' }) as unknown as PixelWorker,
  (memory >= 8 ? 48 : 20) * MiB,
  // На слабой машине второй поток отнял бы время у самой игры.
  typeof navigator !== 'undefined' && navigator.hardwareConcurrency >= 6 ? 2 : 1,
);
export const roomPixels = (job: PixelJob): RoomPixels => roomForecast.take(job);
