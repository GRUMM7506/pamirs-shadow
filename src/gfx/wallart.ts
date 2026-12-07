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
    this.nx = Math.ceil(w / size) + 3;
    this.ny = Math.ceil(h / size) + 3;
    const n = this.nx * this.ny;
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.tone = new Float32Array(n);
    for (let j = 0; j < this.ny; j++)
      for (let i = 0; i < this.nx; i++) {
        const k = j * this.nx + i;
        this.px[k] = (i - 1 + 0.12 + 0.76 * hash2(i, j, seed)) * size;
        this.py[k] = (j - 1 + 0.12 + 0.76 * hash2(i, j, seed + 1)) * size;
        this.tone[k] = hash2(i, j, seed + 2);
      }
  }
  query(x: number, y: number): void {
    const cx = Math.floor(x / this.size) + 1;
    const cy = Math.floor(y / this.size) + 1;
    let f1 = 1e9;
    let f2 = 1e9;
    for (let j = cy - 1; j <= cy + 1; j++) {
      if (j < 0 || j >= this.ny) continue;
      for (let i = cx - 1; i <= cx + 1; i++) {
        if (i < 0 || i >= this.nx) continue;
        const k = j * this.nx + i;
        const dx = x - this.px[k]!;
        const dy = y - this.py[k]!;
        const d = this.angular ? Math.max(Math.abs(dx) + Math.abs(dy) * 0.5, Math.abs(dy)) : Math.sqrt(dx * dx + dy * dy);
        if (d < f1) {
          f2 = f1;
          f1 = d;
          this.dx = dx;
          this.dy = dy;
          this.rnd = this.tone[k]!;
        } else if (d < f2) f2 = d;
      }
    }
    this.f1 = f1;
    this.f2 = f2;
  }
}


/** Тон материала в пикселе: 0 — шов/трещина … 4 — блик. */
export function materialTone(z: ZoneDef, w: number, h: number, seed: number): ToneFn {
  // у трёх «каменных» зон своя порода: слоистый камень ущелья, суглинок тугаев, красный песчаник Ашта
  if (z.id === 'varzob') return strataTone(seed);
  if (z.id === 'tugai') return loamTone(w, h, seed);
  if (z.id === 'asht') return redbedTone(w, h, seed);
  switch (z.material) {
    case 'brick': {
      // кирпич 8×4 со сдвигом рядов, у каждого кирпича свой оттенок; редкие бетонные пояса
      return (x, y) => {
        const row = Math.floor(y / 4);
        const belt = ((row % 24) + 24) % 24 === 0;
        if (belt) return y % 4 === 3 ? 0.6 : 2.7 + (hash2(x >> 2, row, seed) > 0.8 ? -0.5 : 0);
        const off = row % 2 ? 4 : 0;
        const bx = Math.floor((x + off) / 8);
        if (((y % 4) + 4) % 4 === 3 || (((x + off) % 8) + 8) % 8 === 7) return 0.5;
        const t = hash2(bx, row, seed);
        let s = 1.5 + t * 1.6;
        if (((y % 4) + 4) % 4 === 0) s += 0.5;
        if (t > 0.93) s = 3.4;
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
        let s = 1.7 + t * 1.3 + (noise2(x / 3, y / 3, seed) - 0.5) * 0.9;
        if (ry === 0 || rx === 0) s += 0.8;
        if (ry === 6 || rx === len - 2) s -= 0.6;
        // выщербины
        if (noise2(x / 5 + 40, y / 5, seed + 7) > 0.8) s -= 1;
        return s;
      };
    }
    case 'adobe': {
      // сырцовый кирпич 12×6: мягкие края, соломинки
      return (x, y) => {
        const row = Math.floor(y / 6);
        const ry = ((y % 6) + 6) % 6;
        const off = row % 2 ? 6 : 0;
        const rx = (((x + off) % 12) + 12) % 12;
        if (ry === 5 || rx === 11) return 0.5 + noise2(x / 2, y / 2, seed) * 0.6;
        const t = hash2(Math.floor((x + off) / 12), row, seed);
        let s = 1.6 + t * 1.2 + (noise2(x / 4, y / 4, seed + 2) - 0.5) * 1.2;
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
        if ((((y + Math.floor(noise2(x / 14, y / 30, seed) * 9)) % 7) + 7) % 7 === 0) s -= 0.5;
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
        return 2 + (c.rnd - 0.5) * 1.5 + Math.max(-1.1, Math.min(1.3, bev)) + (noise2(x / 3, y / 3, seed) - 0.5) * 0.5;
      };
    }
  }
}


/** Слоистый камень ущелья: пласты разной толщины с наклоном, в пласте — блоки по трещинам отдельности. */
function strataTone(seed: number): ToneFn {
  const P = 13;
  return (x, y) => {
    const wy = y + (noise1(x / 46, seed) - 0.5) * 22 + x * 0.07;
    const band = Math.floor(wy / P);
    const fyP = wy - band * P;
    const split = 4 + Math.floor(hash2(band, 1, seed) * 5);
    const sub = fyP < split ? 0 : 1;
    const b2 = band * 2 + sub;
    const fy = sub ? fyP - split : fyP;
    const bh = sub ? P - split : split;
    const bt = hash2(b2, 3, seed);
    const L = 12 + Math.floor(bt * 22);
    // трещины отдельности косые: наклон свой у каждого пласта
    const xo = x + hash2(b2, 4, seed) * L + fy * (hash2(b2, 7, seed) - 0.5) * 1.6;
    const bx = Math.floor(xo / L);
    const fx = xo - bx * L;
    if (fy < 0.9) return hash2(Math.floor(x / 9), b2, seed + 8) > 0.2 ? 0.35 : 1.2;
    if (fx < 0.9 && hash2(bx, b2, seed + 5) > 0.25) return 0.45;
    let s = 1.35 + hash2(bx, b2, seed + 6) * 0.9 + bt * 0.6;
    if (fy < 1.9) s += 0.7;
    else if (fy > bh - 1.2) s -= 0.5;
    if (fx < 1.9) s += 0.3;
    else if (fx > L - 1.3) s -= 0.45;
    s += (noise2(x / 2.4, y / 2.4, seed + 9) - 0.5) * 0.8;
    return s;
  };
}

/** Суглинок тугаев: мягкие слои наносов, вмытая галька, сухие трещины. */
function loamTone(w: number, h: number, seed: number): ToneFn {
  const c = new Cells(w, h, 9, seed + 1, false);
  return (x, y) => {
    const wy = y + (noise1(x / 34, seed) - 0.5) * 12;
    const layer = Math.floor(wy / 7);
    const fy = wy - layer * 7;
    let s = 1.75 + (hash2(layer, 1, seed) - 0.5) * 1.1 + (noise2(x / 3.5, y / 2.5, seed + 2) - 0.5) * 1.0;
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
  const pits = new Cells(w, h, 11, seed + 3, false);
  return (x, y) => {
    const wy = y + (noise1(x / 70, seed) - 0.5) * 18 + x * 0.03;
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
    s += (noise2(x / 3, y / 2, seed + 7) - 0.5) * 0.8;
    // выветренные ямки: тень сверху, блик снизу
    pits.query(x, y);
    if (pits.rnd > 0.86 && pits.f1 < 2.6) s -= 0.9 - Math.max(0, pits.dy) * 0.25;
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
      return { cols: ['#e8dcd0', '#ffeef0', '#fff8ee', '#ffffff', '#c89a8a'], glow: [false, false, false, false, false] };
    default:
      return { cols: [], glow: [] };
  }
}

/** Функция вкраплений зоны (null — без них). */
export function accentFn(zid: ZoneId, w: number, h: number, seed: number): AccentFn | null {
  switch (zid) {
    case 'varzob':
      // мох на гранях (гуще сверху), пятна лишайника
      return (x, y, d, _gx, gy) => {
        if (d < 6) {
          const n = noise2(x / 7, y / 6, seed + 60);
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
          const n = noise2(x / 6, y / 5, seed + 62);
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
      const grains = new Cells(w, h, 38, seed + 72, true);
      return (x, y, d) => {
        if (d < 3 || d > 70) return 0;
        grains.query(x, y);
        const e = grains.f2 - grains.f1;
        const teal = noise2(x / 90, y / 90, seed + 71) > 0.55 ? 2 : 0;
        if (e < 1.6 && noise2(x / 26, y / 26, seed + 70) > 0.52) return (e < 0.6 ? 2 : 1) + teal;
        if (grains.rnd > 0.93 && grains.f1 < 5 && d > 6) {
          const f = grains.dx * 0.5 - grains.dy * 0.8;
          return (f > 0.8 ? 2 : 1) + teal;
        }
        return 0;
      };
    }
    case 'pamir':
      // наледь на боках и снизу, иней, голубые ледяные прожилки
      return (x, y, d, _gx, gy) => {
        if (d < 3 && gy <= 1 && noise2(x / 10, y / 10, seed + 64) > 0.3) return d < 1.3 ? 2 : 1;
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
        const n = noise2(x / 17, y / 13, seed + 80);
        if (n < 0.64) return 0;
        if (n < 0.665) return 1;
        return hash2(x >> 1, y >> 1, seed + 82) > 0.85 ? 3 : 2;
      };
    case 'ruins':
      // патина и сухой мох
      return (x, y, d, _gx, gy) => {
        if (d < 5) {
          const n = noise2(x / 8, y / 6, seed + 90);
          if (n > (gy > 1 ? 0.7 : 0.8) + d * 0.03) return gy > 1 ? 3 : n > 0.85 ? 2 : 1;
        }
        return 0;
      };
    case 'tugai':
      // корни уходят в суглинок, сверху — дёрн
      return (x, y, d, _gx, gy) => {
        if (d < 4 && gy > 1 && noise2(x / 5, y / 4, seed + 95) > 0.5) return 4;
        if (d > 3 && d < 34) {
          const e = Math.abs(noise2(x / 9, y / 17, seed + 96) - 0.5);
          if (e < 0.028 && noise2(x / 40, y / 40, seed + 97) > 0.42) return e < 0.01 ? 2 : 1;
        }
        if (d < 30 && hash2(x >> 1, y >> 1, seed + 98) > 0.995) return 3;
        return 0;
      };
    case 'asht': {
      // соляная корка поверху и потёками по бокам, редкие друзы соли в толще, блёстки
      const salt = new Cells(w, h, 26, seed + 104, true);
      return (x, y, d, _gx, gy) => {
        if (d < 3 && noise2(x / 9, y / 5, seed + 100) > (gy > 1 ? 0.42 : 0.72)) return d < 1.3 ? 3 : 2;
        if (d > 3 && d < 50) {
          salt.query(x, y);
          if (salt.rnd > 0.9) {
            const r = 2 + (salt.rnd - 0.9) * 30;
            if (salt.f1 < r) return salt.dx + salt.dy < 0 ? 4 : 1;
            if (salt.f1 < r + 1) return 5;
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
