/** The Star's small constellation: fixed geometry, no particles or frame-time buffers. */
import { snap } from './hd';
import { drawGlow } from './light';

const TAU = Math.PI * 2;
const COLORS = ['#8eeafa', '#c29af1', '#f5add9'] as const;

/** A four-point star stays readable at the game's native scale. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const arm = r * 0.3;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + arm, y - arm);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + arm, y + arm);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - arm, y + arm);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - arm, y - arm);
  ctx.closePath();
  ctx.fill();
}

/**
 * Nine points orbit the silhouette, with a second, inclined group across the shoulder.
 * The points are the identity of the skin, so they remain when decorative particles and
 * bloom are off. Only the three soft halos obey the glow setting. No light-map or gameplay
 * radius is altered here. The slow pulse never flashes the whole screen.
 */
export function drawStarHalo(ctx: CanvasRenderingContext2D, x: number, bottom: number, time: number, alpha: number, glow: boolean): void {
  if (alpha <= 0) return;
  const t = time * 0.009;
  const cy = bottom - 14;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const phase = t + (i / 9) * TAU;
    const orbit = i % 3 === 0 ? 1.08 : 0.92;
    const px = snap(x + Math.cos(phase) * 13 * orbit + Math.sin(phase) * 3);
    const py = snap(cy + Math.sin(phase) * 17 * orbit);
    const pulse = 0.7 + Math.sin(time * 0.035 + i * 2.4) * 0.3;
    const color = COLORS[i % 3]!;
    const r = i % 3 === 0 ? 1.65 : 1.05;
    if (glow && i % 3 === 0) {
      ctx.globalAlpha = alpha * pulse * 0.2;
      drawGlow(ctx, color, px, py, 3);
    }
    ctx.globalAlpha = alpha * (0.55 + pulse * 0.35);
    ctx.fillStyle = color;
    star(ctx, px, py, r);
    if (i % 3 === 0) {
      ctx.fillStyle = '#f0fcff';
      ctx.fillRect(px - 0.35, py - 0.35, 0.7, 0.7);
    }
  }
  ctx.restore();
}
