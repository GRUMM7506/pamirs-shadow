import { describe, expect, it } from 'vitest';
import { ByteBudgetCache, canvasBytes, renderCacheSnapshot, rgbaBytes } from '../src/gfx/resource-cache';

describe('Бюджет графического кеша', () => {
  it('вытесняет по байтам и LRU, а не только по числу записей', () => {
    const cache = new ByteBudgetCache<string, string>('test', 100);
    cache.set('small', 'small', 10);
    cache.set('large', 'large', 80);
    expect(cache.get('small')).toBe('small');
    cache.set('new', 'new', 30);
    expect(cache.peek('large')).toBeUndefined();
    expect(cache.peek('small')).toBe('small');
    expect(cache.snapshot()).toMatchObject({ bytes: 40, entries: 2, evictions: 1, hits: 1 });
  });

  it('освобождает владение до запечки, сохраняя ресурс активной сцены', () => {
    const cache = new ByteBudgetCache<string, { width: number; height: number }>('rooms', 128);
    const active = { width: 4, height: 4 };
    cache.set('active', active, canvasBytes(active));
    cache.set('old', { width: 4, height: 4 }, 64);
    cache.prepare(100);
    // Это проверяется до создания нового холста. Никаких width=0/close при вытеснении.
    expect(cache.snapshot()).toMatchObject({ bytes: 0, entries: 0, evictions: 2 });
    expect(active).toEqual({ width: 4, height: 4 });
    const next = { width: 5, height: 5 };
    cache.set('next', next, canvasBytes(next));
    expect(cache.get('next')).toBe(next);
    expect(active.width * active.height).toBe(16);
  });

  it('не удерживает объект крупнее всего бюджета и не портит его', () => {
    const cache = new ByteBudgetCache<string, { width: number; height: number }>('test', 32);
    const large = { width: 16, height: 16 };
    expect(cache.set('large', large, canvasBytes(large))).toBe(false);
    expect(cache.get('large')).toBeUndefined();
    expect(cache.snapshot()).toMatchObject({ bytes: 0, entries: 0, rejected: 1, misses: 1 });
    expect(large).toEqual({ width: 16, height: 16 });
  });

  it('ограничивает число записей и заменяет размер ключа без двойного учёта', () => {
    const cache = new ByteBudgetCache<string, number>('test', 1000, { maxEntries: 2 });
    cache.set('a', 1, 10);
    cache.set('b', 2, 20);
    cache.set('b', 3, 50);
    expect(cache.snapshot()).toMatchObject({ bytes: 60, entries: 2 });
    cache.set('c', 4, 10);
    expect(cache.peek('a')).toBeUndefined();
    expect(cache.get('b')).toBe(3);
    expect(cache.snapshot()).toMatchObject({ bytes: 60, entries: 2, evictions: 1 });
  });

  it('пересчитывает выросший холст, вытесняя старые записи без стирания сцены', () => {
    const cache = new ByteBudgetCache<string, { width: number; height: number }>('test', 100);
    const sky = { width: 4, height: 4 };
    cache.set('old', { width: 2, height: 2 }, 16);
    cache.set('sky', sky, 64);
    sky.width = 6;
    cache.resize('sky', canvasBytes(sky));
    expect(cache.snapshot()).toMatchObject({ bytes: 96, entries: 1, evictions: 1 });
    sky.width = 8;
    cache.resize('sky', canvasBytes(sky));
    expect(cache.snapshot()).toMatchObject({ bytes: 0, entries: 0, evictions: 2, rejected: 1 });
    expect(sky).toEqual({ width: 8, height: 4 });
  });

  it('удаляет вторичные индексы при вытеснении и очистке', () => {
    const index = new Map<number, string>();
    const cache = new ByteBudgetCache<string, number>('test', 10, {
      onRemove: (value) => index.delete(value),
    });
    cache.set('a', 1, 8);
    index.set(1, 'a');
    cache.set('b', 2, 8);
    index.set(2, 'b');
    expect(index.has(1)).toBe(false);
    cache.clear();
    expect(index.size).toBe(0);
    expect(cache.snapshot()).toMatchObject({ bytes: 0, entries: 0 });
  });

  it('считает снимок только зарегистрированных владельцев и не удерживает значения в снимке', () => {
    const cache = new ByteBudgetCache<string, { image: string }>('cache-test-diagnostics', 100, {
      track: true,
    });
    cache.set('one', { image: 'pixels' }, 42);
    cache.get('one');
    cache.get('missing');
    const snapshot = renderCacheSnapshot().caches.find((entry) => entry.name === 'cache-test-diagnostics');
    expect(snapshot).toMatchObject({ bytes: 42, entries: 1, hits: 1, misses: 1 });
    cache.clear();
    expect(snapshot?.bytes).toBe(42);
    expect(JSON.stringify(snapshot)).not.toContain('pixels');
    expect(renderCacheSnapshot().caches.find((entry) => entry.name === 'cache-test-diagnostics')?.bytes).toBe(
      0,
    );
  });

  it('не учитывает общий холст дважды и отвергает неверную оценку до изменения кеша', () => {
    const canvas = { width: 1024, height: 1024 };
    expect(canvasBytes(canvas, canvas, null)).toBe(4 * 1024 * 1024);
    expect(rgbaBytes(2.5, 3.1)).toBe(48);
    const cache = new ByteBudgetCache<string, string>('test', 10);
    cache.set('a', 'kept', 8);
    expect(() => cache.set('a', 'bad', NaN)).toThrow(RangeError);
    expect(() => cache.prepare(-1)).toThrow(RangeError);
    expect(cache.peek('a')).toBe('kept');
  });
});
