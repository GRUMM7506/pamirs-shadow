/**
 * Дух барса: рисунок по скелету. Хребет — дуга от крестца к лопаткам, лапы гнутся в суставе и
 * тянутся к своим следам, голова поворачивается за взглядом, хвост — цепочка звеньев. Поза — просто
 * набор чисел, поэтому между позами можно плавно перетекать: присел → прыгнул → вытянулся → приземлился.
 * Всё рисуется кругами по целым пикселям, с контуром под заливкой — как остальная графика игры.
 */

/** Поза: числа в порядке I. Координаты — от точки на земле под серединой тела: x — вперёд, y — вниз. */
export type LeoPose = number[];
const I = {
  hipX: 0,
  hipY: 1,
  shX: 2,
  shY: 3,
  /** Выгиб хребта вверх (отрицательный — прогиб). */
  arch: 4,
  headX: 5,
  headY: 6,
  /** Наклон головы: + вверх, радианы. */
  pitch: 7,
  jaw: 8,
  ear: 9,
  /** Следы лап: дальняя задняя, дальняя передняя, ближняя задняя, ближняя передняя — по (x, y). */
  feet: 10,
  /** Хвост: угол у основания (градусы, 0 — назад, + вверх) и изгиб на звено. */
  tailA: 18,
  tailCurl: 19,
  claws: 20,
} as const;

// prettier-ignore
export const LEO = {
  /** Стоит, голова чуть опущена — крадётся. */
  idle:     [-13, -17.5, 9, -17.5, 0.4, 9, -4, 0.05, 0, 0, -16, 0, 7, 0, -11, 0, 12, 0, -42, 8, 0],
  /** Присел перед прыжком: грудь к земле, круп выше, уши прижаты. */
  crouch:   [-12, -13, 9, -9, 0.2, 9, 0, 0.1, 0, 1, -15, 0, 9, 0, -10, 0, 14, 0, -8, 5, 0.6],
  /** Взлёт: тело смотрит вверх, передние лапы выброшены вперёд, задние оттолкнулись. */
  leapUp:   [-13, -9, 9, -18, 1.2, 9, -4, 0.35, 0.6, 0.6, -25, -2, 19, -15, -21, 0, 23, -12, 12, -3, 1],
  /** Вершина прыжка: вытянулся в струну. */
  apex:     [-14, -13, 11, -14, 1.8, 9, -2, 0, 0.5, 0.5, -26, -9, 21, -10, -23, -6, 25, -7, 20, -2, 1],
  /** Падает на добычу: грудь вниз, когти вперёд, задние лапы поджаты. */
  leapDown: [-13, -18, 10, -10, 1, 8, 1, -0.35, 1, 0.8, -19, -15, 15, -1, -16, -12, 20, -3, 42, 2, 1],
  /** Галоп, растянут: передние лапы далеко вперёд, задние — назад. */
  extend:   [-15, -12, 12, -12, -1, 9, -1, 0.1, 0.7, 0.7, -27, -3, 21, -3, -24, -1, 25, -1, 16, -2, 1],
  /** Галоп, собран: спина горбом, лапы сошлись под брюхом. */
  gather:   [-11, -15, 8, -13, 2.6, 9, 0, -0.1, 0.5, 0.7, -4, -1, 2, 0, -1, 0, 6, -1, 26, 3, 1],
  /** Рёв в небо: сел на задние лапы, грудь вверх, пасть раскрыта. */
  roar:     [-9, -9, 5, -20, 1, 4, -7, 1.0, 1, 0.3, -13, 0, 4, 0, -8, 0, 8, 0, 70, 5, 0],
  /** Вдох перед рёвом. */
  inhale:   [-11, -13, 8, -17, 0.5, 8, -3, 0.3, 0.15, 0.6, -15, 0, 6, 0, -10, 0, 11, 0, 30, 8, 0],
  /** Приземлился: распластался, лапы врозь. */
  land:     [-13, -10, 10, -9, -0.5, 9, 1, 0, 0.3, 0.5, -19, 0, 11, 0, -13, 0, 17, 0, 18, 6, 0.6],
  /** Переводит дух: голова опущена. */
  tired:    [-13, -16, 9, -15, 0.8, 9, 2, -0.25, 0.35, 0, -16, 0, 7, 0, -11, 0, 12, 0, -50, 9, 0],
  /** Перед рывком: припал, передняя лапа скребёт снег. */
  scrape:   [-12, -14, 10, -9, 0.4, 10, 0, 0, 0.3, 1, -15, 0, 8, 0, -10, 0, 16, -2, -4, 4, 1],
  /** Перед ледяным следом: морда у самого снега. */
  sniff:    [-13, -15, 9, -11, 1.5, 10, 3, -0.35, 0.2, 0.4, -16, 0, 8, 0, -11, 0, 13, 0, 14, 7, 0.3],
} satisfies Record<string, LeoPose>;

export function mixPose(a: LeoPose, b: LeoPose, k: number): LeoPose {
  const out = new Array<number>(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i]! + (b[i]! - a[i]!) * k;
  return out;
}

/** Шаг: лапы идут по кругу со сдвигом фаз, тело чуть покачивается. dir < 0 — пятится. */
export function walkPose(t: number, dir: number): LeoPose {
  const P = LEO.idle.slice();
  const ph = [0, Math.PI * 1.5, Math.PI, Math.PI * 0.5];
  for (let k = 0; k < 4; k++) {
    const a = t * 0.22 * dir + ph[k]!;
    P[I.feet + k * 2] = P[I.feet + k * 2]! + Math.cos(a) * 4.5;
    P[I.feet + k * 2 + 1] = -Math.max(0, Math.sin(a)) * 3.2;
  }
  P[I.hipY] = P[I.hipY]! + Math.sin(t * 0.44) * 0.7;
  P[I.shY] = P[I.shY]! + Math.sin(t * 0.44 + 1.6) * 0.7;
  // на ходу голова опущена — крадётся
  P[I.headY] = P[I.headY]! + 2.5 + Math.sin(t * 0.44 + 2.4) * 0.5;
  return P;
}

/** Галоп: растянулся — собрался. */
export function gallopPose(t: number): LeoPose {
  return mixPose(LEO.gather, LEO.extend, 0.5 + 0.5 * Math.sin(t * 0.62));
}

/** Куда смотрели бы детали рисунка: нужны свету, дыханию и следам когтей. Экранные координаты. */
export interface LeoAnchors {
  eye: [number, number];
  mouth: [number, number];
  tailTip: [number, number];
  /** Точки вдоль хребта (по верху шкуры), от крупа к лопаткам. */
  back: [number, number][];
  /** Розетки на боку. */
  spots: [number, number][];
  /** Ближняя передняя лапа. */
  paw: [number, number];
}

export interface LeoLook {
  /** Вспышка удара: шкура белая, контур остаётся — поза читается и во вспышке. */
  white: boolean;
  /** След духа: одним цветом, без деталей. */
  ghost: boolean;
  phase: number;
  t: number;
  /** Глаза горят ярче (страж готовит удар). */
  hot: boolean;
}

const FUR = '#a5b5ce';
const HI = '#e3ecf7';
const SHADE = '#70809d';
const BELLY = '#eef4fa';
const INK = '#0b101c';
const SPOT = '#222a3b';
const SPOT_IN = '#8493ab';

/** Круг: [x, y, r, цвет, цвет низа?, с какой строки от центра начинается низ?]. */
type Disc = [number, number, number, string, string?, number?];

/**
 * Рисунок сперва собирается в сетке цветов, а на холст уходит строками одного цвета: круги сильно
 * перекрываются, и так выходит раз в пять меньше прямоугольников, а полупрозрачный след духа
 * не темнеет там, где круги легли друг на друга.
 */
const GW = 144;
const GH = 104;
const OX = 72;
const OY = 84;
const grid = new Uint8Array(GW * GH);
const pal: string[] = [''];
const palIx = new Map<string, number>();
let gy0 = GH;
let gy1 = -1;

/** Закрасить прямоугольник в сетке: координаты — от точки (cx, base), уже с учётом зеркала. */
function put(x: number, y: number, w: number, h: number, col: string): void {
  let ix = palIx.get(col);
  if (ix === undefined) {
    ix = pal.push(col) - 1;
    palIx.set(col, ix);
  }
  const x0 = Math.max(0, x + OX);
  const x1 = Math.min(GW, x + OX + w);
  const y0 = Math.max(0, y + OY);
  const y1 = Math.min(GH, y + OY + h);
  if (x0 >= x1 || y0 >= y1) return;
  if (y0 < gy0) gy0 = y0;
  if (y1 - 1 > gy1) gy1 = y1 - 1;
  for (let yy = y0; yy < y1; yy++) grid.fill(ix, yy * GW + x0, yy * GW + x1);
}

/** Вылить сетку на холст и очистить её. */
function flush(ctx: CanvasRenderingContext2D, cx: number, base: number): void {
  let last = 0;
  for (let y = gy0; y <= gy1; y++) {
    const o = y * GW;
    let x = 0;
    while (x < GW) {
      const c = grid[o + x]!;
      if (!c) {
        x++;
        continue;
      }
      let e = x + 1;
      while (e < GW && grid[o + e] === c) e++;
      if (c !== last) {
        ctx.fillStyle = pal[c]!;
        last = c;
      }
      ctx.fillRect(cx - OX + x, base - OY + y, e - x, 1);
      x = e;
    }
    grid.fill(0, o, o + GW);
  }
  gy0 = GH;
  gy1 = -1;
}

/** Нарисовать группу кругов с общим контуром. */
function group(f: number, list: Disc[], look: LeoLook, ink: string | null): void {
  const row = (x: number, y: number, hw: number, col: string): void => put(f > 0 ? x - hw : -x - hw, y, hw * 2 + 1, 1, col);
  if (ink && !look.ghost) {
    for (const [x, y, r] of list) {
      const R = r + 1;
      const X = Math.round(x);
      const Y = Math.round(y);
      const n = Math.floor(R);
      for (let dy = -n; dy <= n; dy++) row(X, Y + dy, Math.floor(Math.sqrt(R * R - dy * dy) + 0.3), ink);
    }
  }
  for (const [x, y, r, col, low, cut] of list) {
    const X = Math.round(x);
    const Y = Math.round(y);
    const n = Math.floor(r);
    for (let dy = -n; dy <= n; dy++) row(X, Y + dy, Math.floor(Math.sqrt(r * r - dy * dy) + 0.3), look.white ? '#ffffff' : low && dy >= (cut ?? 2) ? low : col);
  }
}

/** Отрезок кругами: от (x0, y0) радиуса r0 до (x1, y1) радиуса r1. */
function limb(out: Disc[], x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, col: string, low?: string, cut?: number): void {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.4));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    out.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r0 + (r1 - r0) * k, col, low, cut]);
  }
}

/** Сустав лапы: два звена от плеча/бедра до цели; side — куда выгнут сустав: −1 назад, +1 вперёд. */
function knee(jx: number, jy: number, fx: number, fy: number, l1: number, l2: number, side: number): [number, number, number, number] {
  let dx = fx - jx;
  let dy = fy - jy;
  let d = Math.hypot(dx, dy) || 0.001;
  const max = l1 + l2 - 0.05;
  if (d > max) {
    dx *= max / d;
    dy *= max / d;
    d = max;
  }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d;
  const uy = dy / d;
  let px = -uy;
  let py = ux;
  if (px * side < 0) {
    px = -px;
    py = -py;
  }
  return [jx + ux * a + px * h, jy + uy * a + py * h, jx + dx, jy + dy];
}

/**
 * Нарисовать барса. (cx, base) — точка на земле под серединой тела, f — куда смотрит (±1).
 * Возвращает опорные точки рисунка в экранных координатах.
 */
export function drawLeo(ctx: CanvasRenderingContext2D, cx: number, base: number, f: number, P: LeoPose, look: LeoLook): LeoAnchors {
  const g = look.ghost;
  const fur = g ? '#9ae8ff' : FUR;
  const shade = g ? '#5ab0d0' : SHADE;
  const belly = g ? '#c8f4ff' : BELLY;
  const ink = g ? null : INK;
  const t = look.t;
  const sx = (x: number): number => (f > 0 ? cx + Math.round(x) : cx - Math.round(x));
  const sy = (y: number): number => base + Math.round(y);
  /** Точка-прямоугольник в системе «вперёд = f». */
  const dot = (x: number, y: number, w: number, h: number, col: string): void => {
    const X = Math.round(x);
    put(f > 0 ? X : -X - w + 1, Math.round(y), w, h, look.white ? '#ffffff' : col);
  };

  const hx = P[I.hipX]!;
  const hy = P[I.hipY]!;
  const shx = P[I.shX]!;
  const shy = P[I.shY]!;
  const mx = (hx + shx) / 2;
  const my = (hy + shy) / 2 - P[I.arch]! * 2;
  const spine = (s: number): [number, number] => {
    const a = (1 - s) * (1 - s);
    const b = 2 * s * (1 - s);
    const c = s * s;
    return [a * hx + b * mx + c * shx, a * hy + b * my + c * shy + s * 1];
  };
  const rad = (s: number): number => 5 + 1.3 * s - 1.3 * Math.sin(Math.PI * s);

  // лапы
  const foot = (k: number): [number, number] => [P[I.feet + k * 2]!, P[I.feet + k * 2 + 1]!];
  const leg = (out: Disc[], k: number, far: boolean): void => {
    const hind = k % 2 === 0;
    const [fx, fy] = foot(k);
    const c = far ? shade : fur;
    const low = far ? undefined : belly;
    const tx = fx;
    const ty = fy - 2;
    // куда смотрит лапа: на земле — вперёд, в воздухе — вдоль ноги
    let px = 1;
    let py = 0.15;
    if (hind) {
      // задняя нога кошки — в три звена: бедро вперёд к колену, голень назад к пятке, плюсна вниз к лапе
      const jx = hx + 1;
      const jy = hy + 2;
      const d = Math.hypot(tx - jx, ty - jy) || 1;
      let mx = ((tx - jx) / d) * 0.6 + 0.16;
      let my = ((ty - jy) / d) * 0.6 + 0.4;
      const m = Math.hypot(mx, my) || 1;
      mx /= m;
      my /= m;
      const [kx, ky0, ex, ey0] = knee(jx, jy, tx - mx * 4.6, ty - my * 4.6, 5.9, 5.9, 1);
      // суставы в снег не уходят: припав, зверь ложится на них
      const ky = Math.min(ky0, -2.8);
      const ey = Math.min(ey0, -1.8);
      limb(out, jx, jy, kx, ky, 3.9, 2.7, c);
      limb(out, kx, ky, ex, ey, 2.5, 1.7, c);
      limb(out, ex, ey, ex + mx * 4.6, ey + my * 4.6, 1.7, 1.6, c);
      if (fy < -2.5) {
        px = mx;
        py = my;
      }
      out.push([ex + mx * 4.6 + px, ey + my * 4.6 + py * 0.5, 2, c, low, 1]);
      out.push([ex + mx * 4.6 + px * 3, ey + my * 4.6 + py * 3 + 0.4, 1.6, c, low, 1]);
      return;
    }
    // передняя: почти прямая, локоть чуть назад
    const jx = shx - 0.5;
    const jy = shy + 3.5;
    const [kx, ky0, ex, ey] = knee(jx, jy, tx, ty, 6.5, 6.5, -1);
    const ky = Math.min(ky0, -2.4);
    if (fy < -2.5) {
      const d = Math.hypot(ex - kx, ey - ky) || 1;
      px = (ex - kx) / d;
      py = (ey - ky) / d;
    }
    limb(out, jx, jy, kx, ky, 3.3, 2.3, c);
    limb(out, kx, ky, ex, ey, 2.1, 1.8, c);
    out.push([ex + px, ey + py * 0.5, 2.1, c, low, 1]);
    out.push([ex + px * 3, ey + py * 3 + 0.4, 1.6, c, low, 1]);
  };

  // 1. дальние лапы
  const farLegs: Disc[] = [];
  leg(farLegs, 0, true);
  leg(farLegs, 1, true);
  group(f, farLegs, look, ink);

  // 2. хвост: толстый, длиной с тело, в кольцах, кончик тёмный
  const tail: Disc[] = [];
  const N = 11;
  let tx = hx - 3.5;
  let ty = hy - 0.5;
  let ang = (P[I.tailA]! * Math.PI) / 180;
  const curl = (P[I.tailCurl]! * Math.PI) / 180;
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const band = !g && (i >= N - 1 || i % 3 === 2);
    tail.push([tx, ty, 2.7 + Math.sin(k * Math.PI) * 0.5, band ? SPOT : fur]);
    ang += curl + Math.sin(t * 0.08 + i * 0.45) * 0.07 * k * (1 + P[I.ear]! * 1.5);
    tx -= Math.cos(ang) * 2.6;
    ty -= Math.sin(ang) * 2.6;
  }
  group(f, tail, look, ink);
  const tailTip: [number, number] = [sx(tx), sy(ty)];

  // 3. туловище и шея
  const body: Disc[] = [];
  const M = 12;
  for (let i = 0; i <= M; i++) {
    const s = i / M;
    const [x, y] = spine(s);
    body.push([x, y, rad(s), fur, belly, 3]);
  }
  const hcx = shx + P[I.headX]!;
  const hcy = shy + P[I.headY]!;
  limb(body, shx + 1, shy - 0.5, hcx - 1, hcy + 0.5, 4.8, 4.4, fur, belly, 2);
  group(f, body, look, ink);

  const back: [number, number][] = [];
  const spots: [number, number][] = [];
  if (!look.white) {
    // блик вдоль хребта
    for (let i = 1; i < M; i++) {
      const s = i / M;
      const [x, y] = spine(s);
      const X = Math.round(x);
      put(f > 0 ? X - 1 : -X - 1, Math.round(y - rad(s)) + 1, 3, 1, g ? '#e4fbff' : HI);
    }
  }
  for (let i = 0; i <= 6; i++) {
    const s = 0.06 + i * 0.15;
    const [x, y] = spine(s);
    back.push([sx(x), sy(y - rad(s))]);
  }
  if (!g) {
    // розетки: кольца в верхнем ряду, мазки — в нижнем
    for (const s of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const [x, y] = spine(s);
      const X = Math.round(x) - 1;
      const Y = Math.round(y - 2.6);
      dot(X, Y - 1, 2, 1, SPOT);
      dot(X - 1, Y, 1, 1, SPOT);
      dot(X + 2, Y, 1, 1, SPOT);
      dot(X, Y + 1, 2, 1, SPOT);
      dot(X, Y, 2, 1, SPOT_IN);
      spots.push([sx(X + 0.5), sy(Y)]);
    }
    for (const s of [0.2, 0.4, 0.6, 0.8]) {
      const [x, y] = spine(s);
      dot(Math.round(x) - 1, Math.round(y + 0.6), 2, 1, SPOT);
      dot(Math.round(x), Math.round(y + 1.6), 1, 1, SPOT);
      spots.push([sx(x), sy(y + 1)]);
    }
    // лёд на хребте: со второй фазы — осколки, в третьей — гребень
    if (look.phase >= 2 && !look.white) {
      const list = look.phase === 3 ? [0.12, 0.28, 0.44, 0.6, 0.76, 0.92] : [0.2, 0.45, 0.7];
      list.forEach((s, i) => {
        const [x, y] = spine(s);
        const top = Math.round(y - rad(s));
        const h = (look.phase === 3 ? 4 : 2) + ((i * 3) % 3);
        dot(Math.round(x), top - h + 1, 2, h, '#9ae8ff');
        dot(Math.round(x) - 1, top - h + 2, 1, h - 2, '#6ac8e8');
        dot(Math.round(x), top - h, 1, h, '#ffffff');
      });
    }
  }

  // 4. ближние лапы
  const nearLegs: Disc[] = [];
  leg(nearLegs, 2, false);
  leg(nearLegs, 3, false);
  group(f, nearLegs, look, ink);
  const [pfx, pfy] = foot(3);
  if (!g) {
    // пятна на бедре и плече
    dot(hx - 1, hy + 4, 2, 1, SPOT);
    dot(hx + 2, hy + 6, 1, 1, SPOT);
    dot(shx - 2, shy + 5, 2, 1, SPOT);
    // когти-льдинки
    if (P[I.claws]! > 0.5) {
      for (const k of [1, 3]) {
        const [fx, fy] = foot(k);
        const c = look.white ? '#ffffff' : '#bfefff';
        dot(fx + 5, fy - 1, 1, 1, c);
        dot(fx + 3, fy, 1, 1, c);
        dot(fx + 6, fy - 2, 1, 1, '#ffffff');
      }
    }
  }

  // 5. голова: u — вдоль морды, v — к подбородку
  const pitch = P[I.pitch]!;
  const ux = Math.cos(pitch);
  const uy = -Math.sin(pitch);
  const vx = Math.sin(pitch);
  const vy = Math.cos(pitch);
  const at = (a: number, b: number): [number, number] => [hcx + a * ux + b * vx, hcy + a * uy + b * vy];
  const jaw = P[I.jaw]!;
  const ear = P[I.ear]!;
  const head: Disc[] = [];
  // дальнее ухо
  const [e2x, e2y] = at(1.8 - ear * 1.5, -5.8 + ear * 1.4);
  head.push([e2x, e2y, 2.3, shade]);
  // нижняя челюсть — под мордой, опускается
  const [jx, jy] = at(3.8, 3.4 + jaw * 2.8);
  head.push([jx, jy, 2, belly]);
  const [j2x, j2y] = at(5.2, 3.6 + jaw * 3.2);
  head.push([j2x, j2y, 1.5, belly]);
  group(f, head, look, ink);
  // пасть
  const [mox, moy] = at(4.8, 2.8 + jaw * 1.4);
  if (!g && jaw > 0.25) {
    const mouth: Disc[] = [[mox, moy, 1.2 + jaw * 1.3, '#6a1c2c']];
    group(f, mouth, look, null);
    if (!look.white) {
      const [tgx, tgy] = at(4, 3.2 + jaw * 1.9);
      dot(tgx, tgy, 2, 1, '#c8566a');
    }
  }
  const skull: Disc[] = [];
  skull.push([hcx, hcy, 5.4, fur, belly, 4]);
  const [m1x, m1y] = at(4, 1.4);
  skull.push([m1x, m1y, 3, fur, belly, 2]);
  const [m2x, m2y] = at(5.8, 1.8);
  skull.push([m2x, m2y, 2.3, belly]);
  // щека — пушистая, белая
  const [chx, chy] = at(-1.4, 3.8);
  skull.push([chx, chy, 2.2, belly]);
  // ближнее ухо
  const [e1x, e1y] = at(-2.4 - ear * 1.8, -5.4 + ear * 1.8);
  skull.push([e1x, e1y, 2.5, fur]);
  group(f, skull, look, ink);
  const [eyx, eyy] = at(2.4, -1.6);
  if (!g) {
    // ухо: тёмная кайма сзади, светлое нутро
    dot(e1x - 1, e1y - 1, 2, 1, SPOT);
    dot(e1x, e1y, 2, 2, HI);
    // клыки
    if (jaw > 0.3) {
      const [f1x, f1y] = at(6, 3.4);
      const [f2x, f2y] = at(4, 3.5);
      dot(f1x, f1y, 1, 2, '#ffffff');
      dot(f2x, f2y, 1, 1, '#ffffff');
    }
    // нос и переносица
    const [nx, ny] = at(7.4, 0.9);
    dot(nx, ny, 2, 2, '#2a1a26');
    // пятнышки на лбу
    const [s1x, s1y] = at(-0.5, -3.6);
    const [s2x, s2y] = at(1.8, -4);
    const [s3x, s3y] = at(-3, -1);
    dot(s1x, s1y, 1, 1, SPOT);
    dot(s2x, s2y, 1, 1, SPOT);
    dot(s3x, s3y, 1, 1, SPOT);
    // тёмная «слеза» от глаза к пасти — как у всех больших кошек
    const [trx, try_] = at(3.4, 1);
    dot(trx, try_, 1, 2, SPOT);
    // глаз духа: тёмная прорезь, внутри свет; бровь сдвинута — зверь смотрит в упор
    dot(eyx - 1, eyy, 4, 2, INK);
    dot(eyx - 2, eyy - 1, 3, 1, INK);
    const eye = look.hot ? '#ffffff' : '#9ae8ff';
    dot(eyx, eyy, 2, 1, eye);
    if (!look.white && t % 5 < 3) dot(eyx + 1, eyy + 1, 1, 1, eye);
  } else {
    dot(eyx, eyy, 2, 1, '#ffffff');
  }
  flush(ctx, cx, base);
  return {
    eye: [sx(eyx + 0.5), sy(eyy)],
    mouth: [sx(mox + 2 * ux), sy(moy + 2 * uy)],
    tailTip,
    back,
    spots,
    paw: [sx(pfx + 3), sy(pfy - 1)],
  };
}
