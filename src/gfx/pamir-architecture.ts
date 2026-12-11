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

const rooms: Record<string, RoomArt> = {
  p_watch_gully: watchGully,
  p_watch_board: watchBoard,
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
