/** Architecture behind the city's authored playable tiles. Baked with the back layer. */
import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';

export function cityArchitecture(id: string, map: Tilemap): ((ctx: CanvasRenderingContext2D) => void) | undefined {
  const yard = id === 'c_dispatch_yard';
  const shaft = id === 'c_dispatch_shaft';
  const booth = id === 'c_last_call';
  const store = id === 'c_address_storehouse';
  const scan = id === 'c_rating_scan';
  const ramp = id === 'c_rating_ramp';
  const stair = id === 'c_lantern_stair';
  const laundry = id === 'c_laundry_walkways';
  const lamps = id === 'c_lamplighters_yard';
  const bridge = id === 'c_service_bridge';
  if (!yard && !shaft && !booth && !store && !scan && !ramp && !stair && !laundry && !lamps && !bridge) return;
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
    } else if (booth) {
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
    } else if (store) {
      for (const [x, top] of [[26, 42], [110, 42], [182, 94], [265, 143]] as const) stack(x, top, 240, 8);
      for (const [left, right, y] of [[18, 113, 48], [64, 188, 96], [112, 269, 144], [144, 275, 192]] as const) {
        fill('#4d3943', left, y + 5, right - left, 3);
        for (let x = left + 17; x < right - 6; x += 24) {
          const tilt = Math.round(hash2(x, y, 143) * 7);
          line('#62505b', x, y + 2, x + tilt, y - 9, 6);
          line('#896e62', x + 1, y + 2, x + tilt + 1, y - 8, 2);
        }
      }
      line('#5f4d58', 24, 54, 110, 89, 3);
      line('#5f4d58', 110, 106, 181, 137, 3);
      line('#5f4d58', 181, 155, 264, 186, 3);
    } else if (scan) {
      for (const [x, y] of [[82, 169], [177, 169], [240, 186], [339, 92], [398, 28]] as const) stack(x, y, 240, 8);
      for (let x = 179; x < 250; x += 10) fill('#584151', x, 171, 5, 2);
      fill('#5d4b57', 186, 170, 5, 3);
      fill('#5d4b57', 241, 185, 5, 3);
    } else if (ramp) {
      for (const [x, y] of [[91, 201], [207, 137], [343, 24], [420, 24]] as const) stack(x, y, 240, 8);
      // Brassy marks run along the level measuring lane, not up the stairs.
      fill('#605053', 59, 235, 338, 2);
      for (let x = 72; x <= 392; x += 16) fill(x === 392 ? '#cfac77' : '#997962', x - 1, x % 32 === 8 ? 230 : 233, 2, x % 32 === 8 ? 6 : 3);
      fill('#c39e72', 388, 234, 9, 2);
      for (const x of [249, 275]) stack(x, 119, 239, 5);
    } else if (stair) {
      for (const [x, y] of [[180, 53], [250, 31], [302, 46], [379, 116], [442, 116]] as const) stack(x, y, 240, 9);
      line('#69535a', 182, 143, 249, 175, 2);
      line('#69535a', 249, 181, 300, 207, 2);
      for (const [x, y] of [[213, 77], [268, 133], [215, 187]] as const) {
        line('#82675e', x - 10, y - 12, x, y - 12);
        line('#746269', x, y - 12, x, y);
        fill('#5b4652', x - 4, y, 9, 10);
        fill('#a07b66', x - 2, y + 1, 5, 6);
        fill('#a08776', x - 4, y - 2, 9, 2);
      }
    } else if (laundry) {
      for (const x of [34, 144, 280, 398, 449]) stack(x, 80, 240, 8);
      // Kurpa patterns are cloth hanging *below* the walkway, never fake platforms.
      const cloth = (x: number, y: number, w: number, h: number, base: string, trim: string) => {
        for (let i = 0; i < w; i++) {
          const bow = Math.floor(3 * Math.sin(i * Math.PI / w));
          fill(i % 7 === 1 ? trim : base, x + i, y + bow, 1, h - bow);
          if (i % 2 === 0) fill(trim, x + i, y + h, 1, 2);
        }
        for (let cy = 6; cy < h - 5; cy += 11) for (let cx = 6; cx < w - 5; cx += 12) {
          for (let r = -3; r <= 3; r++) fill(trim, x + cx - (3 - Math.abs(r)), y + cy + r, 7 - 2 * Math.abs(r), 1);
          fill(base, x + cx, y + cy, 1, 1);
        }
      };
      line('#b2977e', 37, 150, 143, 157);
      line('#b2977e', 284, 152, 398, 158);
      cloth(49, 151, 48, 31, '#634954', '#94706d');
      cloth(111, 156, 21, 25, '#5f565d', '#947c6a');
      cloth(314, 155, 44, 37, '#5e5464', '#8d7686');
      cloth(370, 158, 23, 18, '#674d54', '#a98075');
    } else if (lamps) {
      for (const x of [33, 135, 367, 435]) stack(x, 104, 210, 7);
      for (const x of [279, 356]) {
        line('#7b656a', x, 87, x, 127);
        fill('#8b6b5d', x - 2, 87, 5, 3);
        fill('#a7866e', x - 1, 121, 3, 5);
      }
      fill('#66515a', 279, 85, 78, 3);
      line('#6b5861', 353, 90, 366, 109);
      for (const x of [114, 135, 154]) {
        fill('#49373f', x, 117, 12, 11);
        fill('#6a5051', x + 1, 118, 10, 2);
        fill('#9d7558', x + 3, 116, 6, 1);
      }
    } else if (bridge) {
      for (const [x, y] of [[116, 45], [208, 46], [340, 135], [451, 135]] as const) stack(x, y, 240, 9);
      for (const y of [55, 103, 151]) {
        line('#53444f', 124, y, 207, y + 44, 3);
        line('#52424d', 207, y, 124, y + 44, 3);
      }
      line('#8e7067', 105, 204, 105, 29);
      line('#8e7067', 105, 29, 199, 29);
      line('#8e7067', 199, 29, 199, 17);
      fill('#a58872', 103, 28, 5, 4);
      fill('#a58872', 196, 28, 5, 4);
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
