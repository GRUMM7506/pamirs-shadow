import { expedition } from '../world/expedition-mode';
import { lineTerminal } from '../gfx/line-terminal';
import { makeCanvas } from '../gfx/canvas';
import { drawText } from '../gfx/font';
import { FRAME, VIEW_H, VIEW_W } from '../config';
import { drawBackground, getBackground } from '../gfx/backgrounds';

type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const { sin, cos, round, abs } = Math;
const ink = '#090a1c',
  brass = '#bc7650',
  gold = '#ffcf82',
  ice = '#a3f1e0';
export const ramp = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const smooth = (t: number, a: number, b: number) => {
  const u = ramp(t, a, b);
  return u * u * (3 - 2 * u);
};
function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function box(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), round(w), round(h));
}
function line(c: C, x: number, y: number, u: number, v: number, color: string, w = 1) {
  const n = Math.ceil(Math.max(abs(u - x), abs(v - y), 1));
  c.fillStyle = color;
  for (let i = 0; i <= n; i++) c.fillRect(round(x + ((u - x) * i) / n), round(y + ((v - y) * i) / n), w, w);
}
function poly(c: C, color: string, ...p: number[]) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(p[0]!, p[1]!);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!);
  c.closePath();
  c.fill();
}
function disc(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function halo(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + 'ae');
  g.addColorStop(0.33, color + '44');
  g.addColorStop(1, color + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function diamond(c: C, x: number, y: number, r: number, color: string) {
  poly(c, color, x, y - r, x + r, y, x, y + r, x - r, y);
}
function spark(c: C, x: number, y: number, r: number) {
  box(c, x - r, y, 2 * r + 1, 1, gold);
  box(c, x, y - r, 1, 2 * r + 1, gold);
  box(c, x, y, 1, 1, '#ffffff');
}
function arch(c: C, x: number, y: number, r: number, h: number) {
  c.beginPath();
  c.moveTo(x - r, y + h);
  c.lineTo(x - r, y + r);
  c.bezierCurveTo(x - r, y + r * 0.46, x - r * 0.34, y + r * 0.22, x, y);
  c.bezierCurveTo(x + r * 0.34, y + r * 0.22, x + r, y + r * 0.46, x + r, y + r);
  c.lineTo(x + r, y + h);
  c.closePath();
}
function stone(c: C, x: number, y: number, w: number, h: number) {
  const rand = random(91);
  box(c, x, y, w, h, ink);
  for (let j = 0; j < h; j += 10) {
    for (let i = 0; i < w;) {
      const width = Math.min(w - i, 14 + Math.floor(rand() * 18));
      box(
        c,
        x + i,
        y + j,
        width - 1,
        9,
        ['#211b32', '#282039', '#302339', '#19192e'][Math.floor(rand() * 4)]!,
      );
      box(c, x + i, y + j, width - 1, 1, '#483042');
      box(c, x + i + 2, y + j + 2, width * 0.31, 1, '#79505039');
      i += width;
    }
  }
}
// Baked at the game's pixel pitch. Overscan allows a pan on a 21:9 screen.
function layer(paint: (c: C) => void) {
  const canvas = makeCanvas(720, 360),
    c = canvas.getContext('2d')!;
  c.translate(120, 45);
  paint(c);
  return canvas;
}
function sky(c: C) {
  const rand = random(343);
  const g = c.createLinearGradient(0, -30, 0, 205);
  for (const [y, color] of [
    [0, '#060923'],
    [0.34, '#252456'],
    [0.59, '#71466e'],
    [0.78, '#ed856a'],
    [1, '#371f45'],
  ] as const)
    g.addColorStop(y, color);
  c.fillStyle = g;
  c.fillRect(-120, -45, 720, 360);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 720 - 120,
      y = rand() * 146 - 45;
    box(c, x, y, 1, 1, i % 6 ? '#e4d3ff75' : '#fff8e9');
  }
  halo(c, 321, 75, 115, '#ff9564');
  disc(c, 321, 75, 37, '#ffdb9f');
  for (let i = 0; i < 92; i++) {
    const x = rand() * 720 - 120,
      y = rand() * 72 + 53;
    box(c, x, y, rand() * 90 + 4, rand() * 2 + 1, i % 3 ? '#fbad852d' : '#854d7045');
  }
  for (let i = 0; i < 18; i++) {
    const x = i * 43 - 150,
      y = rand() * 26 + 86;
    poly(c, '#844b68', x - 42, 150, x, y, x + 15, y + 11, x + 25, y + 8, x + 60, 150);
  }
  // Lit rock faces and snow shelves break the skyline into individual ridges.
  for (const [x, y, w] of [
    [-36, 51, 100],
    [65, 85, 86],
    [440, 66, 92],
    [356, 96, 80],
    [147, 48, 128],
    [226, 78, 94],
    [507, 74, 104],
  ] as const) {
    const h = 163 - y;
    poly(
      c,
      '#38325b',
      x - w,
      168,
      x - w * 0.47,
      y + h * 0.38,
      x - w * 0.36,
      y + h * 0.42,
      x,
      y,
      x + w * 0.24,
      y + h * 0.21,
      x + w * 0.3,
      y + h * 0.17,
      x + w,
      168,
    );
    poly(
      c,
      '#ab6274',
      x,
      y,
      x + w * 0.24,
      y + h * 0.21,
      x + w * 0.3,
      y + h * 0.17,
      x + w,
      168,
      x + w * 0.48,
      y + h * 0.63,
      x + w * 0.28,
      y + h * 0.51,
      x + w * 0.32,
      y + h * 0.61,
      x + w * 0.08,
      y + h * 0.4,
    );
    poly(
      c,
      '#ffba8b',
      x - w * 0.23,
      y + h * 0.26,
      x,
      y,
      x + w * 0.24,
      y + h * 0.21,
      x + w * 0.3,
      y + h * 0.17,
      x + w * 0.49,
      y + h * 0.42,
      x + w * 0.28,
      y + h * 0.27,
      x + w * 0.2,
      y + h * 0.36,
      x + w * 0.07,
      y + h * 0.14,
      x + w * 0.05,
      y + h * 0.3,
      x - w * 0.03,
      y + h * 0.13,
      x - w * 0.14,
      y + h * 0.29,
    );
    // Broken scree slopes on the shaded face, with lighter veins below the snow.
    for (let j = 0; j < 12; j++) {
      const u = j / 15;
      const rx = x - u * w * 0.67,
        ry = y + h * (u + 0.13);
      poly(c, j % 2 ? '#25284a86' : '#85538861', rx, ry, rx - 5, ry + 15, rx - 22, ry + 28, rx - 6, ry + 9);
      line(c, rx, ry, rx - 5, ry + 9, '#e69b9957');
    }
    for (let i = 0; i < 45; i++) {
      const u = rand() * 0.6,
        v = rand() * 0.18;
      line(
        c,
        x - u * w * 0.77,
        y + h * (u + 0.1),
        x - (u + v) * w * 0.77,
        y + h * (u + v + 0.1),
        i % 3 ? '#6e507d' : '#b27985',
      );
    }
  }
  for (let j = 0; j < 4; j++)
    for (let i = -120; i < 600; i++) {
      const y =
        134 + j * 15 + sin(i * 0.032 + j) * 8 + sin(i * 0.087) * 2 + sin(i * 0.012 + j) * 18 + rand() * 2;
      box(c, i, y, 1, 196, ['#614466', '#45315b', '#2a2448', '#171932'][j]!);
      if (rand() < 0.12) box(c, i, y + 3 + rand() * 10, 2, 1, gold);
    }
}
function citadel(c: C) {
  const rand = random(607);
  poly(
    c,
    '#111328',
    -120,
    184,
    24,
    189,
    100,
    153,
    134,
    145,
    206,
    152,
    252,
    210,
    378,
    247,
    600,
    156,
    600,
    315,
    -120,
    315,
  );
  for (let i = 0; i < 96; i++) {
    const x = rand() * 276 - 30,
      y = 151 + abs(x - 145) * 0.37 + rand() * 27;
    box(c, x, y, 13, 60, '#1b1729');
    box(c, x, y, 14, 1, '#ab5860');
    box(c, x + 3, y + 3, 2, 4, '#ffb35c');
  }
  for (let i = 0; i < 3; i++) {
    const x = [88, 194, 139][i]!,
      y = [113, 106, 81][i]!,
      w = i === 2 ? 37 : 19;
    box(c, x - w / 2, y, w, 160 - y, '#241830');
    box(c, x + w / 2 - 4, y, 4, 160 - y, '#82404a');
    if (i === 2) {
      disc(c, x, y, 18, '#264152');
      box(c, x - 19, y, 38, 19, '#241830');
      for (let j = 0; j < 8; j++) line(c, x, y - 18, x + 17 * cos(j * 0.45), y, '#427576');
      line(c, x, y - 28, x, y - 17, gold);
      diamond(c, x, y - 25, 2, gold);
    }
    box(c, x - w / 2 - 2, y, w + 4, 4, '#130f26');
    box(c, x - w / 2 - 2, y, w + 4, 1, gold);
    for (let j = 0; j < w - 3; j += 5) box(c, x - w / 2 + 1 + j, y + 6, 2, 6, j % 3 ? gold : '#8d4652');
  }
  for (let i = 0; i < 18; i++) {
    const x = 71 + i * 8,
      y = 128 + round(4 * sin(i * 0.46));
    box(c, x, y, 9, 32, '#321d32');
    box(c, x, y - 3, 5, 4, '#321d32');
    box(c, x, y - 3, 5, 1, '#db7955');
    box(c, x + 1, y + 4, 2, 7, '#ffb359');
  }
  for (let j = 0; j < 7; j++) {
    const y = 94 + j * 4;
    for (let x = 122 + (j % 2) * 3; x < 154; x += 7) box(c, x, y, 6, 3, (x + j) % 3 ? '#36223a' : '#45263c');
  }
  for (const x of [119, 156]) {
    box(c, x, 86, 3, 69, '#6e3540');
    box(c, x + 2, 86, 1, 69, '#d87546');
    for (let y = 94; y < 151; y += 9) diamond(c, x + 1, y, 2, gold);
  }
  arch(c, 139, 107, 19, 49);
  c.fillStyle = '#246067';
  c.fill();
  arch(c, 139, 110, 18, 48);
  c.fillStyle = brass;
  c.fill();
  arch(c, 139, 113, 16, 50);
  c.fillStyle = ink;
  c.fill();
  arch(c, 139, 119, 11, 41);
  c.fillStyle = '#eb7540';
  c.fill();
  halo(c, 139, 145, 32, '#ff8f31');
  for (const x of [136, 142]) {
    box(c, x, 149, 3, 8, ink);
    box(c, x + 1, 147, 2, 2, ink);
  }
  for (let i = 0; i < 36; i++) {
    const x = round(130 + i * 4 + 13 * sin(i * 0.34)),
      y = 158 + i * 2;
    box(c, x, y, 3, 1, gold);
  }
}
function pennant(c: C, x: number, y: number, t: number, w: number) {
  line(c, x, y - 6, x, y + 58, ink, 2);
  diamond(c, x + 1, y - 7, 3, brass);
  for (let i = 0; i < w; i++) {
    const v = sin(i * 0.2 - t * 0.09) * i * 0.12 + i * 0.13;
    box(
      c,
      x + 2 + i,
      y + v,
      1,
      13 - i * 0.2,
      i % 13 < 2 ? '#f29854' : sin(i * 0.2 - t * 0.09) > 0 ? '#b93846' : '#78243e',
    );
  }
}
function valley(c: C, t: number) {
  for (let i = 0; i < 6; i++) {
    const x = 435 - i * 22 - t * 0.49,
      y = 66 + sin(i * 27) * 9 + cos(t * 0.05 + i) * 2;
    const d = sin(t * 0.19 + i) * 3;
    line(c, x - 4, y - d, x, y, ink);
    line(c, x, y, x + 4, y - d, ink);
  }
  for (let i = 0; i < 8; i++) {
    const x = -90 + i * 97 + sin(t * 0.004 + i) * 32;
    box(c, x, 173 + (i % 4) * 9, 67, 2, '#ed98a42d');
  }
}

function arcade(c: C) {
  stone(c, -120, -45, 720, 360);
  c.save();
  c.globalCompositeOperation = 'destination-out';
  arch(c, 240, -12, 151, 218);
  c.fillStyle = '#000';
  c.fill();
  c.restore();
  for (const side of [-1, 1]) {
    c.save();
    c.translate(240, 0);
    c.scale(side, 1);
    for (const [r, col] of [
      [152, '#9c5744'],
      [156, ink],
      [159, '#246069'],
      [165, ink],
      [167, brass],
      [173, ink],
    ] as const) {
      arch(c, 0, 140 - r, r, 234);
      c.lineWidth = r === 159 ? 5 : 2;
      c.strokeStyle = col;
      c.stroke();
    }
    for (let j = 0; j < 15; j++) {
      const y = 9 + j * 14;
      box(c, 184, y, 20, 15, '#15313e');
      diamond(c, 194, y, 9, '#357278');
      diamond(c, 194, y, 6, '#162033');
      diamond(c, 194, y, 3, brass);
    }
    for (const dx of [149, 181, 205]) {
      box(c, dx, 129, 3, 78, '#542c3a');
      box(c, dx, 129, 1, 78, brass);
    }
    for (const y of [121, 126, 188, 195]) {
      box(c, 144, y, 43, 5, ink);
      box(c, 144, y, 43, 1, brass);
    }
    c.restore();
  }
  box(c, -120, 202, 720, 113, '#130e22');
  for (let i = 0; i < 5; i++) {
    box(c, -120, 202 + i * 8, 720, 6, i ? '#2f2133' : '#75404a');
    for (let j = -3; j < 16; j++) box(c, j * 46 + (i % 2) * 23, 202 + i * 8, 2, 7, ink);
  }
  for (let j = -3; j < 15; j++) {
    box(c, j * 42, 181, 39, 20, '#321f36');
    box(c, j * 42, 181, 39, 2, '#9d5544');
    box(c, j * 42 + 3, 184, 32, 1, '#51303f');
  }
}
function lamp(c: C, x: number, y: number, t: number) {
  c.save();
  c.translate(round(x), round(y));
  const f = sin(t * 0.25) + sin(t * 0.57) * 0.6;
  halo(c, 0, 0, 74 + f * 3, '#ff7025');
  for (let i = -1; i <= 1; i += 2) line(c, 0, -19, i * 6, -11, brass);
  box(c, -8, -10, 17, 21, ink);
  box(c, -6, -8, 13, 17, '#eb541c');
  box(c, -5, -7, 11, 14, '#ffab32');
  for (const u of [-7, -4, 4, 7]) box(c, u, -9, 1, 19, '#af5627');
  for (const v of [-11, 8]) {
    box(c, -10, v, 21, 3, '#462134');
    box(c, -9, v, 19, 1, gold);
  }
  diamond(c, 0, -10, 5, brass);
  diamond(c, 0, 0, 5 + f, '#ffffb1');
  box(c, -2, 0, 5, 6, '#ffffe4');
  halo(c, 0, 0, 19, '#ffd14a');
  c.restore();
}
// The carrier and the keeper share a lantern handle during the handoff.
function actor(c: C, x: number, dir: number, t: number, walking: number, reach: number, keeper: boolean) {
  const step = sin(t * 0.174) * walking,
    rise = abs(step) * 2;
  c.save();
  c.translate(round(x), 202);
  c.scale(dir, 1);
  const cloth = keeper ? '#65223c' : '#183647',
    lit = keeper ? '#b34446' : '#236674';
  for (const sign of [-1, 1]) {
    const foot = sign * step * 10 + sign * 5,
      dy = Math.max(0, sign * cos(t * 0.174)) * walking * 5;
    line(c, sign * 3 - 3, -25, foot - 3, -9 - dy, '#151226', 7);
    box(c, foot - 3, -10 - dy, 7, 9, '#241629');
    box(c, foot - 3, -4 - dy, 12, 4, ink);
    box(c, foot - 2, -6 - dy, 6, 1, brass);
  }
  c.translate(0, -round(rise));
  const hem = -19 - 3 * sin(t * 0.09);
  poly(c, ink, -10, -59, 8, -61, 15, -44, 17, -17, -18, -16, -14, -37);
  poly(c, cloth, -8, -58, 8, -59, 12, -46, 14, -20, hem, -19, -11, -41);
  poly(c, lit, 5, -59, 10, -48, 13, -22, 8, -21, 3, -47);
  for (const u of [-8, -5, 7]) line(c, u, -43, u * 1.4, -23, keeper ? '#48172f' : '#192236');
  box(c, -16, -22, 30, 2, brass);
  box(c, -12, -41, 25, 5, '#360f25');
  box(c, -10, -41, 23, 1, gold);
  diamond(c, 5, -39, 3, brass);
  // Cheek, brow, nose and rim light read in profile against the sky.
  box(c, -8, -75, 17, 17, ink);
  box(c, 3, -72, 7, 12, '#b35e44');
  box(c, 7, -68, 4, 7, '#ffa15c');
  box(c, 10, -66, 3, 3, '#ffc477');
  box(c, 6, -68, 5, 1, '#48182a');
  box(c, 7, -67, 2, 2, ink);
  box(c, 9, -67, 1, 1, gold);
  box(c, 5, -61, 5, 2, '#ee9358');
  if (keeper) {
    poly(c, '#321429', -14, -58, -12, -74, -5, -81, 5, -82, 12, -74, 4, -71, -1, -56, -9, -46);
    line(c, 6, -81, 12, -74, '#fd9257', 2);
    line(c, 12, -74, 0, -69, brass);
    box(c, 2, -65, 1, 8, gold);
    diamond(c, 2, -57, 2, ice);
  } else {
    box(c, -10, -78, 18, 7, '#161326');
    box(c, -11, -75, 22, 4, '#245560');
    box(c, -10, -75, 21, 1, ice);
    for (let i = 0; i < 5; i++) diamond(c, i * 4 - 8, -73, 1, gold);
    for (let i = 0; i < 39; i++) {
      const y = -58 + sin(i * 0.16 + t * 0.11) * i * 0.08 + i * 0.2;
      box(c, -10 - i, y, 1, 6 - i * 0.1, '#bd2939');
    }
  }
  box(c, -9, -60, 19, 5, '#a52c39');
  box(c, -4, -60, 14, 1, '#ffac5b');
  const elbow = 9 + reach * 9,
    hand = 12 + reach * 25,
    hy = -33 - reach * 17;
  line(c, -4, -55, elbow - 4, -40 - reach * 5, ink, 9);
  line(c, -3, -55, elbow - 3, -40 - reach * 5, lit, 7);
  line(c, elbow - 3, -40 - reach * 5, hand - 3, hy - 3, cloth, 7);
  box(c, hand - 6, hy - 3, 3, 7, brass);
  box(c, hand - 2, hy - 2, 6, 5, '#f8a65c');
  c.restore();
}
function promise(c: C, t: number, a: number) {
  const walk = smooth(t, 360, 520),
    give = expedition ? smooth(t, 842, 922) : smooth(t, 735, 910),
    take = expedition ? smooth(t, 875, 930) : smooth(t, 825, 938);
  const release = smooth(t, 940, 992);
  const x = 147 + 56 * walk;
  const lx = x + 12 + 25 * give + 11 * release,
    ly = 188 - 17 * give + 7 * release;
  halo(c, lx, 194, 102, '#de581a');
  for (let i = 0; i < 19; i++) {
    if (!expedition) {
      box(c, lx - 22 + sin(i * 66) * 23, 204 + i * 1.5, 4 + sin(i) * 3, 1, '#ff9c454a');
      continue;
    }
    const depth = i / 18, width = 7 - 4 * depth + 1.5 * sin(i * 6.12);
    const center = lx + 1.5 + 6 * depth + sin(i * 2.53 + a * .035) * (1 + 3.5 * depth);
    box(c, center - width / 2, 204 + i * 1.5, width, 1,
      depth < .33 ? '#ffc38288' : depth < .7 ? '#ffad6a61' : '#ff9c453d');
  }
  actor(c, x, 1, a, sin(walk * Math.PI), give - release * 0.75, false);
  actor(c, 277, -1, a, 0, take - release * 0.44, true);
  lamp(c, lx, ly, a);
  for (let i = 0; i < 30; i++) {
    const age = (a + i * 113) % 89;
    box(c, lx + sin(i * 5 + age * 0.05) * age * 0.22, ly - 9 - age * 0.86, 1, 1, age < 52 ? gold : '#c97553');
  }
}
function dial(c: C) {
  const rand = random(321);
  stone(c, -120, -45, 720, 360);
  for (let i = 0; i < 2; i++) {
    const x = i ? 370 : 110;
    for (let y = -40; y < 320; y += 20) {
      box(c, x - 13, y, 26, 20, '#12323f');
      diamond(c, x, y, 12, '#327077');
      diamond(c, x, y, 8, ink);
      diamond(c, x, y, 4, brass);
    }
    for (const u of [-15, 15]) box(c, x + u, -45, 2, 360, brass);
  }
  c.translate(240, 130);
  for (const [r, col] of [
    [119, ink],
    [114, '#8b4b3c'],
    [112, '#482339'],
    [106, gold],
    [105, '#652d2f'],
    [102, '#28172b'],
    [89, brass],
    [86, ink],
    [82, '#17505a'],
    [79, '#15172d'],
    [52, '#99503b'],
    [50, '#110f25'],
  ] as const)
    disc(c, 0, 0, r, col);
  for (let i = 0; i < 112; i++) {
    c.rotate(tau / 112);
    box(c, -1, 93, 2, i % 4 ? 4 : 8, i % 4 ? brass : gold);
    if (i % 4 === 0) {
      diamond(c, 0, 87, 3, ice);
      diamond(c, 0, 87, 1, ink);
    }
  }
  for (let i = 0; i < 7; i++) {
    c.save();
    c.rotate((tau * i) / 7);
    for (let k = 0; k < 2; k++) {
      c.scale(-1, 1);
      poly(c, '#32505b', 0, -31, 24, -60, 19, -34, 0, -19);
      line(c, 0, -31, 24, -60, brass);
      line(c, 24, -60, 19, -34, '#86533a');
    }
    diamond(c, 0, -67, 16, brass);
    diamond(c, 0, -67, 13, ink);
    diamond(c, 0, -67, 9, '#3c2939');
    c.restore();
  }
  for (let i = 0; i < 1200; i++) {
    const r = rand() * 112,
      k = rand() * tau;
    box(c, sin(k) * r, cos(k) * r, 1, 1, i % 2 ? '#05061a42' : '#ffd48727');
  }
}
// After the seventh catch, the engraved leaves close around the light.
// The line stays visibly lit inside the seam: this is a seal, not an explosion or a power cut.
function closedSeal(c: C, p: number) {
  if (p <= 0) return;
  c.save();
  c.translate(240, 130);
  c.beginPath();
  c.arc(0, 0, 43, 0, tau);
  c.clip();
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(-48 * (1 - p), 0);
    poly(c, '#182033', -49, -48, -5, -48, -5, -19, -2, -14,
      -2, 13, -5, 18, -5, 48, -49, 48);
    poly(c, '#303c47', -45, -47, -8, -47, -8, -19, -5, -14,
      -5, 13, -8, 18, -8, 47, -45, 47);
    for (const sign of [-1, 1]) {
      line(c, -39, 25 * sign, -24, 13 * sign, '#707270', 2);
      line(c, -24, 13 * sign, -12, 13 * sign, '#b48262');
      diamond(c, -27, 22 * sign, 3, brass);
      diamond(c, -27, 22 * sign, 1, '#d9a075');
      line(c, -5, 42 * sign, -5, 18 * sign, brass);
      line(c, -5, 18 * sign, -2, 14 * sign, gold);
    }
    line(c, -2, -14, -2, 14, brass);
    c.restore();
  }
  if (p > .85) {
    halo(c, 0, 0, 14, '#ffc46e');
    box(c, -1, -11, 2, 22, '#ffdb95');
  }
  c.restore();
}

function seal(c: C, t: number, a: number, still: boolean) {
  c.save();
  c.translate(240, 130);
  for (let j = 0; j < 7; j++) {
    const k = (tau * j) / 7,
      x = sin(k) * 67,
      y = -cos(k) * 67;
    const light = ramp(t, 1019 + j * 36, 1031 + j * 36);
    c.globalAlpha = light;
    line(c, 0, 0, x, y, brass, 2);
    halo(c, x, y, 37, '#ff7523');
    diamond(c, x, y, 10, '#ff932f');
    diamond(c, x, y, 6, '#fffaac');
    spark(c, x, y, 4);
  }
  c.globalAlpha = 1;
  c.rotate(0.35 + (smooth(a, 1010, 1280) * tau) / 7);
  for (let i = 0; i < 14; i++) {
    c.rotate(tau / 14);
    poly(c, i % 2 ? gold : brass, -5, -10, 0, -37, 5, -10, 0, 0);
  }
  disc(c, 0, 0, 12, ink);
  disc(c, 0, 0, 9, '#558c88');
  diamond(c, 0, 0, 7, ice);
  c.restore();
  if (expedition) {
    const p = still ? (t < 1278 ? 0 : 1) : smooth(t, 1256, 1312);
    closedSeal(c, p);
    return;
  }
  const burst = smooth(t, 1260, 1300);
  if (burst) {
    halo(c, 240, 130, 45 + burst * 200, '#ff962c');
    box(c, 239, 130 - burst * 123, 2, burst * 246, '#fffbb8');
    for (let j = 0; j < 75; j++) {
      const r = burst * (34 + j * 1.9);
      box(c, 240 + r * sin(j * 5), 130 + r * cos(j * 5), 2, 2, gold);
    }
  }
}

// A vendor is still behind the counter. This is something the courier can actually
// see from the roof before deciding where to ask; it is not the caller's address.
function nightStall(c: C) {
  c.save();
  c.translate(3, 0);
  box(c, 6, 10, 64, 39, '#221c32');
  box(c, 10, 12, 56, 34, '#594042');
  box(c, 11, 14, 53, 21, '#674749');
  for (const u of [13, 22, 33, 44, 56]) box(c, u, 16, 1, 19, '#4d3440');
  poly(c, '#256369', 3, 6, 68, 4, 76, 13, -2, 15);
  for (let j = 0; j < 7; j++)
    poly(c, j % 2 ? '#ba795a' : '#4b8583', j * 10 + 4, 6, j * 10 + 9, 5,
      j * 11 + 11, 13, j * 11 + 4, 14);
  line(c, -1, 14, 76, 12, '#edb487');
  for (const u of [4, 69]) {
    box(c, u, 15, 2, 33, '#272333');
    box(c, u, 15, 1, 32, '#9a6d5a');
  }
  // A warm bulb, hands resting on the counter, a tray of fruit and a ceramic bowl.
  box(c, 17, 15, 1, 5, '#a28167');
  halo(c, 18, 21, 20, '#e99a48');
  box(c, 16, 20, 4, 3, '#ffd391');
  poly(c, '#263342', 38, 36, 40, 28, 47, 27, 51, 29, 54, 36);
  box(c, 42, 23, 7, 6, '#c58f68');
  box(c, 41, 22, 8, 3, '#394458');
  box(c, 45, 22, 4, 1, '#a09282');
  box(c, 43, 28, 5, 3, '#a36c58');
  box(c, 37, 34, 5, 2, '#dfa778');
  box(c, 51, 34, 4, 2, '#c49069');
  box(c, 6, 36, 63, 4, '#ae7956');
  box(c, 8, 40, 59, 7, '#67424b');
  box(c, 9, 42, 57, 1, '#8c5a53');
  for (let j = 0; j < 9; j++)
    box(c, 12 + j % 5 * 3 + (j > 4 ? 1 : 0), j < 5 ? 34 : 32, 3, 2, j % 3 ? '#e8a45e' : '#bd6558');
  box(c, 10, 36, 18, 1, '#f1c594');
  box(c, 58, 32, 5, 3, '#91b4aa');
  box(c, 57, 32, 7, 1, '#c9d5c2');
  c.restore();
}

function street(c: C, t: number, a: number, stall: HTMLCanvasElement | null) {
  c.save();
  c.translate(-FRAME.ox, -FRAME.oy);
  drawBackground(c, getBackground('city'), 260 + 60 * smooth(a, 1360, 1690), 18, a);
  c.restore();
  box(c, -120, -45, 720, 360, '#0e082237');
  // Expedition follows a single call through an inhabited city, not a power cut.
  const dark = expedition ? 0 : smooth(t, 1490, 1650);
  box(c, -120, -45, 720, 360, 'rgba(5,7,26,' + dark * 0.65 + ')');
  const rand = random(121);
  for (let i = 0; i < 17; i++) {
    const x = i * 43 - 114,
      y = 137 + rand() * 39;
    box(c, x, y, 45, 160, '#16122a');
    box(c, x, y, 45, 2, '#483150');
    box(c, x + 3, y - 4, 11, 4, '#1d1c34');
    box(c, x + 37, y + 2, 6, 87, '#0b0b20');
    box(c, x + 40, y, 1, 83, '#5b3851');
    if (i % 2) {
      box(c, x + 31, y - 15, 1, 16, ink);
      for (const h of [9, 13]) box(c, x + 26, y - h, 11, 1, ink);
      box(c, x + 30, y - 17, 2, 2, '#ff6655');
    }
    for (let j = 0; j < 35; j++) {
      const u = x + 4 + (j % 5) * 8,
        v = y + 6 + Math.floor(j / 5) * 10;
      box(c, u, v, 4, 6, rand() > 0.42 && x > dark * 760 - 150 ? (j % 4 ? gold : '#ff8878') : '#27203a');
      box(c, u, v + 2, 4, 1, '#21132d88');
      box(c, u - 1, v + 6, 6, 1, '#48243f');
    }
  }
  if (stall) c.drawImage(stall, 117, 172);
  // The classic cut leaves a single red lamp; Expedition keeps the street alive.
  for (const x of [65, 383]) {
    box(c, x, 51, 6, 247, ink);
    for (const y of [59, 77]) {
      box(c, x - 10, y, 26, 3, ink);
      box(c, x - 6, y - 4, 4, 4, '#694655');
    }
  }
  for (let i = -120; i < 600; i++) {
    const n = (i - 65) / 318;
    for (const y of [60, 65, 78]) box(c, i, y + 4 * n * (1 - n) * (y - 31), 1, 1, ink);
  }
  for (let i = 0; i < 7; i++) {
    const x = 116 + i * 42;
    box(c, x, 199, 2, 26, ink);
    box(c, x - 4, 195, 10, 6, ink);
    if (expedition || t < 1490 + i * 24 || i === 3) {
      const col = i === 3 ? '#ff4355' : '#70e4db';
      halo(c, x, 197, 23, col);
      box(c, x - 2, 196, 6, 3, col);
    }
  }
  box(c, -120, 220, 720, 110, ink);
  box(c, -120, 220, 720, 2, '#62405d');
  for (let i = 0; i < 200; i++) {
    const y = ((i * 67 + a * 2.8) % 360) - 45,
      x = ((i * 73 + 720 - y * 0.24) % 720) - 120;
    line(c, x, y, x - 1, y + 6, '#ccb5fc4a');
  }
}
function cabinet(c: C) {
  const rand = random(839);
  box(c, -120, -45, 720, 360, '#0d091c');
  for (let i = 0; i < 20; i++) {
    const x = i * 38 - 122;
    box(c, x, -45, 36, 360, i % 3 ? '#29172a' : '#311a2c');
    for (let j = 0; j < 50; j++) box(c, x + rand() * 34, rand() * 350 - 45, 1, rand() * 30, '#0f0b1c52');
  }
  for (const [off, col] of [
    [0, ink],
    [4, brass],
    [6, '#67373b'],
    [10, ink],
    [15, '#21333c'],
    [18, '#152231'],
  ] as const)
    box(c, 34 + off, 18 + off, 412 - 2 * off, 228 - 2 * off, col);
  for (let j = 0; j < 7; j++) {
    const x = 90 + j * 50;
    box(c, x - 21, 55, 42, 155, '#0a101e');
    box(c, x - 20, 56, 40, 152, '#293540');
    box(c, x - 16, 60, 32, 19, '#bb8662');
    drawText(c, '0' + (j + 1), x, 65, { color: ink, align: 'center' });
    for (const y of [100, 143, 183]) {
      disc(c, x, y, 15, ink);
      disc(c, x, y, 13, brass);
      disc(c, x, y, 11, '#51313a');
      disc(c, x, y, 9, y === 100 ? '#641e32' : ink);
      box(c, x - 6, y - 7, 6, 2, '#f2b882');
    }
  }
  for (const x of [46, 434])
    for (const y of [30, 234]) {
      disc(c, x, y, 5, ink);
      disc(c, x, y, 3, brass);
      line(c, x - 2, y + 2, x + 2, y - 2, ink);
    }
  for (const [x, y, dx, col] of [
    [90, 143, 22, '#95304e'],
    [140, 183, -31, '#aa5741'],
    [290, 143, 55, '#286771'],
    [390, 183, -32, '#6c2955'],
  ] as const) {
    box(c, x - 6, y - 4, 12, 18, ink);
    box(c, x - 5, y, 10, 10, col);
    box(c, x - 5, y, 10, 2, gold);
    for (let i = 0; i < 170; i++) {
      const u = x + dx * (1 - cos(i * 0.02));
      box(c, u - 4, y + 11 + i, 8, 1, ink);
      box(c, u - 2, y + 11 + i, 4, 1, col);
    }
  }
}
function call(c: C, t: number) {
  const v = Math.max(0, 1 - abs(t - 1745) / 30, 1 - abs(t - 1835) / 30);
  halo(c, 240, 100, 55 + v * 60, '#fd3436');
  disc(c, 240, 100, 10, v > 0.4 ? '#fff6a9' : '#ff5942');
  box(c, 234, 94, 6, 2, '#fff7d1');
  for (let i = 0; i < 7; i++) box(c, 224 + i * 5, 122, 3, 1 + v * ((i % 3) + 1) * 2, brass);
}
function hisorWindow(c: C, t: number, a: number) {
  const s = smooth(t, 48, 300), x = -44 - 45 * s;
  poly(c, '#131122', x, -45, x + 113, -45, x + 88, 205, x + 133, 234, x + 129, 315, x, 315);
  poly(c, '#2f2536', x + 71, -45, x + 113, -45, x + 88, 205, x + 98, 218, x + 67, 214);
  line(c, x + 111, -45, x + 87, 207, '#774e4b', 2);
  for (let j = 0; j < 13; j++) {
    const y = j * 22 - 28, right = x + 109 - (y + 45) * 0.1;
    line(c, x, y, right, y, '#100e22', 2);
    line(c, x, y + 2, right - 3, y + 2, '#473443');
    box(c, x + 24 + (j % 3) * 16, y, 2, 21, '#171426');
  }
  const lx = x + 113;
  line(c, x + 89, 166, lx + 2, 152, '#090815', 5);
  line(c, x + 89, 165, lx, 151, '#9c6047', 2);
  c.save();
  c.translate(round(lx), 171);
  c.scale(0.67, 0.67);
  lamp(c, 0, 0, a);
  c.restore();
  for (let j = 0; j < 5; j++) {
    const age = (a * 0.65 + j * 16) % 82;
    box(c, lx + age * 0.38 + sin(j * 28 + a * 0.05) * 5, 165 - age * 0.51, 1, 1, age < 43 ? gold : '#78464b');
  }
}

function dispatchWall(c: C) {
  const rand = random(704);
  box(c, -120, -45, 720, 360, '#110f28');
  for (let j = 0; j < 14; j++) {
    const y = -32 + j * 27;
    for (let k = -4; k < 12; k++) {
      const x = k * 62 + (j % 2) * 31;
      box(c, x, y, 60, 25, j % 3 ? '#282039' : '#282942');
      box(c, x, y, 59, 1, '#41304f');
      for (let q = 0; q < 12; q++) box(c, x + rand() * 58, y + rand() * 25, 1, 1, '#76516f54');
    }
  }
  box(c, 122, 24, 236, 198, '#100e28');
  box(c, 127, 29, 226, 188, '#695170');
  box(c, 131, 33, 218, 180, '#2f2b4a');
  box(c, 138, 40, 204, 166, '#171a36');
  for (const x of [132, 347]) for (const y of [35, 211]) {
    disc(c, x, y, 4, '#15142c');
    disc(c, x, y, 2, '#b78b88');
    line(c, x - 1, y + 1, x + 1, y - 1, '#643d65');
  }
  for (const [x, color, lit] of [[153, '#485376', '#727e9d'], [325, '#743f63', '#b4637d']] as const) {
    line(c, x, 188, x, 312, '#0a091d', 12);
    line(c, x, 188, x, 312, color, 7);
    line(c, x - 2, 188, x - 2, 312, lit);
    for (const y of [218, 248]) {
      box(c, x - 7, y, 14, 6, '#211d3b');
      box(c, x - 7, y, 14, 1, '#ad7c84');
    }
  }
}

export class IntroArt {
  private layers = new Map<typeof sky, HTMLCanvasElement>();
  private stall: HTMLCanvasElement | null = null;
  private paint(c: C, fn: typeof sky, dx = 0, dy = 0) {
    let canvas = this.layers.get(fn);
    if (!canvas) {
      canvas = layer(fn);
      this.layers.set(fn, canvas);
    }
    c.drawImage(canvas, round(dx) - 120, round(dy) - 45);
  }
  clear() {
    this.layers.clear();
    this.stall = null;
  }
  render(c: C, t: number, still: boolean) {
    const a = still ? 0 : t;
    c.save();
    if (t < 1000) {
      const k = still ? 0.65 : smooth(t, 0, 350);
      this.paint(c, sky, 14 - 22 * k);
      valley(c, a);
      if (t < 360) {
        this.paint(c, citadel, 32 - 42 * k);
        pennant(c, 226 - 42 * k, 96, a, 38);
        for (const x of [-18, 442]) {
          const dx = x + 36 - 68 * k;
          box(c, dx, 146, 50, 172, ink);
          for (let j = 0; j < 3; j++) box(c, dx + 18 * j, 134, 13, 14, ink);
          pennant(c, dx + 21, 87, a, 52);
        }
        if (expedition) hisorWindow(c, still ? 254 : t, a);
      } else {
        const z = still ? 1 : 1 + 0.14 * smooth(t, 415, 961);
        c.translate(240, 150);
        c.scale(z, z);
        c.translate(-240, -150);
        this.paint(c, arcade);
        promise(c, t, a);
      }
    } else if (t < 1360) {
      const z = still ? 1 : 1 + 0.14 * smooth(t, 1000, 1280);
      c.translate(240, 130);
      c.scale(z, z);
      c.translate(-240, -130);
      this.paint(c, dial);
      seal(c, t, a, still);
    } else if (t < 1700) {
      if (expedition && !this.stall) {
        // 82 x 51 pixels, painted once and released with the other scene layers.
        this.stall = makeCanvas(82, 51);
        nightStall(this.stall.getContext('2d')!);
      }
      street(c, t, a, this.stall);
    } else {
      const z = still ? 1 : 1 + 0.24 * smooth(t, 1700, 1919);
      c.translate(240, 100);
      c.scale(z, z);
      c.translate(-240, -100);
      if (!expedition) this.paint(c, cabinet);
      if (expedition) {
        this.paint(c, dispatchWall);
        const beat = Math.max(0, 1 - abs(t - 1745) / 28, 1 - abs(t - 1835) / 28);
        halo(c, 240, 109, 118 + (still ? 0 : beat * 32), '#a5316f');
        c.translate(240, 190);
        c.scale(5, 5);
        lineTerminal(c, 0, 0, 'call', still ? 0 : t - 1700, 'panel');
      } else call(c, t);
    }
    c.restore();
    const shade = c.createRadialGradient(240, 125, 86, 240, 125, 315);
    shade.addColorStop(0, '#06051400');
    shade.addColorStop(1, '#050413e8');
    c.fillStyle = shade;
    c.fillRect(-FRAME.ox, -FRAME.oy, VIEW_W, VIEW_H);
    const fade = Math.max(
      1 - ramp(t, 0, 48),
      1 - ramp(abs(t - 360), 0, 19),
      1 - ramp(abs(t - 1000), 0, 14),
      1 - ramp(abs(t - 1360), 0, 40),
      1 - ramp(abs(t - 1700), 0, 10),
      ramp(t, 1878, 1920),
    );
    if (fade > 0) box(c, -120, -45, 720, 360, 'rgba(5,4,16,' + fade + ')');
  }
}
