/** The mill is cut into the rock. Draw its carpentry once behind the collision layer. */
import { hash2 } from '../engine/rng';

export function millArchitecture(id: string): ((ctx: CanvasRenderingContext2D) => void) | undefined {
  if (!id.startsWith('v_mill_')) return;
  return (c) => {
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const timber = (x: number, top: number, bottom: number, w = 9) => {
      rect('#251d29', x - 1, top, w + 2, bottom - top);
      rect('#51403c', x, top, w, bottom - top);
      rect('#8c6c53', x + 1, top, 1, bottom - top - 2);
      for (let y = top + 7; y < bottom; y += 12) {
        const n = hash2(x, y, 712);
        rect('#6e5547', x + 2 + Math.floor(n * 3), y, 1, 3 + Math.floor(n * 7));
      }
      rect('#66534d', x - 3, bottom - 4, w + 6, 4);
    };
    const rail = (left: number, y: number, width: number) => {
      rect('#291e28', left, y, width, 6);
      rect('#674c43', left + 1, y + 1, width - 2, 3);
      rect('#95765b', left + 2, y + 1, width - 4, 1);
      for (let x = left + 5; x < left + width - 4; x += 19) rect('#b09470', x, y + 3, 1, 1);
    };
    const line = (col: string, ax: number, ay: number, bx: number, by: number, w = 1) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
    };
    const rack = (x: number, y: number, w: number, h: number) => {
      timber(x, y, y + h, 6);
      timber(x + w, y, y + h, 6);
      rail(x - 1, y + h - 4, w + 9);
      rail(x - 1, y, w + 9);
    };
    const rope = (x: number, top: number, bottom: number) => {
      rect('#6e574c', x, top, 2, bottom - top);
      for (let y = top + 1; y < bottom; y += 5) rect('#ab8b65', x + 1, y, 1, 2);
    };
    const notch = (x: number, y: number, step: number) => {
      for (let i = 0; i < 3; i++) {
        rect('#8d805e', x + i * 3, y - i * step, 6, 1);
        rect('#b29668', x + i * 3, y - i * step + 1, 2, 1);
      }
    };

    if (id === 'v_mill_store') {
      // Shelved grain above the workbench; the only lit path leaves by the right hoist.
      rack(23, 159, 161, 79);
      rail(25, 197, 166);
      for (let i = 0; i < 7; i++) {
        const x = 28 + 21 * i, h = 7 + Math.round(hash2(i, 4, 97) * 8);
        rect('#795f50', x, 197 - h, 14, h);
        rect('#a48661', x + 2, 196 - h, 10, 2);
        rect('#594044', x + 1, 193, 11, 2);
      }
      timber(367, 25, 175);
      timber(448, 25, 175);
      for (const y of [38, 85, 134]) rail(369, y, 87);
      rope(416, 17, 170);
      for (const [x, y] of [[291, 216], [309, 211], [329, 207]] as const) notch(x, y, 1);
    } else if (id === 'v_mill_sluice') {
      // Worn stone and dark water behind the two grates, with landing edges picked out in brass.
      for (const [left, y, width] of [[142, 162, 48], [281, 226, 78]] as const) {
        rail(left, y, width);
        rect('#2e303a', left + 3, y + 5, width - 6, 10);
        for (let x = left + 7; x < left + width - 6; x += 11) {
          rect('#596270', x, y + 8, 7, 1);
          rect('#4f4a53', x + 1, y + 11, 6, 1);
        }
        timber(left, y - 1, Math.min(239, y + 36), 5);
        timber(left + width - 4, y - 1, Math.min(239, y + 36), 5);
      }
      timber(33, 16, 113, 7);
      timber(106, 16, 113, 7);
      rail(37, 20, 76);
      rail(37, 68, 76);
      notch(134, 165, 0);
      notch(263, 181, 0);
    } else if (id === 'v_mill_counterweight') {
      timber(136, 20, 239);
      timber(203, 20, 239);
      rail(129, 23, 83);
      rail(137, 164, 71);
      for (const x of [146, 189]) rope(x, 30, 230);
      line('#94775d', 200, 31, 313, 31, 2);
      line('#94775d', 298, 31, 298, 61, 2);
      for (const x of [132, 204, 296]) rect('#b29166', x, 29, 5, 4);
    } else if (id === 'v_mill_drive') {
      timber(118, 18, 240);
      timber(397, 18, 240);
      rail(113, 26, 296);
      rail(69, 117, 83);
      rail(107, 165, 90);
      for (const x of [136, 388]) line('#483940', x, 135, x + (x < 200 ? 32 : -35), 98, 4);
      rail(246, 222, 48);
      rope(258, 28, 230);
      rect('#3b3d49', 434, 37, 9, 192);
      rect('#756d61', 436, 39, 2, 189);
    } else if (id === 'v_mill_drying') {
      timber(47, 31, 240, 9);
      timber(315, 31, 193, 9);
      rail(45, 33, 288);
      rail(242, 179, 90);
      for (let i = 0; i < 7; i++) {
        const x = 66 + i * 36, y = 51 + (i % 2) * 15;
        rope(x, 38, y + 5);
        // Tied drying braids, tapered point and grain highlights.
        for (let row = 0; row < 21; row++) {
          const w = Math.min(9, row + 3, 23 - row);
          rect(row % 3 === 0 ? '#a1835d' : '#6e5c48', x - (w >> 1), y + row, w, 1);
          if (row % 4 === 1) rect('#c1a477', x - (w >> 1) + 1, y + row, 2, 1);
        }
        rect('#8d6e57', x - 3, y + 7, 7, 2);
      }
      rack(347, 38, 87, 41);
      rail(348, 60, 91);
    } else {
      // The stepped walkway follows the diagonal sledge rails down to the unloading cradle.
      for (const [x, y, end] of [[76, 164, 240], [153, 114, 238], [238, 64, 238], [291, 28, 236]] as const) timber(x, y, end, 7);
      for (const [x, y] of [[73, 167], [149, 119], [226, 70], [222, 21]] as const) rail(x, y, 79);
      for (const d of [0, 11]) {
        line('#342731', 81, 218 + d, 287, 20 + d, 3);
        line('#8f6f54', 81, 218 + d, 287, 20 + d, 1);
      }
      for (let i = 0; i < 10; i++) {
        const x = 84 + i * 21, y = 216 - i * 20;
        line('#6b5147', x, y, x + 4, y + 17, 3);
      }
      rack(61, 213, 43, 26);
    }
  };
}
