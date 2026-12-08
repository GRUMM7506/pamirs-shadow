/**
 * Фрески — как настоящие согдийские росписи, но свои: охра и лазурь, фигуры в профиль с красно-бурым
 * контуром, жемчужный бордюр, нимбы, звёзды-восьмиконечники. Сверху — время: выцветание, осыпи
 * штукатурки до глины, трещины, потёки. Каждая фреска — своя сцена по её подписи в lore.ts.
 * Большая картина 160×120 запекается один раз; маленькая для стены — её уменьшенная копия.
 */
import { mix } from './canvas';
import { Pix } from './pixels';

const C = {
  plaster: '#d8c49a',
  plasterD: '#b8a078',
  clay: '#8a6a4a',
  clayD: '#6a4a32',
  lapis: '#2e4c8e',
  lapisD: '#1e3468',
  lapisL: '#4a6aa8',
  ochre: '#c8903a',
  red: '#a83a1a',
  redD: '#6a2210',
  white: '#f0e6d0',
  ink: '#2a1a14',
  gold: '#e8b84a',
  green: '#4a7a5a',
  skin: '#e0b088',
  line: '#5a2a14',
};

type Paint = (p: Pix, f: Pix, r: () => number) => void;

function rnd(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function seedOf(id: string): number {
  let s = 0;
  for (const ch of id) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return s;
}

/** Слить слой фигур (с красно-бурым контуром) на картину. */
function paste(dst: Pix, src: Pix): void {
  for (let i = 0; i < src.w * src.h; i++) {
    if (!src.data[i * 4 + 3]) continue;
    dst.data[i * 4] = src.data[i * 4]!;
    dst.data[i * 4 + 1] = src.data[i * 4 + 1]!;
    dst.data[i * 4 + 2] = src.data[i * 4 + 2]!;
    dst.data[i * 4 + 3] = 255;
  }
}

function glaze(p: Pix, x: number, y: number, color: string, a: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= p.w || y >= p.h || a <= 0) return;
  const n = parseInt(color.slice(1), 16);
  const i = (y * p.w + x) * 4;
  p.data[i] = p.data[i]! * (1 - a) + ((n >> 16) & 255) * a;
  p.data[i + 1] = p.data[i + 1]! * (1 - a) + ((n >> 8) & 255) * a;
  p.data[i + 2] = p.data[i + 2]! * (1 - a) + (n & 255) * a;
}

// ─────────── мотивы ───────────
interface Fig {
  dir?: 1 | -1;
  h?: number;
  robe?: string;
  robe2?: string;
  skin?: string;
  hair?: string;
  halo?: string;
  hold?: 'lamp' | 'staff' | 'up' | 'none' | 'bowl' | 'hammer' | 'point';
  walk?: boolean;
  kneel?: boolean;
  dark?: number;
  hairLong?: boolean;
}

/** Фигура в профиль: голова с миндалевидным глазом, кафтан с поясом и каймой, рука с вещью. */
function figure(f: Pix, x: number, y: number, o: Fig): { hx: number; hy: number } {
  const d = o.dir ?? 1;
  const H = o.h ?? 30;
  const robe = o.robe ?? C.red;
  const robe2 = o.robe2 ?? C.gold;
  const skin = o.skin ?? C.skin;
  const hair = o.hair ?? C.ink;
  const dk = o.dark ?? 0;
  const col = (c: string): string => (dk > 0 ? mix(c, '#140a1e', dk) : c);
  const top = y - H;
  const headY = top + 3;
  const kneel = o.kneel ? Math.round(H * 0.3) : 0;
  // нимб позади головы
  if (o.halo) {
    for (let a = 0; a < 40; a++) {
      const t = (a / 40) * Math.PI * 2;
      f.set(Math.round(x + Math.cos(t) * 5), Math.round(headY + kneel + Math.sin(t) * 5), o.halo);
    }
    for (let yy = -4; yy <= 4; yy++)
      for (let xx = -4; xx <= 4; xx++)
        if (xx * xx + yy * yy <= 16) f.set(x + xx, headY + kneel + yy, mix(o.halo, C.white, 0.5));
  }
  const hy = headY + kneel;
  // ноги
  const hemY = y - Math.round(H * 0.12) - (o.walk ? 1 : 0);
  if (!o.kneel) {
    if (o.walk) {
      f.line(x, hemY, x - 3 * d, y, col(C.ink), 2);
      f.line(x, hemY, x + 3 * d, y, col(C.ink), 2);
      f.set(x + 4 * d, y, col(C.ink));
    } else {
      f.rect(x - 2, hemY, 2, y - hemY + 1, col(C.ink));
      f.rect(x + 1, hemY, 2, y - hemY + 1, col(C.ink));
      f.set(x + 3 * d, y, col(C.ink));
    }
  }
  // кафтан: трапеция от плеч к подолу
  const shY = hy + 4;
  const bot = o.kneel ? y : hemY;
  for (let yy = shY; yy <= bot; yy++) {
    const k = (yy - shY) / Math.max(1, bot - shY);
    const w = 3 + k * 3.5;
    for (let xx = Math.round(x - w); xx <= Math.round(x + w); xx++) {
      let c = robe;
      if ((xx - x) * d > w - 2.2) c = mix(robe, C.ink, 0.25);
      if (yy >= bot - 1) c = robe2;
      f.set(xx, yy, col(c));
    }
  }
  // отворот и пояс
  for (let yy = shY; yy < shY + 6; yy++) f.set(x + Math.round((yy - shY) * 0.4) * d, yy, col(robe2));
  const belt = shY + Math.round((bot - shY) * 0.42);
  for (let xx = -4; xx <= 4; xx++) f.set(x + xx, belt, col(C.ink));
  f.set(x - 2 * d, belt + 1, col(robe2));
  // шея и голова
  f.set(x, hy + 3, col(skin));
  for (let yy = -3; yy <= 2; yy++)
    for (let xx = -2; xx <= 2; xx++) {
      if (Math.abs(xx) === 2 && (yy === -3 || yy === 2)) continue;
      f.set(x + xx * d, hy + yy, col(skin));
    }
  f.set(x + 3 * d, hy, col(skin)); // нос
  // волосы: шапка и затылок
  for (let xx = -2; xx <= 2; xx++) f.set(x + xx * d, hy - 3, col(hair));
  for (let yy = -2; yy <= 1; yy++) f.set(x - 2 * d, hy + yy, col(hair));
  f.set(x - 1 * d, hy - 2, col(hair));
  if (o.hairLong)
    for (let yy = 0; yy < 9; yy++) {
      f.set(x - 3 * d, hy + yy, col(hair));
      f.set(x - 2 * d, hy + yy + 2, col(hair));
    }
  else f.set(x - 3 * d, hy + 1, col(hair));
  // миндалевидный глаз и бровь
  f.set(x + 1 * d, hy - 1, col(C.ink));
  f.set(x + 2 * d, hy - 1, col(C.ink));
  f.set(x + 1 * d, hy - 2, col(hair));
  f.set(x + 1 * d, hy + 1, col(C.redD)); // губы
  // рука
  const sx = x + d;
  const sy = shY + 1;
  let hx = sx + 4 * d;
  let hyy = sy + 4;
  switch (o.hold) {
    case 'up':
    case 'point':
      hx = sx + 4 * d;
      hyy = sy - 6;
      break;
    case 'lamp':
    case 'bowl':
      hx = sx + 5 * d;
      hyy = sy + 2;
      break;
    case 'staff':
      hx = sx + 3 * d;
      hyy = sy + 3;
      break;
    case 'hammer':
      hx = sx + 4 * d;
      hyy = sy - 2;
      break;
  }
  f.line(sx, sy, hx, hyy, col(mix(robe, C.ink, 0.15)), 2);
  f.set(hx + d, hyy, col(skin));
  if (o.hold === 'staff') for (let yy = hyy - 10; yy <= y; yy++) f.set(hx + d, yy, col(C.clayD));
  if (o.hold === 'lamp') lamp(f, hx + 2 * d, hyy - 1, d);
  if (o.hold === 'bowl') {
    f.rect(hx, hyy - 2, 4, 2, col(C.white));
    f.set(hx + 1, hyy - 2, col(C.lapis));
  }
  if (o.hold === 'hammer') {
    f.line(hx + d, hyy, hx + 3 * d, hyy - 4, col(C.clayD));
    f.rect(hx + 2 * d - 1, hyy - 6, 3, 2, col(C.ink));
  }
  return { hx: hx + d, hy: hyy };
}

/** Чароғ — светильник-лодочка с огоньком. */
function lamp(f: Pix, x: number, y: number, d = 1): void {
  f.rect(x - 2, y, 5, 2, C.ochre);
  f.set(x + 3 * d, y - 1, C.ochre);
  f.set(x - 3 * d, y + 1, C.ochre);
  f.set(x, y + 2, C.redD);
  flame(f, x + d, y - 1);
}

function flame(f: Pix, x: number, y: number, big = false): void {
  f.set(x, y, C.gold);
  f.set(x, y - 1, C.gold);
  f.set(x, y - 2, C.white);
  if (big) {
    f.set(x - 1, y, C.gold);
    f.set(x + 1, y, C.gold);
    f.set(x, y - 3, C.gold);
    f.set(x - 1, y - 1, C.ochre);
  }
}

/** Лучистое сияние вокруг огня (прямо по картине). */
function aura(p: Pix, x: number, y: number, r: number, c: string, a: number): void {
  for (let yy = -r; yy <= r; yy++)
    for (let xx = -r; xx <= r; xx++) {
      const dd = Math.hypot(xx, yy);
      if (dd <= r) glaze(p, x + xx, y + yy, c, a * (1 - dd / r));
    }
}

function star8(p: Pix, x: number, y: number, r: number, c: string): void {
  for (let k = -r; k <= r; k++) {
    p.set(x + k, y, c);
    p.set(x, y + k, c);
    if (Math.abs(k) < r) {
      p.set(x + k, y + k, c);
      p.set(x + k, y - k, c);
    }
  }
  p.set(x, y, C.white);
}

/**
 * Хребет: несимметричные вершины с плечами, рваный гребень, тень на склонах «от света»,
 * снег шапками и языками по кулуарам, согдийская «чешуя» на скалах.
 */
function mountains(
  p: Pix,
  x0: number,
  x1: number,
  base: number,
  hMax: number,
  c: string,
  cap: string,
  seed: number,
): void {
  const r = rnd(seed);
  const n = x1 - x0;
  const hs = new Float32Array(n + 2);
  // вершины: разной высоты, крутые с одной стороны и пологие с другой
  let x = x0 - 6 + Math.floor(r() * 8);
  while (x < x1 + 6) {
    const ph = hMax * (0.42 + r() * 0.58);
    const wl = 9 + r() * 18;
    const wr = 9 + r() * 18;
    const shoulder = r() < 0.5 ? (r() < 0.5 ? -1 : 1) : 0;
    for (let i = 0; i < n + 2; i++) {
      const dx = x0 + i - x;
      const w = dx < 0 ? wl : wr;
      let v = ph * Math.pow(Math.max(0, 1 - Math.abs(dx) / w), 0.85);
      // плечо: ступенька на склоне
      if (shoulder && Math.sign(dx) === shoulder && Math.abs(dx) > w * 0.35)
        v = Math.max(v, ph * 0.55 * Math.max(0, 1 - (Math.abs(dx) - w * 0.35) / (w * 0.9)));
      if (v > hs[i]!) hs[i] = v;
    }
    x += 16 + Math.floor(r() * 20);
  }
  // рваный гребень: случайное блуждание, крупнее у вершин
  let walk = 0;
  for (let i = 0; i < n + 2; i++) {
    walk += r() < 0.33 ? -1 : r() < 0.5 ? 1 : 0;
    walk = Math.max(-2, Math.min(2, walk));
    hs[i] = Math.max(2, hs[i]! + walk * (0.4 + hs[i]! / hMax));
  }
  const shadow = mix(c, C.ink, 0.24);
  const deep = mix(c, C.ink, 0.4);
  for (let i = 1; i <= n; i++) {
    const xx = x0 + i - 1;
    const h = Math.round(hs[i]!);
    const top = base - h;
    const slope = hs[i + 1]! - hs[i - 1]!;
    const lit = slope >= 0;
    const snowy = h > hMax * 0.55;
    const snowDepth = snowy ? 2 + ((xx * 7) % 3) + (xx % 5 === 0 ? 4 + ((xx * 3) % 4) : 0) : 0;
    for (let yy = top; yy <= base; yy++) {
      let col = lit ? c : shadow;
      if (!lit && slope < -2) col = deep;
      // чешуя
      if ((yy - top) % 6 === 5 && (xx * 2 + yy) % 5 === 0) col = mix(col, C.ink, 0.3);
      if (yy - top < snowDepth) col = lit ? cap : mix(cap, C.lapisL, 0.35);
      if (yy === top) col = mix(col, C.line, snowy ? 0.15 : 0.45);
      p.set(xx, yy, col);
    }
  }
}

/** Волны с завитками. */
function waves(p: Pix, x0: number, x1: number, y0: number, y1: number, c: string, curl: string): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) p.set(x, y, c);
  for (let row = y0 + 2; row < y1; row += 5)
    for (let x = x0 + ((row * 3) % 8); x < x1 - 4; x += 9) {
      p.set(x, row, curl);
      p.set(x + 1, row - 1, curl);
      p.set(x + 2, row - 1, curl);
      p.set(x + 3, row, curl);
      p.set(x + 2, row + 1, curl);
      p.set(x + 4, row + 1, curl);
      p.set(x + 5, row, curl);
    }
}

/** Жемчужный медальон: кольцо из бусин. */
function roundel(p: Pix, cx: number, cy: number, r: number, ring: string, bg: string): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) p.set(cx + x, cy + y, x * x + y * y > (r - 3) * (r - 3) ? ring : bg);
  const n = Math.round(r * 2.4);
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2;
    p.set(Math.round(cx + Math.cos(t) * (r - 1.5)), Math.round(cy + Math.sin(t) * (r - 1.5)), C.white);
  }
}

/** Верх скал в столбце: первый пиксель сверху, отличный от неба. */
function ridgeY(p: Pix, x: number): number {
  const sk = p.rgbAt(x, 14);
  for (let y = 15; y < 105; y++) {
    const c = p.rgbAt(x, y);
    if (Math.abs(c[0] - sk[0]) + Math.abs(c[1] - sk[1]) + Math.abs(c[2] - sk[2]) > 40) return y;
  }
  return 104;
}

/** k самых высоких вершин, не ближе gap друг к другу. */
function topPeaks(p: Pix, x0: number, x1: number, k: number, gap: number): [number, number][] {
  const cols: [number, number][] = [];
  for (let x = x0 + 4; x < x1 - 4; x++) cols.push([x, ridgeY(p, x)]);
  cols.sort((a, b) => a[1] - b[1]);
  const out: [number, number][] = [];
  for (const c of cols) {
    if (out.every((o) => Math.abs(o[0] - c[0]) >= gap)) out.push(c);
    if (out.length >= k) break;
  }
  return out;
}

// ─────────── сцены ───────────
const SCENES: Record<string, Paint> = {
  varzob_river: (p, f) => {
    sky(p, C.lapis, 12, 78);
    mountains(p, 8, 152, 62, 26, C.green, C.white, 3);
    waves(p, 8, 151, 78, 104, C.lapisL, C.white);
    // берег
    for (let x = 8; x < 152; x++)
      for (let y = 64; y < 78; y++) p.set(x, y, (x + y) % 7 === 0 ? C.plasterD : C.ochre);
    // шествие с огнём вдоль реки
    const xs = [34, 56, 78, 100, 122];
    xs.forEach((x, i) =>
      figure(f, x, 76, {
        dir: 1,
        walk: i % 2 === 0,
        robe: i % 2 ? C.red : C.lapisD,
        robe2: C.gold,
        hold: i === 4 ? 'lamp' : i === 0 ? 'staff' : 'none',
        h: 28,
      }),
    );
    aura(p, 131, 60, 14, C.gold, 0.45);
    // река — большая: рыба в волнах
    for (const [x, y] of [
      [40, 92],
      [96, 98],
    ] as const) {
      p.rect(x, y, 6, 2, C.white);
      p.set(x + 6, y - 1, C.white);
      p.set(x + 6, y + 2, C.white);
      p.set(x + 1, y, C.ink);
    }
  },
  varzob_spring: (p, f) => {
    sky(p, C.lapis, 12, 104);
    // родник: концентрические круги
    for (let k = 0; k < 4; k++) {
      const r = 10 + k * 7;
      for (let a = 0; a < r * 6; a++) {
        const t = (a / (r * 6)) * Math.PI * 2;
        const y = Math.round(92 + Math.sin(t) * r * 0.32);
        if (y > 80) p.set(Math.round(80 + Math.cos(t) * r), y, k % 2 ? C.white : '#9ae8ff');
      }
    }
    for (let x = 8; x < 152; x++) for (let y = 100; y < 105; y++) p.set(x, y, C.green);
    // девушка из воды
    aura(p, 80, 52, 26, '#9ae8ff', 0.4);
    figure(f, 80, 90, {
      dir: -1,
      robe: '#3a7ac8',
      robe2: '#9ae8ff',
      skin: '#b8e8f8',
      hair: '#3a7ac8',
      hairLong: true,
      h: 46,
      hold: 'up',
      halo: '#9ae8ff',
    });
    // люди преклонили колени
    figure(f, 34, 100, { dir: 1, kneel: true, robe: C.red, hold: 'bowl', h: 26 });
    figure(f, 128, 100, { dir: -1, kneel: true, robe: C.ochre, robe2: C.red, hold: 'up', h: 26 });
    for (const [x, y] of [
      [20, 24],
      [140, 30],
      [116, 18],
    ] as const)
      star8(p, x, y, 2, C.white);
  },
  ruins_watch: (p, f) => {
    sky(p, C.lapis, 12, 104);
    mountains(p, 8, 152, 104, 62, C.ochre, C.white, 7);
    // башни стоят на гребне (но не выше, чем позволяет кадр), под ними — скальный уступ
    const towers = [22, 80, 136].map(
      (tx, i) =>
        [tx, Math.max(i === 1 ? 76 : 64, Math.min(ridgeY(p, tx - 4), ridgeY(p, tx + 4)) + 3)] as const,
    );
    // горы дышат светом: лучи от двух самых высоких вершин между башнями
    const peaks = topPeaks(p, 8, 152, 4, 24)
      .filter(([x]) => towers.every(([tx]) => Math.abs(tx - x) > 12))
      .slice(0, 2);
    for (const [x, y] of peaks) {
      aura(p, x, y, 14, C.gold, 0.35);
      for (let k = 0; k < 7; k++) {
        const t = -Math.PI / 2 + (k - 3) * 0.28;
        for (let s = 4; s < 22; s += 2)
          p.set(Math.round(x + Math.cos(t) * s), Math.round(y - 2 + Math.sin(t) * s), C.gold);
      }
    }
    for (const [tx, base] of towers) {
      for (let y = base; y < 105; y++)
        for (let x = tx - 6 - Math.floor((y - base) / 4); x <= tx + 6 + Math.floor((y - base) / 4); x++)
          p.set(
            x,
            y,
            (x + y) % 5 === 0 ? mix(C.ochre, C.ink, 0.3) : x > tx + 2 ? mix(C.ochre, C.ink, 0.2) : C.ochre,
          );
      p.rect(tx - 5, base - 26, 10, 26, C.plasterD);
      p.rect(tx - 5, base - 26, 3, 26, mix(C.plasterD, C.ink, 0.15));
      for (let k = 0; k < 4; k++) p.rect(tx - 5 + k * 3, base - 29, 2, 3, C.plasterD);
      p.rect(tx - 1, base - 18, 2, 4, C.ink);
      p.rect(tx - 1, base - 8, 2, 8, C.redD);
    }
    // дозорный на средней башне
    figure(f, 80, towers[1]![1] - 29, { dir: 1, h: 14, robe: C.red, hold: 'point' });
  },
  ruins_hall_a: (p, f, r) => {
    sky(p, C.red, 12, 104);
    // узорный ковёр-пол
    for (let x = 8; x < 152; x++)
      for (let y = 86; y < 105; y++)
        p.set(x, y, (x + y) % 6 < 3 ? C.ochre : (x - y + 60) % 8 === 0 ? C.white : mix(C.ochre, C.red, 0.4));
    // мастер у наковальни
    figure(f, 50, 92, { dir: 1, h: 34, robe: C.lapisD, robe2: C.gold, hold: 'hammer' });
    p.rect(62, 80, 12, 4, C.ink);
    p.rect(65, 84, 6, 8, C.ink);
    // бронзовый чароғ сияет
    lamp(f, 68, 78, 1);
    aura(p, 69, 74, 20, C.gold, 0.5);
    // песня — точки-ноты вьются к лампе
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const x = Math.round(140 - t * 64);
      const y = Math.round(40 + Math.sin(t * 9) * 10 + t * 24);
      if (k % 2 === 0) p.set(x, y, C.white);
      if (k % 6 === 0) {
        p.set(x, y - 1, C.white);
        p.set(x + 1, y - 2, C.white);
      }
    }
    // певец
    figure(f, 132, 92, { dir: -1, h: 30, robe: C.green, robe2: C.gold, hold: 'up' });
    for (let i = 0; i < 6; i++) star8(p, 16 + Math.floor(r() * 128), 18 + Math.floor(r() * 18), 1, C.gold);
  },
  ruins_hall_b: (p, f) => {
    sky(p, '#1a1430', 12, 104);
    for (let i = 0; i < 30; i++)
      p.set(10 + ((i * 53) % 140), 14 + ((i * 29) % 50), mix(C.white, '#1a1430', 0.5));
    // светильник в центре
    p.rect(74, 78, 12, 26, C.ochre);
    p.rect(72, 76, 16, 3, C.gold);
    lamp(f, 80, 72, 1);
    aura(p, 80, 66, 30, C.gold, 0.5);
    // тени слетаются на свет, как мотыльки
    const shades: [number, number, number][] = [
      [24, 98, 1],
      [44, 92, 1],
      [116, 96, -1],
      [136, 100, -1],
      [56, 60, 1],
      [104, 56, -1],
    ];
    shades.forEach(([x, y, d], i) =>
      figure(f, x, y, {
        dir: d as 1 | -1,
        h: i > 3 ? 18 : 28,
        dark: 0.85,
        robe: '#2a1a3a',
        robe2: '#3a2a4a',
        hold: 'up',
        walk: true,
      }),
    );
    // глаза теней
    for (const [x, y] of [
      [24, 98],
      [44, 92],
      [116, 96],
      [136, 100],
    ] as const)
      f.set(x + (x < 80 ? 2 : -2), y - 25 - 1, '#ff3d8b');
  },
  ruins_temple: (p, f) => {
    sky(p, C.lapis, 12, 104);
    // шесть стражей в жемчужных медальонах: змея, камень, рыба, бронза, тьма, снежный кот
    const cx = [26, 48, 70, 92, 114, 136];
    cx.forEach((x, i) => {
      const y = i % 2 ? 66 : 50;
      roundel(p, x, y, 11, C.red, i === 4 ? '#1a1430' : C.ochre);
      guardian(p, x, y, i);
    });
    // процессия под медальонами
    for (const x of [30, 60, 100, 130])
      figure(f, x, 104, {
        dir: x < 80 ? 1 : -1,
        h: 20,
        robe: x % 20 ? C.red : C.green,
        hold: 'up',
        walk: true,
      });
  },
  caves_glow: (p, f) => {
    sky(p, '#2a1a3a', 12, 104);
    // сталактиты
    for (let x = 10; x < 150; x += 9)
      for (let k = 0; k < 6 + ((x * 7) % 9); k++)
        p.set(x + (k > 4 ? 1 : 0), 13 + k, mix('#6a5a7a', '#2a1a3a', k / 12));
    // сердце из теней
    const hx = 80;
    const hy = 64;
    for (let y = -26; y <= 24; y++)
      for (let x = -28; x <= 28; x++) {
        const X = x / 19;
        const Y = -(y + 2) / 19;
        const v = Math.pow(X * X + Y * Y - 1, 3) - X * X * Y * Y * Y;
        if (v <= 0) p.set(hx + x, hy + y, (x * 3 + y * 5) % 11 === 0 ? '#c8a0ff' : '#6a2a8a');
      }
    aura(p, hx, hy, 30, '#c8a0ff', 0.4);
    // забытые лица в сердце
    for (const [x, y, d] of [
      [70, 60, 1],
      [90, 62, -1],
      [80, 74, 1],
    ] as const)
      figure(f, x, y + 8, { dir: d, h: 12, dark: 0.6, robe: '#4a1a6a', robe2: '#c8a0ff' });
    // путник с огнём у края
    figure(f, 24, 100, { dir: 1, h: 28, robe: C.red, hold: 'lamp' });
    aura(p, 33, 84, 12, C.gold, 0.4);
  },
  pamir_star: (p, f) => {
    sky(p, C.lapisD, 12, 104);
    mountains(p, 8, 152, 104, 40, C.lapisL, C.white, 11);
    // девять звёзд
    const stars: [number, number][] = [
      [24, 24],
      [42, 34],
      [60, 22],
      [78, 30],
      [96, 18],
      [112, 32],
      [128, 22],
      [140, 40],
      [70, 46],
    ];
    stars.forEach(([x, y], i) => {
      aura(p, x, y, 6, C.gold, 0.35);
      star8(p, x, y, i === 4 ? 3 : 2, C.gold);
    });
    // звездочёт называет их по именам
    figure(f, 34, 96, { dir: 1, h: 30, robe: C.red, robe2: C.gold, hold: 'point', halo: C.gold });
    for (let k = 0; k < 9; k++) p.set(44 + k * 4, 78 - k * 4, mix(C.gold, C.lapisD, 0.4));
  },
  hisor_dungeon: (p, f) => {
    sky(p, '#1a0a2a', 12, 104);
    // ворота
    p.rect(64, 30, 32, 74, '#3a2a3a');
    for (let y = 30; y < 104; y += 5)
      for (let x = 64; x < 96; x++)
        if ((x + (y % 10 ? 4 : 0)) % 8 === 0 || y % 5 === 0) p.set(x, y, '#2a1a2a');
    for (let y = 22; y < 30; y++) for (let x = 60 + (30 - y); x < 100 - (30 - y); x++) p.set(x, y, '#4a3a4a');
    // хранитель, ставший тьмой: свет в руке ещё горит
    figure(f, 80, 100, { dir: -1, h: 40, dark: 0.92, robe: '#2a1a3a', robe2: '#4a2a5a', hold: 'lamp' });
    aura(p, 71, 72, 16, '#f4ecd8', 0.4);
    f.set(81, 64, '#ff3d8b');
    // идущий на смену — с другой стороны
    figure(f, 30, 100, {
      dir: 1,
      h: 30,
      robe: C.lapisL,
      robe2: C.gold,
      walk: true,
      hold: 'up',
      halo: C.gold,
    });
    for (let k = 0; k < 6; k++) p.set(40 + k * 4, 76 - (k % 2), C.gold);
  },
};

/** Охранители в медальонах — пиктограммы. */
function guardian(p: Pix, x: number, y: number, i: number): void {
  const ink = C.ink;
  switch (i) {
    case 0: // змея из вывесок
      for (let k = -6; k <= 6; k++) {
        const yy = y + Math.round(Math.sin(k * 0.6) * 3);
        p.set(x + k, yy, '#ff3d8b');
        p.set(x + k, yy + 1, '#ff3d8b');
      }
      p.set(x + 7, y + Math.round(Math.sin(7 * 0.6) * 3), ink);
      break;
    case 1: // камень
      p.rect(x - 5, y - 4, 10, 9, '#8a8498');
      p.rect(x - 5, y - 4, 10, 1, '#a8a2b4');
      p.set(x - 2, y - 1, ink);
      p.set(x + 2, y - 1, ink);
      p.rect(x - 2, y + 2, 4, 1, ink);
      break;
    case 2: // рыба
      for (let yy = -3; yy <= 3; yy++)
        for (let xx = -5; xx <= 3; xx++)
          if ((xx * xx) / 25 + (yy * yy) / 9 <= 1) p.set(x + xx, y + yy, '#5ef0e0');
      p.set(x + 4, y - 2, '#5ef0e0');
      p.set(x + 5, y - 3, '#5ef0e0');
      p.set(x + 4, y + 2, '#5ef0e0');
      p.set(x + 5, y + 3, '#5ef0e0');
      p.set(x - 3, y - 1, ink);
      break;
    case 3: // бронзовый воин
      p.rect(x - 2, y - 2, 5, 8, '#c8783a');
      p.rect(x - 1, y - 6, 3, 4, '#e0a060');
      p.set(x, y - 7, '#e0a060');
      p.set(x + 1, y - 5, ink);
      p.line(x + 3, y - 6, x + 3, y + 6, C.gold);
      break;
    case 4: // тьма
      p.rect(x - 3, y - 5, 7, 11, '#05020a');
      p.rect(x - 2, y - 7, 5, 2, '#05020a');
      p.set(x - 1, y - 4, '#ff3d8b');
      p.set(x + 1, y - 4, '#ff3d8b');
      break;
    case 5: // снежный кот
      for (let yy = -2; yy <= 2; yy++)
        for (let xx = -5; xx <= 3; xx++)
          if ((xx * xx) / 20 + (yy * yy) / 5 <= 1) p.set(x + xx, y + yy + 1, C.white);
      p.rect(x + 3, y - 3, 3, 3, C.white);
      p.set(x + 3, y - 4, C.white);
      p.set(x + 5, y - 4, C.white);
      p.set(x + 5, y - 2, ink);
      for (const [dx, dy] of [
        [-3, 0],
        [-1, 1],
        [1, 0],
        [-2, 2],
      ] as const)
        p.set(x + dx, y + dy + 1, '#5a5a6a');
      p.line(x - 5, y + 1, x - 7, y - 3, C.white);
      p.set(x - 6, y - 4, C.white);
      break;
  }
}

function sky(p: Pix, c: string, y0: number, y1: number): void {
  for (let y = y0; y <= y1; y++)
    for (let x = 8; x < 152; x++) p.set(x, y, mix(c, C.ink, (y - y0) / (y1 - y0 + 1) > 0.85 ? 0.12 : 0));
}

// ─────────── рамка и время ───────────
function frame(p: Pix): void {
  const W = p.w;
  const H = p.h;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const e = Math.min(x, y, W - 1 - x, H - 1 - y);
      if (e > 7) continue;
      let c = C.plaster;
      if (e <= 1) c = C.plasterD;
      else if (e <= 6) c = C.redD;
      if (e === 7) c = C.ochre;
      p.set(x, y, c);
    }
  // жемчужный бордюр
  for (let x = 4; x < W - 4; x += 4) {
    p.set(x, 4, C.white);
    p.set(x, H - 5, C.white);
  }
  for (let y = 4; y < H - 4; y += 4) {
    p.set(4, y, C.white);
    p.set(W - 5, y, C.white);
  }
  // полоса с надписью-узором сверху (как строка согдийского письма)
  for (let x = 14; x < W - 14; x++) {
    const k = x % 7;
    if (k === 0 || k === 3) for (let y = 9; y < 12; y++) glaze(p, x, y, C.ink, 0.45);
    if (k === 1) glaze(p, x, 11, C.ink, 0.45);
  }
}

/** Маска «рядом с фигурой»: время щадит лица — трещины и осыпи обходят фигуры стороной. */
function guardMask(f: Pix, pad: number): Uint8Array {
  const W = f.w;
  const H = f.h;
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!f.data[(y * W + x) * 4 + 3]) continue;
      for (let dy = -pad; dy <= pad; dy++)
        for (let dx = -pad; dx <= pad; dx++) {
          const X = x + dx;
          const Y = y + dy;
          if (X >= 0 && Y >= 0 && X < W && Y < H) m[Y * W + X] = 1;
        }
    }
  return m;
}

function age(p: Pix, r: () => number, guard: Uint8Array): void {
  const W = p.w;
  const H = p.h;
  const near = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < W && y < H && guard[y * W + x] === 1;
  // выцветание и зерно штукатурки
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const n = r();
      const fade = 0.16 + 0.1 * Math.sin(x * 0.05 + y * 0.03) + (y > H * 0.75 ? 0.08 : 0);
      glaze(p, x, y, C.plaster, fade + n * 0.035);
      if (n > 0.992) glaze(p, x, y, C.plasterD, 0.35);
    }
  // потёки сверху — тоже обрываются у фигур
  for (let k = 0; k < 4; k++) {
    const x = 10 + Math.floor(r() * (W - 20));
    const len = 10 + Math.floor(r() * 30);
    for (let y = 8; y < 8 + len; y++) {
      const X = x + (y % 9 === 0 ? 1 : 0);
      if (near(X, y)) break;
      glaze(p, X, y, '#8a7050', 0.3 * (1 - (y - 8) / len));
    }
  }
  // осыпи до глины — по краям, и не по фигурам
  const holes = 3 + Math.floor(r() * 3);
  for (let k = 0; k < holes; k++) {
    const cx = Math.floor(r() * W);
    const cy = r() < 0.5 ? Math.floor(r() * 20) : H - Math.floor(r() * 24);
    const rx = 5 + r() * 10;
    const ry = 3 + r() * 7;
    for (let y = -ry - 1; y <= ry + 1; y++)
      for (let x = -rx - 1; x <= rx + 1; x++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry) + Math.sin(x * 1.3 + y * 0.7 + k) * 0.25;
        const X = Math.round(cx + x);
        const Y = Math.round(cy + y);
        if (near(X, Y)) continue;
        if (d <= 1)
          p.set(
            X,
            Y,
            (X * 3 + Y * 7) % 23 === 0
              ? C.clayD
              : (X * 2 + Y) % 17 === 0
                ? '#a8885a'
                : d > 0.8
                  ? C.clayD
                  : C.clay,
          );
        else if (d <= 1.35) p.set(X, Y, C.plasterD);
      }
  }
  // трещины: ветвятся, а дойдя до фигуры — затухают
  const crack = (x: number, y: number, len: number, dir: number): void => {
    for (let i = 0; i < len; i++) {
      if (near(x, y)) return;
      p.set(x, y, '#4a3020');
      glaze(p, x + 1, y, C.white, 0.25);
      y++;
      const step = r() < 0.45 ? dir : r() < 0.3 ? -dir : 0;
      // перед фигурой трещина пробует свернуть в сторону
      x += near(x + step, y) && !near(x - dir, y) ? -dir : step;
      if (r() < 0.04 && len > 12) crack(x, y, Math.floor(len / 3), -dir);
      if (x < 0 || x >= W || y >= H) return;
    }
  };
  for (let k = 0; k < 3; k++)
    crack(
      Math.floor(r() * W),
      r() < 0.5 ? 0 : Math.floor(r() * H * 0.4),
      20 + Math.floor(r() * 50),
      r() < 0.5 ? 1 : -1,
    );
}

const cache = new Map<string, HTMLCanvasElement>();

/** Чистая роспись без рамки и времени: картина и слой фигур отдельно. */
function paintScene(id: string): { p: Pix; f: Pix } {
  const W = 160;
  const H = 120;
  const p = new Pix(W, H);
  const f = new Pix(W, H);
  const r = rnd(seedOf(id) + 1);
  p.rect(0, 0, W, H, C.plaster);
  (SCENES[id] ?? SCENES.varzob_river!)(p, f, r);
  f.outline(C.line);
  paste(p, f);
  return { p, f };
}

/** Большая фреска 160×120. */
export function frescoBig(id: string): Pix {
  const { p, f } = paintScene(id);
  frame(p);
  age(p, rnd(seedOf(id) + 7), guardMask(f, 2));
  return p;
}

/** Палитра росписи: маленькая копия «оседает» в эти краски, чтобы не было грязи от усреднения. */
const PAL: [number, number, number][] = [
  ...Object.values(C),
  '#ffffff',
  '#140a1e',
  '#c8a0ff',
  '#4a1a6a',
  '#3a2a4a',
  '#5a4a6a',
].map((c) => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as [number, number, number];
});

function nearestPal(c: [number, number, number]): [number, number, number] {
  let best = PAL[0]!;
  let bd = Infinity;
  for (const q of PAL) {
    // красный канал весомее — охра не путается с глиной
    const d = 3 * (q[0] - c[0]) ** 2 + 4 * (q[1] - c[1]) ** 2 + 2 * (q[2] - c[2]) ** 2;
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}

const lum = (c: [number, number, number]): number => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

/**
 * Маленькая фреска для стены: не уменьшенная копия с трещинами, а упрощённая — чистая роспись,
 * усреднённая и сведённая к палитре, с тёмным контуром по силуэтам (горы и фигуры читаются),
 * узкой рамкой и лёгким выцветанием по углам.
 */
function frescoSmall(id: string, w: number, h: number): Pix {
  const { p: big, f } = paintScene(id);
  const out = new Pix(w, h);
  const iw = w - 4;
  const ih = h - 4;
  // берём поле росписи внутри рамки большой фрески
  const X0 = 8;
  const Y0 = 12;
  const kx = (152 - X0) / iw;
  const ky = (112 - Y0) / ih;
  const cell: [number, number, number][] = [];
  const fig: boolean[] = [];
  for (let y = 0; y < ih; y++)
    for (let x = 0; x < iw; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      let fn = 0;
      for (let yy = Math.floor(Y0 + y * ky); yy < Math.floor(Y0 + (y + 1) * ky); yy++)
        for (let xx = Math.floor(X0 + x * kx); xx < Math.floor(X0 + (x + 1) * kx); xx++) {
          const [cr, cg, cb] = big.rgbAt(xx, yy);
          r += cr;
          g += cg;
          b += cb;
          n++;
          if (f.data[(yy * 160 + xx) * 4 + 3]) fn++;
        }
      // чуть больше насыщенности и контраста перед сведением к палитре
      const m = (r + g + b) / (3 * n);
      const boost = (v: number): number =>
        Math.max(0, Math.min(255, m + (v / n - m) * 1.35 + (m - 128) * 0.1));
      cell.push(nearestPal([boost(r), boost(g), boost(b)]));
      fig.push(fn * 3 >= n);
    }
  const at = (x: number, y: number): [number, number, number] | undefined =>
    x < 0 || y < 0 || x >= iw || y >= ih ? undefined : cell[y * iw + x];
  for (let y = 0; y < ih; y++)
    for (let x = 0; x < iw; x++) {
      let c = at(x, y)!;
      const down = at(x, y + 1);
      // контур силуэта на стороне неба: над светлой вершиной или фигурой небо темнеет — снег остаётся белым
      if (down && c[2] > c[0] && !fig[y * iw + x] && lum(down) - lum(c) > 34)
        c = mixRgb(c, [42, 26, 20], 0.4);
      // фигура обведена красно-бурым, как на большой росписи: по бокам и сверху от неё фон темнеет
      else if (
        !fig[y * iw + x] &&
        ((x > 0 && fig[y * iw + x - 1]) ||
          (x < iw - 1 && fig[y * iw + x + 1]) ||
          (y < ih - 1 && fig[(y + 1) * iw + x]))
      )
        c = mixRgb(c, [90, 42, 20], 0.45);
      out.set(x + 2, y + 2, c);
    }
  // рамка: тёмно-красная кайма и охристая полоска с жемчугом
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const e = Math.min(x, y, w - 1 - x, h - 1 - y);
      if (e === 0) out.set(x, y, C.redD);
      else if (e === 1) out.set(x, y, (x + y) % 3 === 0 ? C.white : C.red);
    }
  // время: выцветший угол и пара сколов по краю — не по фигурам
  const r = rnd(seedOf(id) + 11);
  for (let k = 0; k < 3; k++) {
    const cx = r() < 0.5 ? 2 + Math.floor(r() * 4) : w - 3 - Math.floor(r() * 4);
    const cy = r() < 0.5 ? 2 + Math.floor(r() * 3) : h - 3 - Math.floor(r() * 3);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const X = cx + dx;
        const Y = cy + dy;
        if (X < 2 || Y < 2 || X >= w - 2 || Y >= h - 2 || Math.abs(dx) + Math.abs(dy) > 2) continue;
        if (fig[(Y - 2) * iw + (X - 2)]) continue;
        out.set(X, Y, Math.abs(dx) + Math.abs(dy) === 2 ? C.plasterD : C.clay);
      }
  }
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) glaze(out, x, y, C.plaster, 0.05 + 0.04 * Math.sin(x * 0.3 + y * 0.2));
  return out;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Фреска заданного размера: 160×120 — целиком; маленькая для стены — упрощённая роспись. */
export function frescoCanvas(id: string, w = 160, h = 120): HTMLCanvasElement {
  const key = `${id}:${w}x${h}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out = w === 160 && h === 120 ? frescoBig(id) : frescoSmall(id, w, h);
  const c = out.toCanvas();
  cache.set(key, c);
  return c;
}
