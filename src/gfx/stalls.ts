/**
 * Прилавки четырёх лавок: навес, столбы, ковёр за спиной — позади продавца; прилавок с товаром — перед ним.
 * У каждой лавки свой характер: городская лавка Мирзо, лодка Саодат, ящики копателя Вагиза, тюки каравана Гулбек.
 * Запекаются один раз; в кадре — два drawImage и пара искорок на товаре.
 */
import { mix } from './canvas';
import { Pix } from './pixels';

export const STALL_W = 84;
export const STALL_H = 58;
/** Опора: середина прилавка на уровне земли. */
export const STALL_CX = 42;
export const STALL_FY = 57;

export interface Stall {
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** Точки, где поблёскивает товар (относительно опоры). */
  glints: { x: number; y: number }[];
  /** Где висит фонарь (относительно опоры). */
  lamp: { x: number; y: number };
}

const OUT = '#0d0716';
const cache = new Map<string, Stall>();

function shade(hex: string, k: number): string {
  return mix('#000000', hex, k);
}
const lit = (hex: string, k: number): string => mix(hex, '#fff0d0', k);

export function stallArt(shop: string, awning: string, cloth: string): Stall {
  const hit = cache.get(shop);
  if (hit) return hit;
  const back = new Pix(STALL_W, STALL_H);
  const front = new Pix(STALL_W, STALL_H);
  const X = STALL_CX;
  const G = STALL_FY;
  const glints: { x: number; y: number }[] = [];
  const wood = shop === 'ruins' ? '#6a5038' : '#6a4024';
  const woodL = lit(wood, 0.25);
  const woodD = shade(wood, 0.7);
  const left = X - 36;
  const right = X + 35;
  const roofY = G - 52;

  // ── столбы ──
  for (const px of [left + 2, right - 3]) {
    for (let y = roofY + 4; y <= G; y++) {
      back.set(px, y, wood);
      back.set(px + 1, y, woodD);
    }
    back.set(px, G - 1, woodL);
  }

  // ── ковёр / полог за спиной ──
  if (shop === 'city' || shop === 'pamir') {
    const cx0 = left + 6;
    const cx1 = right - 6;
    const cy0 = roofY + 9;
    const cy1 = G - 16;
    const base = shade(cloth, 0.52);
    for (let y = cy0; y <= cy1; y++)
      for (let x = cx0; x <= cx1; x++) {
        let c = base;
        const edge = x === cx0 || x === cx1 || y === cy0 || y === cy1;
        const band = x === cx0 + 2 || x === cx1 - 2 || y === cy0 + 2 || y === cy1 - 2;
        if (edge) c = shade(cloth, 0.38);
        else if (band) c = (x + y) % 2 ? shade('#ffd46b', 0.7) : shade(cloth, 0.4);
        else {
          // медальоны сюзане
          const mx = (x - cx0 + 4) % 21;
          const my = (y - cy0 + 2) % 17;
          const d = Math.hypot(mx - 10, my - 8);
          if (d < 1.6) c = shade('#ffd46b', 0.75);
          else if (d < 3) c = shop === 'city' ? '#24306a' : '#24524a';
          else if (d < 4.3 && (mx + my) % 2 === 0) c = shade(cloth, 0.75);
        }
        back.set(x, y, c);
      }
    // тень продавца на ковре: узор не спорит с фигурой, она отделяется от фона
    for (let y = cy0 + 1; y < cy1; y++)
      for (let x = cx0 + 1; x < cx1; x++) {
        const e = ((x - STALL_CX) / 11) ** 2 + ((y - (G - 24)) / 17) ** 2;
        if (e > 1.15 || (e > 0.85 && (x + y) % 2)) continue;
        const [r, g, b] = back.rgbAt(x, y);
        back.set(x, y, [r * 0.58, g * 0.55, b * 0.62]);
      }
    // бахрома
    for (let x = cx0; x <= cx1; x += 2) back.set(x, cy1 + 1, '#ffd46b');
  } else if (shop === 'ruins') {
    // старая циновка и полка с черепками
    for (let y = roofY + 10; y <= G - 16; y++)
      for (let x = left + 6; x <= right - 6; x++)
        back.set(x, y, (x + y * 2) % 5 === 0 ? '#8a7048' : (x - y) % 7 === 0 ? '#5a4428' : '#6e5636');
    for (let x = left + 8; x <= right - 8; x++) back.set(x, G - 27, woodL);
    for (const [px, c] of [
      [left + 12, '#c8783a'],
      [left + 20, '#a8582a'],
      [right - 20, '#c8a060'],
      [right - 12, '#8a6a4a'],
    ] as const) {
      back.rect(px - 1, G - 32, 4, 5, c);
      back.rect(px, G - 33, 2, 1, shade(c, 0.7));
      back.set(px, G - 31, lit(c, 0.4));
    }
  } else {
    // озеро: сети и вяленая рыба на верёвке
    for (let y = roofY + 9; y <= G - 18; y++)
      for (let x = left + 6; x <= right - 6; x++)
        if ((x + y) % 4 === 0 || (x - y + 100) % 4 === 0) back.set(x, y, '#3a5a6a');
    for (let k = 0; k < 5; k++) {
      const fx = left + 12 + k * 12;
      back.set(fx, roofY + 13, '#c8c0b0');
      back.rect(fx - 1, roofY + 14, 3, 6, '#9ab0b8');
      back.set(fx, roofY + 15, '#2a2a3a');
      back.set(fx - 1, roofY + 20, '#9ab0b8');
      back.set(fx + 1, roofY + 20, '#9ab0b8');
    }
  }

  // ── навес ──
  for (let y = roofY; y < roofY + 6; y++)
    for (let x = left - 2; x <= right + 2; x++) {
      const stripe = Math.floor((x - left) / 5) % 2 === 0;
      let c = stripe ? awning : shop === 'ruins' ? '#8a7a5a' : '#f4ecd8';
      if (y === roofY) c = lit(c, 0.2);
      if (y === roofY + 5) c = shade(c, 0.75);
      if (
        shop === 'ruins' &&
        ((x * 7 + y * 3) % 23 === 0 || (x > left + 30 && x < left + 38 && y > roofY + 1))
      )
        c = '#9a6a3a'; // заплатки
      back.set(x, y, c);
    }
  // фестоны и кисти
  for (let x = left - 2; x <= right + 2; x++) {
    const k = (x - left + 200) % 5;
    const stripe = Math.floor((x - left) / 5) % 2 === 0;
    const c = shade(stripe ? awning : '#e8dcc8', 0.85);
    if (k > 0 && k < 4) back.set(x, roofY + 6, c);
    if (k === 2) {
      back.set(x, roofY + 7, c);
      back.set(x, roofY + 8, '#ffd46b');
    }
  }
  // подвешенный товар
  const hangs =
    shop === 'city'
      ? ['#ff7a5a', '#5ef0e0', '#ffd46b', '#c8a0ff', '#ff3d8b']
      : shop === 'pamir'
        ? ['#e8452a', '#ffd46b', '#c82a5a', '#e8452a']
        : shop === 'lake'
          ? ['#f4ecd8', '#ffb0a0', '#f4ecd8']
          : ['#c8a060', '#8a6a4a'];
  hangs.forEach((c, i) => {
    const hx = left + 9 + Math.round(((i + 0.5) * (right - left - 18)) / hangs.length);
    const len = 3 + ((i * 5) % 4);
    for (let k = 1; k <= len; k++) back.set(hx, roofY + 6 + k, '#8a7a6a');
    const hy = roofY + 7 + len;
    back.rect(hx - 1, hy, 3, 3, c);
    back.set(hx - 1, hy, lit(c, 0.5));
    glints.push({ x: hx - 1 - X, y: hy - G });
  });
  // фонарь у правого столба
  const lamp = { x: right - 7 - X, y: roofY + 12 - G };
  for (let k = 1; k < 4; k++) back.set(right - 7, roofY + 5 + k, '#3a3a3a');
  back.rect(right - 9, roofY + 9, 5, 5, '#8a5a1a');
  back.rect(right - 8, roofY + 10, 3, 3, '#ffd46b');
  back.set(right - 7, roofY + 11, '#fff4c8');
  back.outline(OUT);

  // ── прилавок ──
  const topY = G - 10;
  if (shop === 'lake') {
    // лодка на подпорках
    for (let y = topY; y <= G - 3; y++) {
      const inset = Math.max(0, Math.round((y - topY - 4) * 0.9));
      for (let x = left + 2 + inset; x <= right - 2 - inset; x++) {
        let c = (y - topY) % 3 === 0 ? '#7a4a24' : '#8a5a2a';
        if (y === topY) c = '#a8703a';
        if (y === topY + 2) c = '#2a8a9a';
        if (x === left + 2 + inset || x === right - 2 - inset) c = '#5a3418';
        front.set(x, y, c);
      }
    }
    for (const sx of [left + 12, right - 13])
      for (let y = G - 3; y <= G; y++) {
        front.set(sx, y, woodD);
        front.set(sx + 1, y, wood);
      }
    // название на борту — три точки-буквы
    for (let k = 0; k < 7; k++) front.set(X - 6 + k * 2, topY + 5, '#f4ecd8');
  } else if (shop === 'ruins') {
    // ящики
    for (const [bx, bw, bh] of [
      [left + 3, 22, 10],
      [left + 26, 22, 8],
      [left + 49, 20, 10],
    ] as const) {
      for (let y = G - bh; y <= G; y++)
        for (let x = bx; x < bx + bw; x++) {
          let c = (y - (G - bh)) % 4 === 0 ? '#7a5a38' : '#8a6a44';
          if (x === bx || x === bx + bw - 1 || y === G - bh) c = '#5a4024';
          if (x - bx === y - (G - bh) || bx + bw - 1 - x === y - (G - bh)) c = '#6a4a2c';
          front.set(x, y, c);
        }
    }
  } else if (shop === 'pamir') {
    // тюки с войлочным узором
    for (const [bx, bw, by] of [
      [left + 3, 24, G - 7],
      [left + 25, 22, G - 9],
      [left + 45, 26, G - 7],
    ] as const) {
      for (let y = by; y <= G; y++)
        for (let x = bx; x < bx + bw; x++) {
          const rx = (x - bx) / bw;
          if ((y === by && (rx < 0.1 || rx > 0.9)) || (y === G && (rx < 0.05 || rx > 0.95))) continue;
          let c = y === by ? lit(cloth, 0.2) : cloth;
          const my = (y - by) % 6;
          const mx = (x - bx) % 6;
          if (my === 3 && (mx === 1 || mx === 4)) c = '#e8452a';
          if ((my === 2 || my === 4) && (mx === 2 || mx === 3)) c = '#f4ecd8';
          if (rx > 0.85) c = shade(c, 0.75);
          front.set(x, y, c);
        }
    }
  } else {
    // городской прилавок: доска и ковёр
    for (let y = topY; y <= G; y++)
      for (let x = left + 1; x <= right - 1; x++) {
        let c = wood;
        if (y === topY) c = woodL;
        else if (y < topY + 6) {
          c = (x + y) % 6 < 3 ? cloth : shade(cloth, 0.85);
          if ((x + y * 3) % 6 === 0) c = '#ffd46b';
          if (y === topY + 5) c = (x & 1) === 0 ? '#ffd46b' : shade(cloth, 0.7);
        } else if (x % 9 === 0) c = woodD;
        front.set(x, y, c);
      }
  }
  // товар на прилавке
  const goods: [number, string][] =
    shop === 'city'
      ? [
          [left + 8, '#ff7a5a'],
          [left + 14, '#5ef0e0'],
          [right - 16, '#ffd46b'],
          [right - 10, '#c8a0ff'],
        ]
      : shop === 'lake'
        ? [
            [left + 10, '#ffb0a0'],
            [left + 16, '#f4ecd8'],
            [right - 16, '#9ae8ff'],
            [right - 10, '#ffd46b'],
          ]
        : shop === 'ruins'
          ? [
              [left + 8, '#c8783a'],
              [left + 15, '#ffd46b'],
              [right - 17, '#5ef0e0'],
              [right - 10, '#a8582a'],
            ]
          : [
              [left + 9, '#e8452a'],
              [left + 15, '#c82a5a'],
              [right - 17, '#ffd46b'],
              [right - 10, '#e8452a'],
            ];
  const gy = shop === 'ruins' ? G - 11 : shop === 'pamir' ? G - 8 : topY - 1;
  goods.forEach(([gx, c], i) => {
    const kind =
      shop === 'city'
        ? 'gem'
        : shop === 'lake'
          ? i < 2
            ? 'shell'
            : 'gem'
          : shop === 'ruins'
            ? i === 0 || i === 3
              ? 'pot'
              : 'gem'
            : i === 2
              ? 'gem'
              : 'fruit';
    if (kind === 'gem') {
      // амулет на подставке
      front.rect(gx, gy - 1, 3, 2, '#5a3418');
      front.rect(gx, gy - 4, 3, 3, c);
      front.set(gx, gy - 4, lit(c, 0.6));
      front.set(gx + 1, gy - 5, '#ffd46b');
      glints.push({ x: gx - X, y: gy - 4 - G });
    } else if (kind === 'shell') {
      front.rect(gx - 1, gy - 2, 4, 2, c);
      front.set(gx, gy - 3, c);
      front.set(gx + 1, gy - 3, lit(c, 0.4));
      front.set(gx, gy - 1, shade(c, 0.75));
    } else if (kind === 'pot') {
      front.rect(gx - 1, gy - 5, 4, 5, c);
      front.rect(gx, gy - 6, 2, 1, shade(c, 0.7));
      front.set(gx - 1, gy - 4, lit(c, 0.35));
      front.set(gx + 2, gy - 2, shade(c, 0.7));
    } else {
      // гранаты горкой
      for (const [dx, dy] of [
        [0, 0],
        [3, 0],
        [1, -2],
      ] as const) {
        front.rect(gx + dx - 1, gy + dy - 2, 3, 3, c);
        front.set(gx + dx - 1, gy + dy - 2, lit(c, 0.4));
        front.set(gx + dx, gy + dy - 3, '#7a1a1a');
      }
    }
  });
  front.outline(OUT);
  const s: Stall = { back: back.toCanvas(), front: front.toCanvas(), glints, lamp };
  cache.set(shop, s);
  return s;
}
