/** События потери Canvas 2D. Attributes — запросы браузеру, не признак аппаратного backend. */
interface Events {
  losses: number;
  restores: number;
  lastLossMs: number | null;
}
const events = new WeakMap<HTMLCanvasElement, Events>();

export function canvasContextStatus(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
): {
  width: number;
  height: number;
  lost: boolean | null;
  losses: number;
  restores: number;
  lastLossMs: number | null;
  attributes: CanvasRenderingContext2DSettings | null;
} {
  let e = events.get(canvas);
  if (!e) {
    e = { losses: 0, restores: 0, lastLossMs: null };
    events.set(canvas, e);
    const entry = e;
    canvas.addEventListener('contextlost', () => {
      entry.losses++;
      entry.lastLossMs = performance.now();
    });
    canvas.addEventListener('contextrestored', () => {
      entry.restores++;
    });
  }
  return {
    width: canvas.width,
    height: canvas.height,
    lost: typeof ctx.isContextLost === 'function' ? ctx.isContextLost() : null,
    ...e,
    attributes: typeof ctx.getContextAttributes === 'function' ? ctx.getContextAttributes() : null,
  };
}
