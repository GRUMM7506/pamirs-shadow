import { describe, expect, it, vi } from 'vitest';
import { applyUpdate, checkUpdate, initUpdate, updateReady, updateSupported, type SwContainer, type SwRegistration, type SwWorker } from '../src/ui/update';

class FakeWorker implements SwWorker {
  sent: unknown[] = [];
  private fs: (() => void)[] = [];
  constructor(public state: string) {}
  postMessage(m: unknown): void {
    this.sent.push(m);
  }
  addEventListener(_t: 'statechange', f: () => void): void {
    this.fs.push(f);
  }
  removeEventListener(_t: 'statechange', f: () => void): void {
    this.fs = this.fs.filter((v) => v !== f);
  }
  go(s: string): void {
    this.state = s;
    for (const f of this.fs) f();
  }
}

class FakeReg implements SwRegistration {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  next: FakeWorker | null = null;
  fail = false;
  private found: (() => void)[] = [];
  addEventListener(_t: 'updatefound', f: () => void): void {
    this.found.push(f);
  }
  update(): Promise<unknown> {
    if (this.fail) return Promise.reject(new Error('offline'));
    if (this.next) {
      this.installing = this.next;
      this.next = null;
      for (const f of this.found) f();
    }
    return Promise.resolve();
  }
}

class FakeContainer implements SwContainer {
  controller: unknown = {};
  private fs: (() => void)[] = [];
  addEventListener(_t: 'controllerchange', f: () => void): void {
    this.fs.push(f);
  }
  change(): void {
    for (const f of this.fs) f();
  }
}

describe('обновление PWA', () => {
  it('новая версия скачивается, ждёт и включается кнопкой с перезапуском', async () => {
    const reg = new FakeReg();
    const c = new FakeContainer();
    let reloads = 0;
    initUpdate(reg, c, () => reloads++);
    expect(updateSupported()).toBe(true);
    expect(updateReady()).toBe(false);
    const w = new FakeWorker('installing');
    reg.next = w;
    const p = checkUpdate(1000);
    reg.waiting = w;
    w.go('installed');
    expect(await p).toBe('ready');
    expect(updateReady()).toBe(true);
    expect(reloads).toBe(0);
    expect(applyUpdate()).toBe(true);
    expect(w.sent).toEqual(['skip']);
    c.controller = {};
    c.change();
    c.change();
    expect(reloads).toBe(1);
  });

  it('нет новой версии — «последняя»; нет сети — «offline»', async () => {
    const reg = new FakeReg();
    initUpdate(reg, new FakeContainer(), () => undefined);
    expect(await checkUpdate(100)).toBe('none');
    expect(applyUpdate()).toBe(false);
    reg.fail = true;
    expect(await checkUpdate(100)).toBe('offline');
  });

  it('не сообщает о последней версии, если скачивание сорвалось', async () => {
    const reg = new FakeReg();
    initUpdate(reg, new FakeContainer());
    const w = new FakeWorker('installing');
    reg.next = w;
    const p = checkUpdate(1000);
    expect(checkUpdate(1000)).toBe(p);
    w.go('redundant');
    expect(await p).toBe('retry');
  });

  it('ограничивает зависший поиск и не перезагружает старую сборку при зависшей установке', async () => {
    vi.useFakeTimers();
    try {
      const reg = new FakeReg();
      reg.update = () => new Promise(() => {});
      const reload = vi.fn();
      const retry = vi.fn();
      initUpdate(reg, new FakeContainer(), reload);
      const p = checkUpdate(50);
      await vi.advanceTimersByTimeAsync(50);
      expect(await p).toBe('retry');
      reg.waiting = new FakeWorker('installed');
      expect(applyUpdate(retry)).toBe(true);
      expect(applyUpdate(retry)).toBe(true);
      expect(reg.waiting.sent).toEqual(['skip']);
      await vi.advanceTimersByTimeAsync(15000);
      expect(reload).not.toHaveBeenCalled();
      expect(retry).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('показывает активированное в другой вкладке обновление без самовольного рестарта', () => {
    const reg = new FakeReg();
    const c = new FakeContainer();
    const reload = vi.fn();
    initUpdate(reg, c, reload);
    c.controller = {};
    c.change();
    expect(updateReady()).toBe(true);
    expect(reload).not.toHaveBeenCalled();
    expect(applyUpdate()).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('первая установка (контроллера ещё нет) — не обновление', async () => {
    const reg = new FakeReg();
    const c = new FakeContainer();
    c.controller = null;
    initUpdate(reg, c, () => undefined);
    const w = new FakeWorker('installing');
    reg.next = w;
    const p = checkUpdate(1000);
    w.go('installed');
    expect(await p).toBe('none');
    expect(updateReady()).toBe(false);
  });

  it('версия, скачанная до запуска игры, сразу видна', () => {
    const reg = new FakeReg();
    reg.waiting = new FakeWorker('installed');
    initUpdate(reg, new FakeContainer(), () => undefined);
    expect(updateReady()).toBe(true);
  });
});
