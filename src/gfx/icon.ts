/**
 * Иконка приложения (PWA), нарисованная кодом в стиле титула: ретро-солнце с полосами за хребтом Памира,
 * неоновая сетка-долина и светильник чароғ на переднем плане. Рисуется пикселями 64×64 и масштабируется
 * без сглаживания; всё важное — в центральном круге 80 % (маска «maskable» на Android).
 */
import { makeCanvas } from './canvas';

const N = 64;
type RGB = [number, number, number];

function hex(c: string): RGB {
  const v = parseInt(c.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function mixc(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
/** Цвет по вертикальной шкале остановок. */
function ramp(stops: [number, string][], t: number): RGB {
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i]!;
    const [t0, c0] = stops[i - 1]!;
    if (t <= t1) return mixc(hex(c0), hex(c1), Math.max(0, (t - t0) / (t1 - t0)));
  }
  return hex(stops[stops.length - 1]![1]);
}

/** Пиксельная картинка 64×64 (RGB, без прозрачности). */
function paint(): Float32Array {
  const px = new Float32Array(N * N * 3);
  const put = (x: number, y: number, c: RGB, a = 1): void => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= N || y >= N || a <= 0) return;
    const i = (y * N + x) * 3;
    px[i] = px[i]! + (c[0] - px[i]!) * a;
    px[i + 1] = px[i + 1]! + (c[1] - px[i + 1]!) * a;
    px[i + 2] = px[i + 2]! + (c[2] - px[i + 2]!) * a;
  };
  const HZ = 40; // линия горизонта
  // небо: ночь сверху, малиновая заря у горизонта
  const sky: [number, string][] = [
    [0, '#0a0520'],
    [0.45, '#2a0c4a'],
    [0.8, '#7a1a6a'],
    [1, '#ff5a8a'],
  ];
  for (let y = 0; y < HZ; y++) for (let x = 0; x < N; x++) put(x, y, ramp(sky, y / HZ));
  // звёзды
  for (const [x, y, b] of [
    [9, 8, 1],
    [16, 4, 0.6],
    [47, 6, 1],
    [55, 13, 0.7],
    [40, 3, 0.5],
    [6, 17, 0.5],
    [24, 10, 0.4],
    [58, 22, 0.4],
  ] as const)
    put(x, y, [220, 225, 255], b);
  put(47, 5, [220, 225, 255], 0.4);
  put(47, 7, [220, 225, 255], 0.4);
  put(46, 6, [220, 225, 255], 0.4);
  put(48, 6, [220, 225, 255], 0.4);
  // солнце-ретро: от золота к розовому, снизу прорезано полосами
  const SX = 32;
  const SY = 24;
  const SR = 15;
  for (let y = SY - SR - 4; y <= SY + SR + 4; y++)
    for (let x = SX - SR - 4; x <= SX + SR + 4; x++) {
      const d = Math.hypot(x - SX + 0.5, y - SY + 0.5);
      if (d > SR && d < SR + 4) put(x, y, [255, 120, 160], 0.22 * (1 - (d - SR) / 4)); // ореол
      if (d > SR) continue;
      const k = (y - (SY - SR)) / (SR * 2);
      // полосы: чем ниже, тем толще прорези
      if (k > 0.3) {
        const band = (y - SY + 20) % 4;
        const gap = k > 0.6 ? 2 : 1;
        if (band >= 4 - gap) continue;
      }
      put(x, y, ramp([[0, '#fff2a0'], [0.45, '#ffc14a'], [0.75, '#ff7a5a'], [1, '#ff3d8a']], k));
    }
  // хребет: дальний (сиреневый) и ближний (тёмный) со снежными шапками и розовой кромкой
  const ridge = (x: number, base: number, amp: number, f: number, ph: number): number =>
    Math.round(base - amp * Math.abs(Math.sin(x * f + ph)) - (amp / 3) * Math.abs(Math.sin(x * f * 2.3 + ph * 1.7)));
  for (let x = 0; x < N; x++) {
    const far = ridge(x, HZ - 2, 7, 0.09, 0.6);
    for (let y = far; y < HZ; y++) put(x, y, mixc(hex('#5a2a78'), hex('#3a1a5a'), (y - far) / 8));
    put(x, far, [255, 150, 190], 0.7);
  }
  const peak = (x: number): number => {
    // главный пик чуть левее центра и плечо справа
    const a = 22 + Math.abs(x - 26) * 0.95;
    const b = 30 + Math.abs(x - 46) * 0.8;
    const c = 31 + Math.abs(x - 8) * 0.9;
    return Math.round(Math.min(a, b, c, HZ));
  };
  for (let x = 0; x < N; x++) {
    const top = peak(x);
    for (let y = top; y < HZ; y++) {
      const depth = y - top;
      let c = mixc(hex('#2a1448'), hex('#170a2c'), Math.min(1, depth / 10));
      // снег на верхушках
      if (top < 31 && depth < 3 + ((x * 7) % 3) - Math.max(0, top - 28)) c = depth === 0 ? hex('#ffffff') : hex('#e8d8ff');
      // тень склона справа от вершин
      if (x > 26 && top < 34 && depth >= 2 && depth < 6 && x < 32) c = mixc(c, hex('#0e0620'), 0.35);
      put(x, y, c);
    }
    // кромка, подсвеченная солнцем сзади
    if (peak(x) < HZ) put(x, peak(x) - 1, [255, 120, 170], 0.55);
  }
  // долина: тёмная земля и неоновая сетка в перспективе
  for (let y = HZ; y < N; y++) for (let x = 0; x < N; x++) put(x, y, mixc(hex('#1a0830'), hex('#07040d'), (y - HZ) / (N - HZ)));
  for (let x = 0; x < N; x++) put(x, HZ, [255, 90, 170]);
  // горизонтали: всё реже к зрителю
  for (let i = 1; i < 7; i++) {
    const y = HZ + Math.round(i * i * 0.55 + i * 0.6);
    if (y >= N) break;
    for (let x = 0; x < N; x++) put(x, y, [255, 70, 160], 0.55 - i * 0.05);
  }
  // лучи из точки схода
  for (let k = -5; k <= 5; k++) {
    const x1 = SX + k * 14;
    const steps = Math.max(N - HZ, Math.abs(x1 - SX)) * 2;
    let lx = -1;
    let ly = -1;
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(SX + ((x1 - SX) * s) / steps);
      const y = Math.round(HZ + ((N - HZ) * s) / steps);
      if (x === lx && y === ly) continue;
      lx = x;
      ly = y;
      if (y > HZ + 1) put(x, y, [110, 200, 255], 0.38 * Math.min(1, (y - HZ) / 10));
    }
  }
  // светильник чароғ: тёплое пятно на земле, лодочка с носиком и ручкой, пламя
  const LX = 32;
  const LY = 52;
  for (let y = HZ + 1; y < N; y++)
    for (let x = LX - 20; x < LX + 20; x++) {
      const d = Math.hypot((x - LX) * 0.8, y - (LY - 4));
      if (d < 18) put(x, y, [255, 170, 70], 0.4 * (1 - d / 18) ** 1.6);
    }
  const lamp = [
    '..................##..',
    '..........,,,,...#..#.',
    '..##...,,########...#.',
    '.#..#############..#..',
    '..##############.##...',
    '...#############......',
    '.....#########........',
    '.......#####..........',
    '......#######.........',
    '.....=========........',
  ];
  const lc: Record<string, RGB> = { '#': hex('#e8a93a'), ',': hex('#fff0a0'), '=': hex('#8a5a1a') };
  const ox = LX - 9;
  const oy = LY - 4;
  // контур
  for (let y = -1; y <= lamp.length; y++)
    for (let x = -1; x <= 22; x++) {
      if (lamp[y]?.[x] && lamp[y]![x] !== '.') continue;
      let n = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const ch = lamp[y + dy]?.[x + dx];
        if (ch && ch !== '.') n = true;
      }
      if (n) put(ox + x, oy + y, hex('#1a0a10'));
    }
  lamp.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const c = lc[ch];
      if (!c) return;
      // нижняя часть чаши темнее
      put(ox + x, oy + y, ch === '#' && y >= 5 ? mixc(c, hex('#9a5a1a'), 0.5) : c);
    }),
  );
  // пламя над носиком
  const flame = ['...#...', '..#Y#..', '..#Y#..', '.#YWY#.', '.#YWY#.', '#YWWWY#', '.#YWY#.', '..###..'];
  const fc: Record<string, RGB> = { '#': hex('#ff6a2a'), Y: hex('#ffc84a'), W: hex('#fffbe0') };
  const fx = ox + 8;
  const fy = oy - 7;
  flame.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const c = fc[ch];
      if (c) put(fx + x, fy + y, c);
    }),
  );
  return px;
}

let cache: HTMLCanvasElement | null = null;
function base(): HTMLCanvasElement {
  if (cache) return cache;
  const px = paint();
  const c = makeCanvas(N, N);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    img.data[i * 4] = px[i * 3]!;
    img.data[i * 4 + 1] = px[i * 3 + 1]!;
    img.data[i * 4 + 2] = px[i * 3 + 2]!;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  cache = c;
  return c;
}

/** Иконка нужного размера: крупные — целыми пикселями, мелкие (фавикон) — усреднением. */
export function drawIcon(size: number): HTMLCanvasElement {
  const src = base();
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = size < N;
  if (size < N) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, size, size);
  return c;
}
