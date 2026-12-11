/**
 * Герой — молодой курьер: кепка с неоновой кромкой, куртка со светоотражающими манжетами,
 * короб-термосумка за спиной, шарф из атласа и чароғ на поясе.
 *
 * Каждый кадр собирается «скелетом»: таз, наклон корпуса, ноги и руки (углы суставов или цель
 * для двухзвенной ИК). Части пишутся в буфер материалов, затем свет раскладывается сам:
 * верх и перед — светлее (свет сверху и от чароға), низ и спина — темнее, дальние конечности
 * приглушены, у ближней части на дальней ложится тень в 1 px. Голова и мелочи рисуются вручную.
 * Всё запекается в атлас при загрузке: в кадре героя рисуется одна картинка.
 */
import { getAtlas, type Atlas, type Frame } from './atlas';
import { makeCanvas } from './canvas';
import { Pix } from './pixels';
import type { BakedHero } from './baked-format';

/** Рабочий холст кадра; потом кадр обрезается по непрозрачным пикселям. */
const FW = 48;
const FH = 44;
/** Точка привязки: середина ступней, строка обводки под подошвой. */
const AX = 24;
const AY = 40;

// ── материалы ──
const SKIN = 1;
const HAIR = 2;
const JACKET = 3;
const PANTS = 4;
const SHOE = 5;
const BAG = 6;
const STRAP = 7;
const SLEEVE = 8;
const FIXED = 15;
/** Только при запечке звёздного листа; остальные облики используют прежнюю геометрию. */
let cosmicBody = false;
/** Капюшон — отдельная форма головы, а не затемнённая кепка. */
let hoodedHead = false;

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (c: RGB): number => (c[0] << 16) | (c[1] << 8) | c[2];

/** Три тона на материал: тень, основной, свет. */
const RAMP: Record<number, [string, string, string]> = {
  [SKIN]: ['#a35f45', '#d8987a', '#f6c9a4'],
  [HAIR]: ['#0e0818', '#1f1432', '#34234f'],
  [JACKET]: ['#1c2860', '#2e479c', '#4f73d8'],
  [SLEEVE]: ['#243676', '#3a5cbc', '#6c94f2'],
  [PANTS]: ['#2a2142', '#463c68', '#6a5e98'],
  [SHOE]: ['#8d89a8', '#dedaee', '#ffffff'],
  [BAG]: ['#963c10', '#e2701c', '#ffac52'],
  [STRAP]: ['#0d0716', '#2a1d3a', '#46345e'],
};
/** Дальние конечности — темнее и холоднее: так читается глубина. */
const FAR_TINT: RGB = [20, 12, 40];
const RAMP_RGB: Record<number, RGB[]> = {};
const RAMP_FAR: Record<number, RGB[]> = {};
function bakeRamps(): void {
  for (const k of Object.keys(RAMP)) {
    const m = Number(k);
    const r = RAMP[m]!.map(hex);
    RAMP_RGB[m] = r;
    RAMP_FAR[m] = r.map((c) => c.map((v, i) => Math.round(v * 0.66 + FAR_TINT[i]! * 0.34)) as RGB);
  }
}
bakeRamps();

const OUTLINE = '#0b0615';
const C: Record<string, string> = {
  eye: '#120a1e',
  cuff: '#7ff6ff',
  sole: '#ff3d8b',
  soleFar: '#a82a62',
  strapLine: '#1a1230',
  scarf: '#ff3d8b',
  scarfD: '#b0225e',
  scarfL: '#ffd34d',
  stripe: '#8ff8ff',
  logo: '#fff3c4',
  glow: '#fff3c4',
  glowCore: '#ffffff',
  brass: '#c48a2c',
  brassL: '#ffd46b',
  brassD: '#7a4e17',
  tea: '#e8e0f0',
  teaD: '#8a7ea0',
  teaIn: '#b8642a',
};

/** Цвета шарфа — для ленты, которая рисуется поверх спрайта (gfx/cloth.ts). */
export const SCARF = { color: C.scarf!, shade: C.scarfD!, accent: C.scarfL!, outline: OUTLINE };

// ── буфер материалов ──
class Rig {
  mat = new Uint8Array(FW * FH);
  part = new Uint8Array(FW * FH);
  far = new Uint8Array(FW * FH);
  fix = new Int32Array(FW * FH);
  private cur = 0;
  private m = 0;
  private f = 0;
  /** Начать новую часть тела: всё, что рисуется дальше, лежит поверх прежнего. */
  begin(m: number, far = false): void {
    this.cur++;
    this.m = m;
    this.f = far ? 1 : 0;
  }
  put(x: number, y: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= FW || y >= FH) return;
    const i = y * FW + x;
    this.mat[i] = this.m;
    this.part[i] = this.cur;
    this.far[i] = this.f;
    this.fix[i] = -1;
  }
  /** Пиксель готового цвета (свет его не трогает). */
  dot(x: number, y: number, color: string): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= FW || y >= FH) return;
    const i = y * FW + x;
    this.mat[i] = FIXED;
    this.part[i] = this.cur;
    this.far[i] = 0;
    this.fix[i] = pack(hex(color));
  }
  has(x: number, y: number): boolean {
    x = Math.round(x);
    y = Math.round(y);
    return x >= 0 && y >= 0 && x < FW && y < FH && this.mat[y * FW + x]! > 0;
  }
  /** Линия кистью: 2 — квадрат 2×2, 3 — «плюс» 3×3 (округлая толстая конечность). */
  stroke(x0: number, y0: number, x1: number, y1: number, brush: 1 | 2 | 3, color?: string): void {
    let ax = Math.round(x0);
    let ay = Math.round(y0);
    const bx = Math.round(x1);
    const by = Math.round(y1);
    const dx = Math.abs(bx - ax);
    const dy = -Math.abs(by - ay);
    const sx = ax < bx ? 1 : -1;
    const sy = ay < by ? 1 : -1;
    let err = dx + dy;
    const stamp = (x: number, y: number): void => {
      const p = (px: number, py: number): void => (color ? this.dot(px, py, color) : this.put(px, py));
      if (brush === 1) p(x, y);
      else if (brush === 2) {
        p(x, y);
        p(x - 1, y);
        p(x, y - 1);
        p(x - 1, y - 1);
      } else {
        p(x, y);
        p(x - 1, y);
        p(x + 1, y);
        p(x, y - 1);
        p(x, y + 1);
      }
    };
    for (;;) {
      stamp(ax, ay);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        ax += sx;
      }
      if (e2 <= dx) {
        err += dx;
        ay += sy;
      }
    }
  }
  /** Заливка многоугольника по центрам пикселей. */
  poly(pts: readonly number[], color?: string): void {
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 1; i < pts.length; i += 2) {
      y0 = Math.min(y0, pts[i]!);
      y1 = Math.max(y1, pts[i]!);
    }
    const n = pts.length / 2;
    for (let y = Math.ceil(y0 - 0.5); y <= Math.floor(y1 + 0.5); y++) {
      const xs: number[] = [];
      const yc = y;
      for (let i = 0; i < n; i++) {
        const ax = pts[i * 2]!;
        const ay = pts[i * 2 + 1]!;
        const bx = pts[((i + 1) % n) * 2]!;
        const by = pts[((i + 1) % n) * 2 + 1]!;
        if (ay === by) continue;
        if ((yc >= ay && yc < by) || (yc >= by && yc < ay)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k]! - 0.5); x <= Math.floor(xs[k + 1]! - 0.5 + 1e-6); x++) {
          if (color) this.dot(x, y, color);
          else this.put(x, y);
        }
      }
    }
  }
  /** ASCII-кусок: символ → материал (число) или готовый цвет (строка). */
  blit(rows: readonly string[], pal: Record<string, number | string>, ox: number, oy: number, mirror = false): void {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y]!;
      for (let x = 0; x < row.length; x++) {
        const v = pal[row[x]!];
        if (v === undefined || v === '') continue;
        const px = ox + (mirror ? row.length - 1 - x : x);
        if (typeof v === 'string') this.dot(px, oy + y, v);
        else {
          const m = this.m;
          this.m = v;
          this.put(px, oy + y);
          this.m = m;
        }
      }
    }
  }

  /** Разложить свет и обвести. */
  resolve(): Pix {
    const p = new Pix(FW, FH);
    const { mat, part, far, fix } = this;
    const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= FW || y >= FH ? 0 : mat[y * FW + x]!);
    const pt = (x: number, y: number): number => (x < 0 || y < 0 || x >= FW || y >= FH ? 0 : part[y * FW + x]!);
    for (let y = 0; y < FH; y++)
      for (let x = 0; x < FW; x++) {
        const i = y * FW + x;
        const m = mat[i]!;
        if (!m) continue;
        if (m === FIXED) {
          const c = fix[i]!;
          p.set(x, y, [(c >> 16) & 255, (c >> 8) & 255, c & 255]);
          continue;
        }
        const me = part[i]!;
        // тень от части, лежащей ближе (сверху или спереди): отделяет руку от куртки, ногу от ноги
        const up = at(x, y - 1);
        const fr = at(x + 1, y);
        const over = (pt(x, y - 1) > me && up !== 0 && up !== FIXED) || (pt(x + 1, y) > me && fr !== 0 && fr !== FIXED);
        let tone = 1;
        if (over) tone = 0;
        else if (!at(x, y - 1) || !at(x + 1, y)) tone = 2;
        else if (!at(x, y + 1) || !at(x - 1, y)) tone = 0;
        const ramp = far[i] ? RAMP_FAR[m]! : RAMP_RGB[m]!;
        p.set(x, y, ramp[tone]!);
      }
    p.outline(OUTLINE);
    return p;
  }
}

// ── поза ──
/** Конечность: углы [плечо/бедро, локоть/колено] в градусах (0 — вниз, + — вперёд) или цель кисти/стопы. */
type Lb = readonly [number, number] | { readonly x: number; readonly y: number };

export interface Pose {
  /** Таз относительно точки привязки (y вверх — отрицательный). */
  hx: number;
  hy: number;
  /** Наклон корпуса, градусы (+ вперёд). */
  lean: number;
  legF: Lb;
  legB: Lb;
  armF: Lb;
  armB: Lb;
  /** Вариант головы и её сдвиг. */
  head?: HeadKind;
  hdx?: number;
  hdy?: number;
  /** Угол стопы (+ носок вниз); по умолчанию — по голени, а на земле — плоско. */
  ftF?: number;
  ftB?: number;
  /** Рюкзак отстаёт от тела (вторичное движение). */
  bagX?: number;
  bagY?: number;
  noBag?: boolean;
  /** Прядь из-под кепки: −1 прижата, 1 подлетела. */
  tuft?: number;
  /** Длина корпуса (дыхание). */
  chest?: number;
  handF?: 'fist' | 'open' | 'glow';
  handB?: 'fist' | 'open';
  /** Чароғ спрятан (кадр сам его не показывает). */
  noLamp?: boolean;
  /** Где крючок чароға, если не на поясе (координаты от точки привязки). */
  lampAt?: readonly [number, number];
  /** Чароғ стоит на земле и не качается. */
  lampStill?: boolean;
  extra?: (r: Rig, j: Joints) => void;
  /** Сидит, скрестив ноги (ноги рисуются особо). */
  cross?: boolean;
  /** Наклон головы, градусы (+ лицом вниз-вперёд): лёжа и в воде голова идёт за телом. */
  hrot?: number;
  /** Смаз ближней руки: откуда она пришла (угол руки, градусы) — дуга-шлейф за кистью. */
  smear?: number;
}

type HeadKind = 'n' | 'blink' | 'up' | 'down' | 'back' | 'hurt' | 'shout' | 'calm';

export interface Joints {
  hip: [number, number];
  sh: [number, number];
  neck: [number, number];
  handF: [number, number];
  handB: [number, number];
  footF: [number, number];
  footB: [number, number];
  belt: [number, number];
}

/** Что ещё нужно знать о кадре в игре: узел шарфа, крючок чароға, ближняя кисть. */
export interface HeroMeta {
  nx: number;
  ny: number;
  /** 1 — чароғ висит на поясе, 2 — стоит/лежит (не качается), 0 — не рисовать. */
  lamp: 0 | 1 | 2;
  lx: number;
  ly: number;
  hx: number;
  hy: number;
}

const META = new Map<Frame, HeroMeta>();
export function heroMeta(f: Frame): HeroMeta | undefined {
  return META.get(f);
}

const rad = (d: number): number => (d * Math.PI) / 180;
const THIGH = 4.2;
const SHIN = 4.4;
const UPPER = 3.6;
const FORE = 3.4;
const TORSO = 6.2;

/** Двухзвенная ИК: где сустав, если основание в r, конец тянется к t. bend: −1 колено вперёд, +1 локоть назад. */
function ik(rx: number, ry: number, tx: number, ty: number, l1: number, l2: number, bend: number): [number, number, number, number] {
  let dx = tx - rx;
  let dy = ty - ry;
  let d = Math.hypot(dx, dy) || 0.001;
  const dMax = l1 + l2 - 0.05;
  const dMin = Math.abs(l1 - l2) + 0.3;
  if (d > dMax) {
    dx *= dMax / d;
    dy *= dMax / d;
    d = dMax;
  } else if (d < dMin) {
    dx *= dMin / d;
    dy *= dMin / d;
    d = dMin;
  }
  const th = Math.atan2(dy, dx);
  const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const k = th + bend * a;
  return [rx + Math.cos(k) * l1, ry + Math.sin(k) * l1, rx + dx, ry + dy];
}

function fk(rx: number, ry: number, a: number, b: number, l1: number, l2: number): [number, number, number, number] {
  const kx = rx + Math.sin(rad(a)) * l1;
  const ky = ry + Math.cos(rad(a)) * l1;
  return [kx, ky, kx + Math.sin(rad(a + b)) * l2, ky + Math.cos(rad(a + b)) * l2];
}

function solve(l: Lb, rx: number, ry: number, l1: number, l2: number, bend: number): [number, number, number, number] {
  if ('x' in l) return ik(rx, ry, AX + l.x, AY + l.y, l1, l2, bend);
  return fk(rx, ry, l[0], l[1], l1, l2);
}

// ── голова (вправо), 9×8: k кепка, K кромка, v козырёк, h волосы, s/S/d кожа, e глаз ──
const HEAD_PAL: Record<string, number | string> = {
  k: '#1b6a76',
  j: '#124a56',
  K: '#43e6d6',
  v: '#0f3640',
  h: '#2a1c46',
  H: '#45306c',
  s: '#d8987a',
  S: '#f6c9a4',
  d: '#a35f45',
  e: C.eye!,
  w: '#ffffff',
  m: '#7a3a3a',
  p: '#2a1d3a',
  P: '#ff3d8b',
};
const HEADS: Record<HeadKind, string[]> = {
  n: [
    '...kkkk..', //
    '..kKKKkk.',
    '.jkkkkkkvv',
    '.hhhssss.',
    'hhhdsSes.',
    '.hhsSsss.',
    '..hdsss..',
    '...dd....',
  ],
  blink: ['...kkkk..', '..kKKKkk.', '.jkkkkkkvv', '.hhhssss.', 'hhhdsSds.', '.hhsSsss.', '..hdsss..', '...dd....'],
  calm: ['...kkkk..', '..kKKKkk.', '.jkkkkkkvv', '.hhhssss.', 'hhhdsSds.', '.hhsSsms.', '..hdsss..', '...dd....'],
  up: ['....kkkk.', '...kKKKkkv', '..jkkkkkkv', '.hhhsSSss', 'hhhdsSse.', '.hhsSsss.', '..hdsss..', '...dd....'],
  down: ['..kkkk...', '.kKKKkk..', '.jkkkkkkk.', '.hhkkkkvvv', 'hhhdsSss.', '.hhsSses.', '..hdssm..', '...dd....'],
  back: ['..kkkk...', '.kkKKKk..', 'vvkkkkkkj.', '.sssshhh.', '.seSsdhhh', '.sssSshh.', '..sssdh..', '....dd...'],
  hurt: ['...kkkk..', '..kKKKkk.', '.jkkkkkkvv', '.hhhssss.', 'hhhdsSdd.', '.hhsSsms.', '..hdsss..', '...dd....'],
  shout: ['...kkkk..', '..kKKKkk.', '.jkkkkkkvv', '.hhhssss.', 'hhhdsSes.', '.hhsSsmm.', '..hdssm..', '...dd....'],
};
/**
 * Поднятый капюшон: округлый купол, глубокий проём и тканевый край вокруг лица.
 * На один ряд выше обычной головы и на два ниже — низ ложится на плечи.
 * q/Q — ткань и её складка, R — передний кант, I — тёмная изнанка, r — красная подкладка.
 */
const HOOD_HEADS: Record<HeadKind, string[]> = {
  n: ['...QQqq...', '..QqqQQq..', '.QqqqIRRq.', '.QqqIdssR.', '.oqIdSssR.', '.oqIdSseR.', '.oqIdSssR.', '..oqIssR..', '..oqIrRq..', '...qqrq...'],
  blink: ['...QQqq...', '..QqqQQq..', '.QqqqIRRq.', '.QqqIdssR.', '.oqIdSssR.', '.oqIdSdsR.', '.oqIdSssR.', '..oqIssR..', '..oqIrRq..', '...qqrq...'],
  calm: ['...QQqq...', '..QqqQQq..', '.QqqqIRRq.', '.QqqIdssR.', '.oqIdSssR.', '.oqIdSdsR.', '.oqIdSmsR.', '..oqIssR..', '..oqIrRq..', '...qqrq...'],
  up: ['....QQqq..', '...QqqQQq.', '..QqqIRRRq', '.QqqIdSssR', '.oqIdSseSR', '.oqIdSssR.', '.oqIdSssR.', '..oqIssR..', '..oqIrRq..', '...qqrq...'],
  down: ['..QQqq....', '.QqqQQqq..', '.QqqqIRRq.', '.oqqqIddRq', '.oqIqIdssR', '.oqIIdSseR', '..oqIdssR.', '..oqIssR..', '..oqIrRq..', '...qqrq...'],
  back: ['...qqQQ...', '..qQQqqQ..', '.qRRIqqqQ.', '.RssdIqqQ.', '.RssSdIqo.', '.ResSdIqo.', '.RssSdIqo.', '..RssIqo..', '..qRrIqo..', '...qrqq...'],
  hurt: ['...QQqq...', '..QqqQQq..', '.QqqqIRRq.', '.QqqIdssR.', '.oqIdSssR.', '.oqIdSddR.', '.oqIdSmsR.', '..oqIssR..', '..oqIrRq..', '...qqrq...'],
  shout: ['...QQqq...', '..QqqQQq..', '.QqqqIRRq.', '.QqqIdssR.', '.oqIdSssR.', '.oqIdSseR.', '.oqIdSmmR.', '..oqIsmR..', '..oqIrRq..', '...qqrq...'],
};

/** Гладкая голова в три четверти: тёмное зеркало, светящиеся глаза, без козырька. */
const STAR_HEADS: Record<HeadKind, string[]> = {
  n: ['...vccc..', '..vbCCcc.', '.vbbCnncc', '.vbndnnc.', '.vbeEEec.', '.vbdnGnc.', '..vdccP..', '...vn....'],
  blink: ['...vccc..', '..vbCCcc.', '.vbbCnncc', '.vbndnnc.', '.vbccecc.', '.vbdnGnc.', '..vdccP..', '...vn....'],
  calm: ['...vccc..', '..vbCCcc.', '.vbbCnncc', '.vbndnnc.', '.vbccecc.', '.vbdnGnc.', '..vdccP..', '...vn....'],
  up: ['....vccc.', '...vbCCcc', '..vbbCncc', '.vbneEEec', '.vbdnnnc.', '.vbdnGcc.', '..vdccP..', '...vn....'],
  down: ['..vvccc..', '.vbCCCCc.', '.vbbnnncc', '.vbndnncc', '.vbnnEec.', '..bdnGnc.', '..vdccP..', '...vn....'],
  back: ['..cccv...', '.ccCCbv..', 'ccnnCbbv.', '.cnndbv..', '.ceEEebv.', '.cnGndbv.', '..Pccdv..', '....nv...'],
  hurt: ['...vccc..', '..vbCCcc.', '.vbbCnncc', '.vbndnnc.', '.vbccecc.', '.vbdnGnc.', '..vdccP..', '...vn....'],
  shout: ['...vccc..', '..vbCCcc.', '.vbbCnncc', '.vbndnnc.', '.vbeEEec.', '.vbdnGnc.', '..vdcbP..', '...vn....'],
};

/** Шея в координатах головы: сюда ставится голова над плечами. */
const NECK_X = 4;
const NECK_Y = 7;

/** Термосумка 6×8 (справа — спина героя): b корпус, l шов крышки, s светоотражающая полоса, L огонёк-логотип. */
const BAG_ROWS = ['bbbbbb', 'llllll', 'bbbbbb', 'ssssss', 'bbbbbb', 'bbLbbb', 'bbbbbb'];
const BAG_LYING = ['bbbbbbb', 'blbsbbb', 'blbsbLb', 'blbsbbb', 'bbbbbbb', 'bbbbbbb'];
const BAG_PAL: Record<string, number | string> = { b: BAG, l: '#b4521a', s: '#8ff8ff', L: '#fff3c4' };
/** Сдвиг ноши у обликов, где она другого размера (барашек выше короба). */
const BAG_OFF = { x: 0, y: 0, lx: 0, ly: 0 };

function drawPose(pose: Pose): { pix: Pix; meta: HeroMeta } {
  const r = new Rig();
  const hipX = AX + pose.hx;
  const hipY = AY + pose.hy;
  const L = rad(pose.lean);
  const tl = TORSO + (pose.chest ?? 0);
  const shX = hipX + Math.sin(L) * tl;
  const shY = hipY - Math.cos(L) * tl;
  // оси корпуса: вдоль (вверх) и поперёк (вперёд)
  const ux = Math.sin(L);
  const uy = -Math.cos(L);
  const fx = Math.cos(L);
  const fy = Math.sin(L);
  const at = (u: number, f: number, ox = hipX, oy = hipY): [number, number] => [ox + ux * u + fx * f, oy + uy * u + fy * f];

  const onGround = (l: Lb): boolean => 'x' in l && l.y >= -3.5;
  const legHipF = at(0, 0.8);
  const legHipB = at(0, -0.8);
  const [kfx, kfy, afx, afy] = solve(pose.legF, legHipF[0], legHipF[1], THIGH, SHIN, -1);
  const [kbx, kby, abx, aby] = solve(pose.legB, legHipB[0], legHipB[1], THIGH, SHIN, -1);
  const shF = at(tl - 1.2, 0.6);
  const shB = at(tl - 1.2, -1.2);
  const [efx, efy, hfx, hfy] = solve(pose.armF, shF[0], shF[1], UPPER, FORE, 1);
  const [ebx, eby, hbx, hby] = solve(pose.armB, shB[0], shB[1], UPPER, FORE, 1);

  const footAngle = (l: Lb, kx: number, ky: number, ax: number, ay: number, given: number | undefined): number => {
    if (given !== undefined) return given;
    if (onGround(l)) return 0;
    // голень назад — носок вниз, голень вперёд — носок вверх
    const shin = Math.atan2(ax - kx, ay - ky) * (180 / Math.PI);
    return Math.max(-35, Math.min(70, -shin * 0.7 + 10));
  };

  const leg = (hx: number, hy: number, kx: number, ky: number, ax: number, ay: number, ft: number, far: boolean): void => {
    r.begin(PANTS, far);
    r.stroke(hx, hy, kx, ky, 3);
    r.stroke(kx, ky, ax, ay - 0.5, 2);
    if (cosmicBody) {
      // Отражение идёт вдоль мышцы, а не полосой одежды.
      r.stroke(hx + 0.5, hy, kx + 0.5, ky - 0.5, 1, far ? '#4f3a76' : '#3d8fa8');
      r.stroke(kx + 0.5, ky, ax, ay - 0.5, 1, far ? '#3c456d' : '#70c7d8');
      if (!far) r.dot(kx, ky - 0.5, '#bbeff4');
    }
    // кроссовок: корпус и розовая подошва, носок вперёд
    r.begin(SHOE, far);
    const c = Math.cos(rad(ft));
    const s = Math.sin(rad(ft));
    const q = (lx: number, ly: number): [number, number] => [ax + lx * c - ly * s, ay + lx * s + ly * c];
    const p0 = q(-1.5, -0.5);
    const p1 = q(2.8, -0.5);
    const p2 = q(2.8, 1.4);
    const p3 = q(-1.5, 1.4);
    const top = q(-0.5, -1.4);
    const top2 = q(1.2, -1.4);
    r.poly([top[0], top[1], top2[0], top2[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1], p0[0], p0[1]]);
    const s0 = q(-1.2, 2.0);
    const s1 = q(2.6, 2.0);
    if (!cosmicBody) r.stroke(s0[0], s0[1], s1[0], s1[1], 1, far ? C.soleFar : C.sole);
    else r.dot(top2[0], top2[1], far ? '#55437c' : '#96dce7');
  };

  const arm = (sx: number, sy: number, ex: number, ey: number, hx: number, hy: number, far: boolean, hand: string): void => {
    r.begin(far ? JACKET : SLEEVE, far);
    r.stroke(sx, sy, ex, ey, cosmicBody ? 3 : 2);
    r.stroke(ex, ey, hx, hy, 2);
    // манжета-светоотражайка — один яркий пиксель у кисти
    const cx = hx + (ex - hx) * 0.35;
    const cy = hy + (ey - hy) * 0.35;
    r.begin(SKIN, far);
    if (hand === 'glow') {
      r.stroke(hx, hy, hx + 0.5, hy + 0.5, 2, C.glow);
      r.dot(hx, hy, C.glowCore);
    } else r.stroke(hx, hy, hx + (hand === 'open' ? 1 : 0.4), hy + 0.4, 2);
    if (cosmicBody) {
      r.stroke(sx + 0.4, sy - 0.5, ex + 0.3, ey - 0.5, 1, far ? '#70508e' : '#7ecedc');
      r.dot(cx, cy, far ? '#4e587c' : '#e6bd7e');
      if (!far) r.dot(hx, hy, '#bcf6f7');
    } else if (!far) r.dot(cx, cy, C.cuff);
  };

  // скрещённые ноги: колени в стороны-вперёд, стопы подобраны под себя
  const crossLeg = (far: boolean): void => {
    const d = far ? -0.5 : 0.5;
    r.begin(PANTS, far);
    r.stroke(hipX + d, hipY, hipX + 6 + d, AY - 2.5 + (far ? -0.5 : 0), 3);
    r.stroke(hipX + 6 + d, AY - 2 + (far ? -0.5 : 0), hipX + (far ? 3 : 0), AY - 1.5, 2);
    r.begin(SHOE, far);
    const fx0 = hipX + (far ? 4 : -1);
    r.stroke(fx0, AY - 2, fx0 + 2, AY - 2, 2);
    if (!cosmicBody) r.stroke(fx0 - 1, AY - 1, fx0 + 2, AY - 1, 1, far ? C.soleFar : C.sole);
  };
  // 1. дальняя нога и рука
  if (pose.cross) crossLeg(true);
  else leg(legHipB[0], legHipB[1], kbx, kby, abx, aby, footAngle(pose.legB, kbx, kby, abx, aby, pose.ftB), true);
  arm(shB[0], shB[1], ebx, eby, hbx, hby, true, pose.handB ?? 'fist');

  // 2. термосумка за спиной: короб стоит ровно (повёрнутый пиксель-арт рябит), лёжа — при сильном наклоне
  if (!pose.noBag && !cosmicBody) {
    const bx = pose.bagX ?? 0;
    const by = pose.bagY ?? 0;
    const lying = pose.lean >= 45;
    const top = at(tl - 1.4, -2.0);
    r.begin(BAG);
    if (lying) r.blit(BAG_LYING, BAG_PAL, Math.round(top[0] - 6 + bx) + BAG_OFF.lx, Math.round(top[1] - 5 + by) + BAG_OFF.ly);
    else r.blit(BAG_ROWS, BAG_PAL, Math.round(top[0] - 5 + bx) + BAG_OFF.x, Math.round(top[1] + by) + BAG_OFF.y);
  }

  // смаз удара лежит за корпусом и головой: виден только хвост вокруг них
  if (pose.smear !== undefined && !('x' in pose.armF)) drawSmear(r, shF[0], shF[1], pose.smear, pose.armF[0]);

  // 3. Космическое тело с узкой талией; остальные облики сохраняют куртку.
  if (cosmicBody) {
    r.begin(JACKET);
    const t0 = at(tl, -2.9);
    const t1 = at(tl, 3.0);
    const t2 = at(tl * 0.55, 2.5);
    const t3 = at(0.5, 1.7);
    const t4 = at(-0.5, -2.0);
    const t5 = at(tl * 0.55, -2.4);
    r.poly([t0[0], t0[1], t1[0], t1[1], t2[0], t2[1], t3[0], t3[1], t4[0], t4[1], t5[0], t5[1]]);
    const collar = at(tl - 0.5, 0.8);
    const chest = at(tl - 2, 1.4);
    const waist = at(1.4, 0.7);
    const back = at(tl - 1, -2.3);
    r.stroke(back[0], back[1], t5[0], t5[1], 1, '#75549c');
    r.stroke(collar[0], collar[1], chest[0], chest[1], 1, '#a1eef5');
    r.stroke(chest[0], chest[1], waist[0], waist[1], 1, '#4598ba');
    const gold = at(tl - 2.8, -0.9);
    r.dot(gold[0], gold[1], '#d9a873');
    const star = at(tl * 0.42, -0.8);
    r.dot(star[0], star[1], '#cfe8fa');
  } else {
    // 3. корпус: куртка, ремень
    r.begin(JACKET);
    // куртка-пуховик: в плечах шире, к поясу уже
    const t0 = at(tl, -3.1);
    const t1 = at(tl, 2.9);
    const t2 = at(0.5, 2.5);
    const t3 = at(0.5, -2.7);
    r.poly([t0[0], t0[1], t1[0], t1[1], t2[0], t2[1], t3[0], t3[1]]);
    // подол куртки чуть шире
    const hm0 = at(-0.2, -2.8);
    const hm1 = at(-0.2, 2.6);
    r.stroke(hm0[0], hm0[1], hm1[0], hm1[1], 1);
    // ремень
    r.begin(STRAP);
    const bl0 = at(0.6, -2.4);
    const bl1 = at(0.6, 2.2);
    r.stroke(bl0[0], bl0[1], bl1[0], bl1[1], 1);
    // лямка рюкзака через плечо
    if (!pose.noBag && !cosmicBody) {
      const st0 = at(tl - 0.2, -1.6);
      const st1 = at(tl - 3.6, 1.2);
      r.stroke(st0[0], st0[1], st1[0], st1[1], 1, C.strapLine);
    }
    // светоотражающая полоса поперёк груди — видна в любой темноте
    const sp0 = at(tl - 2.6, -2.2);
    const sp1 = at(tl - 2.6, 2.2);
    r.stroke(sp0[0], sp0[1], sp1[0], sp1[1], 1, C.stripe);

  }

  // Нижняя складка капюшона соединяет затылок с плечами и перекрывает лямку.
  if (hoodedHead) {
    const a = at(tl + 0.7, -2.5);
    const b = at(tl - 2.1, -2.8);
    const c = at(tl - 1.4, 1.5);
    const d = at(tl + 0.8, 0.2);
    r.begin(JACKET);
    r.poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]], '#191d28');
    r.stroke(a[0], a[1], b[0], b[1], 1, '#343c4a');
    r.stroke(b[0], b[1], c[0], c[1], 1, '#0a0d15');
  }

  // 4. голова
  const head = pose.head ?? 'n';
  const neck = at(tl + 0.4, 0.4);
  const hx0 = Math.round(neck[0] + (pose.hdx ?? 0)) - NECK_X;
  const hy0 = Math.round(neck[1] + (pose.hdy ?? 0)) - NECK_Y - (hoodedHead ? 1 : 0);
  r.begin(HAIR);
  const rows = cosmicBody ? STAR_HEADS[head] : hoodedHead ? HOOD_HEADS[head] : HEADS[head];
  if (pose.hrot) blitHeadTurned(r, rows, hx0, hy0, pose.hrot);
  else r.blit(rows, HEAD_PAL, hx0, hy0);
  // прядь из-под кепки — отстаёт от движения
  const tf = pose.tuft ?? 0;
  if (!cosmicBody && !hoodedHead && head !== 'back' && !pose.hrot) {
    r.dot(hx0 - 1, hy0 + 3 + (tf > 0.5 ? -1 : tf < -0.5 ? 1 : 0), HEAD_PAL.h as string);
    if (tf > 0.5) r.dot(hx0 - 2, hy0 + 2, HEAD_PAL.H as string);
  }
  const kn = at(tl + 0.2, 0);
  if (!cosmicBody) {
    // Узел шарфа у шеи обычных обликов.
    r.begin(FIXED);
    r.stroke(kn[0] - 2, kn[1], kn[0] + 2, kn[1], 1, C.scarf);
    r.dot(kn[0] - 2, kn[1] + 1, C.scarfD!);
    r.dot(kn[0] - 1, kn[1] + 1, C.scarfD!);
    r.dot(kn[0], kn[1] - 1, C.scarfL!);
  }

  // 5. ближняя нога, ближняя рука
  if (pose.cross) crossLeg(false);
  else leg(legHipF[0], legHipF[1], kfx, kfy, afx, afy, footAngle(pose.legF, kfx, kfy, afx, afy, pose.ftF), false);
  const j: Joints = {
    hip: [hipX, hipY],
    sh: [shX, shY],
    neck: [kn[0], kn[1]],
    handF: [hfx, hfy],
    handB: [hbx, hby],
    footF: [afx, afy],
    footB: [abx, aby],
    belt: at(0.4, 2.6),
  };
  pose.extra?.(r, j);
  arm(shF[0], shF[1], efx, efy, hfx, hfy, false, pose.handF ?? 'fist');

  const pix = r.resolve();
  const lampMode: 0 | 1 | 2 = pose.noLamp ? 0 : pose.lampStill ? 2 : 1;
  const lp = pose.lampAt ? [AX + pose.lampAt[0], AY + pose.lampAt[1]] : j.belt;
  return {
    pix,
    meta: { nx: kn[0] - 1.5, ny: kn[1], lamp: lampMode, lx: lp[0]!, ly: lp[1]!, hx: hfx, hy: hfy },
  };
}

/** Голова, повёрнутая вокруг шеи (RotSprite): цвета у неё готовые, свет не нужен. */
function blitHeadTurned(r: Rig, rows: readonly string[], hx0: number, hy0: number, deg: number): void {
  const P = 6;
  const src = new Pix(10 + P * 2, Math.max(8, rows.length) + P * 2);
  for (let y = 0; y < rows.length; y++)
    for (let x = 0; x < rows[y]!.length; x++) {
      const v = HEAD_PAL[rows[y]![x]!];
      if (typeof v === 'string' && v) src.set(x + P, y + P, v);
    }
  const rot = rotSprite(src, deg, P + NECK_X + 0.5, P + NECK_Y + (hoodedHead ? 1 : 0) + 0.5);
  for (let y = 0; y < rot.h; y++)
    for (let x = 0; x < rot.w; x++) {
      if (!rot.get(x, y)) continue;
      const [cr, cg, cb] = rot.rgbAt(x, y);
      r.dot(hx0 - P + x, hy0 - P + y, '#' + ((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1));
    }
}

/** Смаз удара: светлая дуга от прежнего положения руки к нынешнему, к кисти толще. */
function drawSmear(r: Rig, sx: number, sy: number, from: number, to: number): void {
  r.begin(FIXED);
  const R = UPPER + FORE + 1.4;
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / 4));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = rad(from + (to - from) * u);
    const th = 0.6 + 2.6 * u * u;
    for (let d = R - th; d <= R + 0.01; d += 0.5) {
      const edge = d > R - 0.6;
      r.dot(sx + Math.sin(a) * d, sy + Math.cos(a) * d, edge ? '#7fd8ff' : u > 0.55 ? '#ffffff' : '#d4f6ff');
    }
  }
}

/** Обрезать кадр по непрозрачным пикселям; вернуть смещение. */
function trim(p: Pix): { pix: Pix; x0: number; y0: number } {
  let x0 = p.w;
  let y0 = p.h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++)
      if (p.get(x, y)) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return { pix: new Pix(1, 1), x0: 0, y0: 0 };
  const out = new Pix(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (p.get(x, y)) out.set(x - x0, y - y0, p.rgbAt(x, y), p.get(x, y));
  return { pix: out, x0, y0 };
}

// ── поворот пиксель-арта без мыла (Scale2x ×3, поворот, обратно) ──
function rotSprite(src: Pix, deg: number, cx: number, cy: number): Pix {
  const w = src.w;
  const h = src.h;
  let buf = new Uint32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = src.data[i * 4 + 3]!;
    buf[i] = a ? ((src.data[i * 4]! << 16) | (src.data[i * 4 + 1]! << 8) | src.data[i * 4 + 2]! | 0x1000000) >>> 0 : 0;
  }
  let bw = w;
  let bh = h;
  for (let pass = 0; pass < 3; pass++) {
    const nw = bw * 2;
    const nb = new Uint32Array(nw * bh * 2);
    const g = (x: number, y: number): number => buf[Math.max(0, Math.min(bh - 1, y)) * bw + Math.max(0, Math.min(bw - 1, x))]!;
    for (let y = 0; y < bh; y++)
      for (let x = 0; x < bw; x++) {
        const E = g(x, y);
        const B = g(x, y - 1);
        const D = g(x - 1, y);
        const F = g(x + 1, y);
        const H = g(x, y + 1);
        nb[y * 2 * nw + x * 2] = D === B && B !== F && D !== H ? D : E;
        nb[y * 2 * nw + x * 2 + 1] = B === F && B !== D && F !== H ? F : E;
        nb[(y * 2 + 1) * nw + x * 2] = D === H && D !== B && H !== F ? D : E;
        nb[(y * 2 + 1) * nw + x * 2 + 1] = H === F && D !== H && B !== F ? F : E;
      }
    buf = nb;
    bw = nw;
    bh *= 2;
  }
  const out = new Pix(w, h);
  const c = Math.cos(rad(-deg));
  const s = Math.sin(rad(-deg));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const sx = (cx + dx * c - dy * s) * 8;
      const sy = (cy + dx * s + dy * c) * 8;
      const ix = Math.floor(sx);
      const iy = Math.floor(sy);
      if (ix < 0 || iy < 0 || ix >= bw || iy >= bh) continue;
      const v = buf[iy * bw + ix]!;
      if (v) out.set(x, y, [(v >> 16) & 255, (v >> 8) & 255, v & 255]);
    }
  return out;
}

// ── сборка ──
const base = (o: Partial<Pose>): Pose => ({
  hx: 0,
  hy: -11,
  lean: 3,
  legF: { x: 2.5, y: -3 },
  legB: { x: -2.5, y: -3 },
  armF: [8, 22],
  armB: [-4, 18],
  ...o,
});

/** Плавный «горб» вокруг фазы c шириной w (0..1). */
function bump(ph: number, c: number, w: number): number {
  let d = Math.abs(ph - c);
  d = Math.min(d, Math.PI * 2 - d);
  return d >= w ? 0 : 0.5 + 0.5 * Math.cos((d / w) * Math.PI);
}

/** Набор кадров для крупных планов и проверок. */
export const HERO_ANIMS: string[] = [];

/** Силуэты для послеобразов: голубой и розовый, прямой и зеркальный. */
export interface Tint {
  canvas: HTMLCanvasElement;
  /** Для кадра — x в листе (голубой; розовый — правее на ширину кадра, зеркала — ниже). */
  pos: Map<Frame, { x: number; y: number }>;
}
let tint: Tint | null = null;
export function heroTint(): Tint | null {
  return tint;
}

// ── облики ──
export type SkinId = 'courier' | 'gold' | 'lamb' | 'hoodie' | 'postman' | 'star';

interface SkinLook {
  ramp?: Record<number, [string, string, string]>;
  c?: Record<string, string>;
  /** Цвета головы; пустая строка — пиксель не рисуется (например, козырёк). */
  head?: Record<string, string>;
  /** Отдельный силуэт: гладкая голова и тело без одежды, сумки и шарфа. */
  cosmic?: boolean;
  /** Объёмный капюшон с отдельными выражениями/поворотами головы. */
  hood?: boolean;
  bag?: { rows: string[]; lying: string[]; pal: Record<string, number | string>; off?: [number, number, number, number] };
  /** Цвета послеобразов рывка. */
  tint: [string, string];
}

const GOLD: [string, string, string] = ['#9a6410', '#e2a82a', '#ffe98a'];
const LOOKS: Record<Exclude<SkinId, 'courier'>, SkinLook> = {
  // золотой: весь из золота, шарф белый
  gold: {
    ramp: {
      [SKIN]: ['#b07a22', '#eec060', '#fff2b8'],
      [HAIR]: ['#7a4c0c', '#b8801c', '#e8b84a'],
      [JACKET]: GOLD,
      [SLEEVE]: ['#b07818', '#f0bc3c', '#fff4a8'],
      [PANTS]: ['#7a4e10', '#c08a20', '#f0c858'],
      [SHOE]: ['#c8982c', '#ffe27a', '#ffffff'],
      [BAG]: ['#a86c10', '#f4b62e', '#fff6b0'],
      [STRAP]: ['#5a3808', '#8a5a12', '#c08a20'],
    },
    c: { cuff: '#ffffff', sole: '#fff6b0', soleFar: '#c8982c', strapLine: '#7a4c0c', scarf: '#fff8dc', scarfD: '#e2a82a', scarfL: '#ffffff', stripe: '#ffffff', eye: '#5a3408' },
    head: { k: '#e2a82a', j: '#9a6410', K: '#fff6b0', v: '#b07818', h: '#b8801c', H: '#e8b84a', s: '#eec060', S: '#fff2b8', d: '#b07a22', e: '#5a3408', m: '#9a6410' },
    bag: { rows: ['bbbbbb', 'llllll', 'bbbbbb', 'ssssss', 'bbbbbb', 'bbLbbb', 'bbbbbb'], lying: ['bbbbbbb', 'blbsbbb', 'blbsbLb', 'blbsbbb', 'bbbbbbb', 'bbbbbbb'], pal: { b: BAG, l: '#9a6410', s: '#ffffff', L: '#ffffff' } },
    tint: ['#ffe98a', '#ffb03d'],
  },
  // чабан: полосатый чапан, тюбетейка, сапоги; за спиной вместо короба — барашек
  lamb: {
    ramp: {
      [JACKET]: ['#1c4a54', '#2f7480', '#4a9aa2'],
      [SLEEVE]: ['#235a66', '#3a8a96', '#62b4bc'],
      [PANTS]: ['#241c2c', '#3a3044', '#4e4258'],
      [SHOE]: ['#3a2418', '#6a4228', '#94663e'],
      [BAG]: ['#b8a890', '#efe6d4', '#ffffff'],
      [STRAP]: ['#8a1c24', '#d0383e', '#f06a62'],
    },
    c: { cuff: '#e8c85a', sole: '#3a2418', soleFar: '#241810', strapLine: '#8a6a3a', scarf: '#d0383e', scarfD: '#8a1c24', scarfL: '#e8c85a', stripe: '#e8c85a' },
    head: { k: '#141018', j: '#0a0810', K: '#f4ecd8', v: '' },
    bag: {
      rows: ['.pH.....', 'HEHHbb..', '.HHbbbbb', '..bbBbbb', '.bbbbbbb', '.bBbbbBb', '..bbbbb.', '..f..f..'],
      lying: ['.pH.....', 'HEHHbbb.', '.HHbbbbb', '.bbBbbBb', '.bbbbbbb', '..f..f..'],
      pal: { b: BAG, B: '#cfc2a8', H: '#3a2c30', p: '#e8a0a0', E: '#ffffff', f: '#3a2c30' },
      off: [-2, -2, -1, -1],
    },
    tint: ['#f4ecd8', '#e8c85a'],
  },
  // чёрное худи: капюшон поднят, всё чёрное, красный шарф и подошвы
  hoodie: {
    hood: true,
    ramp: {
      [HAIR]: ['#050507', '#0d0d11', '#1c1d25'],
      [JACKET]: ['#07070b', '#14141b', '#2a2c36'],
      [SLEEVE]: ['#0a0a0f', '#191a22', '#32343f'],
      [PANTS]: ['#060609', '#101016', '#22232c'],
      [SHOE]: ['#0a0a0f', '#1c1d25', '#3a3c48'],
      [BAG]: ['#08080c', '#15161d', '#2c2e38'],
      [STRAP]: ['#040406', '#0c0c10', '#1c1d25'],
    },
    c: { cuff: '#ff2d4a', sole: '#ff2d4a', soleFar: '#8a1428', strapLine: '#2a2c36', scarf: '#ff2d4a', scarfD: '#a0182e', scarfL: '#ff8a9a', stripe: '#2a2c36' },
    head: { q: '#171b25', Q: '#303641', R: '#4b5360', o: '#0b0d15', I: '#090a10', r: '#8b263c' },
    bag: { rows: ['bbbbbb', 'llllll', 'bbbbbb', 'bbbbbb', 'bbbbbb', 'bbLbbb', 'bbbbbb'], lying: ['bbbbbbb', 'blbbbbb', 'blbbbLb', 'blbbbbb', 'bbbbbbb', 'bbbbbbb'], pal: { b: BAG, l: '#2a2c36', L: '#ff2d4a' } },
    tint: ['#ff2d4a', '#3a3c48'],
  },
  // звёздный: обсидиановое тело, холодный хром и редкие тёплые отражения.
  star: {
    cosmic: true,
    ramp: {
      [SKIN]: ['#080d25', '#142d46', '#4ab6c8'],
      [HAIR]: ['#080a20', '#19344b', '#6ee7f4'],
      [JACKET]: ['#080b20', '#122637', '#347c95'],
      [SLEEVE]: ['#0c112b', '#17364a', '#5ebed0'],
      [PANTS]: ['#070b1c', '#13273f', '#376b8e'],
      [SHOE]: ['#080c22', '#19364d', '#53b4c4'],
      [BAG]: ['#080b20', '#122637', '#347c95'],
      [STRAP]: ['#080b20', '#123549', '#9bf6ff'],
    },
    c: { cuff: '#b4f8ff', sole: '#60c9dc', soleFar: '#514782', strapLine: '#7e5ba8', scarf: '#63d7ec', scarfD: '#654591', scarfL: '#e0fcff', stripe: '#77d6e7', glow: '#87eaf7', glowCore: '#f0ffff' },
    head: { b: '#080c23', n: '#163349', d: '#11152d', v: '#7653a5', c: '#318aab', C: '#79e7f2', E: '#efffff', e: '#8beaff', G: '#e3aa69', P: '#c47ca9' },
    // Пустая ноша важна и для кадров чайханы, где короб рисуется отдельно.
    bag: { rows: [], lying: [], pal: {} },
    tint: ['#66e2fa', '#ad73e8'],
  },
  // почтальон: синяя форма с золотым кантом, фуражка с кокардой, кожаная сумка с письмом
  postman: {
    ramp: {
      [JACKET]: ['#16264e', '#24407e', '#3c62b0'],
      [SLEEVE]: ['#1a2e5c', '#2c4c92', '#4a74c8'],
      [PANTS]: ['#141c34', '#222e50', '#34446e'],
      [SHOE]: ['#0c0c14', '#22222e', '#44445a'],
      [BAG]: ['#5a3418', '#96602c', '#c88a4a'],
      [STRAP]: ['#3a2010', '#5a3418', '#7a4a24'],
    },
    c: { cuff: '#ffd46b', sole: '#0c0c14', soleFar: '#08080e', strapLine: '#5a3418', scarf: '#ffd46b', scarfD: '#b8862a', scarfL: '#fff3c4', stripe: '#ffd46b' },
    head: { k: '#24407e', j: '#16264e', K: '#ffd46b', v: '#0c0c14' },
    bag: {
      rows: ['bbbbbb', 'llllll', 'bwwwwb', 'bwRwwb', 'bwwwwb', 'bbbbbb', 'bbbbbb'],
      lying: ['bbbbbbb', 'blwwwbb', 'blwRwbb', 'blwwwbb', 'bbbbbbb', 'bbbbbbb'],
      pal: { b: BAG, l: '#3a2010', w: '#fff8e8', R: '#d0383e' },
    },
    tint: ['#ffd46b', '#4a74c8'],
  },
};

/** На время сборки кадров подменить краски обликом, потом вернуть как было. */
function withLook<T>(look: SkinLook | null, fn: () => T): T {
  if (!look) return fn();
  const keep = { cosmic: cosmicBody, hood: hoodedHead, ramp: { ...RAMP }, c: { ...C }, head: { ...HEAD_PAL }, bag: { ...BAG_PAL }, rows: [...BAG_ROWS], lying: [...BAG_LYING] };
  // лишние ключи не удаляются, а гасятся пустой строкой — такой пиксель не рисуется
  const setObj = (o: Record<string, unknown>, v: Record<string, unknown>): void => {
    for (const k of Object.keys(o)) if (!(k in v)) o[k] = '';
    Object.assign(o, v);
  };
  cosmicBody = look.cosmic ?? false;
  hoodedHead = look.hood ?? false;
  Object.assign(RAMP, look.ramp ?? {});
  Object.assign(C, look.c ?? {});
  Object.assign(HEAD_PAL, look.head ?? {});
  if (look.bag) {
    const o = look.bag.off ?? [0, 0, 0, 0];
    Object.assign(BAG_OFF, { x: o[0], y: o[1], lx: o[2], ly: o[3] });
    setObj(BAG_PAL, look.bag.pal);
    BAG_ROWS.splice(0, BAG_ROWS.length, ...look.bag.rows);
    BAG_LYING.splice(0, BAG_LYING.length, ...look.bag.lying);
  }
  bakeRamps();
  try {
    return fn();
  } finally {
    cosmicBody = keep.cosmic;
    hoodedHead = keep.hood;
    setObj(RAMP as unknown as Record<string, unknown>, keep.ramp);
    setObj(C, keep.c);
    setObj(HEAD_PAL, keep.head);
    setObj(BAG_PAL, keep.bag);
    BAG_ROWS.splice(0, BAG_ROWS.length, ...keep.rows);
    BAG_LYING.splice(0, BAG_LYING.length, ...keep.lying);
    Object.assign(BAG_OFF, { x: 0, y: 0, lx: 0, ly: 0 });
    bakeRamps();
  }
}

type FrameData = Omit<Frame, 'src'> & { src: CanvasImageSource | undefined };
interface SkinSheet {
  frames: Map<string, FrameData>;
  metas: Map<string, HeroMeta>;
  tint: Tint;
  tintH: number;
  scarf: { color: string; shade: string; accent: string };
}
const SHEETS = new Map<SkinId, SkinSheet>();
let skinNow: SkinId = 'courier';
let skinWant: SkinId = 'courier';
export function heroSkin(): SkinId {
  return skinWant;
}

/** Метаданные courier для сборщика: послеобразы и привязки не потеряются при загрузке PNG. */
export function bakedHero(): { data: BakedHero; canvas: HTMLCanvasElement } {
  const sheet = SHEETS.get('courier');
  if (!sheet) throw new Error('Спрайты героя ещё не созданы');
  const at = getAtlas();
  const positions: BakedHero['positions'] = [];
  for (const name of sheet.frames.keys()) {
    const p = sheet.tint.pos.get(at.get(name));
    if (!p) throw new Error('Нет послеобраза ' + name);
    positions.push([name, { ...p }]);
  }
  return {
    canvas: sheet.tint.canvas,
    data: { frames: [...sheet.metas].map(([name, m]) => [name, { ...m }]), animations: [...HERO_ANIMS], tintHeight: sheet.tintH, positions, scarf: { ...sheet.scarf } },
  };
}

/** Создаёт данные без изменения живого героя. Возвращённая функция выполняет только установку. */
export function prepareBakedHero(at: Atlas, data: BakedHero, canvas: HTMLCanvasElement): () => void {
  const metas = new Map(data.frames);
  const frames = new Map<string, FrameData>();
  const pos = new Map<Frame, { x: number; y: number }>();
  for (const [name] of data.frames) frames.set(name, { ...at.get(name), src: undefined });
  for (const [name, p] of data.positions) pos.set(at.get(name), { ...p });
  const sh: SkinSheet = { frames, metas, tint: { canvas, pos }, tintH: data.tintHeight, scarf: { ...data.scarf } };
  return () => {
    META.clear();
    SHEETS.clear();
    for (const [name, meta] of metas) META.set(at.get(name), meta);
    SHEETS.set('courier', sh);
    HERO_ANIMS.splice(0, HERO_ANIMS.length, ...data.animations);
    tint = sh.tint;
    tintH = sh.tintH;
    Object.assign(SCARF, sh.scarf);
    skinNow = skinWant = 'courier';
  };
}

const relMeta = (meta: HeroMeta): HeroMeta => ({ ...meta, nx: meta.nx - AX, ny: meta.ny - AY, lx: meta.lx - AX, ly: meta.ly - AY, hx: meta.hx - AX, hy: meta.hy - AY });

/** Собрать лист облика: все кадры героя в его красках (прямые, зеркальные и белые копии). */
function buildSkin(id: Exclude<SkinId, 'courier'>): SkinSheet {
  const look = LOOKS[id];
  const at = getAtlas();
  return withLook(look, () => {
    const list: { name: string; pix: Pix; ax: number; ay: number; meta: HeroMeta }[] = [];
    definePoses(
      (name, pose) => {
        const { pix, meta } = drawPose(pose);
        const t = trim(pix);
        list.push({ name, pix: t.pix, ax: AX - t.x0, ay: AY - t.y0, meta: relMeta(meta) });
      },
      () => {},
      (name, pix, ax, ay, meta) => list.push({ name, pix, ax, ay, meta }),
    );
    // полки: кадр, зеркало, белая пара — в ряд
    const W = 2048;
    let x = 0;
    let y = 0;
    let rowH = 0;
    const spots: [number, number][] = [];
    for (const e of list) {
      const w = e.pix.w * 4 + 4;
      if (x + w > W) {
        x = 0;
        y += rowH + 1;
        rowH = 0;
      }
      spots.push([x, y]);
      x += w;
      rowH = Math.max(rowH, e.pix.h);
    }
    const cv = makeCanvas(W, y + rowH + 1);
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    const frames = new Map<string, FrameData>();
    const metas = new Map<string, HeroMeta>();
    const forTint: { pix: Pix; frame?: Frame }[] = [];
    list.forEach((e, i) => {
      const [sx, sy] = spots[i]!;
      const w = e.pix.w;
      const src = e.pix.toCanvas();
      const mirror = (dx: number): void => {
        g.save();
        g.translate(dx + w, sy);
        g.scale(-1, 1);
        g.drawImage(src, 0, 0);
        g.restore();
      };
      g.drawImage(src, sx, sy);
      mirror(sx + w + 1);
      // белая пара: прямой и зеркальный силуэты
      const tmp = makeCanvas(w * 2 + 1, e.pix.h);
      const t = tmp.getContext('2d')!;
      t.drawImage(src, 0, 0);
      t.save();
      t.translate(w * 2 + 1, 0);
      t.scale(-1, 1);
      t.drawImage(src, 0, 0);
      t.restore();
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = '#fff';
      t.fillRect(0, 0, tmp.width, tmp.height);
      g.drawImage(tmp, sx + (w + 1) * 2, sy);
      frames.set(e.name, { x: sx, y: sy, w, h: e.pix.h, ax: e.ax, ay: e.ay, fx: sx + w + 1, fy: sy, wx: sx + (w + 1) * 2, wy: sy, src: cv });
      metas.set(e.name, e.meta);
      forTint.push({ pix: e.pix, frame: at.frames.get(e.name) });
    });
    const tn = buildTint(forTint, look.tint);
    return { frames, metas, tint: tn.tint, tintH: tn.h, scarf: { color: C.scarf!, shade: C.scarfD!, accent: C.scarfL! } };
  });
}

/**
 * Надеть облик: кадры героя в атласе переводятся на лист облика (сами объекты кадров те же —
 * анимации, послеобразы и привязки ничего не замечают). Лист печётся при первом надевании.
 */
export function setHeroSkin(id: SkinId): void {
  skinWant = id;
  if (id === skinNow || !SHEETS.has('courier')) return;
  let sh = SHEETS.get(id);
  if (!sh) {
    sh = buildSkin(id as Exclude<SkinId, 'courier'>);
    SHEETS.set(id, sh);
  }
  const at = getAtlas();
  for (const [name, d] of sh.frames) {
    const f = at.frames.get(name);
    if (!f) continue;
    Object.assign(f, d);
    META.set(f, sh.metas.get(name)!);
  }
  tint = sh.tint;
  tintH = sh.tintH;
  Object.assign(SCARF, sh.scarf);
  skinNow = id;
}

type AddFn = (name: string, pose: Pose) => void;
type AnimFn = (name: string, frames: string[], durs: number | number[], loop?: boolean) => void;
/** Готовый кадр (уже обрезан, привязки от точки опоры). */
type RawFn = (name: string, pix: Pix, ax: number, ay: number, meta: HeroMeta) => void;

/** Построить все кадры героя в атласе. */
export function buildHeroSprites(): void {
  const at = getAtlas();
  const pixes: { name: string; pix: Pix; frame?: Frame }[] = [];
  const frames = new Map<string, FrameData>();
  const metas = new Map<string, HeroMeta>();
  const raw: RawFn = (name, pix, ax, ay, meta) => {
    const f = at.add(name, pix, ax, ay, { white: true });
    META.set(f, meta);
    frames.set(name, { ...f, src: undefined });
    metas.set(name, meta);
    pixes.push({ name, pix, frame: f });
  };
  definePoses(
    (name, pose) => {
      const { pix, meta } = drawPose(pose);
      const t = trim(pix);
      raw(name, t.pix, AX - t.x0, AY - t.y0, relMeta(meta));
    },
    (name, fr, durs, loop = true) => {
      at.anim(name, fr, durs, loop);
      HERO_ANIMS.push(name);
    },
    raw,
  );
  // ── силуэты для послеобразов ──
  const tn = buildTint(pixes, ['#5ff2ff', '#ff4fa0']);
  tint = tn.tint;
  tintH = tn.h;
  SHEETS.set('courier', { frames, metas, tint: tn.tint, tintH: tn.h, scarf: { color: SCARF.color, shade: SCARF.shade, accent: SCARF.accent } });
  buildLamp();
  // облик выбрали раньше, чем испеклись кадры
  if (skinWant !== 'courier') setHeroSkin(skinWant);
}

/** Все позы героя: имя кадра и скелет. Облики проходят этот же список со своими красками. */
function definePoses(add: AddFn, anim: AnimFn, raw: RawFn): void {

  // ── покой: дыхание (6 кадров), моргание, жесты ──
  const idle = (i: number, o: Partial<Pose> = {}): Pose => {
    const b = [0, 0.3, 0.8, 1, 0.6, 0.2][i]!;
    return base({
      chest: b * 0.9,
      hy: -11.2,
      legF: { x: 3, y: -3 },
      legB: { x: -2.5, y: -3 },
      armF: [6 + b * 3, 18 + b * 4],
      armB: [-3 - b * 2, 34],
      bagY: b > 0.7 ? 0.6 : 0,
      tuft: b > 0.7 ? -1 : 0,
      ...o,
    });
  };
  for (let i = 0; i < 6; i++) add(`hero_idle${i}`, idle(i));
  add('hero_idle_blink', idle(0, { head: 'blink' }));
  anim('hero_idle', ['hero_idle0', 'hero_idle1', 'hero_idle2', 'hero_idle3', 'hero_idle4', 'hero_idle5'], [14, 10, 10, 16, 10, 12]);
  // оглянуться через плечо
  add('hero_look0', idle(0, { head: 'back', hdx: -1, lean: 1, armB: [-14, 20] }));
  add('hero_look1', idle(2, { head: 'back', hdx: -1, lean: 0, armB: [-16, 18] }));
  // поправить лямку: кисть к плечу и вниз
  add('hero_strap0', idle(1, { armF: { x: 1.5, y: -15.5 }, handF: 'fist', head: 'down' }));
  add('hero_strap1', idle(2, { armF: { x: 1.5, y: -13.5 }, handF: 'fist', head: 'down', bagY: 1.2 }));
  // глянуть на чароғ: поднять к лицу, полюбоваться
  add('hero_lampchk0', idle(1, { armF: { x: 4, y: -14 }, handF: 'open', lampAt: [4.5, -13.5], head: 'calm' }));
  add('hero_lampchk1', idle(3, { armF: { x: 5, y: -15 }, handF: 'open', lampAt: [5.5, -14.5], head: 'calm' }));
  // посмотреть вверх
  add('hero_look_up', base({ head: 'up', hdx: -0.5, lean: -3, armF: [14, 16], armB: [-14, 16], chest: 0.5 }));

  // ── бег: 10 кадров с фазой по пройденному пути ──
  const runNames: string[] = [];
  const runPose = (ph: number, k = 1): Pose => {
    const legOf = (q: number): [number, number] => {
      const thigh = 36 * Math.cos(q) - 4;
      const knee = -10 - 98 * bump(q, Math.PI * 1.35, Math.PI * 0.62) - 14 * bump(q, Math.PI * 0.6, 0.6);
      return [thigh * k, knee * (0.5 + 0.5 * k)];
    };
    const armOf = (q: number): [number, number] => [(-42 * Math.cos(q) + 6) * k, 88 + 10 * Math.sin(q)];
    const bob = Math.cos(ph * 2);
    return {
      hx: 1,
      hy: -10.4 + bob * 0.9,
      lean: 12 + 3 * k,
      legF: legOf(ph),
      legB: legOf(ph + Math.PI),
      armF: armOf(ph + Math.PI),
      armB: armOf(ph),
      bagY: Math.cos(ph * 2 - 0.9) * 0.9,
      tuft: Math.sin(ph * 2) > 0 ? 1 : 0,
      head: 'n',
      hdx: 0.5,
    };
  };
  for (let i = 0; i < 10; i++) {
    add(`hero_run${i}`, runPose((i / 10) * Math.PI * 2));
    runNames.push(`hero_run${i}`);
  }
  anim('hero_run', runNames, 3);
  // разгон: корпус сильно вперёд, короткие частые шаги
  add('hero_runstart0', { ...runPose(0.2, 0.7), lean: 24, hx: 2, hy: -10, hdx: 1 });
  add('hero_runstart1', { ...runPose(Math.PI + 0.2, 0.7), lean: 22, hx: 2, hy: -10.4, hdx: 1 });
  // торможение: пятки вперёд, корпус назад, руки для равновесия
  add(
    'hero_brake0',
    base({ hx: -1, hy: -9.6, lean: -12, legF: { x: 5, y: -3 }, legB: { x: -2, y: -3 }, armF: [50, 40], armB: [60, 30], ftF: -18, bagX: 1, tuft: 1, head: 'shout' }),
  );
  add('hero_brake1', base({ hx: -0.5, hy: -10, lean: -6, legF: { x: 4, y: -3 }, legB: { x: -2, y: -3 }, armF: [30, 30], armB: [30, 30], ftF: -8, bagX: 0.5 }));
  // разворот на бегу: уже смотрит в новую сторону, тело тянется вперёд, ноги ещё скользят
  add(
    'hero_turn0',
    base({ hx: -2, hy: -9.4, lean: 20, legF: { x: -1, y: -3 }, legB: { x: -6, y: -3 }, armF: [70, 50], armB: [-60, 40], ftB: 10, bagX: -1.2, tuft: 1, hdx: 1 }),
  );
  add('hero_turn1', base({ hx: 0, hy: -10, lean: 16, legF: { x: 3, y: -3 }, legB: { x: -4, y: -3 }, armF: [30, 60], armB: [-40, 50], bagX: -0.6, hdx: 0.5 }));

  // ── прыжок ──
  add('hero_takeoff', base({ hy: -12.2, lean: 6, legF: [6, -4], legB: [-14, -6], armF: [80, 50], armB: [-70, 30], ftF: 50, ftB: 50, bagY: -1, tuft: -1, head: 'up' }));
  add('hero_rise0', base({ hy: -12, lean: 4, legF: [44, -86], legB: [-10, -24], armF: [94, 40], armB: [-50, 40], bagY: -0.8, tuft: -1, head: 'up' }));
  add('hero_rise1', base({ hy: -12, lean: 4, legF: [50, -96], legB: [-4, -40], armF: [82, 50], armB: [-40, 50], bagY: -0.4, tuft: 0 }));
  add('hero_apex0', base({ hy: -12, lean: 5, legF: [56, -104], legB: [16, -70], armF: [80, 60], armB: [-20, 70], bagY: 0, tuft: 1 }));
  add('hero_apex1', base({ hy: -12, lean: 4, legF: [40, -76], legB: [8, -50], armF: [100, 30], armB: [40, 60], bagY: 0.6, tuft: 1 }));
  add('hero_fall0', base({ hy: -12, lean: 2, legF: [24, -40], legB: [-6, -26], armF: [92, -8], armB: [150, -20], bagY: 1, tuft: 1, head: 'down' }));
  add('hero_fall1', base({ hy: -12, lean: 2, legF: [20, -34], legB: [-10, -20], armF: [98, -14], armB: [140, -10], bagY: 1.2, tuft: 1, head: 'down' }));
  add('hero_fall2', base({ hy: -12, lean: 1, legF: [26, -44], legB: [-4, -30], armF: [86, -4], armB: [156, -24], bagY: 1, tuft: 1, head: 'down' }));
  add('hero_fastfall', base({ hy: -12.5, lean: 0, legF: [8, -14], legB: [-6, -8], armF: [-140, -10], armB: [-152, 0], bagY: 1.6, tuft: 1, head: 'down', ftF: 40, ftB: 40 }));
  anim('hero_jump', ['hero_takeoff', 'hero_rise0', 'hero_rise1'], [3, 6, 100], false);
  anim('hero_apex', ['hero_apex0', 'hero_apex1'], [6, 100], false);
  anim('hero_fall', ['hero_fall0', 'hero_fall1', 'hero_fall2', 'hero_fall1'], 5);

  // ── кувырок (двойной прыжок, отскок): клубок поворачивается без мыла ──
  const tuck = drawPose(
    base({ hy: -13, lean: 30, legF: [100, -140], legB: [80, -130], armF: [70, 70], armB: [50, 80], head: 'down', bagY: 0, tuft: 1, hdx: 0.5, hdy: 1 }),
  );
  const flipNames: string[] = [];
  for (let i = 0; i < 8; i++) {
    const rot = rotSprite(tuck.pix, i * 45, AX - 0.5, AY - 9);
    const t = trim(rot);
    const name = `hero_flip${i}`;
    raw(name, t.pix, AX - t.x0, AY - t.y0, { nx: -2, ny: -9, lamp: 1, lx: 0, ly: -8, hx: 0, hy: -9 });
    flipNames.push(name);
  }
  anim('hero_flip', flipNames, 2);

  // ── приземление ──
  add('hero_land0', base({ hy: -8.4, lean: 22, legF: { x: 4, y: -3 }, legB: { x: -3, y: -3 }, armF: [40, 50], armB: [-50, 40], bagY: -1.4, tuft: 1, head: 'down', hdx: 1 }));
  add('hero_land1', base({ hy: -9.2, lean: 12, legF: { x: 3, y: -3 }, legB: { x: -3, y: -3 }, armF: [24, 40], armB: [-30, 30], bagY: -0.6, hdx: 0.5 }));
  anim('hero_land', ['hero_land0', 'hero_land1'], [5, 100], false);

  // ── рывок: присед-толчок, полёт-стрела, выход ──
  add('hero_dash0', base({ hx: -1, hy: -9, lean: 38, legF: [64, -60], legB: [-60, -10], armF: [100, 0], armB: [-110, 10], bagX: -1, bagY: 1, tuft: 1, hdx: 1.5, hdy: 0.5 }));
  add('hero_dash1', base({ hx: -1, hy: -9.5, lean: 52, legF: [-50, -30], legB: [-80, -6], armF: [110, -10], armB: [-120, 0], bagX: -1.6, tuft: 1, hdx: 2, hdy: 1, ftF: 70, ftB: 70 }));
  add('hero_dash2', base({ hx: 0, hy: -10, lean: 30, legF: [30, -40], legB: [-50, -20], armF: [80, 20], armB: [-80, 30], bagX: -0.8, tuft: 1, hdx: 1 }));
  anim('hero_dash', ['hero_dash0', 'hero_dash1', 'hero_dash2'], [2, 7, 100], false);
  add('hero_updash', base({ hy: -12, lean: -2, legF: [6, -10], legB: [-8, -4], armF: [-170, 0], armB: [170, 0], ftF: 60, ftB: 60, bagY: 2, tuft: 1, head: 'up' }));

  // ── стена: лицом к стене (стена спереди), руки цепляются, ноги упираются ──
  const wall = (i: number): Pose =>
    base({
      hx: -0.5,
      hy: -11.5,
      lean: -6,
      legF: { x: 5.5, y: -5 - i },
      legB: { x: 4.5, y: -2 },
      armF: { x: 5.5, y: -21 + i },
      armB: { x: 5, y: -17 + i },
      handF: 'open',
      handB: 'open',
      ftF: -60,
      ftB: -70,
      head: i ? 'down' : 'n',
      hdx: -0.5,
      bagY: -0.4 * i,
      tuft: -1,
    });
  add('hero_wall0', wall(0));
  add('hero_wall1', wall(1));
  anim('hero_wall', ['hero_wall0', 'hero_wall1'], 6);
  // толчок от стены (уже от неё): ноги назад, руки вперёд-вверх
  add('hero_wallkick', base({ hy: -12, lean: 18, legF: [-30, -30], legB: [-60, -20], armF: [140, 20], armB: [100, 30], bagX: 1, tuft: 1, hdx: 1, head: 'up' }));
  // подъём по стене: рука тянется вверх, колено к груди
  add('hero_climb0', base({ hy: -12, lean: -4, legF: { x: 5, y: -8 }, legB: [10, -60], armF: { x: 5.5, y: -26 }, armB: { x: 5, y: -16 }, handF: 'open', handB: 'open', head: 'up', ftF: -60, tuft: -1 }));
  add('hero_climb1', base({ hy: -12, lean: -2, legF: [20, -60], legB: { x: 5, y: -6 }, armF: { x: 5, y: -18 }, armB: { x: 5.5, y: -25 }, handF: 'open', handB: 'open', head: 'up', ftB: -60, tuft: -1 }));
  anim('hero_climb', ['hero_climb0', 'hero_climb1'], 5);

  // ── плавание: брасс почти лёжа; на месте — держится стоя ──
  const swim: string[] = [];
  for (let i = 0; i < 6; i++) {
    const ph = (i / 6) * Math.PI * 2;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    add(
      `hero_swim${i}`,
      base({
        hy: -10,
        lean: 72,
        legF: [-70 + 22 * s, -20 - 20 * Math.max(0, c)],
        legB: [-80 - 22 * s, -20 - 20 * Math.max(0, -c)],
        armF: [100 - 70 * Math.max(0, s) + 20 * c, 30 + 40 * Math.max(0, -s)],
        armB: [90 - 60 * Math.max(0, s) + 20 * c, 40 + 40 * Math.max(0, -s)],
        ftF: 70,
        ftB: 70,
        hdx: 1,
        hdy: -0.5,
        hrot: 34,
        bagX: -0.5,
        tuft: c > 0 ? 1 : 0,
      }),
    );
    swim.push(`hero_swim${i}`);
  }
  anim('hero_swim', swim, 6);
  const tread: string[] = [];
  for (let i = 0; i < 4; i++) {
    const s = Math.sin((i / 4) * Math.PI * 2);
    add(
      `hero_tread${i}`,
      base({ hy: -11 + s * 0.5, lean: 6, legF: [20 + 20 * s, -50 - 10 * s], legB: [-10 - 20 * s, -40 + 10 * s], armF: [60 + 30 * s, 40], armB: [50 - 30 * s, 40], ftF: 40, ftB: 40, tuft: s > 0 ? 1 : 0 }),
    );
    tread.push(`hero_tread${i}`);
  }
  anim('hero_tread', tread, 8);

  // ── крюк: рука к точке под разными углами (0 — вперёд, −90 — вверх) ──
  const hookNames: string[] = [];
  for (let i = 0; i < 7; i++) {
    const ang = -90 + i * 22.5;
    const a = 90 - ang; // угол руки в нашей системе: 90 — вперёд, 180 — вверх
    const lean = 16 + Math.max(0, ang + 45) * 0.25;
    add(
      `hero_hook${i}`,
      base({
        hy: -11.5,
        lean,
        legF: [-20, -40],
        legB: [-40, -24],
        armF: [a, 0],
        armB: [a - 30, 30],
        handF: 'glow',
        tuft: 1,
        bagX: -1,
        head: ang < -50 ? 'up' : 'n',
        hdx: 1,
      }),
    );
    hookNames.push(`hero_hook${i}`);
  }
  anim('hero_hook', ['hero_hook1'], 100);

  // ── удары: замах → смазанный взмах → вынос → возврат ──
  const stance = { legF: { x: 4, y: -3 } as Lb, legB: { x: -4, y: -3 } as Lb, hy: -10 };
  // каждый боковой удар есть и в прыжке: ноги поджаты, а не стоят на воздухе
  // и в воде: корпус почти лёжа, ноги толкаются сзади, голова идёт за телом
  const atk = (name: string, pose: Pose): void => {
    add(name, pose);
    add(`${name}_air`, { ...pose, hy: -12, legF: [44, -84], legB: [-6, -46], ftF: undefined, ftB: undefined });
    const lean = 40 + pose.lean * 0.5;
    add(`${name}_swim`, {
      ...pose,
      hy: -10,
      lean,
      legF: [-66, -24],
      legB: [-84, -10],
      ftF: 70,
      ftB: 70,
      hrot: lean * 0.45,
      hdx: (pose.hdx ?? 0) + 0.5,
      hdy: -0.5,
      bagX: -0.5,
      bagY: 0,
    });
  };
  // 1: косой удар сверху вниз-вперёд
  atk('hero_atk1_0', base({ ...stance, lean: -4, armF: [-150, 30], armB: [40, 60], head: 'n', bagX: 0.6, tuft: 1 }));
  atk('hero_atk1_1', base({ ...stance, hx: 1, lean: 12, armF: [140, 10], armB: [-30, 50], handF: 'glow', bagX: -0.6, hdx: 1, tuft: 1 }));
  atk('hero_atk1_2', base({ ...stance, hx: 1.5, lean: 16, armF: [96, 0], armB: [-50, 40], handF: 'glow', bagX: -1, hdx: 1, head: 'shout' }));
  atk('hero_atk1_3', base({ ...stance, hx: 1, lean: 10, armF: [60, 20], armB: [-30, 40], bagX: -0.4, hdx: 0.5 }));
  // 2: обратный, снизу вверх
  atk('hero_atk2_0', base({ ...stance, lean: 6, armF: [10, 70], armB: [-60, 40], head: 'down', bagX: -0.5 }));
  atk('hero_atk2_1', base({ ...stance, hx: 1, lean: 10, armF: [60, 10], armB: [-70, 30], handF: 'glow', hdx: 0.5, tuft: 1 }));
  atk('hero_atk2_2', base({ ...stance, hx: 1.5, lean: 6, armF: [120, 10], armB: [-60, 30], handF: 'glow', hdx: 0.5, head: 'shout', bagX: 0.6 }));
  atk('hero_atk2_3', base({ ...stance, hx: 1, lean: 4, armF: [150, 20], armB: [-30, 40], bagX: 0.4 }));
  // 3: тяжёлый — широкий шаг, обе руки
  const wide = { legF: { x: 6, y: -3 } as Lb, legB: { x: -6, y: -3 } as Lb };
  atk('hero_atk3_0', base({ ...wide, hy: -8.6, lean: -10, armF: [-160, 10], armB: [-140, 20], head: 'n', bagX: 1.2, tuft: 1 }));
  atk('hero_atk3_1', base({ ...wide, hx: 1.5, hy: -8.6, lean: 18, armF: [150, 0], armB: [130, 10], handF: 'glow', bagX: -1, hdx: 1, tuft: 1, smear: 206 }));
  atk('hero_atk3_2', base({ ...wide, hx: 2.5, hy: -8, lean: 28, armF: [86, 0], armB: [70, 10], handF: 'glow', bagX: -1.6, hdx: 1.5, head: 'shout', tuft: 1, smear: 156 }));
  atk('hero_atk3_3', base({ ...wide, hx: 2, hy: -8.6, lean: 20, armF: [50, 20], armB: [30, 30], bagX: -0.8, hdx: 1 }));
  // вверх: присел — вынес руку над головой
  add('hero_atkup_0', base({ ...stance, hy: -9, lean: 4, armF: [10, 40], armB: [-30, 40], head: 'up', bagY: -0.6 }));
  add('hero_atkup_1', base({ ...stance, hy: -11.5, lean: -4, armF: [176, 0], armB: [-40, 40], handF: 'glow', head: 'up', bagY: 0.8, chest: 0.6 }));
  add('hero_atkup_2', base({ ...stance, hy: -11, lean: -2, armF: [150, 30], armB: [-20, 40], head: 'up', bagY: 0.5 }));
  // вниз (в воздухе): поджал ноги, рука под собой
  add('hero_atkdown_0', base({ hy: -12, lean: -4, legF: [40, -80], legB: [10, -60], armF: [130, 30], armB: [-60, 40], head: 'down', tuft: 1 }));
  add('hero_atkdown_1', base({ hy: -12.5, lean: 8, legF: [70, -120], legB: [40, -100], armF: [4, 0], armB: [-50, 30], handF: 'glow', head: 'down', tuft: 1, bagY: -1 }));
  add('hero_atkdown_2', base({ hy: -12.5, lean: 6, legF: [60, -110], legB: [30, -90], armF: [14, 10], armB: [-40, 30], head: 'down', tuft: 1 }));
  // выпад из рывка: рука-копьё, ноги в шпагат
  add('hero_thrust0', base({ hx: 1, hy: -9, lean: 30, legF: { x: 7, y: -3 }, legB: [-70, -10], armF: [96, 0], armB: [-100, 10], handF: 'glow', bagX: -1.4, hdx: 1.5, head: 'shout', tuft: 1, ftB: 70 }));
  add('hero_thrust1', base({ hx: 1.5, hy: -9.5, lean: 26, legF: { x: 6, y: -3 }, legB: [-60, -20], armF: [90, 0], armB: [-90, 20], handF: 'glow', bagX: -1, hdx: 1, tuft: 1 }));
  // замах тяжёлого: присел, рука заведена назад, свет в кулаке
  add('hero_charge0', base({ ...wide, hy: -9, lean: -6, armF: [-120, 60], armB: [60, 50], handF: 'glow', head: 'down', bagX: 0.8, tuft: 0 }));
  add('hero_charge1', base({ ...wide, hx: -0.5, hy: -8.6, lean: -8, armF: [-126, 64], armB: [64, 50], handF: 'glow', head: 'down', bagX: 1, tuft: 1 }));
  anim('hero_charge', ['hero_charge0', 'hero_charge1'], 3);
  // отбил снаряд: ладонь вперёд-вверх, корпус отдало назад; потом — довольная стойка
  atk('hero_parry0', base({ ...wide, hx: -1, hy: -9.4, lean: -12, armF: [118, -16], armB: [-70, 40], handF: 'glow', head: 'shout', bagX: 1.4, tuft: 1, hdx: -0.5 }));
  atk('hero_parry1', base({ ...stance, hx: -0.5, lean: -4, armF: [104, -6], armB: [-40, 50], handF: 'glow', head: 'n', bagX: 0.6, tuft: 1 }));
  // старые имена (призрак рекорда, бот, тесты)
  anim('hero_atk1a', ['hero_atk1_0'], 100);
  anim('hero_atk1b', ['hero_atk1_1', 'hero_atk1_2', 'hero_atk1_3'], [2, 4, 100], false);
  anim('hero_atk2a', ['hero_atk2_0'], 100);
  anim('hero_atk2b', ['hero_atk2_1', 'hero_atk2_2', 'hero_atk2_3'], [2, 4, 100], false);
  anim('hero_atk3a', ['hero_atk3_0'], 100);
  anim('hero_atk3b', ['hero_atk3_1', 'hero_atk3_2', 'hero_atk3_3'], [2, 4, 100], false);
  anim('hero_atkup', ['hero_atkup_0', 'hero_atkup_1', 'hero_atkup_2'], [2, 5, 100], false);
  anim('hero_atkdown', ['hero_atkdown_0', 'hero_atkdown_1', 'hero_atkdown_2'], [1, 6, 100], false);

  // свет из ладони
  add('hero_cast0', base({ ...stance, lean: -6, armF: [-40, 100], armB: [-30, 40], handF: 'glow', head: 'down', bagX: 0.6 }));
  add('hero_cast1', base({ ...stance, hx: 1, lean: 8, armF: [92, 0], armB: [70, 30], handF: 'glow', head: 'shout', bagX: -0.8, hdx: 0.5 }));
  anim('hero_cast', ['hero_cast0', 'hero_cast1'], [3, 100], false);
  // вдох света: на колене, ладони у груди
  const kneel = (k: number): Pose =>
    base({
      hy: -7.5 - k * 0.4,
      lean: 8,
      legF: { x: 4, y: -3 },
      legB: { x: -4, y: -1.5 },
      ftB: 80,
      armF: { x: 3.5, y: -13 - k },
      armB: { x: 2, y: -12.5 - k },
      handF: 'glow',
      head: 'calm',
      chest: k * 0.6,
      hdx: 0.5,
    });
  add('hero_focus0', kneel(0));
  add('hero_focus1', kneel(1));
  anim('hero_focus', ['hero_focus0', 'hero_focus1'], 14);

  // ── урон, гибель ──
  add('hero_hurt0', base({ hx: -1, hy: -11.5, lean: -18, legF: [20, -40], legB: [-30, -10], armF: [-120, 30], armB: [-140, 30], head: 'hurt', hdx: -1, bagX: 1.5, tuft: 1 }));
  add('hero_hurt1', base({ hx: -1, hy: -10.5, lean: -10, legF: { x: 3, y: -3 }, legB: { x: -4, y: -3 }, armF: [-60, 50], armB: [-80, 40], head: 'hurt', bagX: 0.8 }));
  anim('hero_hurt', ['hero_hurt0', 'hero_hurt1'], [5, 100], false);
  add('hero_die0', base({ hy: -7, lean: 20, legF: { x: 4, y: -3 }, legB: { x: -4, y: -1.5 }, ftB: 80, armF: [10, 30], armB: [-10, 30], head: 'hurt', hdx: 1, hdy: 1, lampAt: [6, -6], lampStill: true }));
  add(
    'hero_die1',
    base({ hy: -4.5, lean: 60, legF: [80, -90], legB: [70, -110], armF: [80, 30], armB: [60, 30], head: 'hurt', hdx: 1, hdy: 1.5, hrot: 48, lampAt: [8, -6], lampStill: true, ftF: 80, ftB: 80 }),
  );
  add(
    'hero_die2',
    base({ hy: -3, hx: -2, lean: 84, legF: [-80, -10], legB: [-86, -6], armF: [100, 10], armB: [80, 20], head: 'hurt', hdx: 1, hdy: 2.5, hrot: 84, lampAt: [10, -6], lampStill: true, ftF: 80, ftB: 80, noBag: false }),
  );
  anim('hero_die', ['hero_hurt0', 'hero_die0', 'hero_die1', 'hero_die2'], [10, 14, 8, 999], false);

  // ── отдых в чайхане: сидит, скрестив ноги; рюкзак рядом, чароғ на полу, пиала в руках ──
  const piala = (sip: number) => (r: Rig, j: Joints): void => {
    const [x, y] = j.handF;
    r.begin(FIXED);
    r.stroke(x - 1, y - 1, x + 1, y - 1, 1, sip ? C.teaIn : C.tea);
    r.stroke(x - 1, y, x + 1, y, 1, C.tea);
    r.dot(x, y + 1, C.teaD);
  };
  const bagBeside = (r: Rig): void => {
    r.begin(BAG);
    r.blit(BAG_ROWS, BAG_PAL, AX - 12, AY - 7, true);
  };
  const sit = (b: number, sip: number): Pose =>
    base({
      hy: -3,
      lean: 4 - sip * 6,
      chest: b * 0.7,
      cross: true,
      armF: sip ? { x: 3, y: -14 - b } : { x: 5, y: -6 },
      armB: { x: 3, y: -6.5 },
      noBag: true,
      head: sip ? 'calm' : b > 0.5 ? 'blink' : 'n',
      lampAt: [9, -6],
      lampStill: true,
      extra: (r, j) => {
        bagBeside(r);
        piala(sip)(r, j);
      },
    });
  add('hero_sit0', sit(0, 0));
  add('hero_sit1', sit(1, 0));
  add('hero_sit2', sit(0.4, 1));
  add('hero_sit3', sit(1, 1));
  // встать из чайханы: на колено, подхватить сумку и чароғ, выпрямиться и поправить лямку
  add(
    'hero_standup0',
    base({
      hy: -7.5,
      lean: 14,
      legF: { x: 4, y: -3 },
      legB: { x: -4, y: -1.5 },
      ftB: 80,
      armF: { x: 8, y: -5 },
      armB: { x: -6, y: -7 },
      handF: 'open',
      handB: 'open',
      head: 'down',
      hdx: 1,
      noBag: true,
      lampAt: [8.5, -5],
      lampStill: true,
      extra: (r) => {
        r.begin(BAG);
        r.blit(BAG_ROWS, BAG_PAL, AX - 12, AY - 7, true);
      },
    }),
  );
  add('hero_standup1', base({ hy: -9.6, lean: 12, legF: { x: 3.5, y: -3 }, legB: { x: -3, y: -3 }, armF: { x: 1.5, y: -14.5 }, armB: [-20, 30], bagY: 1.8, bagX: 0.8, head: 'down', hdx: 0.5 }));
  add('hero_standup2', idle(3, { armF: { x: 1.5, y: -13.5 }, bagY: 0.6, head: 'n' }));
  anim('hero_standup', ['hero_standup0', 'hero_standup1', 'hero_standup2'], [9, 8, 10], false);
  anim('hero_sit', ['hero_sit0', 'hero_sit1', 'hero_sit0', 'hero_sit1', 'hero_sit0', 'hero_sit1', 'hero_sit2', 'hero_sit3', 'hero_sit3', 'hero_sit2'], [40, 40, 40, 40, 40, 40, 10, 40, 30, 10]);

  // старые одиночные кадры — для призрака и совместимости
  anim('hero_look', ['hero_look0', 'hero_look1'], [10, 100], false);
  anim('hero_strap', ['hero_strap0', 'hero_strap1', 'hero_strap0'], [10, 14, 10], false);
  anim('hero_lampcheck', ['hero_lampchk0', 'hero_lampchk1'], [12, 100], false);
}

function buildTint(list: { pix: Pix; frame?: Frame }[], cols: [string, string]): { tint: Tint; h: number } {
  let w = 0;
  let h = 0;
  for (const e of list) {
    w += e.pix.w * 2 + 2;
    h = Math.max(h, e.pix.h);
  }
  // в несколько рядов, чтобы холст был не слишком длинным
  const rowW = 2048;
  const rows = Math.ceil(w / rowW) + 1;
  const c = makeCanvas(rowW, (h * 2 + 2) * rows);
  const g = c.getContext('2d')!;
  const pos = new Map<Frame, { x: number; y: number }>();
  let x = 0;
  let y = 0;
  for (const e of list) {
    const pw = e.pix.w;
    if (x + pw * 2 + 2 > rowW) {
      x = 0;
      y += h * 2 + 2;
    }
    const src = e.pix.toCanvas();
    for (let k = 0; k < 2; k++) {
      g.save();
      g.drawImage(src, x + k * (pw + 1), y);
      g.translate(x + k * (pw + 1) + pw, y + h + 1);
      g.scale(-1, 1);
      g.drawImage(src, 0, 0);
      g.restore();
    }
    // перекрасить пару (голубая) и (розовая)
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = cols[0]!;
    g.fillRect(x, y, pw, h * 2 + 1);
    g.fillStyle = cols[1]!;
    g.fillRect(x + pw + 1, y, pw, h * 2 + 1);
    g.restore();
    if (e.frame) pos.set(e.frame, { x, y });
    x += pw * 2 + 2;
  }
  return { tint: { canvas: c, pos }, h: h + 1 };
}
/** Высота ряда листа силуэтов: зеркальные копии лежат ниже на столько. */
export let tintH = 0;

/** Чароғ в нескольких наклонах: висит на крючке, качается маятником. */
export const LAMP_ANGLES = [-48, -32, -16, 0, 16, 32, 48];
function buildLamp(): void {
  const at = getAtlas();
  for (let i = 0; i < LAMP_ANGLES.length; i++) {
    const a = rad(LAMP_ANGLES[i]!);
    const p = new Pix(9, 9);
    const ox = 4;
    const oy = 1;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const q = (lx: number, ly: number): [number, number] => [ox + lx * c - ly * s, oy + lx * s + ly * c];
    // цепочка, корпус с носиком, ножка — по локальной сетке, повёрнутой на угол
    const cells: [number, number, string][] = [
      [0, 0, C.brassD],
      [-1, 1, C.brass],
      [0, 1, C.brassL],
      [1, 1, C.brass],
      [2, 1, C.brassD],
      [-1, 2, C.brassD],
      [0, 2, C.brass],
      [1, 2, C.brassD],
    ];
    for (const [lx, ly, col] of cells) {
      const [x, y] = q(lx, ly);
      p.set(x, y, col);
    }
    const fl = q(2, 0);
    p.set(fl[0], fl[1], C.glowCore);
    p.outline(OUTLINE);
    at.add(`chirog${i}`, p, ox, oy, { flip: true, white: true });
  }
}

/** Пламя чароға в кадре лампы (для ореола): смещение центра пламени от крючка при наклоне. */
export function lampFlame(angleDeg: number): [number, number] {
  const a = rad(angleDeg);
  return [2 * Math.cos(a) + 0.5, 2 * Math.sin(a) + 0.5];
}
