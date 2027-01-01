/**
 * Враги: тени, расползающиеся из глубин, и пробуждённые древние механизмы. Всё рисуется кодом
 * при загрузке (см. mobpaint.ts): у каждого вида свои кадры покоя/шага, телеграфа, атаки и удара,
 * а у теней — контровой свет цвета зоны, чтобы силуэт читался и в темноте, и на ярком закате.
 * Нарисованы «лицом вправо»; влево — зеркальная копия.
 */
import { Art, mat, mobSheet, Sheet, withMobSheet, type BuildOpts, type Mat, type MobFrame } from './mobpaint';
import { ELITE_MAKERS } from './elitesprites';
import { ByteBudgetCache, MiB } from './resource-cache';

export interface MobKit {
  f: Record<string, MobFrame[]>;
  /** Цвет глаз/ядра (ореол, телеграф). */
  eye: string;
  /** Контровой свет зоны. */
  rim: string;
}

/** Контровой свет теней по зонам: чем светит мир вокруг. */
const RIM: Record<string, string> = {
  city: '#ff5ab0',
  varzob: '#c8e4ff',
  lake: '#7ff0e8',
  ruins: '#ffc070',
  caves: '#b89cff',
  pamir: '#d8ecff',
  hisor: '#ff8a4a',
  tugai: '#e8d870',
  asht: '#ffd8a0',
};
export const rimOf = (z: string): string => RIM[z] ?? '#ff5ab0';

const OUT = '#05020a';

// ── материалы ──
const SH = mat(['#040208', '#0b0614', '#140c22', '#1e1232', '#2c1c48', '#432a64']);
const SHW = mat(['#03080c', '#08121c', '#0e1e2c', '#16303e', '#224658', '#345e72']);
const SHG = mat(['#05080a', '#0c1410', '#14201a', '#1e3026', '#2c4434', '#3e5c44']);
const METAL = mat(['#07080f', '#12141f', '#1f2233', '#30344a', '#474d68', '#6a7290', '#98a0bc']);
const BRONZE = mat(['#1e0f06', '#3a200e', '#5e3618', '#8a5426', '#b87a3a', '#e0a85a', '#ffd890']);
const PATINA = mat(['#0e2622', '#1a4038', '#2a6050', '#3f8a70', '#5cb090'], { base: 2 });
const STEEL = mat(['#2a2e3c', '#4a5068', '#7a84a0', '#b0bad0', '#e8f0ff'], { base: 2.6 });
const BONE = mat(['#4a4038', '#8a7c68', '#c8b89a', '#f4ead8'], { base: 2.2 });
const ICE = mat(['#0c1626', '#16283e', '#22405e', '#346082', '#5088aa', '#78b4d0', '#a8dcf0', '#e0f6ff'], { base: 4.2 });
const SNOW = mat(['#6a7a98', '#9aaac8', '#c8d8ee', '#eef6ff'], { base: 2.4, soft: 0.7 });
/** Снежный волк Памира: шуба и тёмные лапы. */
const WOLF_SNOW = mat(['#10141f', '#1c2236', '#2c3550', '#44506c', '#64769a', '#8ea2c0', '#b8c8dc'], { base: 3.2 });
const WOLF_LEG = mat(['#0e1220', '#1c2236', '#2c3550', '#44506c', '#66748e'], { base: 2.2 });
const FROST = mat(['#3a4868', '#6a7ca0', '#a8bcd8', '#e0ecff'], { base: 2.1 });
/** Панцирь краба: тёмная ржавая медь — читается и в бирюзовой воде. */
const SHELL = mat(['#0e0504', '#1e0c08', '#34160e', '#4e2416', '#6e3820', '#93522e', '#b87442']);
/** Кристальный жук: бирюзовая друза на тёмно-сине-зелёном панцире — не тонет в фиолетовых пещерах. */
const CRYS_T = mat(['#04202a', '#0a3a46', '#106a6a', '#1aa094', '#4ed8c8', '#b0fff0'], { base: 3.2, soft: 1.4 });
const SHELL_T = mat(['#02080c', '#06141c', '#0a2230', '#103444', '#184a5c', '#24667a']);
const CRYS = mat(['#1a0e3a', '#34207a', '#5a3cc0', '#8a6cff', '#bca8ff', '#f0e8ff'], { base: 3.2, soft: 1.4 });
/** Гребень рыцаря: яркий конский волос. */
const PLUME = mat(['#2a040c', '#5a0a18', '#8e1424', '#c42a30', '#f05a44', '#ff9a72'], { base: 3 });
const CAPE = mat(['#0e0208', '#1e0610', '#320c1a', '#4c1426', '#6a1e34']);
const GOLD = mat(['#4a2a08', '#8a5a18', '#d09a38', '#ffe08a'], { base: 2 });
const JELLY = mat(['#0a3a50', '#146a80', '#2aa0b8', '#5ad0e0', '#a0f0f8', '#e8ffff'], { base: 2.6, alpha: 0.82 });
const JELLY_IN = mat(['#1a5a78', '#3a9ab8', '#7ad8ec', '#c8faff'], { base: 1.6, alpha: 0.6 });
const FIN = mat(['#0a1a26', '#163044', '#24506a'], { alpha: 0.75 });

const STONE: Record<string, Mat> = {
  city: mat(['#0e0e16', '#1c1c26', '#2c2c3a', '#424252', '#5c5c6e', '#7c7c8e']),
  varzob: mat(['#141114', '#262022', '#3a3134', '#524548', '#6e5e5c', '#8e7c76']),
  ruins: mat(['#1c120a', '#33221a', '#4e3826', '#6e5236', '#94704a', '#b89262']),
  tugai: mat(['#0f120c', '#1d2216', '#2e3422', '#444a32', '#5e6444', '#7c8058']),
  asht: mat(['#1a1410', '#30261e', '#4a3c2e', '#685642', '#8a7458', '#b09a78']),
};
const MOSS = mat(['#13200c', '#24381a', '#3a5a24', '#5a8232', '#80aa44'], { base: 2.2 });
const SALT = mat(['#7a7468', '#aaa294', '#d8d2c4', '#fffaf0'], { base: 2.2, soft: 0.6 });
const DUST = mat(['#3a2e22', '#5e4c38', '#8a7254', '#b49a74'], { base: 2 });

const PINK = '#ff3d8b';
const PINK_W = '#ffd0e8';

type Paint = (a: Art) => void;
function mk(W: number, H: number, ax: number, ay: number, o: BuildOpts, paint: Paint): MobFrame {
  const a = new Art(W, H);
  paint(a);
  const b = a.build({ out: OUT, ...o, rimA: Math.min(1, (o.rimA ?? 0.5) * 1.4) });
  return mobSheet().add(b.pix, b.glow, ax, ay, b.eye);
}
const S = Math.sin;
const C = Math.cos;
const TAU = Math.PI * 2;

/** Глаз: тёмная глазница, яркий зрачок и белая искра. */
function eyeDot(a: Art, x: number, y: number, c: string, hot = PINK_W, big = false): void {
  a.glow(x, y, hot);
  a.glow(x - 1, y, c);
  if (big) {
    a.glow(x, y + 1, c);
    a.glow(x - 1, y + 1, c);
  }
}

// ───────────────────────── 1. Тень-ползун ─────────────────────────
function crawler(z: string): MobKit {
  const W = 27;
  const H = 15;
  const o = { rim: rimOf(z), rimA: 0.5 };
  const fr = (ph: number, hurt = false): MobFrame =>
    mk(W, H, 13, H, o, (a) => {
      const bob = S(ph * 2) > 0.2 ? 1 : 0;
      const cy = 7 - bob + (hurt ? 1 : 0);
      // лапы с коленом; дальние — темнее
      const leg = (bx: number, p2: number, far: boolean): void => {
        const s = S(p2);
        const lift = Math.max(0, C(p2)) * 1.6;
        const kx = bx + 1.2 + s * 1.2;
        const ky = cy + 1.5;
        const fx = bx + 2 + s * 2.4;
        a.taper(bx, cy + 1, kx, ky, 2, 1.6, SH, far ? -1.6 : -0.4);
        a.taper(kx, ky, fx, H - 1 - lift, 1.6, 0.9, SH, far ? -1.6 : -0.4);
      };
      for (let k = 0; k < 3; k++) leg(7.5 + k * 4.2, ph + k * 2.1 + Math.PI, true);
      // сегменты спины: каждый со своим объёмом
      const seg: [number, number, number][] = [
        [5.5, 3.2, 2.6],
        [9.5, 3.6, 3.2],
        [13.8, 3.8, 3.5],
      ];
      seg.forEach(([sx, rx, ry], k) => {
        a.g = 1 + k;
        a.ell(sx, cy - (k === 0 ? -0.6 : 0) + S(ph + k) * 0.2, rx, hurt ? ry - 0.6 : ry, SH, k * 0.15);
        // шип
        const tall = k === 2 ? 3.6 : k === 1 ? 3.2 : 2.2;
        const lean = -1.3 + S(ph + k * 1.7) * 0.5;
        a.over = true;
        a.poly([sx - 1.3, cy - ry + 1.4, sx + 1.3, cy - ry + 1.4, sx + lean, cy - ry - tall + 0.4], SH, 1);
        a.over = false;
      });
      // голова
      a.g = 5;
      a.ell(19.2, cy + 0.6, 3.6, 2.9, SH, 0.4);
      // ближние лапы
      for (let k = 0; k < 3; k++) leg(6.5 + k * 4.4, ph + k * 2.1, false);
      // жвалы
      a.g = 6;
      a.line(22, cy + 2, 24, cy + 3.5, SH, 0.6);
      a.line(22.5, cy + 1, 24.5, cy + 0.5, SH, 0.6);
      // глаза: два больших, два малых
      if (hurt) {
        a.glow(20, cy, PINK);
        a.glow(21, cy, PINK);
        a.glow(18, cy, PINK);
      } else {
        eyeDot(a, 21, cy - 0.5, PINK);
        eyeDot(a, 18, cy - 0.5, PINK);
        a.glow(22, cy + 1, PINK);
        a.glow(19, cy + 1, '#a8205a');
      }
      a.eye = [20, Math.round(cy - 0.5)];
      // струйки дыма с хвоста
      for (let k = 0; k < 4; k++) {
        const t = ph / TAU + k * 0.25;
        const f = t - Math.floor(t);
        a.soft(2 - f * 2.5, cy + 1 - f * 4 + k * 0.4, '#3b265c', 0.5 * (1 - f));
      }
    });
  const walk = [0, 1, 2, 3, 4, 5].map((i) => fr((i / 6) * TAU));
  return { f: { walk, hurt: [fr(0.6, true)] }, eye: PINK, rim: rimOf(z) };
}

// ───────────────────────── 2. Неоновый дрон ─────────────────────────
function drone(z: string): MobKit {
  const W = 24;
  const H = 20;
  const o = { rim: z === 'city' ? '#3fe0d0' : rimOf(z), rimA: 0.35 };
  const enamel = mat(['#292329', '#4d3d39', '#756050', '#ae906e', '#d1b892', '#efe0bf'], { base: 3.4 });
  const stripe = mat(['#38213a', '#533040', '#814550', '#b9665f', '#db9280'], { base: 2.7 });
  const cyan = '#3fe0d0';
  const fr = (i: number, mode: 'hover' | 'wind' | 'dive' | 'hurt'): MobFrame =>
    mk(W, H, 12, 14, o, (a) => {
      const tilt = mode === 'wind' ? -0.28 : mode === 'dive' ? 0.31 : mode === 'hurt' ? 0.2 : S(i * 1.6) * 0.05;
      const bob = mode === 'hover' && i >= 2 ? 1 : 0;
      const cx = 12;
      const cy = 9 + bob + (mode === 'dive' ? 0.8 : 0);
      const c = C(tilt);
      const s = S(tilt);
      const at = (u: number, v: number): [number, number] => [cx + u * c - v * s, cy + u * s + v * c];
      const plate = (pts: readonly [number, number][], m: Mat, l = 0): void =>
        a.poly(pts.flatMap(([u, v]) => at(u, v)), m, l);
      const seam = (u: number, v: number, u2: number, v2: number, m: Mat, l = 0, th = 1): void =>
        a.line(...at(u, v), ...at(u2, v2), m, l, th);
      const mark = (u: number, v: number, m: Mat, l = 0): void => a.px(...at(u, v), m, l, true);
      const warm = mode === 'wind' || mode === 'dive';

      // Под грузовой защёлкой проступает тень. Она не перебивает силуэт аппарата.
      a.g = 3;
      const drift = S(i * 1.8) * 0.8 - (mode === 'dive' ? 2.4 : 0);
      a.taper(...at(-2.8, 3), ...at(-3.4 + drift, 7.15), 2.4, 1.2, SH, 0.6);
      a.taper(...at(-0.5, 4), ...at(0.5 + drift, 7), 2, 1.2, SH, 0.4);
      a.soft(...at(-3.2 + drift, 7), '#513569', 0.46);

      // Гнутые подвесы под грузовым отсеком и шарниры на выносных тягах.
      a.g = 2;
      seam(-5, 2, -6, 5, METAL, 0.2);
      seam(-6, 5, -3, 5, METAL, 0.6);
      seam(2, 3, 3, 5, METAL, 0.05);
      seam(3, 5, 5, 5, METAL, 0.65);
      seam(-4.7, -1.65, -7.6, -3.8, METAL, 0.8);
      seam(4.3, -1.65, 6.85, -3.45, METAL, 1);

      // Ремонтированный задний угол и крышка старого городского экспедиционного ящика.
      a.g = 1;
      plate([[-7, -1], [-5.8, -3.6], [1.8, -4.7], [4.9, -3.4], [6.8, -1.4],
        [6.5, 2.4], [3.9, 3.7], [-4.4, 3.6], [-6.8, 1.6]], METAL, 0.65);
      plate([[-5.5, -2.2], [-4.4, -3.5], [0.5, -3.9], [2, -2.6], [1.5, 1.8],
        [-3.8, 2.4], [-5.5, 1]], enamel);
      seam(-4.2, -2.8, -0.4, -3.1, enamel, 1.2);
      seam(-4.4, 0.4, -2.8, -1, stripe, 0.3);
      seam(-2.8, -1, -1.2, 0.2, stripe, 0.3);
      mark(-4.8, 1.3, METAL, -0.3);
      mark(-1, 1.8, METAL, 0.45);
      seam(-3.8, 2.8, 0, 2.8, METAL, -1);
      mark(-1.8, 3, STEEL, -0.55);

      // Утопленный объектив справа — прицел смотрит в ту же сторону, что корпус.
      a.g = 4;
      plate([[1.8, -2.4], [4.7, -2.5], [6.6, -1], [6.2, 1.9], [3.5, 2.4], [2, 1]],
        METAL, -0.8);
      seam(3.4, -2.15, 5.15, -1.6, STEEL, -0.6);
      const [lx, ly] = at(4.5, 0);
      a.ell(lx + 0.5, ly + 0.5, 1.2, 1.15, METAL, -2);
      if (mode !== 'hurt') {
        a.eye = [Math.round(lx), Math.round(ly)];
        a.glow(lx, ly, warm ? (mode === 'wind' && i === 0 ? '#ffac50' : '#ffdb8b') : cyan);
        if (warm) {
          a.glow(...at(5.35, 0.6), '#ff7543');
          // Две щели зарядки: видны даже если объектив сливается с огнями города.
          a.glow(...at(1.7, 2.7), mode === 'wind' && i === 0 ? '#d96e3a' : '#ff9a4e');
          a.glow(...at(3.25, 2.4), mode === 'dive' ? '#ffe098' : '#f48b48');
        }
      }

      // Короткая погнутая антенна и два мотора с видимыми стойками к лопастям.
      a.g = 5;
      seam(-4, -3.2, -3.5, -5.4, METAL, 1);
      mark(-3.5, -5.4, stripe, 0.9);
      for (const sign of [-1, 1]) {
        const u = sign < 0 ? -7.6 : 6.85;
        const v = sign < 0 ? -3.8 : -3.45;
        a.ell(...at(u, v + 0.1), 1.55, 1.15, METAL, sign < 0 ? 0.8 : 1.3);
        seam(u, v + 0.1, u, v - 1.1, STEEL, -0.1);
        const spread = (i + (sign > 0 ? 1 : 0)) % 2 ? 2.1 : 1.6;
        for (let k = -2; k <= 2; k++) {
          a.soft(...at(u + k * spread / 2, v - 2.6), k === 0 ? '#b8bbca' : '#818ba0', 0.74 - Math.abs(k) * 0.2);
        }
      }
    });
  return {
    f: {
      hover: [0, 1, 2, 3].map((i) => fr(i, 'hover')),
      wind: [0, 1].map((i) => fr(i, 'wind')),
      dive: [fr(0, 'dive'), fr(1, 'dive')],
      hurt: [fr(0, 'hurt')],
    },
    eye: cyan,
    rim: o.rim,
  };
}

// ───────────────────────── 3. Плевун ─────────────────────────
function spitter(z: string): MobKit {
  const W = 22;
  const H = 20;
  const green = z === 'tugai' || z === 'varzob';
  const B = green ? SHG : SH;
  const AM = '#ffb02a';
  const o = { rim: rimOf(z), rimA: 0.45 };
  /** open: 0 — бутон, 1 — раскрыт; recoil — только что плюнул. */
  const fr = (ph: number, open: number, recoil = false, hurt = false): MobFrame =>
    mk(W, H, 11, H, o, (a) => {
      const sw = S(ph) * 0.6;
      const bx = 11 + sw * 0.5;
      const by = 9 + (hurt ? 1.5 : 0) - open * 0.5;
      // листья у корня
      a.g = 3;
      a.taper(10, H - 1.5, 4 - sw, H - 4.5, 2.6, 0.8, B, -0.6);
      a.taper(12, H - 1.5, 18 - sw, H - 5, 2.6, 0.8, B, -0.2);
      // стебель
      a.g = 4;
      a.taper(11, H - 1, bx, by + 3, 2.6, 2, B, -0.4);
      // лепестки за луковицей: раскрываются веером
      a.g = 2;
      for (let k = 0; k < 5; k++) {
        const ang = -Math.PI / 2 + (k - 2) * (0.24 + open * 0.42) + sw * 0.08;
        const len = 7 + open * 1.8 - Math.abs(k - 2) * 0.6;
        const rx = bx + C(ang) * 2;
        const ry = by - 1 + S(ang) * 2;
        a.taper(rx, ry, bx + C(ang) * len, by - 1 + S(ang) * len, 3.4, 0.8, B, k % 2 ? -0.2 : 0.4);
      }
      // луковица
      a.g = 1;
      a.ell(bx, by + 1, 4.2 + open * 0.4, 3.8 - (hurt ? 0.6 : 0), B);
      // зев сверху: сквозь лепестки виден жар
      const mo = recoil ? 0.7 : open;
      if (mo > 0.05) {
        a.ell(bx, by - 1, 1 + mo * 1.6, 0.6 + mo * 1.2, B, -3);
        a.glow(Math.round(bx), Math.round(by - 1), '#fff0c0');
        if (mo > 0.4) {
          a.glow(Math.round(bx) - 1, Math.round(by - 1), AM);
          a.glow(Math.round(bx) + 1, Math.round(by - 1), AM);
          a.glow(Math.round(bx), Math.round(by - 2), '#ffe090');
        }
        if (mo > 0.8) {
          a.glow(Math.round(bx) - 2, Math.round(by - 1), '#c8601a');
          a.glow(Math.round(bx) + 2, Math.round(by - 1), '#c8601a');
          a.glow(Math.round(bx), Math.round(by), AM);
        }
      }
      // глазки по луковице
      const ec = hurt ? '#7a4a1a' : AM;
      a.glow(Math.round(bx) - 2, Math.round(by + 1), ec);
      a.glow(Math.round(bx) + 2, Math.round(by + 1), ec);
      a.glow(Math.round(bx), Math.round(by + 2), hurt ? ec : '#ffe090');
      a.eye = [Math.round(bx), Math.round(by - 1)];
      if (recoil) for (let k = 0; k < 4; k++) a.soft(bx - 1 + k * 0.6, by - 4 - k, '#523478', 0.5 - k * 0.1);
    });
  return {
    f: {
      idle: [0, 1, 2, 3].map((i) => fr((i / 4) * TAU, 0)),
      wind: [fr(0, 0.55), fr(1, 1)],
      recoil: [fr(0, 0.35, true)],
      hurt: [fr(0, 0, false, true)],
    },
    eye: AM,
    rim: rimOf(z),
  };
}

// ───────────────────────── 4. Каменный прыгун ─────────────────────────
function hopper(z: string): MobKit {
  const W = 24;
  const H = 17;
  const ST = STONE[z] ?? STONE['varzob']!;
  const cap = z === 'asht' ? SALT : z === 'city' ? null : z === 'ruins' ? DUST : MOSS;
  const EY = '#c8f070';
  const o = { rim: rimOf(z), rimA: 0.3 };
  const fr = (mode: 'idle' | 'crouch' | 'rise' | 'fall' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, 12, H, o, (a) => {
      const low = mode === 'crouch' ? 2 : mode === 'hurt' ? 1 : 0;
      const up = mode === 'rise' ? -2 : mode === 'fall' ? -1 : 0;
      const br = mode === 'idle' && S(ph) > 0 ? 1 : 0;
      const by = 10 + low + up;
      // задняя лапа: бедро и ступня
      a.g = 2;
      if (mode === 'rise') {
        a.taper(6, by + 1, 4, H - 1, 3.4, 1.8, ST, -0.8);
        a.rect(2, H - 1, 4, 1, ST, -1);
      } else if (mode === 'fall') {
        a.taper(6, by + 1, 2, by + 4, 3.4, 2, ST, -0.8);
      } else {
        a.ell(6, by + 2.5 - low * 0.3, 4 + low * 0.5, 3.2, ST, -0.2);
        a.rect(3, H - 1, 6, 1, ST, -1);
      }
      // спина-валун
      a.g = 1;
      a.ell(10, by - 2.5 + br * 0.3, 7.4 + low * 0.5, 5 - low * 0.4 - br * 0.3, ST, -0.1);
      // голова-плита впереди
      a.g = 3;
      const hx = 16;
      const hy = by - 1 + (mode === 'rise' ? -1 : 0);
      a.ell(hx, hy, 4.8, 3.4, ST, 0.2);
      // надбровья
      a.ell(hx - 1.5, hy - 3.2, 1.6, 1.2, ST, 0.8);
      a.ell(hx + 1.8, hy - 2.8, 1.5, 1.1, ST, 0.8);
      // рот — широкая щель
      a.over = true;
      a.line(hx - 2, hy + 1.6, hx + 4.5, hy + 0.6, ST, -3);
      a.px(hx + 4, hy + 1, ST, -2);
      // трещины по спине
      a.line(6, by - 6, 8, by - 3, ST, -2);
      a.line(8, by - 3, 7, by, ST, -2);
      a.line(12, by - 6.5, 13, by - 4.5, ST, -2);
      if (mode === 'crouch' || mode === 'rise') {
        a.glow(8, by - 3, EY);
        a.glow(7, by - 1, '#8ac040');
        a.glow(12, by - 6, '#8ac040');
      }
      a.over = false;
      // шапка: мох, соль, пыль или арматура
      if (cap) {
        a.over = true;
        for (let x = 4; x <= 15; x++) {
          const top = by - 2.5 - Math.sqrt(Math.max(0, 1 - ((x + 0.5 - 10) / 7.6) ** 2)) * (5 - low * 0.4) + 0.4;
          a.px(x, Math.round(top), cap, 0.6, true);
          if ((x * 7) % 3 === 0) a.px(x, Math.round(top + 1), cap, -0.2, true);
        }
        a.over = false;
      } else {
        a.line(7, by - 7, 5, by - 11, METAL, 0.8);
        a.line(11, by - 7, 12, by - 10, METAL, 0.4);
      }
      // передняя лапа
      a.g = 4;
      if (mode === 'rise') a.taper(17, hy + 2, 18, H - 1, 2.4, 1.6, ST, -0.4);
      else if (mode === 'fall') a.taper(17, hy + 2, 21, hy + 4, 2.4, 1.6, ST, -0.4);
      else {
        a.taper(17, hy + 2, 18, H - 1, 2.6, 2, ST, 0);
        a.rect(17, H - 1, 3, 1, ST, -0.6);
      }
      // глаза под надбровьями
      if (mode === 'hurt') {
        a.glow(14, hy - 2, '#6a8a30');
        a.glow(15, hy - 2, '#6a8a30');
        a.glow(18, hy - 2, '#6a8a30');
      } else {
        a.glow(15, hy - 2, '#ffffff');
        a.glow(14, hy - 2, EY);
        a.glow(18, hy - 2, '#f0ffd0');
        a.glow(19, hy - 2, EY);
      }
      a.eye = [16, Math.round(hy - 2)];
    });
  return {
    f: { idle: [0, 1, 2, 3].map((i) => fr('idle', (i / 4) * TAU)), crouch: [fr('crouch')], rise: [fr('rise')], fall: [fr('fall')], hurt: [fr('hurt')] },
    eye: EY,
    rim: rimOf(z),
  };
}

// ───────────────────────── 5. Летучая тень ─────────────────────────
function bat(z: string): MobKit {
  const W = 28;
  const H = 18;
  const o = { rim: rimOf(z), rimA: 0.5 };
  const caves = z === 'caves';
  /** w — положение крыльев: −1 вверх, 0 горизонт, 1 вниз. */
  const fr = (w: number, hurt = false): MobFrame =>
    mk(W, H, 14, 12, o, (a) => {
      const cx = 14;
      const cy = 8;
      // крылья: три «пальца» и перепонка
      a.g = 2;
      for (const sg of [-1, 1]) {
        const sx = cx + sg * 2;
        const sy = cy;
        const tipX = cx + sg * (12 - Math.abs(w) * 2.5);
        const tipY = cy + w * 7 - 1;
        const elX = cx + sg * 6;
        const elY = cy + w * 3.5 - 2.5;
        const f2X = cx + sg * (9.5 - Math.abs(w));
        const f2Y = cy + w * 6 + 3;
        const f3X = cx + sg * 5.5;
        const f3Y = cy + w * 4.5 + 4.5;
        a.poly([sx, sy - 1, elX, elY, tipX, tipY, f2X, f2Y, f3X, f3Y, sx, sy + 3], SH, -0.2);
        // рваная кромка
        a.erase(Math.round((f2X + tipX) / 2), Math.round((f2Y + tipY) / 2 + 0.5));
        a.erase(Math.round((f2X + f3X) / 2), Math.round((f2Y + f3Y) / 2 + 0.5));
        a.over = true;
        a.line(sx, sy - 1, elX, elY, SH, 1.2);
        a.line(elX, elY, tipX, tipY, SH, 0.9);
        a.line(elX, elY, f2X, f2Y, SH, -0.8, 1);
        a.over = false;
        if (caves) a.glow(Math.round(elX), Math.round(elY), '#c8a8ff');
      }
      a.g = 1;
      a.ell(cx, cy + 1, 2.8, 3.4, SH, 0.2);
      a.ell(cx, cy - 2.2, 2.6, 2.2, SH, 0.5);
      // уши
      a.poly([cx - 2.6, cy - 3, cx - 1, cy - 3.5, cx - 2.4, cy - 7], SH, 0.8);
      a.poly([cx + 2.6, cy - 3, cx + 1, cy - 3.5, cx + 2.4, cy - 7], SH, 0.8);
      // лапки
      a.line(cx - 1, cy + 4, cx - 1.5, cy + 6, SH, -1);
      a.line(cx + 1, cy + 4, cx + 1.5, cy + 6, SH, -1);
      if (hurt) {
        a.glow(cx - 1, cy - 2, PINK);
        a.glow(cx + 2, cy - 2, PINK);
      } else {
        a.glow(cx - 1, cy - 2, PINK_W);
        a.glow(cx + 1, cy - 2, PINK_W);
        a.glow(cx + 2, cy - 2, PINK);
        a.glow(cx - 2, cy - 2, PINK);
        a.px(cx, cy, SH, -2, true);
        a.glow(cx - 1, cy, '#ffffff');
      }
      a.eye = [cx, cy - 2];
    });
  // вниз головой, завёрнута в крылья
  const hang = (ph: number, wake: number): MobFrame =>
    mk(16, 18, 8, 15, o, (a) => {
      const sw = Math.round(S(ph) * 0.6);
      a.line(6, 0, 6, 2, SH, -0.5);
      a.line(10, 0, 10, 2, SH, -0.5);
      a.g = 1;
      a.ell(8 + sw * 0.3, 7.5, 4.6 + wake * 1.6, 5.4, SH, -0.2);
      // складки крыльев
      a.over = true;
      a.line(5 + sw * 0.3, 4, 6, 11, SH, -1.5);
      a.line(11 + sw * 0.3, 4, 10, 11, SH, -1.5);
      a.over = false;
      if (wake > 0) {
        // крылья приоткрыты
        a.poly([3.5, 5, 0.5 - wake, 9, 3, 12], SH, -0.6);
        a.poly([12.5, 5, 15.5 + wake, 9, 13, 12], SH, -0.6);
      }
      // голова внизу, уши вниз
      a.ell(8 + sw * 0.3, 13, 2.6, 2.2, SH, 0.4);
      a.poly([5.8, 14, 7, 15, 6, 17.5], SH, 0.2);
      a.poly([10.2, 14, 9, 15, 10, 17.5], SH, 0.2);
      if (wake > 0) {
        a.glow(7, 13, PINK_W);
        a.glow(9, 13, PINK_W);
        a.glow(6, 13, PINK);
        a.glow(10, 13, PINK);
      } else {
        a.px(7, 13, SH, -2, true);
        a.px(9, 13, SH, -2, true);
      }
      a.eye = [8, 13];
    });
  return {
    f: { fly: [fr(-1), fr(-0.2), fr(0.9), fr(0.2)], hang: [hang(0, 0), hang(Math.PI, 0)], wake: [hang(0, 1), hang(0.5, 1.5)], hurt: [fr(0.3, true)] },
    eye: PINK,
    rim: rimOf(z),
  };
}

// ───────────────────────── 6. Щитоносец ─────────────────────────
function shield(z: string): MobKit {
  const W = 34;
  const H = 24;
  const AX = 14;
  const o = { rim: rimOf(z), rimA: 0.45 };
  const EY = '#ffb02a';
  const fr = (mode: 'walk' | 'wind' | 'thrust' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, AX, H, o, (a) => {
      const lean = mode === 'wind' ? -1.5 : mode === 'thrust' ? 2.5 : 0;
      const bob = mode === 'walk' && S(ph * 2) > 0.3 ? 1 : 0;
      const hx = 13 + lean;
      const top = 3 + bob;
      // ноги
      const s1 = mode === 'walk' ? S(ph) * 2.2 : mode === 'thrust' ? 3 : mode === 'wind' ? -1.5 : 0;
      a.taper(12 + lean * 0.4, 15 + bob, 11 + s1 * 0.6 - (mode === 'thrust' ? 3 : 0), H - 1, 3, 2.4, SH, -1.2);
      a.taper(14 + lean * 0.4, 15 + bob, 15 - s1 * 0.6 + (mode === 'thrust' ? 4 : 0), H - 1, 3, 2.4, SH, -0.2);
      // копьё (за щитом)
      a.g = 3;
      if (mode === 'walk' || mode === 'hurt') {
        a.line(9, top + 15, 10, top - 3, BRONZE, -1.5);
        a.poly([9.5, top - 2, 11.5, top - 2, 10.3, top - 7], STEEL, 0.6);
      } else if (mode === 'wind') {
        a.line(2, top + 7, 20, top + 9, BRONZE, -1.5);
        a.poly([0, top + 7, 3, top + 6, 3, top + 8.5], STEEL, 0.6);
      } else {
        a.line(10, top + 8, 29, top + 8, BRONZE, -1.5);
        a.poly([28, top + 6.5, 28, top + 9.5, 33, top + 8], STEEL, 1);
      }
      // плащ-тень
      a.g = 1;
      a.poly([hx - 4.5, top + 5, hx + 4, top + 5, hx + 5.5, top + 14, hx + 2, top + 16, hx - 6, top + 15.5], SH);
      // капюшон
      a.ell(hx, top + 2.5, 3.6, 3.4, SH, 0.6);
      a.poly([hx - 3.5, top + 1, hx - 1, top - 2, hx - 6.5, top + 3], SH, 0.6);
      a.ell(hx + 1.2, top + 3, 2, 1.6, SH, -2.4);
      a.glow(Math.round(hx + 1.5), top + 3, EY);
      a.glow(Math.round(hx + 2.5), top + 3, '#fff0c8');
      a.eye = [Math.round(hx + 2), top + 3];
      // щит: бронзовый круг с солнцем
      a.g = 2;
      if (mode === 'thrust') {
        a.ell(hx - 3, top + 11, 2.2, 5, BRONZE, -0.4);
      } else {
        const sx = hx + (mode === 'wind' ? 4.5 : 5.5);
        const sy = top + 9.5;
        a.ell(sx, sy, 3.2, 6, BRONZE);
        a.over = true;
        a.ell(sx + 0.4, sy, 2, 4.3, BRONZE, -1);
        a.ell(sx + 0.6, sy, 1, 1.8, BRONZE, 1.6);
        a.px(sx - 1, sy - 4, BRONZE, 2);
        a.px(sx - 1.5, sy - 3, BRONZE, 1.5);
        a.px(sx + 1, sy + 3, PATINA, 0);
        a.px(sx - 1, sy + 4, PATINA, 0.5);
        a.over = false;
      }
      if (mode === 'hurt') a.shift(-1, 0);
    });
  return {
    f: {
      walk: [0, 1, 2, 3].map((i) => fr('walk', (i / 4) * TAU)),
      wind: [fr('wind')],
      thrust: [fr('thrust')],
      hurt: [fr('hurt')],
    },
    eye: EY,
    rim: rimOf(z),
  };
}

// ───────────────────────── 7. Тень-рыба (удильщик) ─────────────────────────
function fish(z: string): MobKit {
  const W = 26;
  const H = 16;
  const o = { rim: z === 'hisor' ? '#ff8a4a' : '#7ff0e8', rimA: 0.4 };
  const LU = '#5ef0e0';
  const fr = (ph: number, mouth: number, curl: number, hurt = false): MobFrame =>
    mk(W, H, 13, 11, o, (a) => {
      const cy = 8;
      const tail = S(ph) * 2.2 + curl * -2.5;
      // хвост-вилка
      a.g = 2;
      a.poly([5, cy - 1, 0.5, cy - 4 + tail, 2.5, cy + tail * 0.5, 0.5, cy + 4 + tail, 5, cy + 1], FIN, 0);
      // плавники
      a.poly([10, cy - 3, 13, cy - 3.5, 8 - S(ph) * 0.8, cy - 6.5], FIN, 0.4);
      a.poly([12, cy + 3, 15, cy + 2.8, 11 + S(ph + 1), cy + 5.5], FIN, -0.2);
      // тело
      a.g = 1;
      a.rell(12, cy + curl * 0.4, 8, 3.6, -curl * 0.12, SHW);
      a.ell(18, cy + 0.3, 4.2, 3.6 + mouth * 0.6, SHW, 0.2);
      // челюсть
      if (mouth > 0.1) {
        a.poly([19, cy + 0.5, 24, cy - 1 - mouth * 1.2, 24, cy + 0.2], SHW, -3);
        a.poly([19, cy + 1, 23.5, cy + 3 + mouth * 2, 22, cy + 0.8], SHW, -3);
        for (let k = 0; k < 3; k++) {
          a.px(20.5 + k * 1.2, cy - 0.3 - mouth * 0.4 * k, BONE, 1, true);
          a.px(20 + k * 1.2, cy + 1.6 + mouth * 0.5 * k, BONE, 1, true);
        }
      } else {
        a.line(19, cy + 1, 22.5, cy + 1.4, SHW, -2.5);
        a.px(21, cy + 1, BONE, 1, true);
      }
      // удочка с приманкой
      a.over = false;
      const lx = 22.5 + S(ph * 0.5) * 0.6;
      const ly = cy - 6.5 - curl;
      a.line(17, cy - 3, 19, cy - 6 - curl * 0.5, SHW, 0.5);
      a.line(19, cy - 6 - curl * 0.5, lx, ly, SHW, 0.5);
      if (!hurt) {
        a.glow(Math.round(lx), Math.round(ly + 1), '#e8ffff');
        a.glow(Math.round(lx) + 1, Math.round(ly + 1), LU);
        a.glow(Math.round(lx), Math.round(ly + 2), LU);
      } else a.glow(Math.round(lx), Math.round(ly + 1), '#2a7a80');
      // глаз
      a.glow(19, cy - 1, hurt ? '#2a7a80' : '#c8fff8');
      a.eye = [Math.round(lx), Math.round(ly + 1)];
      // светящиеся точки вдоль боковой линии
      if (!hurt) for (let k = 0; k < 4; k++) a.glow(7 + k * 2.6, Math.round(cy + 1 + curl * 0.3 - (k === 3 ? 1 : 0)), k % 2 ? '#2aa8a0' : '#5ef0e0');
    });
  return {
    f: {
      swim: [0, 1, 2, 3].map((i) => fr((i / 4) * TAU, 0, 0)),
      wind: [fr(0, 0.6, 1), fr(1, 1, 1.4)],
      lunge: [fr(0, 1, -0.2), fr(Math.PI, 1, -0.2)],
      hurt: [fr(1, 0.4, 0.4, true)],
    },
    eye: LU,
    rim: o.rim,
  };
}

// ───────────────────────── 8. Медуза ─────────────────────────
function jelly(_z: string): MobKit {
  const W = 20;
  const H = 16;
  const o: BuildOpts = { out: '#062836', rim: '#c8fcff', rimA: 0.35, dither: 0.3 };
  const fr = (ph: number, charge: number, hurt = false): MobFrame =>
    mk(W, H, 10, 12, o, (a) => {
      const p = S(ph);
      const rx = 7 - p * 0.9;
      const ry = 5.5 + p * 0.7;
      const cy = 7 + p * 0.4;
      // купол — верхняя половина эллипса и бахрома
      a.g = 1;
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + 1); y++)
        for (let x = 0; x < W; x++) {
          const dx = (x + 0.5 - 10) / (rx + 0.25);
          const dy = (y + 0.5 - cy) / (ry + 0.25);
          if (dx * dx + dy * dy <= 1 && y <= cy + 1) a.px(x, y, JELLY);
        }
      // фестоны
      for (let k = -3; k <= 3; k++) {
        const fx = 10 + k * (rx / 3.4);
        a.ell(fx, cy + 1.8 + (k % 2 ? 0.4 : 0), 1, 1, JELLY, -0.8);
      }
      // внутренний купол и рот-щупальца
      a.over = true;
      a.ell(10, cy - 1, rx * 0.55, ry * 0.5, JELLY_IN, 0.4);
      a.over = false;
      for (let k = -1; k <= 1; k++) {
        const sw = S(ph + k * 1.3) * 1.2;
        a.line(10 + k * 1.6, cy + 2, 10 + k * 1.4 + sw, cy + 6.5, JELLY_IN, 0.6);
        a.line(10 + k * 1.4 + sw, cy + 6.5, 10 + k * 1.2 - sw * 0.5, cy + 8.5, JELLY_IN, 0.3);
      }
      // ядро
      if (!hurt) {
        a.glow(10, Math.round(cy - 1), '#ffffff');
        a.glow(9, Math.round(cy - 1), '#9ae8ff');
        a.glow(11, Math.round(cy - 1), '#9ae8ff');
        a.glow(10, Math.round(cy), '#9ae8ff');
        if (charge > 0) {
          a.glow(10, Math.round(cy - 2), '#e8ffff');
          a.glow(8, Math.round(cy), '#5ef0e0');
          a.glow(12, Math.round(cy), '#5ef0e0');
          a.glow(10, Math.round(cy + 1), '#5ef0e0');
        }
      } else a.glow(10, Math.round(cy - 1), '#3a8aa0');
      a.eye = [10, Math.round(cy - 1)];
      // блик на куполе
      a.px(7, Math.round(cy - ry + 1.6), JELLY, 3, true);
      a.px(6, Math.round(cy - ry + 2.6), JELLY, 2, true);
    });
  return {
    f: { pulse: [0, 1, 2, 3, 4, 5].map((i) => fr((i / 6) * TAU, 0)), charge: [fr(Math.PI / 2, 1), fr(Math.PI / 2 + 0.6, 1)], hurt: [fr(0, 0, true)] },
    eye: '#9ae8ff',
    rim: '#c8fcff',
  };
}

// ───────────────────────── 9. Краб-голем ─────────────────────────
function crab(z: string): MobKit {
  const W = 30;
  const H = 17;
  const o = { rim: rimOf(z), rimA: 0.4 };
  const EY = '#ffe9a8';
  const SEAM = '#3fd0c0';
  /** Краб стоит к герою боком-фасом: ноги в обе стороны, большая клешня — со стороны взгляда. */
  const fr = (mode: 'walk' | 'wind' | 'dash' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, 15, H, o, (a) => {
      const raise = mode === 'wind' ? 3 : mode === 'dash' ? 1 : 0;
      const cx = 14;
      const cy = 9 + (mode === 'hurt' ? 1 : 0) + (mode === 'wind' ? 1 : 0);
      // ноги: по три с каждой стороны, колено выше панциря
      for (let k = 0; k < 3; k++) {
        for (const sg of [-1, 1]) {
          const p2 = ph + k * 2.1 + (sg > 0 ? Math.PI : 0);
          const lift = mode === 'walk' || mode === 'dash' ? Math.max(0, C(p2)) * 1.6 : 0;
          const step = mode === 'walk' || mode === 'dash' ? S(p2) * 1.2 : 0;
          const bx = cx + sg * (4 + k * 1.5);
          const kx = cx + sg * (8 + k * 2.2) + step;
          const ky = cy - 2 + k * 0.8 - lift;
          const fx = cx + sg * (9 + k * 2.6) + step;
          a.g = 10 + k;
          a.taper(bx, cy + 1, kx, ky, 2.2, 1.8, SHELL, k === 1 ? -0.6 : -1.1);
          a.taper(kx, ky, fx, H - 1 - lift, 1.8, 0.8, SHELL, k === 1 ? -0.6 : -1.1);
        }
      }
      // глаза на стебельках
      a.g = 3;
      a.line(cx - 2, cy - 3, cx - 2.5, cy - 6 - raise * 0.4, SHELL, 0.4);
      a.line(cx + 2, cy - 3, cx + 2.5, cy - 6.5 - raise * 0.4, SHELL, 0.4);
      const ey = Math.round(cy - 7 - raise * 0.4);
      a.glow(cx - 3, ey, mode === 'hurt' ? '#8a7a50' : '#ffffff');
      a.glow(cx - 2, ey, EY);
      a.glow(cx + 2, ey - 1, EY);
      a.glow(cx + 3, ey - 1, mode === 'hurt' ? '#8a7a50' : '#ffffff');
      a.eye = [cx, ey];
      // панцирь: купол с зубчатой кромкой и светящимися швами
      a.g = 1;
      a.ell(cx, cy, 8.4, 4.6, SHELL);
      for (let k = -3; k <= 3; k++) a.ell(cx + k * 2.4, cy - 4 + Math.abs(k) * 0.7, 0.9, 0.9, SHELL, 1);
      a.over = true;
      a.line(cx - 6, cy, cx - 2, cy - 2, SHELL, -1.8);
      a.line(cx - 2, cy - 2, cx + 2, cy - 2, SHELL, -1.8);
      a.line(cx + 2, cy - 2, cx + 6, cy, SHELL, -1.8);
      a.glow(cx - 4, cy - 1, SEAM);
      a.glow(cx, cy - 2, SEAM);
      a.glow(cx + 4, cy - 1, SEAM);
      a.px(cx - 5, cy - 3, SHELL, 2, true);
      a.px(cx - 1, cy - 4, SHELL, 2.4, true);
      a.over = false;
      // малая клешня — со стороны спины
      a.g = 2;
      a.taper(cx - 6, cy, cx - 9, cy - 3 - raise * 0.5, 2.6, 2, SHELL, -0.4);
      a.ell(cx - 10, cy - 4 - raise * 0.5, 1.8, 1.6, SHELL, 0);
      // большая клешня-щит
      a.g = 4;
      const kx = cx + 10;
      const ky = cy - 3 - raise;
      a.taper(cx + 6, cy, kx - 2, ky + 1.5, 3, 2.4, SHELL, 0);
      const open = mode === 'wind' ? 1 : mode === 'dash' ? (ph % 2 < 1 ? 1 : 0.2) : 0.2;
      a.rell(kx, ky, 3.2, 2.8, -0.5, SHELL, 0.6);
      a.poly([kx + 1.5, ky - 2, kx + 5, ky - 4 - open * 2, kx + 3.5, ky - 0.5], SHELL, 1.2);
      a.poly([kx + 1.5, ky + 1, kx + 5, ky + 0.5 + open * 1.4, kx + 2.5, ky + 2.4], SHELL, -0.2);
      a.over = true;
      a.glow(Math.round(kx), Math.round(ky), SEAM);
      a.over = false;
    });
  return {
    f: {
      walk: [0, 1, 2, 3].map((i) => fr('walk', (i / 4) * TAU)),
      wind: [fr('wind')],
      dash: [fr('dash', 0), fr('dash', 1.6)],
      hurt: [fr('hurt')],
    },
    eye: EY,
    rim: rimOf(z),
  };
}

// ───────────────────────── 10. Страж-автомат ─────────────────────────
function guardian(z: string): MobKit {
  const W = 26;
  const H = 21;
  const o = { rim: rimOf(z), rimA: 0.2 };
  const CY = '#3fe0d0';
  const fr = (mode: 'walk' | 'wind' | 'ram' | 'stun' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, 13, H, o, (a) => {
      const lean = mode === 'wind' ? 1.5 : mode === 'ram' ? 3 : mode === 'stun' ? -1 : 0;
      const bob = mode === 'walk' && S(ph * 2) > 0.3 ? 1 : 0;
      const low = mode === 'wind' ? 1 : mode === 'stun' ? 2 : 0;
      const cx = 12 + lean * 0.5;
      const top = 2 + bob + low;
      // ноги-поршни
      const s = mode === 'walk' ? S(ph) * 2 : mode === 'ram' ? 2.5 : 0;
      a.g = 3;
      a.rect(Math.round(cx - 4 - s * 0.5), top + 12, 3, H - top - 13, BRONZE, -1.2);
      a.rect(Math.round(cx - 5 - s * 0.5), H - 2, 5, 2, BRONZE, -1);
      a.g = 4;
      a.rect(Math.round(cx + 1 + s * 0.5), top + 12, 3, H - top - 13, BRONZE, -0.4);
      a.rect(Math.round(cx + 1 + s * 0.5), H - 2, 5, 2, BRONZE, -0.2);
      // дальняя рука
      a.g = 5;
      const sw = mode === 'walk' ? S(ph + Math.PI) * 1.5 : mode === 'ram' ? -3 : 0;
      a.taper(cx - 5, top + 6, cx - 6 + sw, top + 13, 3.4, 3, BRONZE, -1.4);
      // корпус-бочка
      a.g = 1;
      a.rell(cx, top + 8, 6.4, 5.6, lean * 0.08, BRONZE);
      // пояс с узором
      a.over = true;
      for (let x = Math.round(cx - 6); x <= cx + 6; x++) {
        a.px(x, top + 10, BRONZE, -1.6);
        if (x % 2 === 0) a.px(x, top + 11, BRONZE, 1.2);
      }
      a.px(cx - 3, top + 5, PATINA, 0);
      a.px(cx - 4, top + 6, PATINA, 0.6);
      a.px(cx + 4, top + 12, PATINA, 0);
      a.over = false;
      // ядро в груди
      a.ell(cx + 2.5, top + 7, 1.8, 1.8, BRONZE, -2.5);
      const core = mode === 'stun' ? '#1a6a64' : mode === 'hurt' ? '#7affee' : CY;
      a.glow(Math.round(cx + 2.5), top + 7, mode === 'wind' || mode === 'ram' ? '#e0fff8' : core);
      a.glow(Math.round(cx + 2.5) - 1, top + 7, core);
      a.glow(Math.round(cx + 2.5), top + 6, core);
      // голова-купол с прорезью
      a.g = 2;
      const hx = cx + 1 + lean * 0.6;
      const hy = top + 1 + (mode === 'ram' ? 2 : 0) + (mode === 'stun' ? 1 : 0);
      a.ell(hx, hy, 3.6, 2.8, BRONZE, 0.4);
      a.px(hx, hy - 3, BRONZE, 1.2);
      a.px(hx, hy - 4, BRONZE, 1.6);
      const vc = mode === 'stun' ? '#1a6a64' : mode === 'wind' ? '#e0fff8' : CY;
      for (let k = 0; k < 4; k++) a.glow(Math.round(hx - 1 + k), Math.round(hy), k === 2 ? (mode === 'stun' ? vc : '#e0fff8') : vc);
      a.eye = [Math.round(hx + 1), Math.round(hy)];
      // ближняя рука
      a.g = 6;
      const sw2 = mode === 'walk' ? S(ph) * 1.5 : mode === 'ram' ? -2 : 0;
      a.ell(cx + 5, top + 5, 2, 2, BRONZE, 0.8);
      a.taper(cx + 5, top + 6, cx + 6 + sw2, top + 13, 3.6, 3.2, BRONZE, 0.2);
      a.ell(cx + 6 + sw2, top + 13.5, 1.8, 1.6, BRONZE, -0.4);
      // пар из спины при замахе
      if (mode === 'wind') for (let k = 0; k < 5; k++) a.soft(cx - 7 - k * 0.8, top + 3 - k, '#e8e0d0', 0.6 - k * 0.1);
    });
  return {
    f: {
      walk: [0, 1, 2, 3].map((i) => fr('walk', (i / 4) * TAU)),
      wind: [fr('wind')],
      ram: [fr('ram', 0), fr('ram', 1.5)],
      stun: [fr('stun')],
      hurt: [fr('hurt')],
    },
    eye: CY,
    rim: rimOf(z),
  };
}

// ───────────────────────── 11. Огненная чаша ─────────────────────────
function turret(z: string): MobKit {
  const W = 18;
  const H = 13;
  const o = { rim: rimOf(z), rimA: 0.2 };
  const fr = (hot: number): MobFrame =>
    mk(W, H, 9, H, o, (a) => {
      // треножник
      a.taper(6, 7, 3, H - 1, 2, 1.2, BRONZE, -1);
      a.taper(12, 7, 15, H - 1, 2, 1.2, BRONZE, -0.6);
      a.taper(9, 7, 9, H - 1, 2, 1.4, BRONZE, -0.2);
      // чаша
      a.g = 1;
      a.poly([1, 2, 17, 2, 14, 7, 4, 7], BRONZE);
      a.rect(1, 2, 16, 1, BRONZE, 1.4);
      a.over = true;
      for (let x = 3; x <= 14; x += 3) a.px(x, 4, BRONZE, 1.6);
      a.px(5, 5, PATINA, 0);
      a.over = false;
      // угли
      for (let x = 3; x <= 14; x++) a.glow(x, 1, x % 3 === 0 ? '#ffd46b' : hot ? '#ffb040' : '#ff6a2a');
      a.eye = [9, 1];
    });
  return { f: { idle: [fr(0)], hot: [fr(1)], hurt: [fr(0)] }, eye: '#ff8a2a', rim: rimOf(z) };
}

// ───────────────────────── 12. Мошка роя ─────────────────────────
function gnat(_z: string): MobKit {
  const fr = (up: boolean): MobFrame =>
    mk(7, 6, 3, 4, { noOutline: false, dither: 0 }, (a) => {
      a.g = 2;
      if (up) {
        a.soft(1, 0, '#d8d0f0', 0.6);
        a.soft(5, 0, '#d8d0f0', 0.6);
        a.soft(2, 1, '#d8d0f0', 0.5);
        a.soft(4, 1, '#d8d0f0', 0.5);
      } else {
        a.soft(0, 2, '#d8d0f0', 0.55);
        a.soft(6, 2, '#d8d0f0', 0.55);
        a.soft(1, 2, '#d8d0f0', 0.45);
        a.soft(5, 2, '#d8d0f0', 0.45);
      }
      a.g = 1;
      a.px(3, 2, SH, 0);
      a.glow(3, 3, '#ffe08a');
      a.glow(3, 4, '#ffb02a');
      a.eye = [3, 3];
    });
  return { f: { fly: [fr(true), fr(false)] }, eye: '#ffcf5a', rim: '#ffcf5a' };
}

// ───────────────────────── 13. Засадник ─────────────────────────
function lurker(z: string): MobKit {
  const W = 30;
  const H = 19;
  const o = { rim: rimOf(z), rimA: 0.45 };
  const EY = '#a88cff';
  const caves = z === 'caves';
  const fr = (mode: 'idle' | 'run' | 'crouch' | 'pounce' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, 15, H, o, (a) => {
      const low = mode === 'crouch' ? 3 : 0;
      const br = mode === 'idle' && S(ph) > 0 ? 0.5 : 0;
      const cy = 11 + low;
      const pounce = mode === 'pounce';
      // лапы: задние тоньше, передние — мощные, с широкой ступнёй
      const leg = (bx: number, k: number, far: boolean, front: boolean): void => {
        let fx = bx;
        let fy = H - 1;
        const by = front ? cy - 1 : cy;
        if (mode === 'run') {
          fx += S(ph + k * 1.6) * 3;
          fy -= Math.max(0, C(ph + k * 1.6)) * 2;
        } else if (pounce) {
          fx += front ? 5 : -5;
          fy = cy + (front ? 2 : 4);
        } else if (mode === 'crouch') fx += front ? 1.5 : -1.5;
        const kx = (bx + fx) / 2 + (front ? 0.8 : -1.2);
        const ky = (by + fy) / 2;
        const l = far ? -1.4 : -0.1;
        a.taper(bx, by, kx, ky, front ? 3.6 : 3, front ? 2.4 : 1.8, SH, l);
        a.taper(kx, ky, fx, fy, front ? 2.4 : 1.8, front ? 1.6 : 1.2, SH, l);
        if (!pounce) a.rect(Math.round(fx) - (front ? 0 : 1), fy, front ? 3 : 2, 1, SH, l - 0.3);
      };
      a.g = 3;
      leg(9, 0, true, false);
      leg(18, 2, true, true);
      // хвост — низко, как у хищника в засаде
      const tw = S(ph * 0.7) * 1.5;
      a.taper(6, cy - 1, 1, cy + 1 + tw, 2.4, 1, SH, -0.4);
      // тело: мощный загривок, спина спадает к узкому заду
      a.g = 1;
      const st = pounce ? 2 : 0;
      a.ell(10 - st * 0.5, cy - 1 + br * 0.3, 5, 3.2, SH, -0.1);
      a.rell(17 + st * 0.5, cy - 2.4 + br * 0.3, 6.2 + st, 4.4 - (pounce ? 0.8 : 0) + br * 0.3, pounce ? -0.1 : 0.12, SH, 0.2);
      // светлое брюхо — объём
      a.over = true;
      a.rell(15, cy + 1 + br * 0.3, 5.5, 1, 0.05, SH, 1.1);
      a.over = false;
      // голова: ниже загривка, вперёд, с тяжёлой челюстью
      const hx = pounce ? 26 : 24;
      const hy = cy - 1 + (mode === 'crouch' ? 1.5 : 0) + (pounce ? -1 : 0);
      a.g = 2;
      a.ell(hx, hy, 3.6, 3, SH, 0.5);
      a.poly([hx + 1.5, hy - 1, hx + 6, hy + 0.4, hx + 5.5, hy + 1.6, hx + 1.5, hy + 2], SH, 0.2);
      // нижняя челюсть, в броске — раскрыта
      const jaw = pounce ? 2 : mode === 'crouch' ? 1 : 0;
      a.poly([hx - 0.5, hy + 1.5, hx + 5, hy + 2 + jaw, hx + 4, hy + 3 + jaw, hx - 0.5, hy + 3], SH, -0.6);
      if (jaw) {
        a.px(hx + 2, hy + 2, BONE, 1.4, true);
        a.px(hx + 4, hy + 2, BONE, 1.4, true);
        a.px(hx + 3, hy + 2 + jaw, BONE, 1, true);
      }
      // гребень: в пещерах — кристаллы с тусклым светом, иначе костяные шипы
      const tall = mode === 'crouch' || pounce ? 1.6 : 0;
      if (caves) {
        // три отдельных кристалла-осколка, откинутых назад
        for (let k = 0; k < 3; k++) {
          a.g = 10 + k;
          const sx = 13 + k * 3.6;
          const sy = cy - 5 - (k === 1 ? 1.2 : k === 2 ? 0.6 : 0) + br * 0.3;
          const ht = (k === 1 ? 4.6 : 3.2) + tall;
          const lean = -1.4;
          a.poly([sx - 1.1, sy + 1.2, sx + 1.1, sy + 1.2, sx + 0.5 + lean, sy - ht + 0.8, sx + lean, sy - ht], CRYS, k === 1 ? 1 : 0.4);
          a.glow(Math.round(sx + lean * 0.7), Math.round(sy - ht + 1.4), k === 1 ? '#e0d4ff' : '#8a6cff');
        }
      } else {
        a.g = 4;
        for (let k = 0; k < 5; k++) {
          const sx = 11 + k * 2.4;
          const sy = cy - 5.6 + (k > 2 ? 0 : (2 - k) * 0.8) + br * 0.3;
          const ht = 2.2 + tall + (k === 2 ? 1.2 : k === 1 || k === 3 ? 0.6 : 0);
          a.poly([sx - 1.3, sy + 1.4, sx + 1.3, sy + 1.4, sx - 1.5, sy - ht + 0.6], SH, 0.9);
        }
      }
      // ближние лапы
      a.g = 6;
      leg(11, 1, false, false);
      a.g = 7;
      leg(20, 3, false, true);
      // четыре глаза
      const ec = mode === 'hurt' ? '#5a4a8a' : EY;
      const hot = mode === 'crouch' || pounce ? '#ffffff' : '#e8e0ff';
      a.glow(hx + 1, hy - 1, hot);
      a.glow(hx, hy - 1, ec);
      a.glow(hx + 3, hy, ec);
      a.glow(hx - 2, hy - 1, ec);
      a.glow(hx + 1, hy + 1, ec);
      a.eye = [hx + 1, hy - 1];
    });
  return {
    f: {
      idle: [0, 1].map((i) => fr('idle', i * Math.PI)),
      run: [0, 1, 2, 3].map((i) => fr('run', (i / 4) * TAU)),
      crouch: [fr('crouch')],
      pounce: [fr('pounce')],
      hurt: [fr('hurt')],
    },
    eye: EY,
    rim: rimOf(z),
  };
}

// ───────────────────────── 14. Кристальный жук ─────────────────────────
function cbug(z: string): MobKit {
  const W = 22;
  const H = 15;
  const o = { rim: rimOf(z), rimA: 0.3 };
  const EY = '#ff7a2a';
  const fr = (mode: 'walk' | 'wind' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, 11, H, o, (a) => {
      const cy = 10 + (mode === 'wind' ? 1 : 0);
      for (let k = 0; k < 3; k++) {
        const s = mode === 'walk' ? S(ph + k * 2.1) * 1.8 : mode === 'wind' ? (k - 1) * 1.5 : 0;
        const lift = mode === 'walk' ? Math.max(0, C(ph + k * 2.1)) * 1.2 : 0;
        const bx = 6 + k * 4;
        a.taper(bx, cy, bx - 1 + s, H - 1 - lift, 1.8, 0.8, SHELL_T, -1.2);
        a.taper(bx + 1.5, cy + 1, bx + 2.5 - s, H - 1 - (mode === 'walk' ? Math.max(0, C(ph + k * 2.1 + Math.PI)) * 1.2 : 0), 1.8, 0.8, SHELL_T, -0.3);
      }
      // панцирь
      a.g = 1;
      a.ell(10.5, cy - 1.5, 7.6, 3.2, SHELL_T, 0.2);
      a.ell(17.5, cy - 1, 2.8, 2.4, SHELL_T, 0);
      a.over = true;
      a.line(5, cy - 1, 15, cy - 1, SHELL_T, -1.5);
      a.over = false;
      // друза кристаллов на спине
      a.g = 2;
      const glow = mode === 'wind';
      const prism = (x: number, y: number, h: number, lean: number, w = 1.6): void => {
        a.poly([x - w, y, x + w, y, x + w + lean, y - h + 1.6, x + lean, y - h, x - w + lean, y - h + 1.6], CRYS_T, glow ? 1.2 : 0);
        a.over = true;
        a.line(x - w * 0.4, y - 0.5, x - w * 0.4 + lean * 0.8, y - h + 1.6, CRYS_T, 1.6);
        a.over = false;
      };
      prism(7, cy - 3, 5, -1.2);
      prism(10.5, cy - 3.5, 7.5 + (glow ? 1 : 0), 0, 1.8);
      prism(14, cy - 3, 4.5, 1.2);
      if (glow) {
        a.glow(10, cy - 8, '#ffffff');
        a.glow(10, cy - 7, '#c8fff4');
        a.glow(7, cy - 6, '#c8fff4');
        a.glow(14, cy - 6, '#c8fff4');
        a.glow(11, cy - 5, '#7ff0e0');
      } else {
        a.glow(10, cy - 8, '#c8fff4');
        a.glow(7, cy - 6, '#7ff0e0');
      }
      // глаза
      const ec = mode === 'hurt' ? '#8a4020' : EY;
      a.glow(19, cy - 1, mode === 'wind' ? '#ffe0b0' : ec);
      a.glow(18, cy - 1, ec);
      a.glow(20, cy, ec);
      a.eye = [19, cy - 1];
      // усики
      a.line(19, cy - 3, 21, cy - 5 + S(ph) * 0.6, SHELL_T, 0.4);
    });
  return {
    f: { walk: [0, 1, 2, 3].map((i) => fr('walk', (i / 4) * TAU)), wind: [fr('wind')], hurt: [fr('hurt')] },
    eye: '#7ff0e0',
    rim: rimOf(z),
  };
}

// ───────────────────────── 15. Огонёк-тень ─────────────────────────
function wisp(z: string): MobKit {
  const CY = '#5ef0e0';
  /** Огонёк-тень: капля дыма с холодным ядром, хвост-язык колышется вверх. */
  const fr = (ph: number, hurt = false): MobFrame =>
    mk(14, 18, 7, 13, { rim: rimOf(z), rimA: 0.4, dither: 0.25 }, (a) => {
      a.g = 1;
      // язык пламени: от ядра вверх, с изгибом
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const x = 7 + S(ph + t * 3) * (0.4 + t * 1.6);
        const y = 10 - t * 9;
        const r = 3.4 * (1 - t) + 0.4;
        a.ell(x, y, r, r * 0.9, SH, t * 0.6);
      }
      a.ell(7, 11, 3.6, 3.2, SH, 0.3);
      // искры-клочья вокруг
      for (let k = 0; k < 3; k++) {
        const an = ph * 0.7 + (k * TAU) / 3;
        a.soft(7 + C(an) * 5.5, 10 + S(an) * 3.5, '#2c1c48', 0.6);
      }
      const c = hurt ? '#2a8a80' : CY;
      a.glow(7, 11, hurt ? c : '#e8ffff');
      a.glow(6, 11, c);
      a.glow(8, 11, c);
      a.glow(7, 10, c);
      a.glow(7, 12, c);
      a.glow(7, 9, hurt ? c : '#2aa8a0');
      a.eye = [7, 11];
    });
  return { f: { fly: [0, 1, 2, 3, 4, 5].map((i) => fr((i / 6) * TAU)), hurt: [fr(0, true)] }, eye: CY, rim: rimOf(z) };
}

// ───────────────────────── 16. Снежный волк-тень ─────────────────────────
function wolf(z: string): MobKit {
  const W = 32;
  const H = 17;
  const o = { rim: rimOf(z), rimA: 0.45 };
  // Памир: снежный волк — серо-голубая шуба и тёмный чепрак, читается и на скале, и на снегу
  const pam = z === 'pamir';
  const B = pam ? WOLF_SNOW : SH;
  const LEG = pam ? WOLF_LEG : SH;
  const fur = pam ? WOLF_LEG : z === 'tugai' ? mat(['#3a1e10', '#6a3a1c', '#a8642e', '#d8944a'], { base: 2 }) : z === 'asht' ? DUST : FROST;
  const EY = z === 'tugai' ? '#ffb040' : '#9ad8ff';
  const HOT = z === 'tugai' ? '#fff0c0' : '#ffffff';
  const fr = (mode: 'run' | 'stand' | 'crouch' | 'leap' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, 16, H, o, (a) => {
      const low = mode === 'crouch' ? 2 : 0;
      const gal = mode === 'run' ? S(ph) : 0;
      const cy = 9 + low + (mode === 'run' ? Math.round(Math.abs(C(ph)) * -0.8) : 0);
      // лапы: галоп (передние и задние парами)
      const legP = (bx: number, ph2: number, far: boolean): void => {
        let fx = bx;
        let fy = H - 1;
        if (mode === 'run') {
          fx += S(ph2) * 3.6;
          fy -= Math.max(0, C(ph2)) * 2.4;
        } else if (mode === 'leap') {
          fx += bx > 16 ? 4 : -5;
          fy = cy + 4;
        } else if (mode === 'crouch') fx += bx > 16 ? 1.5 : -1.5;
        else if (mode === 'stand' || mode === 'hurt') fx += far ? -0.6 : 0.6;
        const kx = (bx + fx) / 2 + (bx > 16 ? -0.8 : 0.8);
        const ky = (cy + 1 + fy) / 2;
        a.taper(bx, cy + 1, kx, ky, 2.8, 2, B, far ? -1.4 : -0.2);
        a.taper(kx, ky, fx, fy, 2, 1.4, LEG, far ? -1.4 : -0.2);
      };
      legP(9, ph + Math.PI + 0.5, true);
      legP(21, ph + 0.5, true);
      // хвост
      const tw = mode === 'leap' ? 2 : mode === 'crouch' ? -1 : S(ph) * 1.2;
      a.g = 3;
      a.taper(7, cy - 2, 1.5, cy - 4 - tw, 3.2, 1.6, B, 0);
      a.over = true;
      a.line(4, cy - 3.5 - tw * 0.5, 1.5, cy - 4 - tw, fur, 0.6);
      a.over = false;
      // тело
      a.g = 1;
      a.rell(15, cy - 1 - gal * 0.3, 9.4 + (mode === 'leap' ? 1.5 : 0), 3.4, (mode === 'leap' ? -0.12 : 0) + gal * 0.05, B);
      a.ell(21, cy - 0.5, 4, 3.8, B, 0.2);
      // голова
      const hx = mode === 'leap' ? 27 : 25.5;
      const hy = cy - 4 + (mode === 'crouch' ? 2.5 : 0) + (mode === 'leap' ? -1 : 0);
      a.g = 2;
      a.ell(hx, hy, 3.6, 3, B, 0.4);
      a.poly([hx + 1.5, hy - 0.8, hx + 6.5, hy + 0.6, hx + 6.5, hy + 2, hx + 1, hy + 2.6], B, 0.2);
      // уши
      a.poly([hx - 2.5, hy - 1.5, hx - 0.5, hy - 2, hx - 2.2, hy - 5 - (mode === 'crouch' ? -1 : 0)], B, 0.6);
      a.poly([hx - 0.5, hy - 1.8, hx + 1.2, hy - 1.8, hx + 0.2, hy - 4.6], B, 0.9);
      // иней по загривку и спине
      a.over = true;
      for (let x = 10; x <= 22; x++) {
        const top = cy - 1 - 3.4 * Math.sqrt(Math.max(0, 1 - ((x + 0.5 - 15) / 9.4) ** 2)) + (x > 19 ? -0.8 : 0);
        if (pam) {
          a.px(x, Math.round(top + 0.6), fur, -0.3);
          if (x > 11 && x < 21) a.px(x, Math.round(top + 1.6), fur, 0.4);
        } else if ((x + Math.round(ph * 2)) % 3 !== 0) a.px(x, Math.round(top + 0.6), fur, 0.4);
      }
      if (mode === 'crouch') for (let k = 0; k < 4; k++) a.px(15 + k * 2, cy - 6 - (k % 2), fur, 1);
      a.px(hx - 1, hy - 2, fur, 0.6);
      a.line(hx + 1, hy + 2, hx + 4, hy + 2, fur, -0.4);
      a.over = false;
      // ближние лапы
      a.g = 6;
      legP(11, ph + 0.4, false);
      a.g = 7;
      legP(23, ph + Math.PI + 0.4, false);
      // глаз
      const ec = mode === 'hurt' ? '#4a6a8a' : EY;
      a.glow(hx + 1, hy - 0.5, mode === 'hurt' ? ec : HOT);
      a.glow(hx, hy - 0.5, ec);
      a.eye = [hx + 1, Math.round(hy - 0.5)];
      if (mode === 'crouch' || mode === 'leap') {
        a.px(hx + 3, hy + 2, BONE, 1.4, true);
        a.px(hx + 5, hy + 2, BONE, 1.4, true);
      }
      if (mode === 'crouch') for (let k = 0; k < 3; k++) a.soft(hx + 7 + k, hy + 1 - k * 0.5, '#e8f4ff', 0.5 - k * 0.12);
    });
  return {
    f: {
      run: [0, 1, 2, 3, 4, 5].map((i) => fr('run', (i / 6) * TAU)),
      stand: [fr('stand')],
      crouch: [fr('crouch')],
      leap: [fr('leap')],
      hurt: [fr('hurt')],
    },
    eye: EY,
    rim: rimOf(z),
  };
}

// ───────────────────────── 17. Тень-беркут ─────────────────────────
function eagle(z: string): MobKit {
  const W = 46;
  const H = 42;
  const o = { rim: rimOf(z), rimA: 0.45 };
  const EY = '#ffd06a';
  const B = mat(['#05030a', '#0f0812', '#1a101e', '#28182c', '#3a243e', '#523454', '#6e4a6a']);
  const tip = z === 'pamir' ? SNOW : z === 'asht' ? DUST : null;
  /** u: 1 — крылья вверх, 0 — ребром, −1 — вниз. Якорь на 4 px ниже центра тела, как прежде. */
  const fr = (u: number, mode: 'fly' | 'wind' | 'dive' | 'hurt'): MobFrame =>
    mk(W, H, 25, 27, o, (a) => {
      const cx = 24;
      const cy = 23;
      const dive = mode === 'dive';
      const tilt = dive ? 0.62 : mode === 'wind' ? -0.3 : 0;
      /** Раскрытое крыло: плечо → запястье → кончик, «пальцы» маховых и зубчатый задний край. */
      const wing = (far: boolean): void => {
        const k = far ? 0.86 : 1;
        const sx = cx + (far ? 2 : 0);
        const sy = cy - 2 - (far ? 1 : 0);
        const e1 = u * 1.2;
        const e2 = u * 0.8 - (u < 0 ? 0.15 : 0);
        const L1 = 8 * k;
        const L2 = 8.5 * k;
        const wx = sx - L1 * C(e1);
        const wy = sy - L1 * S(e1);
        const tx = wx - L2 * C(e2);
        const ty = wy - L2 * S(e2);
        const lv = far ? -1.3 : 0.2;
        // хорда крыла — назад, к хвосту
        const ch = 6 * k;
        // кисть кончается у основания «пальцев» — между пальцами остаются просветы
        const hx0 = wx + (tx - wx) * 0.55;
        const hy0 = wy + (ty - wy) * 0.55;
        const dy = u >= 0 ? 3 : -2.5;
        a.poly([sx + 1, sy - 1, wx, wy, hx0, hy0, hx0 - 3, hy0 + dy * 0.8, wx - ch, wy + dy, cx - 6, cy + 1, sx, sy + 2], B, lv);
        // «пальцы»: 5 маховых веером от кончика к хорде, с просветами
        for (let f = 0; f < 5; f++) {
          const t = f / 4;
          const bx = hx0 - t * 3;
          const by = hy0 + t * dy * 0.8;
          const ang = e2 - t * (u >= 0 ? 0.85 : -0.75) + (u >= 0 ? 0.15 : -0.1);
          const len = (7 - t * 2.4) * k;
          const ex = bx - len * C(ang);
          const ey = by - len * S(ang);
          a.taper(bx, by, ex, ey, 1.9, 0.5, B, lv - 0.1 - t * 0.3);
          if (tip && !far && f < 3) a.px(Math.round(ex), Math.round(ey), tip, 0.4, true);
        }
        // зубчатый задний край второстепенных перьев
        for (let f = 1; f < 4; f++) {
          const t = f / 4;
          const px0 = wx - ch + (cx - 6 - (wx - ch)) * t;
          const py0 = wy + (u >= 0 ? 3 : -2.5) + (cy + 1 - (wy + (u >= 0 ? 3 : -2.5))) * t;
          a.taper(px0, py0, px0 - 1.6, py0 + (u >= 0 ? 1.6 : -1.2), 1.4, 0.5, B, lv - 0.6);
        }
        // передняя кромка — светлее (кроющие перья)
        a.over = true;
        a.line(sx + 1, sy - 1, wx, wy, B, lv + 1.6);
        a.line(wx, wy, tx, ty, B, lv + 1.1);
        a.over = false;
      };
      // дальнее крыло
      a.g = 2;
      if (!dive) wing(true);
      // хвост-веер (в пике — сложен узко)
      a.g = 3;
      if (!dive) a.poly([cx - 5, cy - 1, cx - 12, cy - 3, cx - 13, cy + 0.5, cx - 12, cy + 2.5, cx - 5, cy + 1.5], B, -0.4);
      else a.poly([cx - 5, cy - 3, cx - 11, cy - 8.5, cx - 9.5, cy - 9.5, cx - 3.5, cy - 4], B, -0.4);
      // тело
      a.g = 1;
      a.rell(cx, cy, dive ? 7.2 : 6.6, dive ? 2.9 : 3.2, tilt, B);
      // светлая грудь-«штаны»
      a.over = true;
      a.rell(cx + 1.5 * C(tilt), cy + 1.6 + 1.5 * S(tilt), 3.6, 1.2, tilt, B, 1.2);
      a.over = false;
      // в пике крылья прижаты: запястья горбом над спиной, концы за хвостом
      if (dive) {
        a.g = 2;
        a.taper(cx + 2, cy - 3, cx - 4, cy - 8, 4.4, 3.2, B, -0.8);
        a.taper(cx - 4, cy - 8, cx - 12, cy - 13, 3.2, 1.2, B, -0.8);
        a.g = 5;
        a.taper(cx + 3, cy - 2, cx - 3, cy - 6, 4.6, 3.4, B, 0.4);
        a.taper(cx - 3, cy - 6, cx - 11, cy - 11, 3.4, 1, B, 0.3);
        a.over = true;
        a.line(cx + 3, cy - 3.5, cx - 3, cy - 7.5, B, 2);
        a.line(cx - 3, cy - 7.5, cx - 10, cy - 12, B, 1.4);
        a.over = false;
      }
      // голова и клюв
      const hx = cx + 6.6 * C(tilt);
      const hy = cy - 2 + 6.6 * S(tilt);
      a.g = 4;
      a.ell(hx, hy, 2.9, 2.5, B, 0.7);
      a.poly([hx + 1.5, hy - 1, hx + 5, hy + 0.4, hx + 4.4, hy + 1.8, hx + 1.5, hy + 1.2], GOLD, 0.2);
      a.px(Math.round(hx + 4), Math.round(hy + 2), GOLD, -1, true);
      // бровь — хищный взгляд
      a.over = true;
      a.line(hx - 1, hy - 2, hx + 2, hy - 1.6, B, -1.5);
      a.over = false;
      const ec = mode === 'hurt' ? '#8a6a3a' : EY;
      a.glow(Math.round(hx + 1), Math.round(hy - 1), mode === 'wind' || dive ? '#ffffff' : ec);
      a.glow(Math.round(hx), Math.round(hy - 1), ec);
      a.eye = [Math.round(hx + 1), Math.round(hy - 1)];
      // ближнее крыло
      a.g = 5;
      if (!dive) wing(false);
      // когти: в замахе и пике — выброшены вперёд-вниз, под телом, а не у клюва
      a.g = 6;
      if (mode === 'wind' || dive) {
        const fx = cx - 1 + (dive ? 1 : 0);
        const fy = cy + 2 + (dive ? 1 : 0);
        a.taper(fx, fy, fx + 2, fy + 3, 2, 1.4, B, -0.2);
        a.line(fx + 2, fy + 3, fx + 4, fy + 5, GOLD, -0.2);
        a.line(fx + 2, fy + 3, fx + 2.5, fy + 5.5, GOLD, -0.4);
        a.line(fx + 2, fy + 3, fx + 4.5, fy + 3.5, GOLD, -0.2);
      } else a.line(cx - 2, cy + 2.5, cx - 4, cy + 3, GOLD, -0.6);
    });
  return {
    f: {
      fly: [fr(1, 'fly'), fr(0.35, 'fly'), fr(-0.75, 'fly'), fr(-0.15, 'fly')],
      wind: [fr(1.1, 'wind'), fr(0.9, 'wind')],
      dive: [fr(0, 'dive')],
      hurt: [fr(0.2, 'hurt')],
    },
    eye: EY,
    rim: rimOf(z),
  };
}

// ───────────────────────── 18. Ледяной голем ─────────────────────────
function golem(z: string): MobKit {
  const W = 44;
  const H = 50;
  const o = { rim: rimOf(z), rimA: 0.25 };
  const CY = '#5ef0e0';
  const fr = (mode: 'walk' | 'raise' | 'slam' | 'throw' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, 21, H, o, (a) => {
      const bob = mode === 'walk' && S(ph * 2) > 0.3 ? 1 : 0;
      const low = mode === 'slam' ? 3 : mode === 'raise' ? -1 : 0;
      const cx = 20;
      const top = 18 + bob + low;
      // ноги-глыбы
      const s = mode === 'walk' ? S(ph) * 2.4 : 0;
      a.g = 3;
      a.rect(Math.round(cx - 7 - s * 0.5), top + 19, 6, H - top - 19, ICE, -1.4);
      a.rect(Math.round(cx - 8 - s * 0.5), H - 3, 8, 3, ICE, -1.2);
      a.g = 4;
      a.rect(Math.round(cx + 2 + s * 0.5), top + 19, 6, H - top - 19, ICE, -0.4);
      a.rect(Math.round(cx + 2 + s * 0.5), H - 3, 8, 3, ICE, -0.2);
      // дальняя рука
      a.g = 5;
      const arm = (sx: number, sy: number, ex: number, ey: number, l: number): void => {
        a.taper(sx, sy, (sx + ex) / 2, (sy + ey) / 2, 6, 5.4, ICE, l);
        a.taper((sx + ex) / 2, (sy + ey) / 2, ex, ey, 5.6, 6.4, ICE, l);
        a.ell(ex, ey + 1, 3.6, 3.2, ICE, l + 0.3);
      };
      if (mode === 'raise') arm(cx - 8, top + 4, cx - 12, top - 11, -1.2);
      else if (mode === 'slam') arm(cx - 8, top + 4, cx - 3, H - 5, -1.2);
      else if (mode === 'throw') arm(cx - 8, top + 4, cx - 12, top + 14, -1.2);
      else arm(cx - 8, top + 4, cx - 10 - S(ph + Math.PI) * 1.5, top + 19, -1.2);
      // торс: глыбы льда
      a.g = 1;
      a.poly([cx - 10, top + 1, cx + 9, top - 1, cx + 11, top + 12, cx + 7, top + 20, cx - 8, top + 21, cx - 11, top + 11], ICE);
      a.over = true;
      a.line(cx - 8, top + 9, cx + 1, top + 11, ICE, -2);
      a.line(cx + 1, top + 11, cx + 9, top + 8, ICE, -2);
      a.line(cx - 2, top + 11, cx - 4, top + 20, ICE, -2);
      a.line(cx - 7, top + 2, cx - 3, top + 7, ICE, 1.6);
      a.line(cx + 3, top + 13, cx + 6, top + 17, ICE, 1.2);
      a.over = false;
      // ядро
      a.ell(cx + 2, top + 6, 2.6, 3, ICE, -4);
      const cc = mode === 'hurt' ? '#9af8ff' : CY;
      a.glow(cx + 2, top + 5, mode === 'raise' || mode === 'throw' ? '#ffffff' : '#c8fff8');
      a.glow(cx + 2, top + 6, cc);
      a.glow(cx + 1, top + 6, cc);
      a.glow(cx + 3, top + 6, cc);
      a.glow(cx + 2, top + 7, cc);
      a.glow(cx + 2, top + 4, cc);
      // снег на плечах
      a.g = 6;
      a.ell(cx - 6, top + 0.5, 5, 1.6, SNOW, 0.3);
      a.ell(cx + 6, top - 1, 4.4, 1.5, SNOW, 0.3);
      // голова, вросшая в плечи
      a.g = 2;
      const hx = cx + 4 + (mode === 'slam' ? 2 : 0);
      const hy = top - 2 + (mode === 'slam' ? 3 : 0);
      a.ell(hx, hy, 4.4, 3.6, ICE, 0.6);
      a.poly([hx - 4, hy - 1, hx - 1, hy - 3, hx - 3, hy - 7], ICE, 1.4);
      a.poly([hx + 1, hy - 2.5, hx + 4, hy - 2, hx + 3, hy - 6], ICE, 1.8);
      a.rect(hx - 1, hy - 0, 6, 2, ICE, -3.5);
      const ec = mode === 'hurt' ? '#3a7a90' : CY;
      a.glow(hx + 0, hy + 0, ec);
      a.glow(hx + 1, hy + 0, mode === 'raise' || mode === 'throw' ? '#ffffff' : '#c8fff8');
      a.glow(hx + 3, hy + 0, ec);
      a.glow(hx + 4, hy + 0, mode === 'raise' || mode === 'throw' ? '#ffffff' : '#c8fff8');
      a.eye = [hx + 2, hy];
      // ближняя рука
      a.g = 7;
      if (mode === 'raise') arm(cx + 9, top + 3, cx + 13, top - 13, 0.2);
      else if (mode === 'slam') arm(cx + 9, top + 3, cx + 15, H - 5, 0.2);
      else if (mode === 'throw') {
        arm(cx + 9, top + 3, cx + 2, top - 6, 0.2);
        a.g = 8;
        a.poly([cx - 3, top - 12, cx + 4, top - 13, cx + 5, top - 7, cx - 2, top - 6], ICE, 2);
      } else arm(cx + 9, top + 3, cx + 12 + S(ph) * 1.5, top + 18, 0.2);
    });
  return {
    f: {
      walk: [0, 1, 2, 3].map((i) => fr('walk', (i / 4) * TAU)),
      raise: [fr('raise')],
      slam: [fr('slam')],
      throw: [fr('throw')],
      hurt: [fr('hurt')],
    },
    eye: '#5ef0e0',
    rim: rimOf(z),
  };
}

// ───────────────────────── 19. Теневой воин ─────────────────────────
function knight(z: string): MobKit {
  const W = 40;
  const H = 30;
  const AX = 16;
  const o = { rim: rimOf(z), rimA: 0.5 };
  const EY = '#ff6a3a';
  const fr = (mode: 'walk' | 'guard' | 'wind' | 'slash' | 'hurt', ph = 0): MobFrame =>
    mk(W, H, AX, H, o, (a) => {
      const bob = (mode === 'walk' || mode === 'guard') && S(ph * 2) > 0.3 ? 1 : 0;
      const lean = mode === 'slash' ? 2.5 : mode === 'wind' ? -1 : 0;
      const cx = 15 + lean;
      const top = 8 + bob;
      // плащ
      a.g = 5;
      const flow = mode === 'slash' ? -3 : S(ph) * 1.2;
      a.poly([cx - 2, top + 5, cx + 1, top + 6, cx - 3, top + 19, cx - 7 + flow, top + 20, cx - 6 + flow * 0.5, top + 12], CAPE, 0);
      // ноги
      const s = mode === 'walk' || mode === 'guard' ? S(ph) * 2.4 : mode === 'slash' ? 3 : mode === 'wind' ? -1 : 0;
      a.g = 3;
      a.taper(cx - 1.5, top + 13, cx - 2 - s * 0.7 - (mode === 'slash' ? 2 : 0), H - 1, 3.2, 2.8, METAL, -1.4);
      a.taper(cx + 1.5, top + 13, cx + 2 + s * 0.7 + (mode === 'slash' ? 3 : 0), H - 1, 3.2, 2.8, METAL, -0.2);
      // торс-доспех
      a.g = 1;
      a.poly([cx - 5, top + 3.5, cx + 5, top + 3.5, cx + 4, top + 13, cx - 4, top + 13], METAL, 0.3);
      a.over = true;
      // грудная пластина: светлая грань, бронзовый пояс с пряжкой
      a.line(cx + 1, top + 5, cx + 2.5, top + 10, METAL, 2);
      a.line(cx - 4, top + 10, cx + 4, top + 10, BRONZE, -0.2);
      a.px(cx, top + 10, BRONZE, 2.4);
      a.line(cx - 4.5, top + 3.5, cx + 4.5, top + 3.5, METAL, 1.6);
      a.over = false;
      // наплечники с бронзовой каймой
      a.g = 7;
      a.ell(cx - 3.5, top + 4.2, 2.6, 2, METAL, -0.8);
      a.g = 8;
      a.ell(cx + 3, top + 4.2, 3, 2.2, METAL, 1);
      a.over = true;
      a.line(cx + 0.5, top + 5.8, cx + 5.5, top + 5.8, BRONZE, 0.6);
      a.over = false;
      // шлем с рогами
      a.g = 2;
      const hx = cx + 0.5 + (mode === 'slash' ? 1 : 0);
      const hy = top + 1;
      a.g = 2;
      a.ell(hx, hy, 3.4, 3.2, METAL, 1);
      a.poly([hx - 2, hy - 2, hx - 1, hy - 1, hx - 5, hy - 6.5, hx - 3.2, hy - 2], BONE, 0.3);
      a.poly([hx + 1, hy - 2.5, hx + 2.2, hy - 1.5, hx + 3.6, hy - 7, hx + 1.5, hy - 3], BONE, 0.6);
      a.over = true;
      a.line(hx - 3, hy + 2, hx + 3, hy + 2, BRONZE, 0.4);
      a.over = false;
      // гребень из конского волоса: встаёт над шлемом между рогами и вьётся назад
      a.g = 9;
      const crest = mode === 'slash' ? 1.5 : mode === 'wind' ? -0.8 : S(ph) * 0.8;
      a.rect(Math.round(hx - 1), Math.round(hy - 4), 2, 2, BRONZE, 0.6);
      a.taper(hx, hy - 4, hx - 1, hy - 7, 2.6, 2.2, PLUME, 0.6);
      a.taper(hx - 1, hy - 7, hx - 5, hy - 6.5 + crest * 0.5, 2.2, 1.6, PLUME, 0.3);
      a.taper(hx - 5, hy - 6.5 + crest * 0.5, hx - 8, hy - 3 + crest, 1.6, 0.6, PLUME, -0.2);
      a.rect(hx - 0, hy - 0, 3, 1, SH, -3);
      a.glow(hx + 1, hy, EY);
      a.glow(hx + 2, hy, mode === 'wind' ? '#ffffff' : '#ffd0b0');
      a.eye = [hx + 2, hy];
      // сабля
      a.g = 4;
      const blade = (x0: number, y0: number, ang: number, len: number): void => {
        const ex = x0 + C(ang) * len;
        const ey = y0 + S(ang) * len;
        a.line(x0, y0, x0 + C(ang) * 2, y0 + S(ang) * 2, GOLD, -0.4);
        a.line(x0 - S(ang) * 1.5, y0 + C(ang) * 1.5, x0 + S(ang) * 1.5, y0 - C(ang) * 1.5, GOLD, 0.4);
        // изгиб: середина клинка чуть смещена
        const mx = (x0 + ex) / 2 - S(ang) * 1;
        const my = (y0 + ey) / 2 + C(ang) * 1;
        a.line(x0 + C(ang) * 2, y0 + S(ang) * 2, mx, my, STEEL, 0.6);
        a.line(mx, my, ex, ey, STEEL, 1);
      };
      if (mode === 'wind') blade(cx - 2, top + 3, -2.3, 12);
      else if (mode === 'slash') blade(cx + 5, top + 8, 0.1, 15);
      else blade(cx + 4, top + 10, -1.35 + S(ph) * 0.05, 11);
      // рука и щит-баклер
      a.g = 6;
      if (mode === 'guard') {
        a.ell(cx + 5.5, top + 6, 2.6, 3.4, BRONZE, 0.3);
        a.over = true;
        a.px(cx + 6, top + 6, BRONZE, 2);
        a.over = false;
      } else if (mode === 'slash') {
        a.ell(cx - 3, top + 9, 1.6, 3, BRONZE, -0.6);
      } else {
        a.ell(cx + 4, top + 10, 2, 2.6, BRONZE, -0.2);
      }
      if (mode === 'hurt') a.shift(-1, 0);
    });
  return {
    f: {
      walk: [0, 1, 2, 3].map((i) => fr('walk', (i / 4) * TAU)),
      guard: [0, 1, 2, 3].map((i) => fr('guard', (i / 4) * TAU)),
      wind: [fr('wind')],
      slash: [fr('slash')],
      hurt: [fr('hurt')],
    },
    eye: EY,
    rim: rimOf(z),
  };
}

const MAKERS: Record<string, (z: string) => MobKit> = {
  crawler,
  drone,
  spitter,
  hopper,
  bat,
  shield,
  fish,
  jelly,
  crab,
  guardian,
  turret,
  gnat,
  lurker,
  cbug,
  wisp,
  wolf,
  eagle,
  golem,
  knight,
  ...Object.fromEntries(Object.entries(ELITE_MAKERS).map(([id, make]) => [id, (z: string): MobKit => ({ ...make(rimOf(z)), rim: rimOf(z) })])),
};

interface MobZone {
  sheet: Sheet;
  kits: Map<string, MobKit>;
}
const zones = new ByteBudgetCache<string, MobZone>('enemy-sprites', 32 * MiB, { maxEntries: 2, track: true });
/** Набор кадров вида для зоны. Живые враги держат свои кадры; кеш владеет лишь последними пакетами. */
export function mobKit(type: string, zone: string): MobKit {
  const zid = RIM[zone] ? zone : 'city';
  const make = MAKERS[type];
  if (!make) throw new Error('Нет врага ' + type);
  let pack = zones.get(zid);
  if (!pack) {
    zones.prepare(4 * MiB);
    pack = { sheet: new Sheet(), kits: new Map() };
  }
  let k = pack.kits.get(type);
  if (!k) {
    k = withMobSheet(pack.sheet, () => make(zid));
    pack.kits.set(type, k);
    zones.set(zid, pack, pack.sheet.bytes);
  }
  return k;
}

/** Кадр цикла: t — тики, d — длительность кадра. */
export function cyc(a: MobFrame[], t: number, d: number): MobFrame {
  return a[Math.floor(t / d) % a.length]!;
}

/** Совместимость: раньше враги лежали в общем атласе. Теперь их листы строятся при первом появлении. */
export function buildEnemySprites(): void {}

/** Все виды и зоны (для галереи и проверки). */
export const MOB_TYPES = Object.keys(MAKERS);
export const MOB_ZONES = Object.keys(RIM);
