/** Политика только для «Авто». Измерение и решение отделены от применения HD/canvas. */
export interface QualityContext {
  setting: number;
  forced: boolean;
  webdriver: boolean;
  hidden: boolean;
  scale: number;
  cap: number;
  lite: boolean;
  /** Предел режима с учётом устройства (в авто на coarse pointer не больше 3). */
  baseCap: number;
  /** Полезный предел текущего окна: увеличение выше него не меняет размер canvas. */
  maxScale: number;
}

/** Неперекрывающееся окно новых кадров, обычно около половины секунды. */
export interface QualityWindow {
  workAvgMs: number;
  intervalAvgMs: number;
  workFrames: number;
  intervalFrames: number;
}

export type QualityBlockedReason = 'manual-setting' | 'forced-url' | 'webdriver' | 'hidden' | null;
export type QualityState = 'blocked' | 'warmup' | 'observing' | 'cooldown' | 'probing' | 'minimum';

export interface QualityDecision {
  atMs: number;
  direction: 'down' | 'up';
  reason: 'sustained-late-frames' | 'severe-late-frames' | 'recovered-headroom' | 'failed-recovery';
  from: { scale: number; cap: number; lite: boolean };
  to: { cap: number; lite: boolean };
  window: QualityWindow;
}

export interface QualityPolicySnapshot {
  setting: number;
  mode: 'auto' | 'manual' | 'forced';
  blockedReason: QualityBlockedReason;
  adaptiveCap: number | null;
  baseCap: number;
  maxScale: number;
  scale: number;
  cap: number;
  lite: boolean;
  webdriver: boolean;
  hidden: boolean;
  state: QualityState;
  window: QualityWindow | null;
  slowForMs: number;
  severeForMs: number;
  headroomForMs: number;
  cooldownRemainingMs: number;
  recoveryWaitMs: number;
  changes: number;
  lastDecision: QualityDecision | null;
  /** Последние 12 решений; без ссылок на игру, сцены и пиксельные ресурсы. */
  decisions: QualityDecision[];
}

const WARMUP_MS = 2000;
const COOLDOWN_MS = 3000;
const SLOW_MS = 3000;
const SEVERE_MS = 1500;
const HEADROOM_MS = 20_000;
const PROBE_MS = 10_000;
const RETRY_MS = 30_000;
const MAX_RETRY_MS = 300_000;
const DECISIONS = 12;

const DEFAULT_CONTEXT: QualityContext = { setting: 0, forced: false, webdriver: false, hidden: false, scale: 1, cap: 4, lite: false, baseCap: 4, maxScale: 4 };

function blocked(c: QualityContext): QualityBlockedReason {
  if (c.forced) return 'forced-url';
  if (c.setting !== 0) return 'manual-setting';
  if (c.webdriver) return 'webdriver';
  return c.hidden ? 'hidden' : null;
}

/** Старое значение — лишь стартовая подсказка; оно не может поднять телефон выше baseCap. */
export function restoreAdaptiveQuality(saved: string | null, baseCap: number): { cap: number; lite: boolean } {
  const base = Math.max(1, Math.min(4, Math.floor(baseCap)));
  if (saved === null || !/^[0-4]$/.test(saved)) return { cap: base, lite: false };
  const value = Number(saved);
  return { cap: Math.max(1, Math.min(base, value)), lite: value === 0 };
}

const copyDecision = (d: QualityDecision): QualityDecision => ({ ...d, from: { ...d.from }, to: { ...d.to }, window: { ...d.window } });

/**
 * Вниз — только после устойчивого опоздания rAF, по одной ступени. Вверх — после
 * 20 секунд ровного темпа и запаса CPU с поправкой на число пикселей следующей ступени.
 * Проба, вновь испортившая темп, откатывается; интервал повторных проб растёт до 5 минут.
 */
export class QualityPolicy {
  private context: QualityContext = { ...DEFAULT_CONTEXT };
  private initialized = false;
  private now = 0;
  private lastSampleAt: number | null = null;
  private longGaps = 0;
  private settleUntil = 0;
  private recoveryNotBefore = 0;
  private retryMs = RETRY_MS;
  private probe: { until: number; cap: number; lite: boolean } | null = null;
  private slowMs = 0;
  private severeMs = 0;
  private headroomMs = 0;
  private window: QualityWindow | null = null;
  private state: QualityState = 'warmup';
  private changes = 0;
  private decisions: QualityDecision[] = [];

  /** Обновляет причины блокировки сразу при настройке/resize/visibility, не делая замер. */
  configure(context: QualityContext, now: number): void {
    const old = this.context;
    const changed = !this.initialized || (Object.keys(context) as (keyof QualityContext)[]).some((key) => context[key] !== old[key]);
    this.context = { ...context };
    this.now = now;
    if (changed) {
      this.initialized = true;
      this.lastSampleAt = null;
      this.longGaps = 0;
      this.settleUntil = now + WARMUP_MS;
      this.recoveryNotBefore = 0;
      this.retryMs = RETRY_MS;
      this.probe = null;
      this.window = null;
      this.clearStreaks();
      this.state = blocked(context) ? 'blocked' : 'warmup';
    }
  }

  sample(context: QualityContext, window: QualityWindow, now: number): QualityDecision | null {
    this.configure(context, now);
    const elapsed = this.lastSampleAt === null ? 0 : now - this.lastSampleAt;
    this.lastSampleAt = now;
    this.window = { ...window };
    if (blocked(context)) {
      this.clearStreaks();
      this.state = 'blocked';
      return null;
    }
    // Один длинный стоп не превращается в серию плохих окон. Но если видимая игра
    // стабильно рисует реже одного кадра в 1,5 с, повторные окна всё же должны понизить HD.
    this.longGaps = elapsed > 1500 ? this.longGaps + 1 : 0;
    if (elapsed < 0 || this.longGaps === 1) {
      this.clearStreaks();
      this.settleUntil = now + WARMUP_MS;
      this.state = 'warmup';
      return null;
    }
    if (now < this.settleUntil) {
      this.clearStreaks();
      this.state = this.probe || this.changes > 0 ? 'cooldown' : 'warmup';
      return null;
    }
    if (window.workFrames < 1 || window.intervalFrames < 1 || !Number.isFinite(window.workAvgMs) || window.workAvgMs < 0 || !Number.isFinite(window.intervalAvgMs) || window.intervalAvgMs <= 0) {
      this.clearStreaks();
      this.state = 'observing';
      return null;
    }

    const dt = Math.max(0, Math.min(elapsed, 1000));
    const slow = window.intervalAvgMs > 22;
    const severe = window.intervalAvgMs > 30;
    this.slowMs = slow ? this.slowMs + dt : 0;
    this.severeMs = severe ? this.severeMs + dt : 0;
    const saturated = context.scale <= 1 && context.lite;
    this.state = saturated ? 'minimum' : this.probe ? 'probing' : 'observing';

    if (!saturated && (this.severeMs >= SEVERE_MS || this.slowMs >= SLOW_MS)) {
      const failedProbe = this.probe !== null;
      const to = this.probe
        ? { cap: this.probe.cap, lite: this.probe.lite }
        : context.scale > 1
          ? { cap: context.scale - 1, lite: false }
          : { cap: 1, lite: true };
      if (failedProbe) this.retryMs = Math.min(MAX_RETRY_MS, this.retryMs * 2);
      this.recoveryNotBefore = now + (failedProbe ? this.retryMs : HEADROOM_MS);
      return this.decide('down', failedProbe ? 'failed-recovery' : this.severeMs >= SEVERE_MS ? 'severe-late-frames' : 'sustained-late-frames', to, window, now);
    }

    if (this.probe && now >= this.probe.until) {
      this.probe = null;
      this.state = saturated ? 'minimum' : 'observing';
    }
    const canRaise = context.lite || context.scale < context.maxScale;
    const nextScale = context.lite ? context.scale : Math.min(context.maxScale, context.scale + 1);
    // Это консервативный прогноз только CPU, а не GPU-таймер: реальную пробу проверяем по rAF.
    const nextCost = context.lite ? 2 : (nextScale / context.scale) ** 2;
    const headroom = canRaise && !this.probe && now >= this.recoveryNotBefore && window.intervalAvgMs <= 18 && window.workAvgMs * nextCost <= 12;
    this.headroomMs = headroom ? this.headroomMs + dt : 0;
    if (this.headroomMs >= HEADROOM_MS) {
      const to = { cap: nextScale, lite: false };
      this.recoveryNotBefore = now + this.retryMs;
      return this.decide('up', 'recovered-headroom', to, window, now);
    }
    return null;
  }

  snapshot(): QualityPolicySnapshot {
    const c = this.context;
    const mode = c.forced ? 'forced' : c.setting === 0 ? 'auto' : 'manual';
    const last = this.decisions.at(-1);
    return {
      setting: c.setting, mode, blockedReason: blocked(c), adaptiveCap: mode === 'auto' ? c.cap : null,
      baseCap: c.baseCap, maxScale: c.maxScale, scale: c.scale, cap: c.cap, lite: c.lite,
      webdriver: c.webdriver, hidden: c.hidden, state: this.state,
      window: this.window ? { ...this.window } : null,
      slowForMs: this.slowMs, severeForMs: this.severeMs, headroomForMs: this.headroomMs,
      cooldownRemainingMs: Math.max(0, this.settleUntil - this.now), recoveryWaitMs: Math.max(0, this.recoveryNotBefore - this.now),
      changes: this.changes, lastDecision: last ? copyDecision(last) : null, decisions: this.decisions.map(copyDecision),
    };
  }

  private decide(direction: QualityDecision['direction'], reason: QualityDecision['reason'], to: QualityDecision['to'], window: QualityWindow, now: number): QualityDecision {
    const c = this.context;
    const d: QualityDecision = { atMs: now, direction, reason, from: { scale: c.scale, cap: c.cap, lite: c.lite }, to: { ...to }, window: { ...window } };
    this.probe = direction === 'up' ? { until: now + PROBE_MS, cap: c.cap, lite: c.lite } : null;
    this.context = { ...c, cap: to.cap, lite: to.lite, scale: Math.min(c.maxScale, to.cap) };
    this.settleUntil = now + COOLDOWN_MS;
    this.state = 'cooldown';
    this.clearStreaks();
    this.changes++;
    this.decisions.push(d);
    if (this.decisions.length > DECISIONS) this.decisions.shift();
    return copyDecision(d);
  }

  private clearStreaks(): void {
    this.slowMs = this.severeMs = this.headroomMs = 0;
  }
}

export const qualityPolicy = new QualityPolicy();
export function qualityPolicySnapshot(): QualityPolicySnapshot { return qualityPolicy.snapshot(); }
