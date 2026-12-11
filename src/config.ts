// Глобальные константы игры. Все значения движения — в пикселях за кадр (60 Гц).

/** Опорный кадр 16:9: под него свёрстаны меню и окна. Они всегда рисуются в нём, по центру экрана. */
export const UI_W = 480;
export const UI_H = 270;
/** Предел, до которого кадр растёт под экран: 21:9 в ширину и 4:3 в высоту. */
export const VIEW_MAX_W = 640;
export const VIEW_MAX_H = 360;
/**
 * Видимый кадр в логических пикселях. На экране 16:9 это 480×270; на вытянутом телефоне кадр шире,
 * на планшете — выше, чтобы не оставалось чёрных полос. Меняется только через setView().
 */
export let VIEW_W = UI_W;
export let VIEW_H = UI_H;
/**
 * Кадр без вырезов экрана (чёлка, скруглённые углы, полоска жестов): в нём живут HUD и тач-кнопки.
 * Его левый верхний угол — (FRAME.il, FRAME.it) видимого кадра. Без вырезов совпадает с видимым.
 */
export let SAFE_W = UI_W;
export let SAFE_H = UI_H;
/** Рамка: сдвиг опорного кадра внутри видимого, вырезы экрана (чёлка, скругления) и номер раскладки. */
export const FRAME = {
  /** Левый верхний угол опорного кадра 480×270 внутри видимого. */
  ox: 0,
  oy: 0,
  /** Безопасные отступы от краёв видимого кадра (логические пиксели). */
  il: 0,
  it: 0,
  ir: 0,
  ib: 0,
  /** Растёт при каждой смене размера кадра: по нему сбрасываются запечённые под кадр картинки. */
  epoch: 0,
};

export function setView(w: number, h: number, il = 0, it = 0, ir = 0, ib = 0): void {
  w = Math.max(UI_W, Math.min(VIEW_MAX_W, Math.round(w)));
  h = Math.max(UI_H, Math.min(VIEW_MAX_H, Math.round(h)));
  // вырез не съедает больше шестой части кадра с каждой стороны
  il = Math.min(il, Math.floor(w / 6));
  ir = Math.min(ir, Math.floor(w / 6));
  it = Math.min(it, Math.floor(h / 6));
  ib = Math.min(ib, Math.floor(h / 6));
  FRAME.il = il;
  FRAME.it = it;
  FRAME.ir = ir;
  FRAME.ib = ib;
  SAFE_W = w - il - ir;
  SAFE_H = h - it - ib;
  if (w === VIEW_W && h === VIEW_H) return;
  VIEW_W = w;
  VIEW_H = h;
  FRAME.ox = Math.floor((w - UI_W) / 2);
  FRAME.oy = Math.floor((h - UI_H) / 2);
  FRAME.epoch++;
}
export const TILE = 16;
export const FPS = 60;
export const DT = 1000 / FPS;

/** «Звёздный»: скорость бега, высота прыжка и восстановление зарядов света в секунду. */
export const STAR_PERK = { speed: 1.2, jump: 1.2, lightRegen: 0.2 } as const;

/** Константы движения героя. Подобраны по ощущению, итог записан в DECISIONS.md. */
export const MOVE = {
  runMax: 2.3,
  runAccel: 0.32,
  runDecel: 0.42,
  airAccel: 0.26,
  airDecel: 0.1,
  iceAccel: 0.06,
  iceDecel: 0.025,

  gravity: 0.3,
  fallGravity: 0.4,
  apexGravityMul: 0.5,
  apexThreshold: 0.9,
  maxFall: 5.6,
  fastFall: 7.6,
  jumpVel: 5.7,
  jumpCut: 0.42,
  doubleJumpVel: 5.0,
  /** Облик «Почтальон»: бег во столько раз быстрее. */
  swiftRun: 1.5,
  /** Облик «Чабан»: множитель скорости прыжка, при котором высота выходит в полтора раза больше (57 → 86 px). */
  leapVel: 1.23,

  coyoteFrames: 6,
  /** Подержать «вниз» на настиле столько кадров — спрыгнуть сквозь него (без прыжка). */
  dropHoldFrames: 14,
  jumpBufferFrames: 6,

  dashSpeed: 5.6,
  dashFrames: 11,
  dashCooldown: 18,
  dashEndSpeed: 2.4,
  /** Рывок вверх (амулет): короче обычного, в конце остаётся немного подъёма. */
  upDashSpeed: 5.2,
  upDashFrames: 8,
  upDashEnd: 2.2,
  /** Перенос (облик «худи») вместо рывка: мгновенно и чуть дальше (рывок — 61.6 px), сквозь стены не ходит. */
  blinkDist: 78,
  blinkUp: 52,
  /** Столько кадров после переноса герой ещё неуязвим — как в рывке, только короче. */
  blinkFrames: 8,

  wallSlideMax: 1.4,
  wallJumpVx: 2.3,
  wallJumpVy: 5.3,
  wallJumpLock: 7,
  wallStickFrames: 5,
  /** Прыжок «вдоль стены» (держишь к стене): слабый отскок — герой сам возвращается к той же стене. */
  wallHopVx: 1.5,
  wallHopLock: 4,
  /** Сколько кадров после отрыва от стены ещё можно оттолкнуться. */
  wallCoyote: 6,
  /** Прыжок от стены не обрезается отпусканием кнопки первые N кадров: короткий тап тоже поднимает. */
  wallMinRise: 16,

  pogoVel: 5.2,
  knockbackVx: 3,
  knockbackVy: 3.2,
  hurtInvuln: 70,

  swimSpeed: 1.7,
  swimAccel: 0.12,
  waterGravity: 0.08,
  waterMaxFall: 1.4,
  airMax: 600,

  grappleSpeed: 6.5,
  grappleRange: 110,
  /** Подброс у точки крюка: хватает, чтобы встать на настил в двух тайлах над ней. */
  hookPop: 5.0,
  hookPopVx: 1.8,
  /** Сколько кадров только что использованная точка не цепляется снова (чтобы бросок шёл к следующей). */
  hookSkip: 50,

  hitboxW: 10,
  hitboxH: 20,
} as const;

export type MoveConfig = typeof MOVE;
