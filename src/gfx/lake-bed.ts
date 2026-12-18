import { TILE } from '../config';
import { T, type Tilemap } from '../engine/tilemap';
import { makeCanvas } from './canvas';

// Low-growing stonewort, ribbon weed and gravel. Bake at pixel scale, then
// animate the fronds in staggered phases without repainting the whole room.
const patches: HTMLCanvasElement[] = [];
function patch(kind: number, phase: number) {
  const index = kind * 8 + phase;
  if (patches[index]) return patches[index];
  const tile = makeCanvas(TILE, 48);
  const c = tile.getContext('2d')!;
  function ink(x: number, y: number, w: number, h: number, tint: string) {
    c.fillStyle = tint;
    c.fillRect(Math.round(x), 48 - y - h, w, h);
  }
  const angle = (phase * Math.PI) / 4;
  const leaf = kind % 2 ? '#549e7c' : '#278b88';
  const edge = kind % 2 ? '#a7c582' : '#67bdb1';
  if (kind > 0)
    for (let stem = 0; stem < 5; stem++) {
      const length = 5 + ((kind * 11 + stem * 7) % 12) + (kind >= 3 && stem % 2 ? 20 : 0);
      const root = 3 + stem * 2;
      for (let h = 0; h < length; h++) {
        const u = h / length;
        const x = root + u * (Math.sin(h * 0.24 + angle + stem * 0.4) * 2.1 + stem * 0.45 - 1);
        ink(x, h, 2, 1, '#114853');
        ink(x, h, 1, 1, u > 0.83 ? edge : leaf);
        if (kind % 2 && h % 5 === 2) {
          const sign = h % 10 === 2 ? 1 : -1;
          ink(x + sign, h + 1, 2, 2, leaf);
          ink(x + 2 * sign, h + 3, 1, 1, edge);
        }
      }
    }
  for (let i = 0; i < 5; i++) {
    const x = (kind * 7 + i * 5) % 15,
      w = 2 + ((i + kind) % 4),
      h = 1 + ((i * 3 + kind) % 4);
    ink(x, 0, w, h, '#112b3b');
    ink(x + 1, 1, w - 1, h, '#385665');
    ink(x + 1, h, w - 2, 1, '#82998a');
  }
  patches[index] = tile;
  return tile;
}

export function lakeBed(
  ctx: CanvasRenderingContext2D,
  map: Tilemap,
  cx: number,
  cy: number,
  width: number,
  height: number,
  time: number,
) {
  const endX = Math.min(map.w - 1, Math.ceil((cx + width) / TILE));
  const endY = Math.min(map.h - 1, Math.ceil((cy + height + 48) / TILE));
  for (let y = Math.max(3, Math.floor(cy / TILE)); y <= endY; y++) {
    for (let x = Math.max(1, Math.floor(cx / TILE)); x <= endX; x++) {
      if (map.raw(x, y) !== T.SOLID || map.raw(x, y - 1) !== T.WATER || map.raw(x, y - 2) !== T.WATER)
        continue;
      const seed = ((x * 197 + y * 367) ^ (x * x * 13 + y * 47)) >>> 0;
      if (seed % 11 < 3) continue;
      const kind = seed % (map.raw(x, y - 3) === T.WATER ? 5 : 3);
      const phase = kind === 0 ? 0 : (Math.floor(time / 9) + x + (seed % 3)) % 8;
      ctx.drawImage(patch(kind, phase), x * TILE - cx, y * TILE - cy - 48);
    }
  }
}
