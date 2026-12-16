/**
 * Кеши запечённой графики. Бюджет относится к пикселям, которыми владеет кеш,
 * а не ко всей памяти браузера: активная сцена вправе держать вытесненный ресурс.
 * Вытеснение никогда не стирает холст и не меняет его размер.
 */
export const MiB = 1024 * 1024;

/** Потолки кешей не зависят от количества комнат/зон в мире. */
export const RENDER_CACHE_BUDGET = {
  rooms: 24 * MiB,
  cityDesktop: 56 * MiB,
  backgrounds: 24 * MiB,
  atmosphere: 8 * MiB,
  lights: 16 * MiB,
} as const;

export interface PixelSurface {
  readonly width: number;
  readonly height: number;
}

/** Оценка несжатых RGBA8-пикселей, без копий драйвера и служебных данных браузера. */
export function rgbaBytes(width: number, height: number): number {
  return Math.max(0, Math.ceil(width)) * Math.max(0, Math.ceil(height)) * 4;
}

/** Один и тот же холст, используемый несколькими слоями, считается только один раз. */
export function canvasBytes(...surfaces: (PixelSurface | null | undefined)[]): number {
  let bytes = 0;
  const seen = new Set<PixelSurface>();
  for (const surface of surfaces) {
    if (!surface || seen.has(surface)) continue;
    seen.add(surface);
    bytes += rgbaBytes(surface.width, surface.height);
  }
  return bytes;
}

export interface CacheSnapshot {
  name: string;
  budgetBytes: number;
  bytes: number;
  peakBytes: number;
  entries: number;
  maxEntries: number | null;
  hits: number;
  misses: number;
  evictions: number;
  rejected: number;
}

const tracked = new Map<string, { snapshot(): CacheSnapshot }>();

interface CacheOptions<K, V> {
  maxEntries?: number;
  /** Только для кешей уровня модуля; временный кеш не удерживается диагностикой. */
  track?: boolean;
  /** Убрать вторичный индекс. Сам ресурс трогать нельзя: он ещё может быть в сцене. */
  onRemove?: (value: V, key: K) => void;
}

interface CacheEntry<K, V> {
  key: K;
  value: V;
  bytes: number;
  older?: CacheEntry<K, V>;
  newer?: CacheEntry<K, V>;
}

/** LRU с пределом в байтах и дополнительным пределом числа записей. */
export class ByteBudgetCache<K, V> {
  private items = new Map<K, CacheEntry<K, V>>();
  private oldest?: CacheEntry<K, V>;
  private newest?: CacheEntry<K, V>;
  private bytes = 0;
  private peakBytes = 0;
  private hits = 0;
  private misses = 0;
  private evictions = 0;
  private rejected = 0;
  private maxEntries: number;

  constructor(
    readonly name: string,
    readonly budgetBytes: number,
    private options: CacheOptions<K, V> = {},
  ) {
    if (!Number.isFinite(budgetBytes) || budgetBytes < 0) throw new RangeError('Неверный бюджет кеша');
    this.maxEntries = options.maxEntries ?? Infinity;
    if (this.maxEntries < 1 || (this.maxEntries !== Infinity && !Number.isInteger(this.maxEntries)))
      throw new RangeError('Неверный предел записей');
    if (options.track) tracked.set(name, this);
  }

  /** Внешний индекс может не найти ключ: это такой же промах, без сборки строк в кадре. */
  get(key: K | undefined): V | undefined {
    const item = key === undefined ? undefined : this.items.get(key);
    if (!item) {
      this.misses++;
      return undefined;
    }
    this.hits++;
    this.touch(item);
    return item.value;
  }

  /** Проверить версию/масштаб перед get, не меняя LRU и статистику. */
  peek(key: K): V | undefined {
    return this.items.get(key)?.value;
  }

  /**
   * Снять лишние ссылки ДО тяжёлой запечки. Это не принудительный GC и не резерв
   * физической памяти; при синхронном build старые записи уже не удерживаются кешем.
   */
  prepare(estimatedBytes: number): void {
    const bytes = this.cost(estimatedBytes);
    while (this.items.size && (this.bytes + bytes > this.budgetBytes || this.items.size >= this.maxEntries))
      this.evictOldest();
  }

  /** Слишком большой ресурс возвращается вызывающему, но не удерживается кешем. */
  set(key: K, value: V, bytes: number): boolean {
    bytes = this.cost(bytes);
    this.delete(key);
    if (bytes > this.budgetBytes) {
      this.rejected++;
      return false;
    }
    this.prepare(bytes);
    const item: CacheEntry<K, V> = { key, value, bytes, older: this.newest };
    if (this.newest) this.newest.newer = item;
    else this.oldest = item;
    this.newest = item;
    this.items.set(key, item);
    this.bytes += bytes;
    this.peakBytes = Math.max(this.peakBytes, this.bytes);
    return true;
  }

  /** Обновить учёт после замены части ресурса (например, неба при повороте экрана). */
  resize(key: K, bytes: number): void {
    bytes = this.cost(bytes);
    const item = this.items.get(key);
    if (!item) return;
    if (bytes > this.budgetBytes) {
      this.rejected++;
      this.evictions++;
      this.delete(key);
      return;
    }
    this.bytes += bytes - item.bytes;
    item.bytes = bytes;
    this.touch(item);
    while (this.bytes > this.budgetBytes) this.evictOldest();
    this.peakBytes = Math.max(this.peakBytes, this.bytes);
  }

  delete(key: K): boolean {
    const item = this.items.get(key);
    if (!item) return false;
    this.items.delete(key);
    this.unlink(item);
    this.bytes -= item.bytes;
    this.options.onRemove?.(item.value, key);
    return true;
  }

  clear(): void {
    for (const key of this.items.keys()) this.delete(key);
  }

  snapshot(): CacheSnapshot {
    return {
      name: this.name,
      budgetBytes: this.budgetBytes,
      bytes: this.bytes,
      peakBytes: this.peakBytes,
      entries: this.items.size,
      maxEntries: Number.isFinite(this.maxEntries) ? this.maxEntries : null,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      rejected: this.rejected,
    };
  }

  private evictOldest(): void {
    if (!this.oldest) return;
    this.evictions++;
    this.delete(this.oldest.key);
  }

  /** Горячие попадания света не создают новые записи Map и не выделяют объекты. */
  private touch(item: CacheEntry<K, V>): void {
    if (this.newest === item) return;
    this.unlink(item);
    item.older = this.newest;
    if (this.newest) this.newest.newer = item;
    else this.oldest = item;
    this.newest = item;
  }

  private unlink(item: CacheEntry<K, V>): void {
    if (item.older) item.older.newer = item.newer;
    else this.oldest = item.newer;
    if (item.newer) item.newer.older = item.older;
    else this.newest = item.older;
    item.older = undefined;
    item.newer = undefined;
  }

  private cost(bytes: number): number {
    if (!Number.isFinite(bytes) || bytes < 0) throw new RangeError('Неверный размер ресурса');
    return Math.ceil(bytes);
  }
}

/** Только владельцы-кеши; активные вытесненные холсты здесь не считаются. */
export function renderCacheSnapshot(): {
  bytes: number;
  budgetBytes: number;
  entries: number;
  caches: CacheSnapshot[];
} {
  const caches = [...tracked.values()].map((cache) => cache.snapshot());
  return {
    bytes: caches.reduce((sum, cache) => sum + cache.bytes, 0),
    budgetBytes: caches.reduce((sum, cache) => sum + cache.budgetBytes, 0),
    entries: caches.reduce((sum, cache) => sum + cache.entries, 0),
    caches,
  };
}
