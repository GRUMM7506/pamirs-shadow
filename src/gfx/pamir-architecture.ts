/** Средний план памирских помещений. Размеры опор привязаны к настилам и проёмам комнаты. */
import { TILE } from '../config';
import { CELL_H, CELL_W } from '../world/room';
import { isAuthoredReliefShelter,RELIEF_SHELTER_LAYOUT as S } from '../world/expedition-relief-shelter';
import { isAuthoredReturnVane,RETURN_VANE_LAYOUT as V } from '../world/expedition-return-vane';
import { isAuthoredReliefWinch, RELIEF_WINCH_LAYOUT as R } from '../world/expedition-relief-winch';
import { KISHLAK_TREADS } from '../world/expedition-kishlak';
import { isAuthoredWindLedge, WIND_LEDGE_TREADS, WIND_LEDGE_VAULT_TREADS } from '../world/expedition-wind-ledge';
import { isAuthoredWatchBoard, WATCH_BOARD_LAYOUT as B } from '../world/expedition-watch-board';
import type { RoomDef } from '../world/room';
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
  readonly p: Pix;
  constructor(private readonly glows: RoomGlow[], height = CELL_H * TILE, width = CELL_W * TILE) {
    this.p = new Pix(width, height);
  }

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

/** Back the actual one-way braces at both bends. No decorations in the
 * covered cache, beyond the ice wall, or at an unbuilt shrine shaft. */
export function expeditionWindLedgeArchitecture(d: RoomDef): ((ctx: CanvasRenderingContext2D, glows: RoomGlow[]) => void) | undefined {
  if (!isAuthoredWindLedge(d)) return undefined;
  return (ctx, glows) => {
    const a = new Architecture(glows, 65 * TILE, d.w * CELL_W * TILE);
    const x = (t: number) => t * TILE;
    for (const [l, r, f] of WIND_LEDGE_TREADS) {
      const floor = x(f), left = x(l) + 5, guide = x(r + 1) - 6;
      if (f >= 36) {
        const footing = x(48);
        a.beam(left, floor + 2, left + 5, footing, 5, iron);
        a.beam(left + 5, footing - 7, guide, floor + 3, 3, iron);
        a.footing(left + 5, footing, iron);
      } else {
        const west = l < 40;
        const anchor = x(west ? 31 : 53);
        a.beam(west ? guide : left, floor + 4, anchor, floor + 39, 4, iron);
        a.beam(anchor, floor + 24, anchor, floor + 43, 5, iron);
        a.bolt(anchor, floor + 38);
      }
      a.bolt(left, floor + 4);
      a.bolt(guide, floor + 4);
    }
    // The old concealed vault has a backed service stair rather than
    // floating steps and an outdoor sky seen through solid mountain.
    a.poly('#293047', [[x(16),x(49)],[x(28),x(49)],[x(28),x(64)],[x(12),x(64)],[x(12),x(58)],[x(16),x(57)]]);
    for (let y=x(50);y<x(64);y+=9) {
      const start = y < x(58) ? x(16) : x(12);
      a.p.line(start,y,x(28),y,'#38405a');
      a.p.line(start,y+1,x(28),y+1,'#242b40');
      for (let xx=start+4+(y%19);xx<x(28)-4;xx+=32)
        a.p.line(xx,y,xx+1,y+8,'#242b40');
    }
    const upright=x(24)-4;
    a.beam(upright,x(50),upright,x(64),5);
    a.footing(upright,x(64));
    for (const [l,r,f] of WIND_LEDGE_VAULT_TREADS) {
      const y=x(f),left=x(l)+5,right=x(r+1)-6;
      a.beam(left,y+4,upright,y+21,4);
      a.bolt(left,y+4);
      a.bolt(right,y+4);
    }
    // Cold glaze stops at the sheltered rim; a small protected lamp
    // gives the player a destination without pointing to the roof variant.
    a.beam(x(12), x(12), x(30), x(12), 3);
    a.lamp(x(12) + 4, x(10), '#dfb484');
    ctx.drawImage(a.p.toCanvas(), 0, 0);
  };
}

/** The larger Expedition post is bolted to its own live walkways, not to
 * the legacy one-screen floor. Only the occupied upper strip needs paint. */
export function expeditionWatchBoardArchitecture(d: RoomDef): ((ctx: CanvasRenderingContext2D, glows: RoomGlow[]) => void) | undefined {
  if (!isAuthoredWatchBoard(d)) return undefined;
  return (ctx, glows) => {
    const f = B.rest[1] * TILE;
    const a = new Architecture(glows, f + TILE, d.w * CELL_W * TILE);
    const p = a.p;
    const x = (t: number) => t * TILE;
    a.planks(x(6), x(21), x(18), x(7));
    a.beam(x(6), x(21), x(6), f, 9);
    a.beam(x(23) + 5, x(21), x(23) + 5, f, 9);
    a.beam(x(6), x(21), x(23) + 5, x(21), 9);
    a.beam(x(6), x(23), x(8), x(21), 5);
    a.beam(x(21), x(21), x(23) + 5, x(23), 5);
    a.footing(x(6), f);
    a.footing(x(23) + 5, f);
    // An empty peg and the absent guard’s mittens are legible beside the book.
    a.beam(x(10), f - 56, x(13), f - 56, 4);
    for (const px of [x(10) + 8, x(11) + 5]) {
      p.rect(px + 2, f - 56, 3, 7, '#a07a66');
      p.set(px + 2, f - 54, '#c0a691');
      p.rect(px, f - 52, 8, 12, '#754951');
      p.rect(px - 3, f - 48, 5, 5, '#754951');
      p.rect(px, f - 42, 8, 3, '#a47570');
    }
    p.set(x(12) + 10, f - 54, '#d4aa7e');
    const pipeLeft = x(B.ledger[0]) + 8 - 40;
    a.beam(pipeLeft, x(21), pipeLeft, f - 83, 6, copper);
    a.bolt(pipeLeft, f - 85);
    // Low waiting bench over the main floor; never looks like a climbable ledge.
    a.beam(x(8), f - 9, x(13), f - 9, 4);
    a.beam(x(8) + 4, f - 9, x(8) + 4, f, 3);
    a.beam(x(13) - 4, f - 9, x(13) - 4, f, 3);
    a.lamp(x(19) + 4, f - 28);
    for (const [l,r,step] of [B.westStair, B.upper, B.eastStair]) {
      const left = x(l) + 7, right = x(r + 1) - 7, top = x(step);
      a.trestle(left, right, top - 2, f, iron);
    }
    const hx = x(B.handle[0]) + 8, head = x(B.upper[2]);
    // The handle visibly links into the ceiling rather than pulling empty air.
    a.beam(hx + 26, head - 95, hx + 26, head - 16, 6, copper);
    a.beam(hx + 5, head - 16, hx + 26, head - 16, 5, copper);
    a.bolt(hx + 26, head - 71);
    a.lamp(hx + 54, head - 34);
    ctx.drawImage(p.toCanvas(), 0, 0);
  };
}

/** Fixed truss and receiving deck behind the actual moving sled. */
export function expeditionReliefWinchArchitecture(d: RoomDef): ((ctx: CanvasRenderingContext2D, glows: RoomGlow[]) => void) | undefined {
  if (!isAuthoredReliefWinch(d)) return undefined;
  return (ctx, glows) => {
    const a = new Architecture(glows, d.h * CELL_H * TILE, d.w * CELL_W * TILE);
    const x = (t: number) => t * TILE;
    const crankX=x(R.crank[0]), floor=x(R.crank[1]+1), pulleyX=crankX+103, pulleyY=x(R.crank[1])-134;
    const receiving=x(R.arrival[2]);
    a.planks(x(22),x(22),x(22),x(3));
    a.beam(x(21),x(23),x(44),x(23),8,iron);
    for (const tx of [21,30,44]) {
      const height = tx < 40 ? floor : receiving;
      a.beam(x(tx), x(23), x(tx), height, 8);
      a.footing(x(tx), height);
      a.beam(x(tx)-14, x(23), x(tx), x(23)+15, 4);
    }
    a.beam(pulleyX, x(13), pulleyX, pulleyY+10, 9, iron);
    a.beam(x(35), x(14), pulleyX, pulleyY-9, 5, iron);
    a.p.circle(pulleyX,pulleyY,9,'#242532');
    a.p.circle(pulleyX,pulleyY,6,'#966d54',false);
    a.bolt(pulleyX,pulleyY);
    a.rail(x(34),x(44),receiving,iron);
    a.lamp(x(37),receiving-29);
    a.lamp(crankX-34,floor-33);
    ctx.drawImage(a.p.toCanvas(), 0, 0);
  };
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

/** Kept separate from the archive room: the stove is really below the grating. */
export function expeditionReliefShelterArchitecture(d:RoomDef):((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined {
  if(!isAuthoredReliefShelter(d))return undefined;
  return (ctx,glows)=>{
    const a=new Architecture(glows,d.h*CELL_H*TILE,d.w*CELL_W*TILE),x=(t:number)=>t*TILE;
    const [left,right,deck]=S.hatch,l=x(left),r=x(right+1),top=x(deck),floor=x(S.stove[1]+1);
    a.beam(l-3,top,l-3,floor,6,iron);
    a.beam(r+3,top,r+3,x(20),6,iron);
    for(const f of [11,14,17,20,23]){
      a.beam(l-3,x(f)+14,l+19,x(f)+5,3,iron);
      a.bolt(l-2,x(f)+12);
    }
    a.rail(x(28),l,top,iron);a.rail(r,x(47),top,iron);
    a.planks(x(42),x(21),x(12),x(5));
    for(const t of [42,53.6]){
      a.beam(x(t),x(21),x(t),floor,6);
      a.footing(x(t),floor);
    }
    a.beam(x(42),x(21),x(53.6),x(21),5);
    a.beam(x(43.1),x(21),x(43.1),x(22.3),3,iron);
    a.lamp(x(43.1),x(22.45),'#dcb985');
    ctx.drawImage(a.p.toCanvas(),0,0);
  };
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

/** The rebuilt ledge uses the actual two banks, not the old room's phantom decks. */
export function expeditionReturnVaneArchitecture(d:RoomDef):((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined {
  if(!isAuthoredReturnVane(d))return undefined;
  return (ctx,glows)=>{
    const a=new Architecture(glows,d.h*CELL_H*TILE,d.w*CELL_W*TILE),x=(t:number)=>t*TILE;
    a.rail(x(5),x(16),x(11),iron);
    a.rail(x(32),x(33.8),x(9),iron);
    a.rail(x(37),x(41),x(9),iron);
    const [wl,wr,wf]=V.westBrace,[el,er,ef]=V.eastBrace;
    a.beam(x(wr+.7),x(wf)+3,x(wl)-3,x(wf+2),4,iron);
    a.bolt(x(wl)-3,x(wf+2)-3);
    a.beam(x(el)+5,x(ef)+3,x(er+1.12),x(ef+1.5),4,iron);
    a.bolt(x(er+1.12)-2,x(ef+1.5));
    a.lamp(x(14),x(11)-34);
    a.lamp(x(39),x(9)-39);
    ctx.drawImage(a.p.toCanvas(),0,0);
  };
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

function starEaves(a: Architecture): void {
  const p = a.p;
  // Купол со стоячими фальцами и усиленным пазом заслонки.
  const cx = 174;
  const base = 147;
  const radius = 131;
  const height = 116;
  for (let y = base - height; y < base; y++) {
    const k = (base - y) / height;
    const width = Math.floor(radius * Math.sqrt(1 - k * k));
    for (let x = -width; x <= width; x++) {
      const light = (x + width) / (2 * width + 1);
      const grit = hash2(cx + x, y, 384);
      const tone = light < 0.19 ? '#5b6b7b' : light < 0.56 ? '#4b5d70' : light < 0.82 ? '#3c4e62' : '#344357';
      p.set(cx + x, y, grit < 0.08 ? '#546277' : tone);
    }
    if (y < base - 11) {
      p.set(cx - width, y, '#a5b4bd');
      p.set(cx - width + 1, y, '#899daa');
      p.set(cx + width, y, '#657887');
    }
    for (const groove of [-0.78, -0.44, 0.04, 0.54, 0.83]) {
      const x = cx + Math.round(width * groove);
      p.set(x, y, '#344354');
      p.set(x - 1, y, '#677887');
    }
    const track = cx + Math.round(width * 0.35);
    for (let x = track - 10; x <= track + 11 && Math.abs(x - cx) < width; x++) p.set(x, y, '#303b4e');
    if (width > 22) p.set(track + 12, y, '#81909c');
  }
  p.rect(44, base, 262, 37, '#384353');
  p.rect(43, base - 3, 263, 5, '#718193');
  p.rect(43, base + 2, 263, 3, '#2a3448');
  for (let x = 59; x < 299; x += 30) {
    p.rect(x, 158, 13, 10, '#303c51');
    p.rect(x + 1, 158, 11, 1, '#677885');
  }
  // Vents and dome supports carry the galleries back into rock. Gold sleeves identify the two belays.
  a.beam(202, 51, 200, 67, 4, copper);
  a.beam(200, 51, 271, 43, 6, iron);
  a.beam(268, 43, 296, 48, 5, iron);
  a.beam(296, 49, 296, 54, 4, copper);
  a.beam(274, 67, 296, 49, 4, iron);
  a.bolt(202, 52);
  a.bolt(270, 43);
  a.bolt(296, 48);
  a.beam(123, 145, 123, 240, 9, iron);
  a.trestle(108, 190, 196, 240, iron);
  a.trestle(261, 309, 196, 240, iron);
  a.trestle(292, 341, 164, 240, iron);
  a.beam(357, 116, 367, 166, 7, iron);
  a.beam(333, 114, 366, 163, 5, iron);
  a.rail(326, 365, 112);
  a.lamp(79, 126, '#c4b89c');
}

function starShutter(a: Architecture): void {
  const p = a.p;
  // Панели ветрового экрана у нижней дорожки; слева открыт обзор назад к куполу.
  a.poly('#3c4c63', [[23, 115], [67, 80], [154, 71], [214, 85], [287, 54], [366, 56], [455, 87], [452, 110], [377, 85], [292, 82], [216, 113], [77, 102], [23, 136]]);
  p.line(35, 111, 69, 83, '#8498a9');
  p.line(69, 83, 154, 74, '#8194a8');
  p.line(154, 74, 215, 89, '#687f94');
  p.line(215, 88, 285, 57, '#adbac6');
  p.line(285, 57, 367, 59, '#8c9eab');
  p.line(367, 59, 449, 88, '#677e91');
  for (const x of [40, 222, 340, 425]) {
    a.beam(x, x < 100 ? 113 : x < 300 ? 108 : 96, x, 192, 7, iron);
    a.footing(x, 192, iron);
  }
  a.trestle(119, 164, 132, 192, iron);
  a.trestle(180, 228, 163, 192, iron);
  a.beam(244, 142, 325, 142, 8, iron);
  a.beam(246, 145, 241, 192, 7, iron);
  a.beam(325, 145, 335, 192, 7, iron);
  a.beam(245, 185, 262, 143, 5, iron);
  a.beam(331, 183, 312, 143, 5, iron);
  a.footing(241, 192, iron);
  a.footing(335, 192, iron);
  a.planks(343, 107, 78, 85);
  a.beam(342, 107, 342, 192, 6, iron);
  a.beam(420, 101, 420, 192, 6, iron);
  // Кожух троса и пружинный барабан над проёмом.
  a.beam(290, 148, 290, 122, 4, copper);
  a.beam(290, 122, 439, 122, 4, copper);
  a.beam(440, 122, 451, 147, 4, copper);
  for (const x of [310, 363, 406, 439]) a.bolt(x, 122);
  a.beam(438, 151, 467, 151, 10, iron);
  a.beam(443, 157, 443, 192, 5, iron);
  a.beam(466, 157, 466, 192, 5, iron);
  p.circle(452, 151, 7, '#303747');
  p.circle(452, 151, 5, '#a59587', false);
  a.lamp(448, 140);
}

function starBeacon(a: Architecture): void {
  const p = a.p;
  // Окно в перевал режет тёмную камеру на два объёма: механика линзы и лестница к ней.
  a.poly('#36465e', [[304, 108], [304, 63], [334, 35], [434, 35], [464, 62], [464, 108]]);
  a.poly('#445671', [[310, 104], [310, 65], [338, 41], [434, 41], [457, 66], [457, 104]]);
  a.poly('#566982', [[310, 92], [331, 81], [344, 86], [367, 61], [392, 86], [403, 77], [432, 89], [457, 83], [457, 105], [309, 105]]);
  a.poly('#93a2b0', [[350, 78], [367, 61], [385, 81], [373, 75], [370, 79], [364, 69], [359, 76]]);
  for (const [x, y] of [[337, 47], [352, 58], [389, 52], [413, 48], [443, 67], [331, 65], [420, 71]] as const) p.set(x, y, '#bac0c0');
  for (const x of [320, 449]) a.beam(x, 61, x, 112, 7, copper);
  a.beam(328, 39, 440, 39, 7, copper);
  a.beam(306, 62, 329, 39, 7, copper);
  a.beam(439, 39, 462, 60, 7, copper);
  a.beam(306, 106, 463, 106, 8, iron);
  a.beam(388, 41, 388, 107, 5, iron);
  a.beam(423, 42, 423, 105, 3, iron);
  a.trestle(168, 214, 181, 224);
  a.trestle(230, 306, 149, 224, iron);
  a.rail(234, 304, 144);
  a.beam(321, 118, 321, 222, 9, iron);
  a.beam(321, 176, 352, 120, 6, iron);
  a.planks(66, 123, 71, 65);
  a.beam(62, 130, 62, 192, 7);
  a.beam(141, 125, 141, 192, 7);
  a.beam(62, 124, 141, 124, 7);
  // Отметки в журнале наблюдений: один большой огонь наверху, два малых в долине.
  p.rect(76, 143, 43, 24, '#82716d');
  p.rect(78, 144, 39, 21, '#b2a292');
  p.line(81, 160, 97, 149, '#686172');
  p.line(97, 149, 112, 162, '#686172');
  p.rect(95, 147, 4, 3, '#c98350');
  p.rect(107, 159, 2, 2, '#895947');
  p.rect(112, 161, 2, 2, '#895947');
  a.lamp(126, 157, '#e4b88e');
  a.lamp(292, 119, '#bab6a9');
}

function watchSaddle(a: Architecture): void {
  const p = a.p;
  // The station is built into a lee cleft, not across the sky gap.
  a.poly('#47546e', [[479, 34], [451, 65], [458, 100], [424, 137], [437, 185], [407, 214], [386, 240], [479, 240]]);
  a.poly('#626f88', [[479, 52], [469, 87], [452, 116], [434, 152], [435, 181], [416, 211], [399, 240], [388, 240], [418, 197], [424, 139], [458, 101]]);
  a.poly('#485369', [[0, 99], [49, 137], [67, 168], [52, 208], [70, 240], [0, 240]]);
  a.poly('#a7b8cd', [[0, 99], [49, 137], [67, 168], [45, 156], [33, 134], [0, 117]]);
  a.trestle(136, 224, 192, 240, timber);
  a.rail(134, 228, 192, timber);
  a.trestle(330, 432, 144, 240, iron);
  a.rail(330, 437, 144, iron);
  a.beam(430, 120, 374, 92, 5, iron);
  a.beam(374, 92, 313, 101, 4, iron);
  a.bolt(374, 92);
  a.bolt(313, 101);
  a.beam(200, 220, 200, 240, 5);
  a.beam(376, 119, 376, 144, 5, iron);
  a.lamp(51, 217, '#cab291');
  // A short woven wind ribbon wraps around the upper reflector's support.
  for (let j = 0; j < 24; j++) {
    const y = 128 + Math.round(Math.sin(j * 0.18) * 3) + (j >> 3);
    p.line(377 + j, y, 377 + j, y + 6, j % 7 < 3 ? '#884f56' : '#ae6864');
    if (j < 20) p.set(377 + j, y + 1, '#d1a795');
  }
}

function kishlakTrestles(a: Architecture): void {
  const posts: Material = ['#282c3e', '#494257', '#6d677b'];
  const rock = 29 * TILE;
  for (const [l, r, row] of KISHLAK_TREADS) {
    const y = row * TILE + 11;
    const left = l * TILE + 10, right = (r + 1) * TILE - 8;
    if (row === 26) {
      // The bottom staging rests on the valley floor.
      a.trestle(left + 3, right - 3, y, 28 * TILE, posts);
    } else if (row === 8) {
      // The shop stands on a timber porch bolted to the stone terrace.
      const shoulder = l * TILE - 4;
      a.beam(shoulder, y, right + 5, y, 5, posts);
      a.beam(shoulder, y + 19, right, y, 5, posts);
      a.bolt(right - 2, y);
    } else if (row === 14) {
      // The highest long shelf bears onto the stepped left cliff.
      const bedrock = 20 * TILE + 11;
      a.beam(bedrock, y + 18, right - 8, y, 5, posts);
      a.beam(bedrock, y, right, y, 5, posts);
      a.bolt(left, y + 2);
    } else {
      a.beam(left, y, rock + 2, y, 5, posts);
      a.beam(left + 7, y, rock + 2, y + 27, 4, posts);
      a.bolt(left + 8, y + 1);
      a.bolt(rock - 3, y + 22);
    }
  }
}

const rooms: Record<string, RoomArt> = {
  p_watch_gully: watchGully,
  p_watch_board: watchBoard,
  p_relief_ledge: reliefLedge,
  p_relief_winch: reliefWinch,
  p_relief_shelter: reliefShelter,
  p_return_vane: returnVane,
  p_watch_saddle: watchSaddle,
  p_star_eaves: starEaves,
  p_star_shutter: starShutter,
  p_star_beacon: starBeacon,
};

export function pamirArchitecture(id: string, expedition = false): ((ctx: CanvasRenderingContext2D, glows: RoomGlow[]) => void) | undefined {
  const village = expedition && id === 'p_kishlak';
  const paint = village ? kishlakTrestles : rooms[id];
  if (!paint) return undefined;
  return (ctx, glows) => {
    const art = new Architecture(glows, CELL_H * TILE * (village ? 2 : 1));
    paint(art);
    ctx.drawImage(art.p.toCanvas(), 0, 0);
  };
}
