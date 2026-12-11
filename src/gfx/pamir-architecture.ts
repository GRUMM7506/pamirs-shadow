/** Средний план девяти помещений. Размеры опор привязаны к настилам и проёмам комнаты. */
import { hash2 } from '../engine/rng';
import { Pix } from './pixels';
import type { RoomGlow } from './tiles';

const timber = ['#303041', '#504457', '#85707a'] as const;
const iron = ['#243246', '#40566c', '#738ca1'] as const;
const copper = ['#392d38', '#705651', '#b08b65'] as const;
const snow = '#bccde0';
const dark = '#242938';

type Point = readonly [x: number, y: number];
type Material = readonly [shadow: string, face: string, edge: string];
type RoomArt = (art: Architecture) => void;

class Architecture {
  readonly p = new Pix(480, 272);
  constructor(private readonly glows: RoomGlow[]) {}

  glow(x: number, y: number, r: number, color: string, a: number, flicker = 0): void {
    this.glows.push({ x, y, r, color, a, flicker });
  }

  beam(x: number, y: number, toX: number, toY: number, width: number, material: Material = timber): void {
    const [shadow, face, edge] = material;
    this.p.line(x, y, toX, toY, shadow, width);
    this.p.line(x - 1, y - 1, toX - 1, toY - 1, face, width - 2);
    const inset = Math.floor(width / 2) - 1;
    const dx = Math.abs(toY - y) > Math.abs(toX - x) ? inset : 0;
    const dy = dx ? 0 : inset;
    this.p.line(x - dx, y - dy, toX - dx, toY - dy, edge);
  }

  bolt(x: number, y: number): void {
    this.p.rect(x - 1, y - 1, 3, 3, dark);
    this.p.set(x, y - 1, '#bba99b');
    this.p.set(x, y, '#716d79');
  }

  footing(x: number, floor: number, material: Material = timber): void {
    this.p.rect(x - 8, floor - 9, 17, 9, material[0]);
    this.p.rect(x - 6, floor - 8, 13, 4, material[1]);
    this.p.rect(x - 8, floor - 9, 17, 1, material[2]);
    this.bolt(x, floor - 5);
  }

  trestle(left: number, right: number, head: number, floor: number, material: Material = timber): void {
    this.beam(left, head, left, floor, 7, material);
    this.beam(right, head, right, floor, 7, material);
    this.beam(left, floor - 9, right, head + 5, 5, material);
    this.bolt(left, head + 5);
    this.bolt(right, head + 5);
    this.footing(left, floor, material);
    this.footing(right, floor, material);
  }

  rail(left: number, right: number, floor: number, material: Material = iron): void {
    for (let x = left; x <= right; x += 23) this.beam(x, floor - 21, x, floor, 3, material);
    this.beam(right, floor - 21, right, floor, 3, material);
    this.beam(left, floor - 21, right, floor - 21, 3, material);
  }

  lamp(x: number, y: number, color = '#efc389'): void {
    this.p.rect(x - 4, y - 10, 9, 13, dark);
    this.p.rect(x - 5, y - 9, 11, 2, '#766773');
    this.p.rect(x - 2, y - 6, 5, 7, color);
    this.p.rect(x - 1, y - 5, 2, 5, '#ffe8bc');
    this.p.rect(x - 5, y + 1, 11, 2, '#766773');
    this.glow(x, y - 3, 44, color, 0.46, 0.03);
  }

  poly(color: string, points: readonly Point[]): void {
    const top = Math.min(...points.map(([, y]) => y));
    const bottom = Math.max(...points.map(([, y]) => y));
    for (let y = top; y < bottom; y++) {
      const crossings: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i]!;
        const [x1, y1] = points[(i + 1) % points.length]!;
        if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) crossings.push(x0 + (y - y0) * (x1 - x0) / (y1 - y0));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        const from = Math.ceil(crossings[i]!);
        this.p.rect(from, y, Math.ceil(crossings[i + 1]!) - from, 1, color);
      }
    }
  }

  planks(x: number, y: number, w: number, h: number): void {
    this.p.rect(x, y, w, h, '#36303f');
    for (let row = 0; row < h - 3; row += 11) {
      this.p.rect(x, y + row + 1, w, 1, '#514352');
      for (let i = 0; i < 8; i++) {
        const px = Math.round(hash2(x + i, y + row, 7) * (w - 10));
        const py = 2 + Math.floor(hash2(x + i, y + row, 8) * 7);
        this.p.rect(x + px, y + row + py, 5, 1, i % 2 ? '#413645' : '#302c3c');
      }
    }
  }
}

function watchGully(a: Architecture): void {
  const p = a.p;
  // На дне старый водоспуск: ледяные потёки сходятся к вороту, берег оставляет сухую площадку для удара.
  a.poly('#34455f', [[19, 59], [53, 78], [65, 113], [87, 132], [102, 175], [155, 224], [143, 240], [16, 240]]);
  a.poly('#40536b', [[19, 80], [54, 103], [69, 139], [95, 161], [101, 189], [148, 233], [99, 240], [44, 199], [19, 164]]);
  a.poly('#576d82', [[19, 81], [54, 103], [69, 139], [95, 161], [101, 189], [146, 233], [136, 226], [90, 193], [82, 169], [58, 149], [44, 114]]);
  a.poly('#8ea6b8', [[39, 100], [54, 102], [67, 138], [94, 161], [100, 185], [92, 171], [72, 153], [59, 148], [54, 123]]);
  a.poly('#3b4b62', [[464, 46], [410, 84], [388, 138], [338, 156], [308, 194], [259, 240], [464, 240]]);
  a.poly('#4e6178', [[461, 54], [425, 84], [405, 135], [353, 162], [334, 185], [290, 230], [316, 208], [353, 190], [370, 173], [421, 144], [446, 110], [464, 105]]);
  // Балки и контрфорсы под навесом, в который уходит решётка.
  a.poly('#293344', [[315, 179], [370, 150], [475, 150], [475, 177], [319, 187]]);
  p.line(316, 178, 371, 150, '#a5b7cc', 2);
  p.line(371, 149, 453, 149, snow, 2);
  a.beam(339, 176, 339, 240, 9);
  a.beam(439, 168, 439, 240, 9, iron);
  a.beam(340, 201, 369, 177, 6);
  a.beam(342, 176, 462, 176, 9, iron);
  a.footing(339, 240);
  a.lamp(424, 193);
  a.beam(215, 238, 304, 238, 4, iron);
  a.beam(304, 238, 339, 220, 4, iron);
  p.rect(195, 236, 43, 4, '#707d85');
  p.rect(195, 236, 43, 1, '#b7b8ad');
  for (const x of [198, 233, 304, 338]) a.bolt(x, 236 - (x === 338 ? 15 : 0));
}

function watchBoard(a: Architecture): void {
  const p = a.p;
  // Дежурная в штольне: стол, вешалка дозорного и отдельный подъём к приводу заслонки.
  a.planks(24, 129, 173, 111);
  a.beam(27, 129, 27, 240, 10);
  a.beam(190, 129, 190, 240, 10);
  a.beam(25, 129, 191, 129, 10);
  a.beam(28, 148, 49, 129, 5);
  a.beam(171, 129, 189, 148, 5);
  p.rect(47, 164, 57, 34, '#272c39');
  p.rect(49, 165, 53, 29, '#514e5f');
  a.poly('#9c928a', [[55, 188], [66, 171], [81, 176], [98, 171], [97, 187], [75, 192]]);
  p.line(61, 185, 71, 179, '#61596a');
  p.line(71, 179, 89, 183, '#61596a');
  p.set(89, 183, '#e1b07a');
  a.beam(149, 171, 178, 171, 4);
  for (const x of [155, 169]) {
    p.rect(x, 174, 7, 12, '#74505b');
    p.rect(x - 2, 179, 4, 5, '#74505b');
    p.rect(x, 184, 7, 2, '#a27976');
  }
  a.lamp(121, 156);
  a.trestle(197, 246, 212, 240);
  a.trestle(261, 332, 180, 240);
  a.rail(260, 330, 176, timber);
  a.beam(350, 146, 350, 240, 10);
  a.beam(350, 195, 397, 145, 6);
  a.planks(361, 49, 90, 94);
  a.beam(357, 51, 357, 144, 8, iron);
  a.beam(452, 51, 452, 144, 8, iron);
  a.beam(358, 52, 452, 52, 9, iron);
  a.beam(402, 54, 402, 121, 5, copper);
  p.circle(403, 61, 9, '#37303d');
  p.circle(403, 61, 7, '#8f7661', false);
  a.bolt(403, 61);
  a.lamp(428, 93);
}

function reliefLedge(a: Architecture): void {
  const p = a.p;
  // Галереи прижаты к склону. Посты нижних настилов несут ферму верхнего люка.
  a.poly('#414b61', [[313, 0], [374, 21], [409, 18], [461, 56], [464, 240], [316, 240], [335, 184], [313, 139], [324, 111], [297, 65]]);
  a.poly('#546479', [[366, 33], [414, 23], [463, 55], [462, 66], [415, 45], [390, 70], [357, 91], [335, 141], [347, 176], [325, 228], [313, 239], [332, 183], [313, 139], [324, 109]]);
  a.trestle(110, 219, 197, 240);
  a.trestle(172, 285, 149, 240);
  a.trestle(183, 307, 85, 144, iron);
  a.trestle(183, 307, 35, 85, iron);
  a.rail(116, 208, 192);
  a.rail(176, 227, 144);
  a.beam(179, 30, 314, 30, 7, iron);
  a.beam(219, 28, 219, 6, 5, iron);
  a.beam(269, 28, 269, 6, 5, iron);
  a.beam(308, 74, 362, 62, 7, iron);
  a.beam(307, 122, 361, 66, 5, iron);
  p.circle(235, 36, 5, '#383240');
  p.circle(235, 36, 3, '#9c8977', false);
  p.circle(362, 61, 7, '#283044');
  p.circle(362, 61, 4, '#978379', false);
  a.lamp(166, 124);
}

function reliefWinch(a: Architecture): void {
  const p = a.p;
  // Портал над шахтой и ролик на консоли; крыша прикрывает барабан и выпуск троса.
  a.planks(62, 123, 158, 98);
  a.poly('#374355', [[45, 129], [88, 101], [279, 77], [329, 81], [361, 112], [36, 142]]);
  a.poly('#4f6274', [[43, 128], [85, 100], [279, 75], [330, 80], [351, 100], [313, 93], [107, 119]]);
  p.line(44, 127, 86, 100, snow, 2);
  p.line(86, 100, 279, 75, snow, 2);
  p.line(279, 75, 330, 80, '#829ab0', 2);
  for (let x = 91; x < 325; x += 24) {
    const ridge = x < 279 ? 100 - Math.floor((x - 86) * 25 / 193) : 75 + Math.floor((x - 279) / 10);
    p.line(x, ridge + 3, x - 19, ridge + 27, '#475569');
    p.line(x + 1, ridge + 4, x - 17, ridge + 27, '#5e6e80');
  }
  a.beam(63, 136, 63, 240, 10);
  a.beam(204, 122, 204, 240, 10, iron);
  a.beam(306, 108, 306, 240, 10, iron);
  a.beam(205, 117, 308, 107, 8, iron);
  a.beam(208, 150, 239, 114, 6, iron);
  a.beam(304, 143, 274, 109, 6, iron);
  a.footing(63, 240);
  a.footing(204, 240, iron);
  a.footing(306, 240, iron);
  p.circle(247, 90, 10, '#252938');
  p.circle(247, 90, 8, '#7f7880', false);
  p.circle(247, 90, 2, '#c1a38b');
  a.beam(268, 111, 268, 240, 4, iron);
  for (const y of [135, 165, 196, 224]) a.bolt(268, y);
  a.trestle(279, 330, 149, 240, iron);
  a.rail(280, 332, 144);
  a.lamp(119, 167);
  a.lamp(323, 126);
  for (const x of [46, 446]) {
    a.beam(x, 169, x, 240, 7, iron);
    a.beam(x - 18, 173, x + 17, 173, 9, iron);
    a.bolt(x, 173);
  }
}

function reliefShelter(a: Architecture): void {
  const p = a.p;
  // Тамбур слева, печь в середине и нары у дальней стены.
  a.planks(64, 129, 351, 111);
  a.poly('#4d4250', [[33, 136], [87, 101], [414, 104], [450, 140], [416, 142], [397, 122], [93, 123], [61, 145]]);
  a.beam(86, 107, 409, 108, 9);
  a.beam(51, 137, 89, 107, 7);
  a.beam(410, 108, 442, 138, 7);
  for (const x of [64, 161, 310, 414]) {
    a.beam(x, 133, x, 240, 10);
    a.beam(x, 153, x + (x === 414 ? -19 : 19), 130, 5);
    a.footing(x, 240);
  }
  a.beam(63, 130, 416, 130, 8);
  p.rect(177, 149, 124, 91, '#464456');
  for (let row = 0; row < 6; row++) {
    const y = 150 + row * 15;
    p.rect(178, y, 122, 1, '#262835');
    p.rect(178, y + 1, 122, 1, '#645767');
    for (let x = 184 + (row % 2) * 11; x < 298; x += 22) p.rect(x, y, 1, 15, '#353342');
  }
  a.beam(275, 195, 275, 92, 8, iron);
  a.beam(275, 93, 297, 71, 8, iron);
  a.beam(297, 71, 297, 17, 8, iron);
  for (const y of [127, 151, 180]) p.rect(269, y, 13, 3, '#6a6470');
  a.beam(327, 167, 327, 237, 6);
  a.beam(398, 167, 398, 237, 6);
  for (const y of [184, 218]) {
    a.beam(324, y, 401, y, 7);
    p.rect(331, y - 8, 63, 5, '#645568');
    p.rect(339, y - 10, 33, 6, '#7b5667');
    p.rect(379, y - 9, 15, 5, '#a49497');
  }
  a.beam(79, 187, 143, 187, 7);
  for (const x of [91, 117, 134]) {
    p.rect(x, 192, 2, 17, '#a38e83');
    p.rect(x - 3, 196, 7, 10, '#65566a');
  }
  a.lamp(82, 167, '#c5b0a4');
}

function returnVane(a: Architecture): void {
  const p = a.p;
  a.poly('#424963', [[463, 23], [434, 60], [446, 102], [399, 130], [376, 170], [344, 189], [320, 237], [464, 241]]);
  a.poly('#555e75', [[462, 65], [454, 113], [416, 140], [388, 185], [352, 204], [341, 240], [315, 240], [338, 194], [367, 172], [391, 131], [431, 106]]);
  a.trestle(113, 167, 197, 240);
  a.trestle(267, 315, 197, 240, iron);
  a.trestle(173, 228, 117, 240);
  a.beam(173, 142, 228, 142, 6);
  a.beam(225, 175, 174, 235, 5);
  a.trestle(299, 342, 149, 240, iron);
  a.beam(335, 80, 430, 80, 7, iron);
  a.beam(337, 84, 385, 146, 7, iron);
  a.beam(377, 83, 377, 150, 7, iron);
  a.rail(324, 359, 80);
  a.rail(301, 349, 144);
  // Контровые ванты заканчиваются на соседних опорах, ниже полотна остаётся проход.
  p.line(201, 44, 171, 111, '#7b6e76');
  p.line(201, 44, 227, 112, '#7b6e76');
  a.bolt(171, 111);
  a.bolt(227, 112);
  a.lamp(367, 59);
}

const rooms: Record<string, RoomArt> = {
  p_watch_gully: watchGully,
  p_watch_board: watchBoard,
  p_relief_ledge: reliefLedge,
  p_relief_winch: reliefWinch,
  p_relief_shelter: reliefShelter,
  p_return_vane: returnVane,
};

export function pamirArchitecture(id: string): ((ctx: CanvasRenderingContext2D, glows: RoomGlow[]) => void) | undefined {
  const paint = rooms[id];
  if (!paint) return undefined;
  return (ctx, glows) => {
    const art = new Architecture(glows);
    paint(art);
    ctx.drawImage(art.p.toCanvas(), 0, 0);
  };
}
