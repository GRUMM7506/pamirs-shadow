import { hash2 } from '../engine/rng';

/** Background masonry supports the actual treads and ties them to the old gate chamber. */
const INTERIORS = new Set([
  'r_sogd_rail', 'r_measure_workshop', 'r_measure_pivot', 'r_sogd_edict',
  'r_sogd_cloth', 'r_sogd_gate_top', 'r_sogd_gate_inside', 'r_sogd_cistern', 'r_sogd_names', 'r_threshold_yard',
]);

export function sogdArchitecture(id: string): ((ctx: CanvasRenderingContext2D) => void) | undefined {
  if (INTERIORS.has(id)) return (c) => drawInterior(c, id);
  if (id !== 'r_sogd_daylight') return;
  return (c) => {
    const tile = (color: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    for (const [left, right, y] of [[96, 192, 48], [144, 256, 96], [208, 320, 144], [304, 384, 192]]) {
      tile('#302734', left + 2, y + 2, right - left - 4, 8);
      tile('#786256', left + 4, y + 4, right - left - 8, 1);
      for (const px of [left + 10, right - 19]) {
        tile('#493740', px, y + 6, 10, 41);
        tile('#694d48', px + 1, y + 6, 1, 36);
        for (let j = 14; j < 43; j += 10) tile('#776051', px + 2, y + j, 6, 1);
        tile('#59424a', px - 4, y + 43, 17, 3);
      }
    }
    // Low brick arches at the side gates make the west service door and east market exit distinct.
    for (const [edge, accent] of [[16, '#aa785e'], [464, '#be9a63']] as const) {
      for (let row = 0; row < 38; row++) {
        const inset = row < 19 ? Math.round((19 - row) ** 2 / 19) : 0;
        const x = edge === 16 ? edge + inset : edge - inset - 21;
        tile(row % 6 === 0 ? accent : '#56434b', x, 202 + row, 21, 1);
      }
    }
  };
}

function drawInterior(c: CanvasRenderingContext2D, id: string): void {
  const px = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const arch = (cx: number, top: number, radius: number, base: number) => {
    const shoulder = top + Math.round(radius * 0.68);
    for (let y = top; y < base; y++) {
      const dy = Math.max(0, (shoulder - y) / (shoulder - top));
      const r = Math.floor(radius * Math.sqrt(1 - dy * dy));
      px('#352a37', cx - r - 4, y, 2 * r + 9, 1);
      if (r >= 3) px('#4c3a42', cx - r + 3, y, 2 * r - 5, 1);
      for (const dir of [-1, 1]) {
        const x = cx + dir * r - 3;
        px(y % 7 === 0 ? '#40313b' : '#6a514d', x, y, 7, 1);
        if (y % 7 !== 0) px('#8c6e5d', x + 1, y, 1, 1);
      }
      if (y >= shoulder && y % 13 === 0) {
        for (let x = cx - r + 12; x < cx + r - 10; x += 15) {
          const len = 5 + Math.floor(hash2(x, y, 61) * 9);
          px('#584247', x + ((y / 13) % 2) * 4, y, len, 1);
        }
      }
    }
  };
  const stoneFoot = (x: number, y: number, w: number, h: number) => {
    px('#352a36', x, y + 2, w, h);
    for (let j = 4; j < h; j += 7) {
      const shift = j % 2 === 0 ? 0 : 5;
      for (let i = 3 + shift; i < w - 5; i += 13) {
        px('#55434a', x + i, y + j, Math.min(11, w - i - 2), 1);
        px('#4a3842', x + i, y + j + 1, 1, 4);
      }
    }
    px('#836556', x, y, w, 1);
    px('#624c48', x + 2, y + 1, w - 4, 2);
  };
  if (id === 'r_sogd_rail') {
    for (const x of [103, 228, 354]) arch(x, 93, 55, 222);
    // Зольники и потёртый камень обрамляют линию, не выглядят дополнительными платформами.
    for (const x of [48, 171, 287, 410]) {
      stoneFoot(x, 212, 14, 24);
      px('#8b6353', x - 1, 217, 16, 2);
      px('#2f2632', x + 3, 221, 8, 5);
    }
    stoneFoot(90, 220, 76, 12);
    arch(444, 171, 20, 237);
  } else if (id === 'r_measure_workshop') {
    arch(232, 47, 91, 221);
    arch(54, 119, 33, 236);
    arch(418, 119, 32, 236);
    px('#664e46', 222, 54, 20, 164);
    for (let y = 63; y < 215; y += 12) {
      px('#3d2c36', 223, y, 19, 1);
      px('#876753', 226, y + 1, 13, 1);
    }
    for (const x of [98, 322]) {
      stoneFoot(x, 218, 46, 18);
      px('#917657', x + 7, 211, 1, 8);
      px('#55404a', x + 22, 199, 12, 20);
      px('#866b59', x + 22, 199, 12, 2);
    }
  } else if (id === 'r_measure_pivot') {
    arch(140, 88, 54, 230);
    arch(417, 120, 44, 208);
    // Ступени образуют один подъём. Каменные щёки сходятся с кромками настилов.
    for (const [x, y, w, h] of [[176, 192, 80, 45], [272, 208, 80, 29], [367, 176, 84, 60]]) {
      stoneFoot(x, y + 4, w, h);
    }
    for (const x of [104, 168]) {
      px('#3c2d38', x, 102, 8, 125);
      px('#765b51', x + 1, 103, 1, 120);
      px('#8c715a', x - 1, 152, 10, 2);
    }
  } else if (id === 'r_sogd_edict') {
    arch(135, 91, 58, 222);
    arch(253, 118, 46, 223);
    stoneFoot(243, 193, 109, 43);
    for (let x = 207; x < 320; x += 19) {
      const y = 221 + Math.floor(hash2(x, 15, 36) * 7);
      px('#523946', x, y - 7, 9, 11);
      px('#8f695c', x, y - 6, 9, 1);
      px('#9b755d', x + 2, y - 8, 5, 1);
    }
  } else if (id === 'r_sogd_cloth') {
    arch(115, 29, 66, 232);
    arch(344, 129, 59, 237);
    for (const [x, y, w] of [[48, 64, 96], [96, 112, 112], [80, 160, 112], [48, 208, 96]]) {
      px('#47363e', x + 6, y + 3, w - 12, 5);
      for (const a of [x + 12, x + w - 19]) {
        px('#5c4444', a, y + 8, 7, 35);
        px('#83605a', a + 1, y + 8, 2, 35);
        px('#a67864', a, y + 11, 6, 1);
        px('#a67864', a, y + 22, 6, 1);
      }
    }
    for (const x of [42, 166, 368]) {
      px('#684956', x, 220, 18, 16);
      px('#997169', x - 2, 218, 22, 3);
      px('#513748', x + 2, 219, 13, 2);
      px('#8a605f', x + 5, 224, 2, 10);
    }
  } else if (id === 'r_sogd_gate_top') {
    arch(359, 136, 74, 239);
    arch(226, 162, 39, 238);
    arch(75, 165, 39, 233);
    // Buttresses stay in the background; the broken masonry funnels toward the service shaft.
    for (const [x, w, y] of [[32, 28, 127], [185, 24, 115], [421, 22, 143]]) {
      stoneFoot(x, y, w, 239 - y);
      px('#947160', x - 3, y - 2, w + 6, 2);
    }
    for (let x = 131; x < 189; x += 9) {
      px('#77594f', x, 233, 6, 2);
      px('#a27d67', x + 2, 232, 3, 1);
    }
  } else if (id === 'r_sogd_gate_inside') {
    arch(359, 131, 77, 239);
    arch(218, 128, 63, 239);
    // Real landing supports etched into the water channel, not floating decoys.
    stoneFoot(119, 22, 13, 206);
    for (const [x,y,w] of [[129, 18, 62], [130, 66, 61], [130, 114, 61], [130, 162, 61], [130, 210, 61]]) {
      stoneFoot(x, y + 1, w, 5);
      for (let k = 0; k < 13; k++) px('#72564d', x + 4 + Math.floor(k / 2), y + 5 + k, 4, 1);
    }
    for (const x of [213, 235, 266]) {
      stoneFoot(x, 229, 11, 8);
      px('#725d61', x + 1, 227, 7, 2);
    }
  } else if (id === 'r_sogd_cistern') {
    arch(245, 16, 84, 224);
    arch(411, 128, 41, 233);
    for (const x of [214, 263]) {
      stoneFoot(x, 20, 12, 217);
      px('#7e625a', x + 2, 76, 1, 141);
    }
    for (const [x, y, w] of [[176, 16, 96], [208, 64, 112], [176, 112, 112], [208, 160, 112], [176, 208, 112]]) {
      stoneFoot(x + 2, y + 4, w - 4, 10);
      for (let row = 0; row < 19 && y + 13 + row < 237; row++) {
        px('#6a5148', 216 - Math.floor((19 - row) / 2), y + 13 + row, 3, 1);
        px('#6a5148', 271 + Math.floor((19 - row) / 2), y + 13 + row, 3, 1);
      }
    }
    arch(93, 119, 43, 231);
    // Каменный водосборник на заднем плане; блеск воды виден за низким бортиком.
    px('#3a2b39', 53, 217, 79, 20);
    px('#5c4c52', 57, 219, 71, 13);
    px('#4d686c', 61, 220, 63, 3);
    px('#718681', 75, 221, 18, 1);
    px('#9a7863', 51, 225, 84, 2);
    stoneFoot(56, 227, 75, 8);
  } else if (id === 'r_sogd_names') {
    for (const [x, w] of [[83, 58], [294, 92], [452, 18]]) arch(x, 114, w, 237);
    for (const x of [42, 294, 373]) {
      stoneFoot(x - 5, 107, 11, 131);
      px('#916d59', x - 7, 110, 15, 2);
      px('#906956', x - 7, 231, 15, 2);
    }
    for (let x = 18; x <= 439; x += 11) {
      px('#795456', x, 179, 6, 1);
      px('#9c665d', x + 2, 178, 2, 3);
    }
  } else {
    // Балкон и кладка двора: поддерживают именно две ступени, нужные для педали.
    arch(104, 115, 50, 234);
    arch(430, 170, 32, 232);
    stoneFoot(165, 197, 80, 39);
    for (const x of [216, 279]) {
      px('#43313a', x, 131, 8, 107);
      px('#87624e', x + 1, 133, 2, 103);
      stoneFoot(x - 3, 229, 14, 8);
    }
    px('#794f43', 214, 151, 72, 4);
    for (let i = 0; i < 31; i++) {
      px('#775744', 217 + i, 187 - i, 3, 2);
      px('#775744', 280 - i, 187 - i, 3, 2);
    }
    px('#94715b', 214, 131, 73, 2);

  }
}
