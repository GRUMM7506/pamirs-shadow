/**
 * Полубоссы: рисунок десяти чудищ, по одному на локацию. Приёмы те же, что у обычных врагов
 * (mobpaint.ts): материалы, объём, контровой свет и слой свечения. «Лицом вправо», якорь — середина низа.
 */
import { Art, mat, mobSheet, type MobFrame } from './mobpaint';

export interface EliteKit {
  f: Record<string, MobFrame[]>;
  eye: string;
}

const S = Math.sin;
const C = Math.cos;
const TAU = Math.PI * 2;

/** Поза кадра: всё, чем он отличается от стойки. */
interface Pose {
  mode: string;
  ph: number;
}
type Painter = (a: Art, p: Pose) => void;

function kit(W: number, H: number, rim: string, rimA: number, eye: string, poses: string[], paint: Painter): EliteKit {
  const fr = (mode: string, ph = 0): MobFrame => {
    const a = new Art(W, H);
    paint(a, { mode, ph });
    const b = a.build({ out: '#05020a', rim, rimA: Math.min(1, rimA * 1.4) });
    return mobSheet().add(b.pix, b.glow, Math.round(W / 2), H, b.eye);
  };
  const f: Record<string, MobFrame[]> = { walk: [0, 1, 2, 3].map((i) => fr('walk', (i / 4) * TAU)) };
  // звёздочка в имени позы — четыре кадра цикла
  for (const m of poses) {
    if (m.endsWith('*')) f[m.slice(0, -1)] = [0, 1, 2, 3].map((i) => fr(m.slice(0, -1), (i / 4) * TAU));
    else f[m] = [fr(m)];
  }
  return { f, eye };
}
const gait = (p: Pose, k: number, amp = 2): number => (p.mode === 'walk' ? S(p.ph + k) * amp : 0);
const lift = (p: Pose, k: number, amp = 1.6): number => (p.mode === 'walk' ? Math.max(0, C(p.ph + k)) * amp : 0);

// ── материалы ──
const RUST = mat(['#1c0c08', '#3a1a10', '#5e2c18', '#8a4424', '#b4642e', '#d89048'], { base: 2.6 });
const PAINT = mat(['#14241e', '#1e3c32', '#2c5a4a', '#408068', '#66a88a', '#9ad0ae'], { base: 2.8 });
const IRON = mat(['#0c0e16', '#1c202c', '#323848', '#525a70', '#7e88a0', '#b4bed0'], { base: 2.4 });
const BRISTLE = mat(['#3a2a10', '#6a4e1c', '#a07c30', '#d0ac54', '#f0d890'], { base: 2.2 });
const ROCK = mat(['#1a1618', '#30292b', '#4a4042', '#6a5c5a', '#8e7e78', '#b4a69c'], { base: 2.8 });
const HIDE = mat(['#1c140e', '#33241a', '#4e3828', '#6e523a', '#927052'], { base: 2 });
const MOSS = mat(['#1c2e10', '#305020', '#4c7a30', '#74a846', '#a4d468'], { base: 2.4 });
const IVORY = mat(['#5a4c3a', '#9a8868', '#d4c29a', '#fff4d8'], { base: 2.2 });
const PLUMES = mat(['#060c14', '#0e1c2a', '#183046', '#264c66', '#3e7088', '#6aa2b4'], { base: 2.3 });
const PALE = mat(['#3a5a68', '#6a94a0', '#a4ccd2', '#e0f8f6'], { base: 2 });
const BEAK = mat(['#6a3c10', '#b0701c', '#f0b040', '#ffe494'], { base: 1.9 });
const SALT = mat(['#5e5448', '#8a7e6e', '#b8ac98', '#dcd2be', '#fbf4e4'], { base: 2.8, soft: 0.9 });
const CHITIN = mat(['#1a0e0a', '#341c12', '#54301c', '#7c4a2a', '#a66e40', '#cc9860'], { base: 2.3 });
const CLAY = mat(['#2c140c', '#4c2616', '#743e24', '#9e5c36', '#c48250', '#e6ae7a'], { base: 2.9 });
const CLOTH = mat(['#160e38', '#26195c', '#3c2c8c', '#5c4cc0', '#8c80e4'], { base: 2.1 });
const GILT = mat(['#5a300a', '#9a6418', '#dca63c', '#ffe89a'], { base: 2 });
const FUR = mat(['#100a1a', '#1e1430', '#32244c', '#4a386c', '#6a5692', '#9482ba'], { base: 2.3 });
const PAW = mat(['#4a2838', '#7e4658', '#b87484', '#e8a8b0'], { base: 1.9 });
const CRYS = mat(['#2a1858', '#4c30a0', '#7c5ce0', '#b4a0ff', '#f0eaff'], { base: 2.4, soft: 1.3 });
const FILM = mat(['#04060c', '#0c1220', '#182238', '#283858', '#40587e'], { base: 2 });
const PAPER = mat(['#4a5a6a', '#8298a6', '#c0d4d8', '#f4ffff'], { base: 2 });
const SCALE = mat(['#12140a', '#262a12', '#40461c', '#646c2c', '#8e9644', '#bcc06a'], { base: 2.4 });
const BELLY = mat(['#6a5a28', '#a08c44', '#d2be70', '#f4e6a8'], { base: 1.9 });
const SNOWFUR = mat(['#34425c', '#566a8a', '#8298b6', '#b2c6dc', '#e0eefa', '#ffffff'], { base: 2.9 });
const SKIN = mat(['#1a2434', '#2c3c54', '#46607e', '#6c8cac'], { base: 1.9 });
const ARMOR = mat(['#0e0c14', '#1e1a26', '#36303e', '#58505c', '#867a80', '#bcb0ae'], { base: 2.5 });
const CAPE = mat(['#1e0408', '#420a12', '#70141c', '#a42a28', '#d85238'], { base: 2 });

/** Глаз с искрой; в замахе раскаляется. */
function eye(a: Art, x: number, y: number, c: string, hot: boolean): void {
  a.glow(x, y, hot ? '#ffffff' : c);
  a.glow(x + 1, y, hot ? c : '#ffffff');
}

// ───────────── Город: ржавый дворник ─────────────
function sweeper(rim: string): EliteKit {
  return kit(46, 34, rim, 0.3, '#ffb05a', ['wind', 'load', 'rush*', 'toss', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, rush = m === 'rush', hot = m === 'wind' || m === 'load' || rush;
    const y = 8 + (m === 'rest' ? 2 : 0) + (m === 'walk' && S(p.ph * 2) > 0 ? 1 : 0), x = 21 + (rush ? 1 : m === 'wind' ? -2 : 0);
    // гусеница и катки
    a.g = 2;
    a.rect(x - 11, 28, 19, 5, IRON, -0.8);
    for (let k = 0; k < 4; k++) {
      a.g = 20 + k;
      a.ell(x - 8.5 + k * 4.6, 30.5, 1.8, 1.8, IRON, 1);
      a.px(x - 9 + k * 4.6 + (S(p.ph + k) > 0 ? 1 : 0), 30, IRON, -2, true);
    }
    // кузов: облупленная зелень поверх ржавчины
    a.g = 1;
    a.poly([x - 12, y + 9, x - 9, y + 2, x + 6, y + 1, x + 10, y + 8, x + 10, y + 20, x - 12, y + 20], PAINT);
    a.over = true;
    a.rect(x - 12, y + 17, 22, 3, RUST, 0);
    for (const [dx, dy, r] of [[-8, 14, 2.4], [5, 15, 2.2], [-2, 4, 1.4], [8, 9, 1.4]] as const) a.ell(x + dx, y + dy, r, r * 0.7, RUST, 0.3);
    a.line(x - 9, y + 10, x + 2, y + 10, PAINT, -1.8);
    for (let k = 0; k < 4; k++) a.line(x - 8 + k * 2.4, y + 12, x - 8 + k * 2.4, y + 15, PAINT, -2);
    a.over = false;
    // труба
    a.g = 3;
    a.rect(x - 9, y - 5, 4, 8, RUST, -0.4);
    a.rect(x - 10, y - 6, 6, 2, RUST, 0.8);
    if (hot) for (let k = 0; k < 7; k++) a.soft(x - 8 - k * 1.1 + S(k) * 1.2, y - 8 - k * 0.6, '#c8b8a0', 0.55 - k * 0.07);
    // голова-фара
    a.g = 4;
    a.ell(x + 7, y + 4, 4.6, 4.2, RUST, 0.2);
    a.ell(x + 8, y + 4, 2.8, 2.6, IRON, -1.6);
    const lamp = m === 'rest' ? '#8a5a2a' : m === 'hurt' ? '#ff5a3a' : '#ffb05a';
    for (const [dx, dy] of [[7, 3], [8, 3], [9, 4], [7, 4], [8, 5], [8, 4]] as const) a.glow(x + dx, y + dy, hot && dx === 8 ? '#fff6d8' : lamp);
    a.eye = [x + 8, y + 4];
    // рычаг и щётка-барабан
    const bx = x + 15 + (rush ? 2 : m === 'wind' ? -1 : 0), by = m === 'load' ? 14 : m === 'toss' ? 20 : m === 'wind' ? 24 : 27;
    a.g = 5;
    a.taper(x + 7, y + 13, bx - 2, by - 3, 3.4, 2.4, IRON, 0.4);
    a.g = 6;
    a.ell(bx, by, 4.2, 4.2, BRISTLE, -0.6);
    for (let k = 0; k < 10; k++) {
      const t = (k / 10) * TAU + p.ph * 0.7;
      a.line(bx + C(t) * 3, by + S(t) * 3, bx + C(t) * 5.6, Math.min(32, by + S(t) * 5.6), BRISTLE, k % 2 ? 1 : -0.6);
    }
    a.ell(bx, by, 1.5, 1.5, IRON, 1);
  });
}

// ───────────── Варзоб: камнегрыз ─────────────
function rockmaw(rim: string): EliteKit {
  return kit(44, 34, rim, 0.25, '#c8f070', ['wind', 'rear', 'roll*', 'slam', 'rest', 'hurt'], (a, p) => {
    const m = p.mode;
    if (m === 'roll') {
      // шар из валуна: мох показывает вращение
      a.g = 1;
      a.ell(22, 21, 11.6, 11.2, ROCK);
      a.over = true;
      for (let k = 0; k < 3; k++) {
        const t = p.ph + (k / 3) * TAU;
        a.ell(22 + C(t) * 7, 21 + S(t) * 7, 3, 2.4, MOSS, 0.2);
        a.line(22 + C(t + 0.8) * 4, 21 + S(t + 0.8) * 4, 22 + C(t + 1) * 10, 21 + S(t + 1) * 10, ROCK, -2);
      }
      a.over = false;
      a.glow(22 + C(p.ph + 2) * 4, 21 + S(p.ph + 2) * 4, '#c8f070');
      return;
    }
    const up = m === 'rear' ? 6 : 0, low = m === 'slam' ? 3 : m === 'rest' || m === 'wind' ? 2 : 0;
    const cy = 20 + low - up * 0.4, hx = 32 + (m === 'wind' ? -3 : 0), hy = 23 + low - up;
    // лапы
    for (const [k, x, l] of [[0, 12, -1], [1, 27, -1], [2, 15, 0], [3, 30, 0]] as const) {
      a.g = 10 + k;
      const front = k % 2 === 1;
      const fy = 33 - lift(p, k * 2.2) - (front ? up : 0), fx = x + gait(p, k * 2.2) + (front && m === 'slam' ? 3 : 0);
      a.taper(x, cy + 6, fx, fy - 1, 5, 4, HIDE, l);
      for (let c = 0; c < 3; c++) a.px(fx - 1 + c * 1.5, fy - 0.5, IVORY, 0.4, true);
    }
    // брюхо и голова
    a.g = 2;
    a.ell(21, cy + 4, 11, 5.4, HIDE, -0.4);
    a.g = 3;
    a.ell(hx, hy, 5.6, 4.6, HIDE, 0.4);
    const gape = m === 'rear' ? 3 : m === 'slam' ? 1.5 : m === 'rest' ? 2 : 0.6;
    a.poly([hx, hy + 1, hx + 8, hy + 1 - gape * 0.4, hx + 7, hy - 2.4], HIDE, 0.8);
    a.poly([hx - 1, hy + 2, hx + 7, hy + 2.4 + gape, hx + 1, hy + 5], HIDE, -0.4);
    for (let k = 0; k < 3; k++) {
      a.px(hx + 2.5 + k * 2, hy + 1.4, IVORY, 0.8, true);
      if (gape > 1) a.px(hx + 3 + k * 1.6, hy + 2 + gape * 0.6, IVORY, 0.4, true);
    }
    if (m === 'rest') a.px(hx + 1, hy - 1, HIDE, -2, true);
    else eye(a, hx + 1, hy - 1, '#c8f070', m === 'wind' || m === 'rear');
    a.eye = [hx + 1, hy - 1];
    // валун на спине
    a.g = 1;
    a.poly([7, cy + 5, 6, cy - 2, 11, cy - 10, 19, cy - 13, 27, cy - 11, 32, cy - 4, 32, cy + 3, 24, cy + 6], ROCK);
    a.over = true;
    a.line(11, cy - 8, 17, cy - 3, ROCK, -2);
    a.line(17, cy - 3, 16, cy + 5, ROCK, -2);
    a.line(17, cy - 3, 27, cy - 5, ROCK, -2);
    a.line(13, cy - 9, 19, cy - 12, ROCK, 1.6);
    a.ell(16, cy - 11, 5, 1.6, MOSS, 0.4);
    a.ell(27, cy - 8, 3.2, 1.6, MOSS, 0);
    a.ell(9, cy - 2, 1.6, 2.4, MOSS, -0.4);
    a.over = false;
  });
}

// ───────────── Озеро: цапля-тень ─────────────
function heron(rim: string): EliteKit {
  return kit(62, 46, rim, 0.45, '#ffd46b', ['wind', 'crouch', 'peck', 'dive', 'fan', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, air = m === 'dive', low = m === 'crouch' ? 7 : m === 'rest' ? 3 : 0;
    const cx = 27, cy = 23 + low - (air ? 4 : 0);
    // ноги-спицы с коленом назад
    for (const k of [0, 1]) {
      a.g = 10 + k;
      const fx = cx - 1 + k * 4 + gait(p, k * Math.PI, 4), fy = 45 - lift(p, k * Math.PI, 3);
      if (air) {
        a.line(cx + k * 3, cy + 5, cx - 9 + k * 3, cy + 14, BEAK, -0.8);
        a.line(cx - 9 + k * 3, cy + 14, cx - 15 + k * 3, cy + 16, BEAK, -0.4);
      } else {
        const kx = (cx + k * 3 + fx) / 2 - 3, ky = (cy + 5 + fy) / 2;
        a.line(cx + k * 3, cy + 5, kx, ky, BEAK, k ? 0 : -1);
        a.line(kx, ky, fx, fy - 1, BEAK, k ? 0 : -1);
        a.line(fx - 2, fy - 1, fx + 4, fy - 1, BEAK, k ? 0 : -1);
      }
    }
    // крыло
    const wing = m === 'fan' ? 2 : air || m === 'crouch' ? 1 : 0;
    a.g = 3;
    if (wing) for (let k = 0; k < 5; k++) {
      const t = -2.5 + k * 0.28 + (wing === 2 ? 0.5 : 0);
      a.taper(cx - 2, cy, cx - 2 + C(t) * (17 - k), cy + S(t) * (17 - k), 4, 1, PLUMES, 0.8 - k * 0.3);
    }
    // тело и хвост
    a.g = 1;
    a.rell(cx, cy + 1, 9, 5.6, air ? 0.5 : -0.2, PLUMES);
    a.poly([cx - 6, cy - 1, cx - 16, cy + 4, cx - 14, cy + 6, cx - 5, cy + 5], PLUMES, -0.8);
    a.over = true;
    for (let k = 0; k < 4; k++) a.line(cx - 7 + k * 2, cy - 1 + k * 0.5, cx - 2 + k * 2, cy + 3, PLUMES, k % 2 ? 1.2 : -1);
    a.ell(cx + 5, cy + 2, 3, 3, PALE, -0.4);
    a.over = false;
    // шея изогнута; в уколе вытянута
    const pts: [number, number][] = m === 'peck' ? [[cx + 7, cy - 1], [cx + 13, cy - 2], [cx + 18, cy + 1]]
      : m === 'wind' ? [[cx + 5, cy - 4], [cx + 1, cy - 11], [cx + 2, cy - 15]]
        : air ? [[cx + 8, cy + 2], [cx + 13, cy + 6], [cx + 16, cy + 11]]
          : m === 'rest' ? [[cx + 9, cy - 3], [cx + 14, cy], [cx + 15, cy + 6]]
            : [[cx + 9, cy - 5], [cx + 6, cy - 11], [cx + 9, cy - 16]];
    a.g = 2;
    let [ox, oy] = [cx + 6, cy];
    pts.forEach(([x, y], i) => {
      a.taper(ox, oy, x, y, 4.4 - i * 0.7, 3.8 - i * 0.6, i === 1 ? PALE : PLUMES, 0.5);
      [ox, oy] = [x, y];
    });
    // голова, хохол, клюв
    a.g = 4;
    a.ell(ox + 1, oy, 3.2, 2.5, PLUMES, 0.8);
    const dn = air || m === 'rest' ? 0.8 : m === 'wind' ? 0.1 : 0.12;
    a.taper(ox + 3, oy + 0.4, ox + 3 + C(dn) * 11, oy + 0.6 + S(dn) * 11, 2.8, 0.8, BEAK, 0.6);
    a.line(ox - 1, oy - 2, ox - 8, oy - 4 + (m === 'hurt' ? -2 : 0), PALE, 0.6);
    a.line(ox - 1, oy - 1, ox - 7, oy - 1, PLUMES, 1);
    if (m === 'rest') a.px(ox + 1, oy, PLUMES, -2, true);
    else eye(a, ox + 1, oy - 1, '#ffd46b', m === 'wind' || m === 'crouch');
    a.eye = [ox + 1, oy - 1];
  });
}

// ───────────── Ашт: соляной скорпион ─────────────
function scorpion(rim: string): EliteKit {
  return kit(64, 38, rim, 0.25, '#ff8a4a', ['wind', 'sting', 'claw', 'spit', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, cy = 27 + (m === 'rest' ? 3 : m === 'wind' ? 1 : 0), cx = 27;
    // ноги
    for (let k = 0; k < 4; k++) for (const near of [0, 1]) {
      a.g = 10 + k + near * 4;
      const t = k * 1.7 + near * Math.PI, bx = cx - 7 + k * 4.4, fx = bx + (k - 1.5) * 3.4 + gait(p, t, 1.6) + near * 1.5;
      a.taper(bx, cy + 1, (bx + fx) / 2 + (k - 1.5), cy - 4 - lift(p, t), 2, 1.8, CHITIN, near ? 0.2 : -1.2);
      a.taper((bx + fx) / 2 + (k - 1.5), cy - 4 - lift(p, t), fx, 37 - lift(p, t), 1.8, 0.8, CHITIN, near ? 0.2 : -1.2);
    }
    // хвост дугой, на конце — светящееся жало
    const hit = m === 'spit' || m === 'claw', back = m === 'sting';
    const seg: [number, number][] = back ? [[14, cy - 6], [9, cy - 13], [7, cy - 19], [11, cy - 23]]
      : hit ? [[14, cy - 8], [15, cy - 16], [22, cy - 21], [31, cy - 20]]
        : m === 'rest' ? [[13, cy - 2], [7, cy - 3], [3, cy + 2], [2, cy + 6]]
          : [[14, cy - 7], [11, cy - 14], [14, cy - 20], [21, cy - 22]];
    a.g = 2;
    let [ox, oy] = [18, cy - 1];
    seg.forEach(([x, y], i) => {
      a.taper(ox, oy, x, y, 5.4 - i * 0.7, 4.6 - i * 0.7, CHITIN, 0.2);
      a.over = true;
      a.ell(x, y - 1, 2, 1.2, SALT, 0.2);
      a.over = false;
      [ox, oy] = [x, y];
    });
    a.g = 3;
    const sx = back ? 3 : hit ? 4 : m === 'rest' ? -1 : 3, sy = back ? 3 : hit ? 3 : m === 'rest' ? 2 : 3;
    a.ell(ox, oy, 2.8, 2.5, CHITIN, 0.8);
    a.taper(ox, oy, ox + sx, oy + sy, 2, 0.6, IVORY, 0.6);
    a.glow(ox + 1, oy, back || hit ? '#ffffff' : '#ff8a4a');
    a.glow(ox, oy, '#ff8a4a');
    // туловище под соляной коркой
    a.g = 1;
    a.ell(cx - 1, cy, 12, 5.6, CHITIN);
    a.over = true;
    for (let k = 0; k < 4; k++) a.line(cx - 9 + k * 4.4, cy - 4, cx - 10 + k * 4.4, cy + 4, CHITIN, -1.8);
    for (const [dx, dy, r] of [[-7, -3, 2.6], [-1, -4, 3], [5, -3, 2.4]] as const) a.ell(cx + dx, cy + dy, r, r * 0.6, SALT, 0.3);
    a.over = false;
    a.g = 7;
    a.poly([cx - 5, cy - 5, cx - 3, cy - 10, cx - 1, cy - 5], SALT, 0.8);
    a.poly([cx + 1, cy - 5, cx + 4, cy - 9, cx + 5, cy - 4], SALT, 0.4);
    // голова
    a.g = 4;
    a.ell(cx + 11, cy, 4.2, 3.6, CHITIN, 0.5);
    for (const k of [0, 1]) a.glow(cx + 12 + k * 2, cy - 2 + k, m === 'wind' || back ? '#ffffff' : m === 'rest' ? '#7a3a1a' : '#ff8a4a');
    a.eye = [cx + 13, cy - 2];
    // клешни
    for (const k of [0, 1]) {
      a.g = 5 + k;
      const r = m === 'claw' ? 8 : m === 'wind' ? -2 : 3, kx = cx + 16 + r + k * 2, ky = cy - 3 + k * 5 - (m === 'wind' ? 4 : 0);
      a.taper(cx + 9, cy + k * 2, kx - 3, ky, 3, 2.8, CHITIN, k ? 0.3 : -0.8);
      a.ell(kx, ky, 3.8, 3, CHITIN, k ? 0.8 : -0.4);
      const o = m === 'wind' ? 2.4 : 0.6;
      a.poly([kx + 1, ky - 2.4, kx + 7, ky - 2 - o, kx + 3, ky], SALT, k ? 0.6 : -0.6);
      a.poly([kx + 1, ky + 2, kx + 7, ky + 1 + o, kx + 3, ky - 0.4], SALT, k ? 0 : -1);
    }
  });
}

// ───────────── Руины: глиняный слон ─────────────
function elephant(rim: string): EliteKit {
  return kit(68, 50, rim, 0.25, '#7ff0e0', ['wind', 'rear', 'trunk', 'charge*', 'slam', 'spray', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, up = m === 'rear' ? 6 : 0, low = m === 'rest' ? 3 : m === 'slam' ? 2 : 0;
    const q: Pose = m === 'charge' ? { mode: 'walk', ph: p.ph } : p;
    const cx = 28, cy = 25 + low - up * 0.4;
    // ноги-столбы
    for (const [k, x, l] of [[0, 19, -1.2], [1, 36, -1.2], [2, 23, 0], [3, 40, 0]] as const) {
      a.g = 10 + k;
      const front = k % 2 === 1, t = k * 2.3, fx = x + gait(q, t, 2.6), fy = 49 - lift(q, t, 2) - (front ? up : 0);
      a.taper(x, cy + 6, fx, fy - 4, 8, 7, CLAY, l);
      a.rect(Math.round(fx - 4), Math.round(fy - 4), 8, 4, CLAY, l - 0.5);
      for (let c = 0; c < 3; c++) a.px(fx - 2 + c * 2, fy - 1, IVORY, -0.6, true);
    }
    // туловище
    a.g = 1;
    a.ell(cx, cy, 16, 11, CLAY);
    a.line(cx - 15, cy - 2, cx - 19, cy + 9, CLAY, -0.6);
    // трещины обжига: внутри тлеет бирюза
    a.over = true;
    a.line(cx - 12, cy + 3, cx - 6, cy + 6, CLAY, -2.4);
    a.line(cx - 6, cy + 6, cx - 4, cy + 10, CLAY, -2.4);
    a.glow(cx - 6, cy + 6, '#7ff0e0');
    a.glow(cx - 10, cy + 4, '#3fa89c');
    a.over = false;
    // попона с золотой каймой
    a.g = 2;
    a.poly([cx - 9, cy - 11, cx + 7, cy - 11, cx + 9, cy + 3, cx - 11, cy + 3], CLOTH);
    a.over = true;
    for (let x = cx - 11; x <= cx + 9; x++) {
      a.px(x, cy + 2, GILT, x % 3 === 0 ? 1 : 0);
      a.px(x, cy + 3, GILT, -0.6);
    }
    for (let k = 0; k < 3; k++) {
      a.px(cx - 6 + k * 5, cy - 4, GILT, 1);
      for (const [dx, dy] of [[-1, -3], [1, -3], [0, -2], [0, -4]] as const) a.px(cx - 6 + k * 5 + dx, cy + dy - 1, GILT, 0);
    }
    a.over = false;
    a.g = 8;
    for (let k = 0; k < 4; k++) a.px(cx - 9 + k * 5.6, cy + 5, GILT, 0.6);
    // башенка погонщика: пустая
    a.g = 3;
    a.rect(cx - 6, cy - 17, 11, 6, CLAY, -0.2);
    for (let k = 0; k < 4; k++) a.rect(cx - 6 + k * 3, cy - 19, 2, 2, CLAY, 0.6);
    a.over = true;
    a.rect(cx - 3, cy - 15, 2, 3, CLAY, -2.6);
    a.rect(cx + 1, cy - 15, 2, 3, CLAY, -2.6);
    a.over = false;
    // голова
    const hx = 46 + (m === 'wind' ? -3 : m === 'charge' ? 2 : 0), hy = cy - 3 - up * 0.6 + (m === 'charge' || m === 'rest' ? 3 : 0);
    a.g = 4;
    a.ell(hx, hy, 8, 7.6, CLAY, 0.4);
    // хобот
    const tr: [number, number][] = m === 'trunk' || m === 'rear' ? [[hx + 9, hy - 1], [hx + 12, hy - 8], [hx + 9, hy - 14]]
      : m === 'spray' ? [[hx + 9, hy + 1], [hx + 15, hy - 1], [hx + 18, hy - 5]]
        : m === 'wind' || m === 'charge' ? [[hx + 8, hy + 6], [hx + 9, hy + 11], [hx + 5, hy + 13]]
          : [[hx + 8, hy + 7], [hx + 8, hy + 14], [hx + 11 + S(p.ph), hy + 18]];
    a.g = 5;
    let [ox, oy] = [hx + 5, hy + 1];
    tr.forEach(([x, y], i) => {
      a.taper(ox, oy, x, y, 6 - i * 1.3, 5 - i * 1.3, CLAY, 0.3);
      [ox, oy] = [x, y];
    });
    // бивни
    a.g = 6;
    a.taper(hx + 4, hy + 5, hx + 11, hy + 7, 2.6, 2, IVORY, 0);
    a.taper(hx + 11, hy + 7, hx + 16, hy + 3, 2, 0.8, IVORY, 0.6);
    // ухо
    a.g = 7;
    a.rell(hx - 5, hy + 1 + (m === 'wind' ? -2 : 0), 5, 7, m === 'charge' ? 0.5 : 0.1, CLAY, -0.5);
    a.over = true;
    a.ell(hx - 5, hy + 1, 2.6, 4.4, CLAY, -1.4);
    for (let k = 0; k < 4; k++) a.px(hx - 1 + k * 2, hy - 5 + Math.abs(k - 1.5), GILT, 0.8);
    a.over = false;
    if (m === 'rest') a.px(hx + 3, hy - 1, CLAY, -2.4, true);
    else eye(a, hx + 3, hy - 1, '#7ff0e0', m === 'wind' || m === 'rear' || m === 'trunk');
    a.eye = [hx + 3, hy - 1];
  });
}

// ───────────── Пещеры: слепой копатель ─────────────
function digger(rim: string): EliteKit {
  return kit(54, 34, rim, 0.45, '#ff8ab0', ['wind', 'dig', 'burrow*', 'swipe', 'leap', 'rest', 'hurt'], (a, p) => {
    const m = p.mode;
    if (m === 'burrow') {
      // над полом — только бугор с кристаллами
      a.g = 1;
      a.ell(27, 34, 11, 4 + S(p.ph) * 0.8, FUR, 0.3);
      for (const [x, h] of [[21, 5], [27, 7], [32, 4]] as const) a.poly([x - 2, 31, x + S(p.ph + x) * 0.8, 31 - h, x + 2, 31], CRYS, 0.6);
      return;
    }
    const low = m === 'dig' ? 4 : m === 'rest' ? 2 : 0, cy = 22 + low, cx = 24;
    // задние лапы
    for (const k of [0, 1]) {
      a.g = 10 + k;
      const fx = cx - 7 + k * 5 + gait(p, k * Math.PI), fy = 33 - lift(p, k * Math.PI) - (m === 'leap' ? 1 : 0);
      a.taper(cx - 6 + k * 5, cy + 4, fx, fy - 1, 5, 3.6, FUR, k ? -0.2 : -1.2);
      a.ell(fx + 1, fy - 1, 2.6, 1, PAW, k ? 0 : -1);
    }
    a.g = 1;
    a.ell(cx, cy, 13, 9, FUR);
    a.over = true;
    for (let k = 0; k < 9; k++) a.line(cx - 9 + k * 2.2, cy + 1 + (k % 3), cx - 10.5 + k * 2.2, cy + 4 + (k % 3), FUR, k % 2 ? 1.1 : -1);
    a.over = false;
    // друза на хребте
    a.g = 2;
    for (const [x, h, l] of [[-9, 5, -0.4], [-4, 9, 0.6], [1, 7, 0.2], [5, 5, -0.2]] as const) a.poly([cx + x - 2.4, cy - 6, cx + x - 1, cy - 7 - h, cx + x + 2, cy - 6], CRYS, l);
    a.glow(cx - 5, cy - 12, '#b89cff');
    // голова без глаз: морда со звездой-носом
    const hx = cx + 12, hy = cy + 1 + (m === 'dig' ? 3 : m === 'leap' ? -3 : 0);
    a.g = 3;
    a.ell(hx, hy, 6, 5, FUR, 0.6);
    a.taper(hx + 3, hy + 1, hx + 8, hy + 2, 4.4, 3, FUR, 0.4);
    const hot = m === 'wind' || m === 'dig';
    for (let k = 0; k < 7; k++) {
      const t = (k / 7) * TAU + 0.3, r = hot ? 3.2 : 2.4;
      a.px(hx + 9 + C(t) * r, hy + 2 + S(t) * r, PAW, 0.8, true);
    }
    a.glow(hx + 9, hy + 2, hot ? '#ffffff' : m === 'rest' ? '#8a4a5e' : '#ff8ab0');
    a.glow(hx + 8, hy + 2, '#ff8ab0');
    a.eye = [hx + 9, hy + 2];
    a.over = true;
    a.line(hx, hy - 2, hx + 2, hy - 1, FUR, -1.6);
    a.over = false;
    // лапы-лопаты
    for (const k of [0, 1]) {
      a.g = 5 + k;
      const t = gait(p, k * Math.PI + 1, 2);
      const [px, py] = m === 'wind' ? [hx + 1 + k * 2, hy - 9 + k * 2] : m === 'swipe' ? [hx + 9 + k * 2, hy + 3 + k * 3] : m === 'leap' ? [hx + 5 + k * 4, hy - 9 + k * 3] : m === 'dig' ? [hx + 2 + k * 5, 31] : [cx + 7 + k * 5 + t, 31 - lift(p, k * Math.PI + 1)];
      a.taper(cx + 7 + k * 2, cy + 3, px, py, 5, 4, FUR, k ? 0.3 : -0.9);
      a.ell(px, py, 3.6, 2.8, PAW, k ? 0.3 : -0.8);
      for (let c = 0; c < 4; c++) a.line(px + 1 + c * 0.6, py - 2 + c * 1.3, px + 5 + c * 0.2, py - 2.5 + c * 1.6, IVORY, k ? 0.6 : -0.6);
    }
  });
}

// ───────────── Изнанка: битый кадр ─────────────
function frame(rim: string): EliteKit {
  return kit(56, 40, rim, 0.5, '#5ef0e0', ['wind', 'noise', 'slash', 'scan', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, hot = m === 'wind' || m === 'noise';
    const cx = 26 + (m === 'slash' ? 2 : 0), top = 5 + (m === 'rest' ? 3 : 0) + (m === 'walk' && S(p.ph * 2) > 0 ? 1 : 0);
    // ноги из плёнки
    for (const k of [0, 1]) {
      a.g = 10 + k;
      const fx = cx - 4 + k * 7 + gait(p, k * Math.PI, 3), fy = 39 - lift(p, k * Math.PI, 2);
      a.line(cx - 2 + k * 4, top + 19, fx, fy - 1, FILM, k ? 1 : -0.4, 3);
      a.rect(Math.round(fx - 1), Math.round(fy - 2), 5, 2, PAPER, k ? -0.4 : -1.4);
    }
    // дальняя рука
    a.g = 12;
    a.line(cx - 6, top + 8, cx - 10 + gait(p, 0, 2), top + 17, FILM, -0.6, 3);
    // тело — киноплёнка с перфорацией
    a.g = 1;
    a.rect(cx - 7, top + 3, 14, 18, FILM, 0);
    a.over = true;
    for (let y = 0; y < 6; y++) {
      a.rect(cx - 6, top + 4 + y * 3, 2, 1, PAPER, 0.4);
      a.rect(cx + 4, top + 4 + y * 3, 2, 1, PAPER, 0.4);
    }
    a.rect(cx - 3, top + 11, 6, 4, PAPER, -0.8);
    a.rect(cx - 3, top + 16, 6, 4, PAPER, -1.2);
    a.px(cx - 1, top + 12, FILM, 0, true);
    a.px(cx, top + 13, FILM, 0, true);
    a.line(cx - 2, top + 18, cx + 1, top + 17, FILM, 0);
    a.over = false;
    // голова — рамка экрана, внутри помехи
    a.g = 2;
    a.rect(cx - 7, top - 4, 16, 12, PAPER, 0);
    a.rect(cx - 5, top - 2, 12, 8, FILM, -2);
    for (let k = 0; k < (m === 'noise' || m === 'scan' ? 20 : 9); k++) {
      const x = cx - 5 + ((k * 7 + Math.round(p.ph * 3)) % 12), y = top - 2 + ((k * 5) % 8);
      a.glow(x, y, k % 3 === 0 ? '#ff3d8b' : k % 3 === 1 ? '#2a8a86' : '#3a4a70');
    }
    const ec = m === 'rest' ? '#2a6a68' : '#5ef0e0';
    for (const x of [cx - 2, cx + 3]) for (const y of [top, top + 1, top + 2]) a.glow(x + (m === 'hurt' ? y - top - 1 : 0), y, hot ? '#ffffff' : ec);
    a.eye = [cx + 1, top + 1];
    // клинок-ножницы монтажёра
    a.g = 4;
    const [hx, hy, ex, ey] = m === 'slash' ? [cx + 12, top + 14, cx + 23, top + 13] : m === 'wind' ? [cx - 6, top + 3, cx - 15, top - 3] : m === 'noise' || m === 'scan' ? [cx + 12, top + 7, cx + 18, top - 1] : [cx + 9, top + 17, cx + 15, top + 25];
    a.line(cx + 5, top + 8, hx, hy, FILM, 1.4, 3);
    a.g = 5;
    a.taper(hx, hy, ex, ey, 2.4, 0.8, PAPER, 1);
    a.taper(hx, hy, ex + 1, ey + 3, 2, 0.8, PAPER, -0.4);
    a.glow(Math.round(ex), Math.round(ey), '#ff3d8b');
    // сдвиг строк: кадр рвётся
    if (m === 'hurt' || m === 'wind') for (let k = 0; k < 9; k++) a.soft(cx - 12 - k, top + 6 + (k % 3) * 6, k % 2 ? '#ff3d8b' : '#5ef0e0', 0.5 - k * 0.04);
  });
}

// ───────────── Тигровая балка: камышовый варан ─────────────
function varan(rim: string): EliteKit {
  return kit(82, 30, rim, 0.3, '#ffcf3a', ['wind', 'coil', 'bite', 'tail', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, low = m === 'wind' || m === 'rest' ? 2 : 0, cy = 20 + low, cx = 38 + (m === 'wind' ? -2 : m === 'bite' ? 2 : 0);
    // лапы вразвалку
    for (const [k, x, l] of [[0, -9, -1.2], [1, 8, -1.2], [2, -6, 0.1], [3, 11, 0.1]] as const) {
      a.g = 10 + k;
      const t = (k === 0 || k === 3 ? 0 : Math.PI), fx = cx + x + 2 + gait(p, t, 3) + (m === 'bite' ? (k % 2 ? 4 : -4) : 0), fy = 29 - lift(p, t);
      a.taper(cx + x, cy + 1, cx + x + (k % 2 ? 3 : -3), cy + 4, 4, 3.4, SCALE, l);
      a.taper(cx + x + (k % 2 ? 3 : -3), cy + 4, fx, fy - 1, 3.4, 2.4, SCALE, l);
      for (let c = 0; c < 3; c++) a.px(fx + 1 + c, fy - 0.5, IVORY, -0.2, true);
    }
    // хвост
    const ty = m === 'coil' ? -11 : m === 'tail' ? 6 : m === 'bite' ? -2 : 3 + gait(p, 1, 1.4);
    a.g = 2;
    a.taper(cx - 9, cy, cx - 20, cy + ty * 0.4 + 1, 7, 4.4, SCALE, 0);
    a.taper(cx - 20, cy + ty * 0.4 + 1, cx - (m === 'coil' ? 23 : 33), cy + ty, 4.4, 1, SCALE, 0.2);
    // тело
    a.g = 1;
    a.ell(cx, cy, 13, 5.8, SCALE);
    a.over = true;
    a.ell(cx + 1, cy + 4, 10, 2, BELLY, -0.2);
    for (let k = 0; k < 6; k++) {
      a.line(cx - 10 + k * 4, cy - 5, cx - 11 + k * 4, cy + 1, SCALE, -1.8);
      a.px(cx - 8 + k * 4, cy - 2, BELLY, 0.2);
      a.px(cx - 8 + k * 4, cy, BELLY, -0.6);
    }
    a.over = false;
    a.g = 7;
    for (let k = 0; k < 7; k++) a.poly([cx - 11 + k * 3.4, cy - 4.6, cx - 10.5 + k * 3.4, cy - 8 + Math.abs(k - 3) * 0.6, cx - 8 + k * 3.4, cy - 4.6], SCALE, 1.2);
    // шея и голова
    const hx = cx + 19 + (m === 'bite' ? 5 : m === 'wind' ? -3 : 0), hy = cy - 3 + (m === 'rest' ? 5 : m === 'coil' ? -3 : 0) + (m === 'bite' ? 1 : 0);
    a.g = 3;
    a.taper(cx + 9, cy - 1, hx - 2, hy, 8, 6, SCALE, 0.2);
    a.g = 4;
    const gape = m === 'bite' ? 3.4 : m === 'wind' ? 1.6 : 0.4;
    a.poly([hx - 4, hy - 4, hx + 4, hy - 3.4, hx + 11, hy - gape * 0.5, hx + 10, hy + 1 - gape * 0.4, hx - 3, hy + 1.6], SCALE, 0.9);
    a.poly([hx - 3, hy + 2, hx + 9, hy + 2 + gape, hx + 8, hy + 3.4 + gape, hx - 3, hy + 4.4], BELLY, -0.2);
    if (gape > 1) {
      for (let k = 0; k < 4; k++) a.px(hx + 2 + k * 2, hy + 1.6, IVORY, 0.8, true);
      a.line(hx + 4, hy + 2.4, hx + 14, hy + 3, CAPE, 1.6);
      a.px(hx + 15, hy + 2, CAPE, 2, true);
      a.px(hx + 15, hy + 4, CAPE, 2, true);
    }
    if (m === 'rest') a.px(hx + 1, hy - 2, SCALE, -2, true);
    else eye(a, hx + 1, hy - 2, '#ffcf3a', m === 'wind' || m === 'coil');
    a.eye = [hx + 1, hy - 2];
  });
}

// ───────────── Памир: снежный дикарь ─────────────
function wildman(rim: string): EliteKit {
  return kit(56, 62, rim, 0.3, '#5ec8ff', ['wind', 'lift', 'crouch', 'throw', 'leap', 'roar', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, low = m === 'crouch' ? 6 : m === 'rest' ? 4 : 0, top = 23 + low + (m === 'walk' && S(p.ph * 2) > 0.2 ? 1 : 0), cx = 26;
    const arm = (x0: number, y0: number, x1: number, y1: number, l: number): void => {
      const kx = (x0 + x1) / 2 + (x1 > x0 ? -2 : 2), ky = (y0 + y1) / 2;
      a.taper(x0, y0, kx, ky, 8, 7, SNOWFUR, l);
      a.taper(kx, ky, x1, y1, 7, 7.4, SNOWFUR, l);
      a.ell(x1, y1 + 1, 3, 2.8, SKIN, l + 0.4);
    };
    const reach: Record<string, [number, number, number, number]> = {
      lift: [-8, -10, 6, -12], throw: [-12, 10, 21, 2], crouch: [-14, 21, 12, 22], leap: [-14, -7, 15, -9], roar: [-19, 2, 20, 0], rest: [-12, 24, 12, 25],
    };
    const r = reach[m] ?? [-13 - gait(p, 0, 3), 22, 13 + gait(p, 0, 3), 22];
    // дальняя рука, ноги
    a.g = 5;
    arm(cx - 7, top + 5, cx + r[0], Math.min(57, top + r[1]), -1.3);
    for (const k of [0, 1]) {
      a.g = 10 + k;
      const air = m === 'leap', fx = cx - 6 + k * 10 + gait(p, k * Math.PI, 3) + (air ? -3 : 0), fy = 61 - lift(p, k * Math.PI, 2) - (air ? 2 : 0);
      a.taper(cx - 5 + k * 9, top + 23, fx, fy - 3, 9, 7.4, SNOWFUR, k ? -0.2 : -1.3);
      a.ell(fx + 2, fy - 1.5, 5, 1.8, SKIN, k ? 0.2 : -0.6);
    }
    // торс
    a.g = 1;
    a.poly([cx - 11, top + 2, cx + 9, top, cx + 13, top + 10, cx + 9, top + 26, cx - 9, top + 27, cx - 14, top + 12], SNOWFUR);
    a.over = true;
    for (let k = 0; k < 14; k++) {
      const x = cx - 10 + ((k * 7) % 20), y = top + 6 + ((k * 5) % 18);
      a.line(x, y, x - 1, y + 3, SNOWFUR, k % 2 ? -1.3 : 1);
    }
    a.ell(cx + 3, top + 10, 5, 4, SKIN, 0);
    a.line(cx + 3, top + 7, cx + 3, top + 13, SKIN, -1);
    a.over = false;
    // голова, вжатая в плечи
    const hx = cx + 5 + (m === 'rest' ? 2 : 0), hy = top - 3 + (m === 'rest' ? 3 : 0);
    a.g = 2;
    a.ell(hx, hy, 8, 8, SNOWFUR, 0.4);
    a.poly([hx - 6, hy - 5, hx - 9, hy - 10, hx - 2, hy - 7], SNOWFUR, 0.6);
    a.poly([hx + 1, hy - 7, hx + 3, hy - 12, hx + 6, hy - 6], SNOWFUR, 0.9);
    a.over = true;
    a.ell(hx + 3, hy + 1, 4.8, 4.4, SKIN, 0.3);
    a.line(hx - 1, hy - 2, hx + 7, hy - 2, SKIN, -1.6);
    if (m === 'roar' || m === 'lift') {
      a.ell(hx + 4, hy + 3.6, 2.6, m === 'roar' ? 2.6 : 1.4, SKIN, -2);
      a.px(hx + 2, hy + 2, IVORY, 0.8, true);
      a.px(hx + 6, hy + 2, IVORY, 0.8, true);
    } else {
      a.line(hx + 1, hy + 4, hx + 6, hy + 4, SKIN, -1.6);
      a.px(hx + 2, hy + 3, IVORY, 0.4, true);
      a.px(hx + 5, hy + 3, IVORY, 0.4, true);
    }
    a.over = false;
    const ec = m === 'rest' ? '#2a5a80' : '#5ec8ff', hot = m === 'lift' || m === 'crouch' || m === 'roar';
    a.glow(hx + 1, hy, hot ? '#ffffff' : ec);
    a.glow(hx + 2, hy, ec);
    a.glow(hx + 5, hy, hot ? '#ffffff' : ec);
    a.glow(hx + 6, hy, ec);
    a.eye = [hx + 4, hy];
    // ближняя рука; в замахе — снежный ком
    a.g = 6;
    arm(cx + 9, top + 5, cx + r[2], Math.min(57, top + r[3]), 0.3);
    if (m === 'lift') {
      a.g = 7;
      a.ell(cx - 1, top - 16 + 2, 6, 5, SNOWFUR, 1.4);
    }
  });
}

// ───────────── Хисор: пустой латник ─────────────
function hollow(rim: string): EliteKit {
  return kit(66, 62, rim, 0.35, '#ff8a4a', ['wind', 'aim', 'slash', 'hurl', 'rest', 'hurt'], (a, p) => {
    const m = p.mode, low = m === 'rest' ? 5 : m === 'wind' ? 1 : 0, top = 27 + low + (m === 'walk' && S(p.ph * 2) > 0.2 ? 1 : 0), cx = 30 + (m === 'slash' ? 2 : 0);
    // плащ
    a.g = 8;
    const sway = m === 'slash' ? -7 : gait(p, 1, 2);
    a.poly([cx - 5, top + 2, cx + 1, top + 2, cx - 2, top + 26, cx - 11 + sway, top + 31, cx - 9 + sway * 0.5, top + 18], CAPE);
    // ноги
    for (const k of [0, 1]) {
      a.g = 10 + k;
      const fx = cx - 4 + k * 7 + gait(p, k * Math.PI, 3.4) + (m === 'slash' ? (k ? 5 : -5) : 0), fy = 61 - lift(p, k * Math.PI, 2);
      a.taper(cx - 2 + k * 4, top + 18, (cx - 2 + k * 4 + fx) / 2 + 1, top + 25 - low * 0.4, 5.4, 4.6, ARMOR, k ? 0 : -1.3);
      a.taper((cx - 2 + k * 4 + fx) / 2 + 1, top + 25 - low * 0.4, fx, fy - 2, 4.6, 3.8, ARMOR, k ? 0.2 : -1.1);
      a.rect(Math.round(fx - 2), Math.round(fy - 2), 7, 2, ARMOR, k ? 0.4 : -1);
      a.px((cx - 2 + k * 4 + fx) / 2 + 2, top + 24 - low * 0.4, GILT, 0.4, true);
    }
    // кираса: в щелях тлеет пустота
    a.g = 1;
    a.poly([cx - 7, top + 2, cx + 7, top + 1, cx + 8, top + 9, cx + 5, top + 19, cx - 5, top + 19, cx - 8, top + 10], ARMOR);
    a.over = true;
    for (let y = 0; y < 4; y++) a.line(cx - 6, top + 7 + y * 3, cx + 6, top + 6 + y * 3, ARMOR, y % 2 ? -1.6 : 1.1);
    for (let y = 0; y < 3; y++) a.glow(cx + 1 - y, top + 8 + y * 3, '#ff8a4a');
    a.line(cx - 5, top + 18, cx + 5, top + 18, GILT, 0);
    a.over = false;
    a.g = 3;
    a.ell(cx - 6, top + 3, 4, 3, ARMOR, -0.6);
    a.ell(cx + 6, top + 3, 4.4, 3.2, ARMOR, 0.8);
    // шлем с пустым забралом и высоким гребнем
    const hx = cx + 2 + (m === 'rest' ? 2 : 0), hy = top - 4 + (m === 'rest' ? 2 : 0);
    a.g = 2;
    a.ell(hx, hy, 5.2, 5, ARMOR, 0.6);
    a.poly([hx - 2, hy - 4, hx, hy - 11, hx + 2, hy - 4], GILT, 0.4);
    a.g = 9;
    a.poly([hx - 1, hy - 9, hx - 11 + sway * 0.3, hy - 9, hx - 9, hy - 3, hx - 2, hy - 5], CAPE, 1);
    a.g = 2;
    a.over = true;
    a.rect(hx, hy - 1, 6, 4, ARMOR, -3);
    a.line(hx - 4, hy - 2, hx + 5, hy - 2, GILT, 0.2);
    a.over = false;
    const ec = m === 'rest' ? '#7a3a1a' : '#ff8a4a', hot = m === 'wind' || m === 'aim';
    for (const x of [hx + 1, hx + 4]) a.glow(x, hy, hot ? '#ffffff' : ec);
    a.glow(hx + 1, hy + 1, ec);
    a.glow(hx + 4, hy + 1, ec);
    a.eye = [hx + 3, hy];
    // глефа
    const [x0, y0, x1, y1] = m === 'wind' ? [cx - 8, top + 4, cx - 20, top - 8] : m === 'slash' ? [cx + 2, top + 12, cx + 26, top + 12]
      : m === 'aim' ? [cx - 14, top + 1, cx + 18, top + 1] : m === 'hurl' ? [cx + 12, top + 9, cx + 15, top + 9] : m === 'rest' ? [cx + 11, top + 27, cx + 13, top - 4] : [cx + 9, top + 30, cx + 12, top - 13];
    a.g = 6;
    if (m !== 'hurl') {
      a.line(x0, y0, x1, y1, HIDE, 0.8, 2);
      const d = Math.atan2(y1 - y0, x1 - x0);
      a.poly([x1 - S(d) * 3, y1 + C(d) * 3, x1 + C(d) * 9, y1 + S(d) * 9, x1 + S(d) * 2.4, y1 - C(d) * 2.4], ARMOR, 2);
      a.glow(Math.round(x1 + C(d) * 4), Math.round(y1 + S(d) * 4), '#ff8a4a');
    }
    // ближняя рука держит древко, на другой — щит
    a.g = 7;
    const [gx, gy] = m === 'wind' ? [cx - 9, top + 5] : m === 'slash' || m === 'hurl' ? [cx + 13, top + 11] : m === 'aim' ? [cx + 4, top + 1] : [cx + 10, top + 14];
    a.taper(cx + 6, top + 4, gx, gy, 4.4, 3.8, ARMOR, 0.6);
    a.ell(gx, gy, 2, 2, GILT, 0);
    if (m === 'walk') {
      a.g = 4;
      a.ell(cx + 14, top + 11, 3.6, 8.4, ARMOR, 0.2);
      a.over = true;
      a.ell(cx + 14, top + 11, 1.2, 4.6, GILT, 0.2);
      a.glow(cx + 14, top + 11, '#ff8a4a');
      a.over = false;
    }
  });
}

export const ELITE_MAKERS: Record<string, (rim: string) => EliteKit> = { sweeper, rockmaw, heron, scorpion, elephant, digger, frame, varan, wildman, hollow };
