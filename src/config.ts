// Глобальные константы игры. Все значения движения — в пикселях за кадр (60 Гц).

export const VIEW_W = 480;
export const VIEW_H = 270;
export const TILE = 16;
export const FPS = 60;
export const DT = 1000 / FPS;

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
