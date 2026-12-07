import { describe, expect, it } from 'vitest';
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
    w.go('installed');
    expect(await p).toBe('ready');
    expect(updateReady()).toBe(true);
    // чужая смена контроллера не перезапускает игру посреди забега
    c.change();
    expect(reloads).toBe(0);
    expect(applyUpdate()).toBe(true);
    expect(w.sent).toEqual(['skip']);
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
