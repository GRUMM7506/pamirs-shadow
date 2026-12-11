/** Visual-only mine edges. Distances and offsets are in logical pixels. */
function fade(distance: number, inner: number, outer: number): number {
  const t = Math.max(0, Math.min(1, (distance - inner) / (outer - inner)));
  return 1 - t * t * (3 - 2 * t);
}

/** Join painted rock to the distant grotto without exposing the 16px tile grid. */
export function fannBackAlpha(maskDistance: number, rockDistance: number, rim: number, noise: number): number {
  const wall = fade(maskDistance, 12, 30 + 12 * Math.max(0, Math.min(1, noise)));
  const rock = fade(rockDistance, Math.max(0, rim - 4), rim + 4);
  return Math.round(255 * Math.max(wall, rock));
}

/** The blurred foreground must extend below the viewport, never end in mid-air. */
export function fannForegroundTop(top: number, height: number, viewportHeight: number): number {
  return Math.max(top + 16, viewportHeight + 12 - height);
}
