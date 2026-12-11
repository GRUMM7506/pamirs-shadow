/** Architecture behind the dispatch chapter's playable tiles. Baked with the back layer. */
import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';

export function dispatchScenery(id: string, map: Tilemap): ((ctx: CanvasRenderingContext2D) => void) | undefined {
  const yard = id === 'c_dispatch_yard';
  const shaft = id === 'c_dispatch_shaft';
  const booth = id === 'c_last_call';
  if (!yard && !shaft && !booth) return;
  return (ctx) => {
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const line = (color: string, ax: number, ay: number, bx: number, by: number, w = 1) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    };
    const iron = shaft ? '#494753' : '#53424a';
    const lit = shaft ? '#66606a' : '#766057';
    const dark = '#302735';
    const stack = (x: number, y: number, bottom: number, width: number) => {
      fill(dark, x - 2, y, width + 4, bottom - y);
      fill(iron, x, y, width, bottom - y);
      fill(lit, x + 1, y, 1, bottom - y);
      for (let j = y + 13; j < bottom; j += 17) {
        fill(dark, x + 3, j, width - 3, 1);
        fill(lit, x + width - 3, j - 2, 1, 1);
      }
      fill(iron, x - 3, bottom - 4, width + 6, 4);
    };

    if (yard) {
      // Inset glazed façade: dusty plum and warm masonry from the old city.
      const top = 36;
      for (const x of [48, 100, 304, 356]) {
        for (let i = 0; i < 52; i++) {
          const half = 19 - Math.max(0, 13 - i) * Math.max(0, 13 - i) / 15;
          const h = Math.round(half);
          fill('#635162', x - h - 2, top + i, h * 2 + 4, 1);
          fill(i > 38 ? '#403441' : i > 26 ? '#524256' : '#574858', x - h, top + i, h * 2, 1);
        }
        fill('#68525b', x - 22, top + 52, 44, 3);
        fill('#765963', x - 1, top + 6, 2, 46);
        for (const y of [top + 20, top + 37]) {
          fill('#755963', x - 18, y, 36, 1);
          fill('#3c303b', x - 18, y + 1, 36, 1);
        }
      }
      stack(170, 29, 240, 9);
      stack(241, 29, 240, 9);
      for (const x of [154, 255, 340]) {
        const len = 5 + Math.floor(hash2(x, 54, 126) * 9);
        fill('#715c67', x, 106, len, 2);
        fill('#453646', x + 4, 109, len, 1);
      }
    } else if (shaft) {
      fill('#292735', 162, 19, 170, 221);
      for (const x of [182, 253, 315]) stack(x, 15, 240, 10);
      // The axle and guide rails go all the way to the commutator hatch.
      for (const x of [229, 237]) {
        fill('#7c6560', x, 9, 1, 227);
        fill('#4b3d49', x + 1, 9, 2, 230);
        for (let y = 24; y < 238; y += 28) fill('#907760', x - 2, y, 5, 2);
      }
      fill('#564953', 184, 226, 134, 13);
      fill('#6e565b', 186, 226, 130, 2);
    } else {
      stack(171, 53, 240, 10);
      stack(269, 53, 240, 10);
      stack(375, 113, 240, 9);
      stack(442, 113, 240, 9);
      fill('#453540', 172, 75, 103, 3);
      fill('#493942', 183, 186, 85, 3);
      // Unpainted arrows hang in size order over the carpenter's bench.
      for (const [x, y, w, color] of [[78, 137, 22, '#846559'], [67, 156, 29, '#796267'], [90, 176, 26, '#9b7460']] as const) {
        line('#6a5557', x + 9, 129, x + 9, y - 2);
        fill('#372a38', x + 2, y, w + 2, 6);
        fill(color, x, y - 2, w, 5);
        for (let i = 0; i < 4; i++) fill(color, x + w + i, y - 4 + i, 1, 9 - i * 2);
        fill('#c09a75', x + 1, y - 2, w - 4, 1);
      }
    }
    // Every remaining deck gets braces tied to its geometry, not extra collision blocks.
    for (let ty = 2; ty < 15; ty++) for (let tx = 1; tx < map.w - 1; tx++) {
      if (map.get(tx, ty) !== T.ONEWAY || map.get(tx - 1, ty) === T.ONEWAY) continue;
      let end = tx + 1;
      while (end < map.w && map.get(end, ty) === T.ONEWAY) end++;
      const left = tx * TILE, right = end * TILE, y = ty * TILE;
      fill(dark, left, y + 3, right - left, 7);
      fill(iron, left + 2, y + 4, right - left - 4, 3);
      for (const x of [left + 8, right - 9]) {
        const dir = x < (left + right) / 2 ? 1 : -1;
        line(dark, x, y + 26, x + 17 * dir, y + 8, 4);
        line(iron, x, y + 24, x + 15 * dir, y + 8, 2);
        fill(lit, x, y + 7, 2, 2);
      }
    }
  };
}
