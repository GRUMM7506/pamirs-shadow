/**
 * Материалы стен по зонам: тон породы в пикселе и «вкрапления» поверх него — мох, лишайник, наледь,
 * соляные и кристаллические жилы, штукатурка, балки. Всё считается попиксельно один раз при запечке
 * комнаты (см. tiles.ts), повторов плитки нет: узор зависит от координат и сида, а не от тайла.
 */
import { hash2, noise1, noise2 } from '../engine/rng';
import type { ZoneDef, ZoneId } from '../world/zones';

export type ToneFn = (x: number, y: number) => number;
/**
 * Вкрапление в пикселе твёрдого: 0 — нет, иначе номер цвета из `accentColors` (с 1).
 * d — глубина до воздуха (px), gx/gy — наклон поля глубины (gy > 0 — грань смотрит вверх).
 */
export type AccentFn = (x: number, y: number, d: number, gx: number, gy: number) => number;

/** Ячеистый узор (камни, грани): заранее разбросанные центры, запрос — ближайший и второй. */
export class Cells {
  private nx: number;
  private ny: number;
  private px: Float32Array;
  private py: Float32Array;
  private tone: Float32Array;
  private hot: Uint8Array | null = null;
  f1 = 0;
  f2 = 0;
  dx = 0;
  dy = 0;
  rnd = 0;
  constructor(
    w: number,
    h: number,
    private size: number,
    seed: number,
    private angular: boolean,
  ) {
    // запас в две ячейки по краям: запросу не нужны проверки границ (узор прежний — сдвинут только индекс)
    this.nx = Math.ceil(w / size) + 4;
    this.ny = Math.ceil(h / size) + 4;
    const n = this.nx * this.ny;
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.tone = new Float32Array(n);
    for (let j = 0; j < this.ny; j++)
      for (let i = 0; i < this.nx; i++) {
        const k = j * this.nx + i;
        this.px[k] = (i - 2 + 0.12 + 0.76 * hash2(i - 1, j - 1, seed)) * size;
        this.py[k] = (j - 2 + 0.12 + 0.76 * hash2(i - 1, j - 1, seed + 1)) * size;
        this.tone[k] = hash2(i - 1, j - 1, seed + 2);
      }
  }
  private cell(x: number, y: number): number {
    let cx = Math.floor(x / this.size) + 2;
    let cy = Math.floor(y / this.size) + 2;
    if (cx < 1) cx = 1;
    else if (cx > this.nx - 2) cx = this.nx - 2;
    if (cy < 1) cy = 1;
    else if (cy > this.ny - 2) cy = this.ny - 2;
    return cy * this.nx + cx;
  }
  /**
   * Пометить ячейки, у которых среди соседей 3×3 есть центр с тоном выше порога: `hot` дёшево отсекает
   * пиксели, где редкая ячейка (друза, галька) не может оказаться ближайшей, — без полного запроса.
   */
  mark(thr: number): this {
    const { nx, ny } = this;
    const hot = new Uint8Array(nx * ny);
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        let any = 0;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (this.tone[(j + v) * nx + i + u]! > thr) any = 1;
        hot[j * nx + i] = any;
      }
    this.hot = hot;
    return this;
  }
  hotAt(x: number, y: number): boolean {
    return this.hot![this.cell(x, y)] === 1;
  }
  query(x: number, y: number): void {
    const c = this.cell(x, y);
    const nx = this.nx;
    const px = this.px;
    const py = this.py;
    let f1 = 1e9;
    let f2 = 1e9;
    let bk = c;
    let bdx = 0;
    let bdy = 0;
    if (this.angular) {
      for (let j = -1; j <= 1; j++) {
        let k = c + j * nx - 1;
        for (let i = 0; i < 3; i++, k++) {
          const dx = x - px[k]!;
          const dy = y - py[k]!;
          const ay = dy < 0 ? -dy : dy;
          const a = (dx < 0 ? -dx : dx) + ay * 0.5;
          const d = a > ay ? a : ay;
          if (d < f1) {
            f2 = f1;
            f1 = d;
            bk = k;
            bdx = dx;
            bdy = dy;
          } else if (d < f2) f2 = d;
        }
      }
    } else {
      // сравниваем квадраты, корень — только для двух ближайших
      for (let j = -1; j <= 1; j++) {
        let k = c + j * nx - 1;
        for (let i = 0; i < 3; i++, k++) {
          const dx = x - px[k]!;
          const dy = y - py[k]!;
          const d = dx * dx + dy * dy;
          if (d < f1) {
            f2 = f1;
            f1 = d;
            bk = k;
            bdx = dx;
            bdy = dy;
          } else if (d < f2) f2 = d;
        }
      }
      f1 = Math.sqrt(f1);
      f2 = Math.sqrt(f2);
    }
    this.f1 = f1;
    this.f2 = f2;
    this.dx = bdx;
    this.dy = bdy;
    this.rnd = this.tone[bk]!;
  }
}

/**
 * Шум noise2 на таблице узлов: значения хеша в узлах решётки считаются один раз на комнату (при первом
 * обращении), дальше — только чтение из Float64Array и та же интерполяция. Результат бит в бит как у
 * noise2(X, Y, seed); вне таблицы — обычный noise2. X, Y — уже в единицах решётки (x / масштаб).
 */
export function lattice(seed: number, w: number, h: number, sx: number, sy: number, ox = 0, oy = 0): (X: number, Y: number) => number {
  let t: Float64Array | null = null;
  const i0 = Math.floor(ox - 64 / sx) - 1;
  const j0 = Math.floor(oy - 64 / sy) - 1;
  const nw = Math.floor(ox + (w + 64) / sx) + 3 - i0;
  const nh = Math.floor(oy + (h + 64) / sy) + 3 - j0;
  return (X, Y) => {
    const ix = Math.floor(X);
    const iy = Math.floor(Y);
    const i = ix - i0;
    const j = iy - j0;
    if (i < 0 || j < 0 || i + 1 >= nw || j + 1 >= nh) return noise2(X, Y, seed);
    if (!t) {
      t = new Float64Array(nw * nh);
      for (let jj = 0; jj < nh; jj++) for (let ii = 0; ii < nw; ii++) t[jj * nw + ii] = hash2(ii + i0, jj + j0, seed);
    }
    const fx = X - ix;
    const fy = Y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const k = j * nw + i;
    const a = t[k]!;
    const b = t[k + 1]!;
    const c = t[k + nw]!;
    const d = t[k + nw + 1]!;
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
}

/** Тон материала в пикселе: 0 — шов/трещина … 4 — блик. */
export function materialTone(z: ZoneDef, w: number, h: number, seed: number): ToneFn {
  const n3 = lattice(seed, w, h, 3, 3);
  const n5 = lattice(seed + 7, w, h, 5, 5, 40, 0);
  const n2 = lattice(seed, w, h, 2, 2);
  const n4 = lattice(seed + 2, w, h, 4, 4);
  const n14 = lattice(seed, w, h, 14, 30);
  // у трёх «каменных» зон своя порода: слоистый камень ущелья, суглинок тугаев, красный песчаник Ашта
  if (z.id === 'varzob') return strataTone(w, h, seed);
  if (z.id === 'tugai') return loamTone(w, h, seed);
  if (z.id === 'asht') return redbedTone(w, h, seed);
  switch (z.material) {
    case 'brick': {
      // кирпич 8×4 со сдвигом рядов, у каждого кирпича свой оттенок; редкие бетонные пояса
      return (x, y) => {
        const row = Math.floor(y / 4);
        const belt = ((row % 24) + 24) % 24 === 0;
        if (belt) return y % 4 === 3 ? 0.6 : 2.7 + (hash2(x >> 2, row, seed) > 0.8 ? -0.5 : 0);
        const len=6+Math.floor(hash2(row,11,seed)*4)*2;
        const off=Math.floor(hash2(row,13,seed)*len);
        const bx=Math.floor((x+off)/len);
        const rx=((x+off)%len+len)%len, ry=(y%4+4)%4;
        if(ry===3||rx===len-1)return .48;
        const t=hash2(bx,row,seed);
        let s=1.45+t*1.55+(n3(x/3,y/3)-.5)*.48;
        if(ry===0)s+=.5;
        if(rx===0)s+=.18;
        if(ry===2&&t>.8)s-=.28;
        return s;
      };
    }
    case 'sandstone': {
      // тёсаные блоки: ряды по 8, длина блока своя в каждом ряду, фаска сверху-слева
      return (x, y) => {
        const row = Math.floor(y / 8);
        const ry = ((y % 8) + 8) % 8;
        const len = 14 + Math.floor(hash2(row, 5, seed) * 3) * 4;
        const off = Math.floor(hash2(row, 9, seed) * len);
        const bx = Math.floor((x + off) / len);
        const rx = (((x + off) % len) + len) % len;
        if (ry === 7 || rx === len - 1) return 0.4;
        const t = hash2(bx, row, seed + 3);
        let s = 1.7 + t * 1.3 + (n3(x / 3, y / 3) - 0.5) * 0.9;
        if (ry === 0 || rx === 0) s += 0.8;
        if (ry === 6 || rx === len - 2) s -= 0.6;
        // выщербины
        if (n5(x / 5 + 40, y / 5) > 0.8) s -= 1;
        return s;
      };
    }
    case 'adobe': {
      // сырцовый кирпич 12×6: мягкие края, соломинки
      return (x, y) => {
        const row = Math.floor(y / 6);
        const ry = ((y % 6) + 6) % 6;
        const len=10+Math.floor(hash2(row,17,seed)*4)*2;
        const off=Math.floor(hash2(row,19,seed)*len);
        const rx=((x+off)%len+len)%len;
        if (ry === 5 || rx === len-1) return 0.5 + n2(x / 2, y / 2) * 0.6;
        const t = hash2(Math.floor((x + off) / len), row, seed);
        let s = 1.6 + t * 1.2 + (n4(x / 4, y / 4) - 0.5) * 1.2;
        if (ry === 0) s += 0.6;
        if (hash2(x, y, seed + 5) > 0.975) s = 3.8;
        return s;
      };
    }
    case 'pebble': {
      const c = new Cells(w, h, 9, seed, false);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1.3) return 0.3;
        // окатыш: блик сверху-слева, тень снизу-справа
        const bev = (-c.dx * 0.6 - c.dy * 0.8) / 4.5;
        return 2 + (c.rnd - 0.5) * 1.3 + Math.max(-1.1, Math.min(1.3, bev));
      };
    }
    case 'crystal': {
      const c = new Cells(w, h, 17, seed, true);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1) return 0.2;
        const bev = (-c.dx * 0.5 - c.dy * 0.85) / 9;
        let s = 1.6 + (c.rnd - 0.5) * 1.2 + Math.max(-0.9, Math.min(1.1, bev));
        if (hash2(x, y, seed + 9) > 0.992) s = 4;
        return s;
      };
    }
    case 'granite': {
      const c = new Cells(w, h, 19, seed, true);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1.1) return 0.4;
        const bev = (-c.dx * 0.6 - c.dy * 0.8) / 10;
        let s = 2 + (c.rnd - 0.5) * 1.4 + Math.max(-1, Math.min(1.2, bev));
        // слоистость и крапины
        if ((((y + Math.floor(n14(x / 14, y / 30) * 9)) % 7) + 7) % 7 === 0) s -= 0.5;
        const sp = hash2(x, y, seed + 4);
        if (sp > 0.955) s += 1;
        else if (sp < 0.04) s -= 0.8;
        return s;
      };
    }
    case 'rock':
    default: {
      const c = new Cells(w, h, 13, seed, false);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1.2) return 0.3;
        const bev = (-c.dx * 0.6 - c.dy * 0.8) / 6.5;
        return 2 + (c.rnd - 0.5) * 1.5 + Math.max(-1.1, Math.min(1.3, bev)) + (n3(x / 3, y / 3) - 0.5) * 0.5;
      };
    }
  }
}


/**
 * Back-wall weathering. The original material still supplies its individual joints,
 * strata and cells; broad deposits and subtle mineral/erosion bands break repetition.
 * It is evaluated during the existing bake only, without changing collision or the
 * front wall palette. Room seed varies the deposits while keeping the layout stable.
 */
export function frontMaterialTone(z: ZoneDef, w: number, h: number, seed: number, roomSeed: number): ToneFn {
  const base=materialTone(z,w,h,seed);
  const salt=seed+roomSeed*37;
  const large=lattice(salt+301,w,h,83,61);
  const fold=lattice(salt+307,w,h,27,19);
  const grain=lattice(salt+311,w,h,3,3);
  const joint=lattice(salt+313,w,h,43,25);
  const natural=z.material==='rock'||z.material==='granite'||z.material==='pebble'||z.material==='crystal';
  return (x,y) => {
    const a=large(x/83,y/61), b=fold(x/27,y/19);
    const u=natural?x+Math.round((b-.5)*8):x;
    const v=natural?y+Math.round((a-.5)*8):y;
    const original=base(u,v);
    if(original<.55)return Math.max(0,original+(a-.5)*.18);
    const fine=grain(x/3,y/3), fault=joint(x/43,y/25);
    let d=(a-.5)*1.32+(b-.5)*.9+(fine-.5)*.62;
    if(a>.44&&b>.25){
      if(Math.abs(fault-.52)<.018)d-=.92;
      else if(fault>.538&&fault<.565)d+=.48;
    }
    switch(z.id){
      case 'city': case 'hisor': case 'ruins':
        if(b>.78)d+=.5;
        if(a<.28&&fine>.6)d-=.45;
        break;
      case 'lake': d+=fault<.25?-.38:fault>.72?.32:0; break;
      case 'caves': case 'pamir':
        if(b>.57&&Math.abs(fault-.69)<.033)d+=.67;
        break;
      case 'varzob': case 'tugai': case 'asht':
        if(fault<.26&&fine<.4)d-=.38;
        else if(b>.7)d+=.24;
        break;
      case 'under': if(a<.3)d-=.3; break;
    }
    return Math.max(0,Math.min(4,original+d));
  };
}

export function backMaterialTone(z: ZoneDef, w: number, h: number, seed: number, roomSeed: number): ToneFn {
  const base = materialTone(z,w,h,seed);
  const salt = seed + roomSeed * 37;
  const large = lattice(salt+101,w,h,67,53);
  const middle = lattice(salt+109,w,h,19,13);
  const grain = lattice(salt+113,w,h,4,3);
  const relief = lattice(salt+117,w,h,41,31);
  const scale = z.id === 'city' ? [8,57] : z.id === 'lake' ? [48,9] :
    z.id === 'pamir' ? [39,17] : z.id === 'varzob' ? [47,10] :
    z.id === 'caves' ? [24,32] : z.id === 'tugai' || z.id === 'asht' ? [37,12] : [29,22];
  const sx=scale[0]!, sy=scale[1]!;
  const weather = lattice(salt+127,w,h,sx,sy);
  return (x,y) => {
    const original=base(x,y);
    const a=large(x/67,y/53);
    // Retain mortar/crystal seams rather than painting light across the joints.
    if(original<.55)return Math.max(0,original+(a-.5)*.16);
    const b=middle(x/19,y/13);
    const c=weather(x/sx,y/sy);
    const ridge=relief(x/41,y/31);
    let detail=(a-.5)*1.52+(b-.5)*.86+(grain(x/4,y/3)-.5)*.44;
    if(a>.46&&b>.35){
      if(Math.abs(ridge-.48)<.021)detail-=.64;
      else if(ridge>.501&&ridge<.535)detail+=.32;
    }
    switch(z.id) {
      case 'city': // broad worn plaster patches and vertical damp streaks
        detail += c<.22 ? -.42 : c>.79 ? .32 : 0;
        break;
      case 'lake': // sediment and mineral deposits along the former waterline
        detail += c>.66 ? .38 : c<.27 ? -.32 : 0;
        break;
      case 'pamir':
      case 'caves': // light mineral veins bounded by a dark edge
        detail += Math.abs(c-.55)<.032 ? .58 : Math.abs(c-.55)<.067 ? -.28 : 0;
        break;
      case 'varzob':
      case 'asht':
      case 'tugai': // erosion bands and pockets of finer sediment
        detail += Math.abs(c-.54)<.052 ? -.44 : c>.79 ? .26 : 0;
        break;
      case 'under': // ash deposits without colourful or glowing cues
        detail += c<.33 ? -.32 : 0;
        break;
      default: // adobe / sandstone: patches of worn surface and deposits
        detail += c>.76 ? .42 : c<.25 ? -.35 : 0;
    }
    return Math.max(0,Math.min(4,original+detail));
  };
}

/**
 * Значение по целому индексу, посчитанное один раз: столбцы комнаты, пласты, слои. Вне диапазона
 * (и для дробного индекса) — просто считаем. Результат тот же, что без кэша, бит в бит.
 */
function memo(lo: number, hi: number, f: (i: number) => number): (i: number) => number {
  const v = new Float64Array(hi - lo).fill(NaN);
  return (i) => {
    const k = i - lo;
    if (k < 0 || k >= v.length || (i | 0) !== i) return f(i);
    let r = v[k]!;
    if (r !== r) {
      r = f(i);
      v[k] = r;
    }
    return r;
  };
}

/** Слоистый камень ущелья: пласты разной толщины с наклоном, в пласте — блоки по трещинам отдельности. */
function strataTone(w: number, h: number, seed: number): ToneFn {
  const P = 13;
  // то, что зависит только от столбца или пласта, считаем один раз на комнату
  const wave = memo(-64, w + 64, (x) => (noise1(x / 46, seed) - 0.5) * 22);
  const nb = Math.ceil((h + w * 0.07 + 64) / P) + 16;
  const splitOf = memo(-16, nb, (band) => 4 + Math.floor(hash2(band, 1, seed) * 5));
  const btOf = memo(-32, nb * 2, (b2) => hash2(b2, 3, seed));
  const offOf = memo(-32, nb * 2, (b2) => hash2(b2, 4, seed));
  const slantOf = memo(-32, nb * 2, (b2) => (hash2(b2, 7, seed) - 0.5) * 1.6);
  const grain = lattice(seed + 9, w, h, 2.4, 2.4);
  return (x, y) => {
    const wy = y + wave(x) + x * 0.07;
    const band = Math.floor(wy / P);
    const fyP = wy - band * P;
    const split = splitOf(band);
    const sub = fyP < split ? 0 : 1;
    const b2 = band * 2 + sub;
    const fy = sub ? fyP - split : fyP;
    const bh = sub ? P - split : split;
    const bt = btOf(b2);
    const L = 12 + Math.floor(bt * 22);
    // трещины отдельности косые: наклон свой у каждого пласта
    const xo = x + offOf(b2) * L + fy * slantOf(b2);
    const bx = Math.floor(xo / L);
    const fx = xo - bx * L;
    if (fy < 0.9) return hash2(Math.floor(x / 9), b2, seed + 8) > 0.2 ? 0.35 : 1.2;
    if (fx < 0.9 && hash2(bx, b2, seed + 5) > 0.25) return 0.45;
    let s = 1.35 + hash2(bx, b2, seed + 6) * 0.9 + bt * 0.6;
    if (fy < 1.9) s += 0.7;
    else if (fy > bh - 1.2) s -= 0.5;
    if (fx < 1.9) s += 0.3;
    else if (fx > L - 1.3) s -= 0.45;
    s += (grain(x / 2.4, y / 2.4) - 0.5) * 0.8;
    return s;
  };
}

/** Суглинок тугаев: мягкие слои наносов, вмытая галька, сухие трещины. */
function loamTone(w: number, h: number, seed: number): ToneFn {
  const c = new Cells(w, h, 9, seed + 1, false);
  const wave = memo(-64, w + 64, (x) => (noise1(x / 34, seed) - 0.5) * 12);
  const grain = lattice(seed + 2, w, h, 3.5, 2.5);
  const layerTone = memo(-16, Math.ceil(h / 7) + 16, (layer) => (hash2(layer, 1, seed) - 0.5) * 1.1);
  return (x, y) => {
    const wy = y + wave(x);
    const layer = Math.floor(wy / 7);
    const fy = wy - layer * 7;
    let s = 1.75 + layerTone(layer) + (grain(x / 3.5, y / 2.5) - 0.5) * 1.0;
    if (fy < 0.8 && hash2(Math.floor(x / 11), layer, seed + 3) > 0.35) s -= 0.6;
    c.query(x, y);
    if (c.rnd > 0.62) {
      // галька: блик сверху-слева, тёмный ободок
      const r = 1.6 + (c.rnd - 0.62) * 9;
      if (c.f1 < r) return 2.3 + (c.rnd - 0.8) * 2 + Math.max(-0.9, Math.min(1.2, (-c.dx * 0.6 - c.dy * 0.8) / r));
      if (c.f1 < r + 0.9) return 0.6;
    }
    return s;
  };
}

/** Красный песчаник Ашта: полосы разной толщины, косая слоистость, выветренные ямки. */
function redbedTone(w: number, h: number, seed: number): ToneFn {
  const P = 15;
  const pits = new Cells(w, h, 11, seed + 3, false).mark(0.86);
  const wave = memo(-64, w + 64, (x) => (noise1(x / 70, seed) - 0.5) * 18);
  const grain = lattice(seed + 7, w, h, 3, 2);
  return (x, y) => {
    const wy = y + wave(x) + x * 0.03;
    const band = Math.floor(wy / P);
    const fyP = wy - band * P;
    const split = 5 + Math.floor(hash2(band, 1, seed) * 6);
    const sub = fyP < split ? 0 : 1;
    const b2 = band * 2 + sub;
    const fy = sub ? fyP - split : fyP;
    const bt = hash2(b2, 2, seed);
    let s = 1.35 + bt * 1.5;
    // шов между пластами — не везде
    if (fy < 0.9 && hash2(Math.floor(x / 14), b2, seed + 4) > 0.45) s -= 0.7;
    else if (fy < 1.9) s += 0.35;
    // косые слойки в части пластов
    if (bt > 0.6) {
      const dir = hash2(b2, 5, seed) > 0.5 ? 1 : -1;
      const k = (((x + dir * fy * 2.2) % 7) + 7) % 7;
      if (k < 0.8) s -= 0.35;
    }
    s += (grain(x / 3, y / 2) - 0.5) * 0.8;
    // выветренные ямки: тень сверху, блик снизу
    if (pits.hotAt(x, y)) {
      pits.query(x, y);
      if (pits.rnd > 0.86 && pits.f1 < 2.6) s -= 0.9 - Math.max(0, pits.dy) * 0.25;
    }
    return s;
  };
}

/** Цвета вкраплений зоны и светятся ли они (свечение не гаснет в толще). */
export function accentColors(zid: ZoneId, z: ZoneDef): { cols: string[]; glow: boolean[] } {
  switch (zid) {
    case 'varzob':
      return { cols: ['#3e6a36', '#5e9444', '#c8b04a', '#d8843a'], glow: [false, false, false, false] };
    case 'lake':
      return { cols: ['#1e5a52', '#3a8a74', '#e8e0c8', '#7fd8c8'], glow: [false, false, false, false] };
    case 'caves':
      return { cols: ['#6a4ad8', '#d8c8ff', '#2aa8a0', '#b8fff4'], glow: [true, true, true, true] };
    case 'pamir':
      return { cols: ['#7aa4d4', '#d8f0ff', '#b8cce8', '#4a6aa0'], glow: [false, false, false, false] };
    case 'hisor':
      return { cols: ['#2a0e0c', '#7a3e30', '#8e4c3a', '#5a2a18', '#8a5432', '#2a140a'], glow: [false, false, false, false, false, false] };
    case 'ruins':
      return { cols: ['#3a7a6a', '#5aa090', '#6a5a2a'], glow: [false, false, false] };
    case 'tugai':
      return { cols: ['#2a1c10', '#5a4024', '#8a5a3a', z.top[1]], glow: [false, false, false, false] };
    case 'asht':
      // 1–5: корка и блёстки; 6–10: грани друз от светлой к тёмной и ободок
      return {
        cols: ['#e8dcd0', '#ffeef0', '#fff8ee', '#ffffff', '#c89a8a', '#f4dcd8', '#c8969a', '#94606a', '#6a3a48', '#3e1e2a'],
        glow: [false, false, false, false, false, false, false, false, false, false],
      };
    default:
      return { cols: [], glow: [] };
  }
}

/** Функция вкраплений зоны (null — без них). */
export function accentFn(zid: ZoneId, w: number, h: number, seed: number): AccentFn | null {
  // таблицы шума создаются лениво: зоне достаются только её
  const L = (k: number, sx: number, sy: number): ((X: number, Y: number) => number) => lattice(seed + k, w, h, sx, sy);
  const moss = L(60, 7, 6);
  const algae = L(62, 6, 5);
  const veinN = L(70, 26, 26);
  const tealN = L(71, 90, 90);
  const rime = L(64, 10, 10);
  const plaster = L(80, 17, 13);
  const patina = L(90, 8, 6);
  const turf = L(95, 5, 4);
  const roots = L(96, 9, 17);
  const rootsAt = L(97, 40, 40);
  const crust = L(100, 9, 5);
  switch (zid) {
    case 'varzob':
      // мох на гранях (гуще сверху), пятна лишайника
      return (x, y, d, _gx, gy) => {
        if (d < 6) {
          const n = moss(x / 7, y / 6);
          const thr = (gy > 1 ? 0.5 : 0.68) + d * 0.045;
          if (n > thr) return n > thr + 0.1 ? 2 : 1;
        }
        if (d < 26) {
          const hs = hash2(x, y, seed + 61);
          if (hs > 0.996) return hs > 0.998 ? 4 : 3;
        }
        return 0;
      };
    case 'lake':
      // водоросли и ракушки
      return (x, y, d, _gx, gy) => {
        if (d < 5) {
          const n = algae(x / 6, y / 5);
          const thr = (gy > 1 ? 0.55 : 0.7) + d * 0.04;
          if (n > thr) return n > thr + 0.09 ? 2 : 1;
        }
        if (d < 20) {
          const hs = hash2(x >> 1, y, seed + 63);
          if (hs > 0.996) return hs > 0.998 ? 4 : 3;
        }
        return 0;
      };
    case 'caves': {
      // светящиеся жилы по граням крупных «зёрен» породы и жеоды с кристаллами
      // запрос ячеек только там, где жила или жеода вообще возможны: иначе это самая дорогая часть запечки пещер
      const grains = new Cells(w, h, 38, seed + 72, true).mark(0.93);
      const teal = (x: number, y: number): number => (tealN(x / 90, y / 90) > 0.55 ? 2 : 0);
      return (x, y, d) => {
        if (d < 3 || d > 70) return 0;
        const vein = veinN(x / 26, y / 26) > 0.52;
        if (!vein && (d <= 6 || !grains.hotAt(x, y))) return 0;
        grains.query(x, y);
        const e = grains.f2 - grains.f1;
        if (vein && e < 1.6) return (e < 0.6 ? 2 : 1) + teal(x, y);
        if (grains.rnd > 0.93 && grains.f1 < 5 && d > 6) {
          const f = grains.dx * 0.5 - grains.dy * 0.8;
          return (f > 0.8 ? 2 : 1) + teal(x, y);
        }
        return 0;
      };
    }
    case 'pamir':
      // наледь на боках и снизу, иней, голубые ледяные прожилки
      return (x, y, d, _gx, gy) => {
        if (d < 3 && gy <= 1 && rime(x / 10, y / 10) > 0.3) return d < 1.3 ? 2 : 1;
        if (d < 10 && hash2(x, y, seed + 65) > 0.988) return 3;
        return 0;
      };
    case 'hisor':
      // осыпавшаяся штукатурка поверх сырца и деревянные балки-связи
      return (x, y, d) => {
        if (d > 2) {
          const beamRow = ((y % 44) + 44) % 44;
          if (beamRow < 4 && hash2(Math.floor((x + 13) / 64), Math.floor(y / 44), seed + 81) > 0.35) {
            if (beamRow === 0) return 5;
            if (beamRow === 3) return 6;
            return (x + Math.floor(y / 44) * 7) % 23 === 0 ? 6 : 4;
          }
        }
        if (d < 2.5) return 0;
        const n = plaster(x / 17, y / 13);
        if (n < 0.64) return 0;
        if (n < 0.665) return 1;
        return hash2(x >> 1, y >> 1, seed + 82) > 0.85 ? 3 : 2;
      };
    case 'ruins':
      // патина и сухой мох
      return (x, y, d, _gx, gy) => {
        if (d < 5) {
          const n = patina(x / 8, y / 6);
          if (n > (gy > 1 ? 0.7 : 0.8) + d * 0.03) return gy > 1 ? 3 : n > 0.85 ? 2 : 1;
        }
        return 0;
      };
    case 'tugai':
      // корни уходят в суглинок, сверху — дёрн
      return (x, y, d, _gx, gy) => {
        if (d < 4 && gy > 1 && turf(x / 5, y / 4) > 0.5) return 4;
        if (d > 3 && d < 34) {
          const e = Math.abs(roots(x / 9, y / 17) - 0.5);
          if (e < 0.028 && rootsAt(x / 40, y / 40) > 0.42) return e < 0.01 ? 2 : 1;
        }
        if (d < 30 && hash2(x >> 1, y >> 1, seed + 98) > 0.995) return 3;
        return 0;
      };
    case 'asht': {
      // соляная корка поверху и потёками по бокам, редкие друзы соли в толще, блёстки
      const salt = new Cells(w, h, 26, seed + 104, true).mark(0.9);
      return (x, y, d, _gx, gy) => {
        if (d < 3 && crust(x / 9, y / 5) > (gy > 1 ? 0.42 : 0.72)) return d < 1.3 ? 3 : 2;
        if (d > 3 && d < 50 && salt.hotAt(x, y)) {
          salt.query(x, y);
          if (salt.rnd > 0.9) {
            // друза — огранённый кристалл: шестигранник (метрика ячеек), разбитый на грани-пирамиду;
            // грань выбирается по тому, какая сторона шестигранника ближе, свет сверху-слева
            const r = 3 + (salt.rnd - 0.9) * 40;
            const f = salt.f1;
            if (f < r) {
              const dx = salt.dx;
              const dy = salt.dy;
              const ay = Math.abs(dy);
              const side = Math.abs(dx) + ay * 0.5;
              if (f < 0.8) return 4; // вершина
              if (Math.abs(side - ay) < 0.5) return dy < 0 ? 4 : 7; // рёбра между гранями
              if (ay >= side) return dy < 0 ? 6 : 9; // верхняя и нижняя грани
              if (dy < 0) return dx < 0 ? 4 : 7; // верхние косые
              return dx < 0 ? 7 : 8; // нижние косые
            }
            if (f < r + 1) return 10;
          }
        }
        if (d < 14 && hash2(x, y, seed + 102) > 0.994) return 4;
        return 0;
      };
    }
    default:
      return null;
  }
}
