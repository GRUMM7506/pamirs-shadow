import { describe, expect, it } from 'vitest';
import { QualityPolicy, restoreAdaptiveQuality, type QualityContext, type QualityDecision, type QualityWindow } from '../src/gfx/quality-policy';

const GOOD: QualityWindow = { workAvgMs: 2, intervalAvgMs: 16.7, workFrames: 30, intervalFrames: 30 };
const BAD: QualityWindow = { workAvgMs: 63, intervalAvgMs: 87, workFrames: 6, intervalFrames: 6 };
const baseContext = (): QualityContext => ({ setting: 0, forced: false, webdriver: false, hidden: false, scale: 4, cap: 4, lite: false, baseCap: 4, maxScale: 4 });

class Run {
  policy = new QualityPolicy();
  context: QualityContext;
  now = 0;
  events: QualityDecision[] = [];
  constructor(context: Partial<QualityContext> = {}) {
    this.context = { ...baseContext(), ...context };
    this.policy.sample(this.context, GOOD, 0);
  }
  step(window: QualityWindow, elapsed = 500): void {
    this.now += elapsed;
    const decision = this.policy.sample(this.context, window, this.now);
    if (!decision) return;
    this.events.push(decision);
    this.context.cap = decision.to.cap;
    this.context.lite = decision.to.lite;
    this.context.scale = Math.min(this.context.maxScale, decision.to.cap);
  }
  for(ms: number, window = GOOD): void {
    for (let elapsed = 0; elapsed < ms; elapsed += 500) this.step(window);
  }
}

describe('Политика качества: пользовательский режим важнее показателей скорости', () => {
  it.each([
    [{ setting: 3 }, 'manual', 'manual-setting'],
    [{ setting: 2 }, 'manual', 'manual-setting'],
    [{ forced: true }, 'forced', 'forced-url'],
    [{ webdriver: true }, 'auto', 'webdriver'],
    [{ hidden: true }, 'auto', 'hidden'],
  ] as const)('не меняет HD при %j и объясняет причину', (context, mode, reason) => {
    const run = new Run(context);
    run.for(60_000, BAD);
    expect(run.events).toEqual([]);
    expect(run.context.cap).toBe(4);
    expect(run.policy.snapshot()).toMatchObject({ mode, blockedReason: reason, state: 'blocked' });
  });

  it('forced=false не выдаёт ручное «Высокое» за авто', () => {
    const run = new Run({ setting: 3, forced: false, webdriver: true });
    run.for(5000, BAD);
    expect(run.policy.snapshot()).toMatchObject({ setting: 3, mode: 'manual', blockedReason: 'manual-setting', adaptiveCap: null, cap: 4, webdriver: true });
  });

  it('старый сохранённый cap не обходит предел телефона', () => {
    expect(restoreAdaptiveQuality('4', 3)).toEqual({ cap: 3, lite: false });
    expect(restoreAdaptiveQuality('2', 3)).toEqual({ cap: 2, lite: false });
    expect(restoreAdaptiveQuality('0', 3)).toEqual({ cap: 1, lite: true });
    for (const saved of [null, '', ' ', '2.5', '-1', '5', 'NaN']) expect(restoreAdaptiveQuality(saved, 3)).toEqual({ cap: 3, lite: false });
  });
});

describe('Авто: выдержка, восстановление и отсутствие частых переключений', () => {
  it('выдерживает старт и одиночные пики, затем понижает ровно одну ступень при устойчивой нагрузке', () => {
    const run = new Run();
    run.for(2000);
    for (let i = 0; i < 12; i++) { run.step(BAD); run.step(GOOD); }
    expect(run.events).toEqual([]);
    run.for(1000, BAD);
    expect(run.events).toEqual([]);
    run.step(BAD);
    expect(run.events).toHaveLength(1);
    expect(run.events[0]).toMatchObject({ direction: 'down', reason: 'severe-late-frames', from: { scale: 4 }, to: { cap: 3, lite: false } });
    run.for(2500, BAD);
    expect(run.events).toHaveLength(1);
  });

  it('умеренно медленные окна требуют более долгой выдержки', () => {
    const run = new Run();
    run.for(2000);
    const slow = { ...BAD, intervalAvgMs: 25 };
    run.for(2500, slow);
    expect(run.events).toEqual([]);
    run.step(slow);
    expect(run.events[0]).toMatchObject({ reason: 'sustained-late-frames', to: { cap: 3, lite: false } });
  });

  it('разрыв времени и возврат из фона не продолжают старую серию плохих кадров', () => {
    const run = new Run();
    run.for(2000);
    run.for(1000, BAD);
    run.step(BAD, 20_000);
    expect(run.events).toEqual([]);
    run.context.hidden = true;
    run.for(5000, BAD);
    run.context.hidden = false;
    run.for(2000, BAD);
    expect(run.events).toEqual([]);
    run.for(2000, BAD);
    expect(run.events).toHaveLength(1);
  });

  it('не опускается ниже 1×/эконома, но продолжает собирать диагностику', () => {
    const run = new Run();
    run.for(40_000, BAD);
    expect(run.events.map((e) => e.to)).toEqual([{ cap: 3, lite: false }, { cap: 2, lite: false }, { cap: 1, lite: false }, { cap: 1, lite: true }]);
    expect(run.policy.snapshot()).toMatchObject({ cap: 1, lite: true, state: 'minimum', window: { workAvgMs: 63, intervalAvgMs: 87 } });
  });

  it('не считает постоянный темп меньше одного FPS вечной стартовой паузой', () => {
    const run = new Run();
    const stalled = { workAvgMs: 1800, intervalAvgMs: 2000, workFrames: 1, intervalFrames: 1 };
    run.step(stalled, 2000);
    expect(run.events).toEqual([]);
    run.step(stalled, 2000);
    run.step(stalled, 2000);
    expect(run.events[0]).toMatchObject({ direction: 'down', to: { cap: 3, lite: false } });
  });

  it('после долгого запаса возвращает одну ступень, не увеличивая бесполезно cap выше размера окна', () => {
    const run = new Run({ cap: 2, scale: 2, baseCap: 4, maxScale: 3 });
    run.for(20_000);
    expect(run.events).toEqual([]);
    run.for(3000);
    expect(run.events).toHaveLength(1);
    expect(run.events[0]).toMatchObject({ direction: 'up', reason: 'recovered-headroom', to: { cap: 3, lite: false } });
    run.for(120_000);
    expect(run.events).toHaveLength(1);
    const small = new Run({ cap: 4, scale: 1, maxScale: 1 });
    small.for(120_000);
    expect(small.events).toEqual([]);
  });

  it('ровные 60 FPS без запаса CPU не вызывают повышение', () => {
    const run = new Run({ cap: 2, scale: 2 });
    run.for(120_000, { ...GOOD, workAvgMs: 8 });
    expect(run.events).toEqual([]);
    expect(run.policy.snapshot().headroomForMs).toBe(0);
  });

  it('неудачную пробу возвращает назад и увеличивает ожидание следующей пробы', () => {
    const run = new Run({ cap: 2, scale: 2 });
    run.for(23_000);
    expect(run.context.cap).toBe(3);
    run.for(5000, BAD);
    expect(run.events).toHaveLength(2);
    expect(run.events[1]).toMatchObject({ direction: 'down', reason: 'failed-recovery', to: { cap: 2, lite: false } });
    expect(run.policy.snapshot().recoveryWaitMs).toBeGreaterThan(55_000);
    run.for(60_000);
    expect(run.events).toHaveLength(2);
    run.for(22_000);
    expect(run.events).toHaveLength(3);
    run.for(5000, BAD);
    expect(run.events).toHaveLength(4);
    expect(run.events[3]!.reason).toBe('failed-recovery');
    expect(run.policy.snapshot().recoveryWaitMs).toBeGreaterThan(110_000);
    run.for(100_000);
    expect(run.events).toHaveLength(4);
  });

  it('восстанавливает украшения после сохранённого эконома только при длительном запасе', () => {
    const run = new Run({ cap: 1, scale: 1, lite: true });
    run.for(20_000);
    expect(run.events).toEqual([]);
    run.for(3000);
    expect(run.events[0]).toMatchObject({ direction: 'up', from: { lite: true }, to: { cap: 1, lite: false } });
  });

  it('журнал решений ограничен и снимок не позволяет менять его содержимое', () => {
    const run = new Run();
    for (let i = 0; i < 20; i++) {
      // Пользователь вновь выбирает авто с базового качества: прежние записи остаются в журнале.
      run.context = baseContext();
      run.for(4000, BAD);
    }
    const report = run.policy.snapshot();
    expect(report.changes).toBe(20);
    expect(report.decisions).toHaveLength(12);
    report.decisions[0]!.to.cap = 99;
    expect(run.policy.snapshot().decisions[0]!.to.cap).toBe(3);
  });
});
