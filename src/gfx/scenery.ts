/**
 * Средний план комнаты: деревья, фонари, колонны, юрты, знамёна — крупные предметы позади героя.
 * Рисуются пиксель-артом прямо в задний слой комнаты при запечке, поэтому в кадре ничего не стоят.
 * Места выбираются по хэшу клетки: одна и та же комната всегда выглядит одинаково.
 * Каждый предмет подкрашен дымкой зоны — он читается как фон, а не как платформа или враг.
 */
import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';
import { ZONES, type ZoneId } from '../world/zones';
import { parseRoom, type DecorationDef, type RoomDef } from '../world/room';
import { makeCanvas, mix, rgba } from './canvas';
import { caveCrystal, caveRock } from './cave-scenery';

type C2 = CanvasRenderingContext2D;
type Rnd = (i: number) => number;
type Glow = (dx: number, dy: number, r: number, color: string, a: number, flicker?: number) => void;

export interface Stamp {
  /** Высота и полуширина в пикселях — для проверки, что предмет помещается. */
  h: number;
  hw: number;
  /** Рисование: (0,0) — точка на земле под серединой предмета, y вверх отрицательный. */
  draw(c: C2, r: Rnd, glow: Glow): void;
  /** Висит с потолка: (0,0) — точка крепления, y вниз положительный. */
  hang?: boolean;
  /** Детали, которые светятся и дымкой не подкрашиваются (огонь, лампы). */
  lit?(c: C2, r: Rnd): void;
}

const R = (c: C2, x: number, y: number, w: number, h: number, col: string): void => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** Integer scanline polygons: preserve the sharp pixel silhouette on all zoom levels. */
function facet(c: C2, col: string, points: readonly (readonly [number, number])[]): void {
  c.fillStyle = col;
  const top = Math.floor(Math.min(...points.map(p => p[1])));
  const bottom = Math.ceil(Math.max(...points.map(p => p[1])));
  for (let y = top; y < bottom; y++) {
    const yy = y + .5;
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!, b = points[(i + 1) % points.length]!;
      if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy))
        xs.push(a[0] + (b[0] - a[0]) * (yy - a[1]) / (b[1] - a[1]));
    }
    xs.sort((a,b) => a-b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = Math.ceil(xs[i]! - .5), r = Math.ceil(xs[i+1]! - .5);
      if (r > l) c.fillRect(l, y, r-l, 1);
    }
  }
}

/** Строка шириной от x0 до x1 с тенью справа и бликом слева. */
function row(c: C2, y: number, x0: number, x1: number, base: string, light: string, dark: string, r: Rnd, i: number): void {
  const w = x1 - x0;
  if (w <= 0) return;
  R(c, x0, y, w, 1, base);
  const d = Math.max(1, Math.round(w * (0.28 + r(i) * 0.12)));
  R(c, x1 - d, y, d, 1, dark);
  if (w > 3) R(c, x0 + (r(i + 50) > 0.5 ? 1 : 0), y, Math.max(1, Math.round(w * 0.22)), 1, light);
  // Broad irregular facets instead of a perfectly straight three-colour band.
  const l = Math.ceil(x0 + w * .25), e = Math.floor(x1 - d - 1);
  if (e - l >= 3) {
    const f = r(Math.floor(i / 3) + 490);
    const a = l + Math.floor(f * (e - l - 1));
    const n = Math.max(1, Math.min(e - a, Math.floor(w * .18)));
    R(c, a, y, n, 1, mix(base, f > .52 ? light : dark, .42));
    if (w > 12 && r(i + 173) > .76) R(c, l, y, 1, 1, mix(base, light, .65));
  }
}

// ───────────── деревья ─────────────

/** Ком листвы: свет сверху-слева, тень снизу-справа, рваный край. */
function clump(c: C2, cx: number, cy: number, rad: number, leaf: [string, string, string], r: Rnd, i: number): void {
  const r2 = rad * rad;
  cx = Math.round(cx);
  cy = Math.round(cy);
  // пиксели одного цвета подряд — одним прямоугольником: по точке на fillRect крона дерева стоила миллисекунды
  const shades = [leaf[0], leaf[1], leaf[2], mix(leaf[0],leaf[1],.52), mix(leaf[1],leaf[2],.45)];
  let run = -1;
  let runX = 0;
  const flush = (y: number, x: number): void => {
    if (run < 0) return;
    c.fillStyle = shades[run]!;
    c.fillRect(cx + runX, cy + y, x - runX, 1);
    run = -1;
  };
  for (let y = -rad - 1; y <= rad + 1; y++) {
    for (let x = -rad - 1; x <= rad + 1; x++) {
      const n0 = r(i * 13 + x * 7 + y * 3);
      let col = -1;
      const cluster = r(i * 97 + Math.floor(x / 3) * 23 + Math.floor(y / 3) * 41 + 705);
      const edge = x * x + y * y * 1.25;
      if (edge <= r2 + ((cluster - .5) * 2.6 + (n0 - .5) * .9) * rad) {
        // Small overlapping leaf masses, with coherent shade pockets and occasional leaf glints.
        const n = (-.55*x-.83*y)/Math.max(1,rad) + (cluster-.5)*.68 + (n0-.5)*.2;
        col = n > .46 ? 0 : n > .18 ? 3 : n < -.45 ? 2 : n < -.12 ? 4 : 1;
        if (n0 > .94 && cluster > .55 && n > -.1) col=0;
      }
      if (col !== run) {
        flush(y, x);
        run = col;
        runX = x;
      }
    }
    flush(y, rad + 2);
  }
}

function poplar(h: number, leaf: [string, string, string]): Stamp {
  const hw = Math.round(h * 0.15);
  return {
    h,
    hw,
    draw(c, r) {
      const th = Math.round(h * 0.3);
      R(c, -1, -th, 3, th, '#2a2028');
      R(c, 1, -th, 1, th, '#1a141c');
      for (let y=-th+2;y<-2;y+=4) R(c,-1,y,1,2,'#49383a');
      R(c,-3,-1,7,1,'#2a2028');
      // комья листвы снизу вверх: верхний ложится тенью на нижний
      const n = Math.round(h / 4.5);
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1);
        const rad = 2.5 + (hw - 3) * Math.pow(Math.sin(Math.PI * (0.22 + 0.78 * t)), 0.8);
        clump(c, (r(k) - 0.5) * rad * 0.35, -h * 0.2 - t * (h * 0.78) + rad * 0.3, Math.round(rad), leaf, r, k);
      }
    },
  };
}

/** Чинара: раскидистое дерево с тяжёлой кроной из комьев листвы. */
function chinar(h: number, w: number, leaf: [string, string, string]): Stamp {
  return {
    h,
    hw: w,
    draw(c, r) {
      const th = Math.round(h * 0.42);
      // ствол с развилкой
      for (let k = 0; k < th; k++) {
        const t = k / th;
        const tw = 6 - Math.floor(t * 3);
        const x = Math.round(Math.sin(t * 2) * 2) - tw / 2;
        R(c, x, -k - 1, tw, 1, '#3a2a2a');
        R(c, x + Math.ceil(tw * 0.55), -k - 1, Math.floor(tw * 0.45), 1, '#201618');
        if (k % 6 === 3) R(c, x + 1, -k - 1, 1, 2, '#201618');
        if (k % 5 < 3) R(c, x, -k - 1, 1, 1, '#665047');
        if (k > 3 && r(k+212) > .72) R(c,x+1,-k-1,1,1,'#786257');
      }
      R(c, -5, -2, 10, 2, '#3a2a2a');
      for (let k = 0; k < h * 0.22; k++) {
        R(c, -2 - k * 0.8, -th - k * 0.7, 2, 1, '#2a1e20');
        R(c, 2 + k * 0.9, -th - k * 0.6, 2, 1, '#201618');
      }
      // крона: нижний ряд, середина, макушка
      const ch = h - th;
      const cy = -th - ch * 0.42;
      const rr = Math.round(w * 0.38);
      const n = 9;
      for (let k = 0; k < n; k++) {
        const a = Math.PI * (0.08 + (0.84 * k) / (n - 1));
        const row = k % 3;
        const ex = Math.cos(a) * (w - rr) * (0.75 + r(k + 60) * 0.3);
        const ey = cy + ch * 0.26 - Math.sin(a) * ch * (0.18 + row * 0.16) + (r(k + 80) - 0.5) * 4;
        clump(c, ex, ey, rr - (row === 2 ? 1 : 0) + Math.round(r(k + 70) * 2), leaf, r, k);
      }
      clump(c, -w * 0.2, cy - ch * 0.12, rr + 1, leaf, r, 20);
      clump(c, w * 0.22, cy - ch * 0.2, rr, leaf, r, 21);
      clump(c, 0, -h + rr * 0.9, rr, leaf, r, 22);
    },
  };
}

function pine(h: number, leaf: [string, string, string], snow: string | null): Stamp {
  const k0 = h / 46;
  const tiers = h > 58 ? 5 : 4;
  return {
    h,
    hw: Math.round(5 * k0 + (tiers - 1) * 3 * k0 + 2),
    draw(c, r) {
      R(c, -1, -10, 3, 10, '#241a1e');
      R(c, 1, -10, 1, 10, '#140e12');
      const th = (h - 6) / tiers + 4;
      for (let i = 0; i < tiers; i++) {
        const top = -h + i * ((h - 8 - th) / (tiers - 1));
        const half = (5 + i * 3) * k0;
        for (let k = 0; k < th; k++) {
          const w = .6 + (half * (k + 1)) / th + (r(i*20+k)-.5)*1.4;
          const y = top + k;
          const bend = (r(i+410)-.5)*Math.min(2,half*.23);
          const notch = k > th*.42 && k % 4 === 2 ? Math.min(1.6,w*.18) : 0;
          row(c,y,-w+notch+bend,w-notch*.5+bend,leaf[1],leaf[0],leaf[2],r,i*20+k);
          if (w>5 && k%4===1) R(c,bend-w*.43,y,Math.max(1,Math.floor(w*.44)),1,mix(leaf[1],leaf[0],.55));
          // Snow follows several branch shoulders instead of a uniform cap.
          if (snow && (k<3 || (k===Math.floor(th*.57) && w>4))) {
            const edge = Math.max(1,w*.6);
            R(c,bend-edge*.75,y,Math.max(1,edge*.95),1,mix(snow,leaf[0],k<2?.08:.32));
            if(k>1 && w>5)R(c,bend+w*.12,y,Math.max(1,w*.27),1,mix(snow,leaf[0],.3));
          }
        }
        // зубчатый низ яруса
        for (let x = -half; x < half; x += 3) R(c, x + (r(i * 9 + x) > 0.5 ? 1 : 0), top + th, 2, 1 + (r(i * 5 + x) > 0.6 ? 1 : 0), leaf[2]);
      }
    },
  };
}

function willow(leaf: [string, string, string], H = 66, W = 28): Stamp {
  return {
    h: H,
    hw: W + 2,
    draw(c, r) {
      // изогнутый ствол
      const tn = Math.round(H * 0.56);
      for (let k = 0; k < tn; k++) {
        const x = Math.round(Math.sin(k / 9) * 3) - 2;
        const w = 5 - Math.floor((k / tn) * 2.5);
        R(c, x, -k - 1, w, 1, '#2a2226');
        R(c, x + Math.ceil(w / 2), -k - 1, Math.floor(w / 2), 1, '#1a1418');
      }
      // крона
      const rows = Math.round(H * 0.34);
      const cr = Math.round(W * 0.42);
      for (let k = 0; k < 5; k++) {
        const t = k / 4;
        clump(c, (t - 0.5) * 2 * (W - cr), -H + cr * 0.95 + Math.abs(t - 0.5) * rows * 0.55, cr - (k % 2), leaf, r, k + 40);
      }
      clump(c, 0, -H + cr * 0.8, cr, leaf, r, 46);
      // плакучие пряди
      for (let x = -W + 1; x < W; x += 2) {
        const len = H * 0.2 + r(x + 40) * H * 0.42 - Math.abs(x) * 0.25;
        const y0 = -H + rows * 0.8 + Math.abs(x) * 0.12;
        const col = r(x + 90) > 0.5 ? leaf[1] : leaf[2];
        for (let k=0;k<len;k++) {
          const sway = Math.round(Math.sin(k*.15+x*.21)*1.4);
          const u=x+sway;
          R(c,u,y0+k,1,1,k<3?leaf[0]:col);
          if(k%4===2 && k>2 && r(x*13+k)>.3) {
            const side=r(x+k+190)>.5?1:-1;
            R(c,u+side,y0+k,1,2,k<len*.55?leaf[0]:leaf[1]);
          }
        }
      }
    },
  };
}

function deadTree(h: number, bark: [string, string]): Stamp {
  return {
    h,
    hw: 16,
    draw(c, r) {
      const branch = (x: number, y: number, ang: number, len: number, th: number, depth: number): void => {
        let px = x;
        let py = y;
        for (let k = 0; k < len; k++) {
          px += Math.sin(ang);
          py -= Math.cos(ang);
          ang += (r(depth * 31 + k) - 0.5) * 0.25;
          R(c, px, py, th, 1, bark[0]);
          if (th > 1) R(c, px + th - 1, py, 1, 1, bark[1]);
        }
        if (depth < 3) {
          branch(px, py, ang - 0.5 - r(depth + 3) * 0.4, len * 0.62, Math.max(1, th - 1), depth + 1);
          branch(px, py, ang + 0.45 + r(depth + 7) * 0.4, len * 0.55, Math.max(1, th - 1), depth + 1);
        }
      };
      branch(-1, 0, (r(1) - 0.5) * 0.3, h * 0.42, 3, 0);
    },
  };
}

// ───────────── камень ─────────────

function boulder(top: string | null, stone: [string, string, string]): Stamp {
  return {
    h: 14,
    hw: 14,
    draw(c, r) {
      const [light,mid,dark] = stone;
      const peak = -13 + Math.floor(r(1)*3);
      const split = -3 + Math.floor(r(2)*6);
      const shoulder = -7 + Math.floor(r(3)*3);
      facet(c,dark,[[-14,0],[-13,-5],[-10,shoulder],[-5,peak+1],[split,peak],[8,peak+3],[12,-5],[14,0]]);
      facet(c,mid,[[-13,-1],[-12,-5],[-9,shoulder],[-5,peak+2],[split,peak+1],[5,-8],[4,-1]]);
      facet(c,light,[[-11,-5],[-8,shoulder],[-5,peak+2],[split,peak+1],[5,-8],[-3,-6]]);
      facet(c,mix(mid,dark,.44),[[split,peak+1],[8,peak+4],[11,-5],[13,-1],[4,-1],[5,-8]]);
      facet(c,mix(mid,light,.35),[[-12,-4],[-7,-6],[-3,-5],[0,-2],[-6,-1],[-12,-1]]);
      facet(c,dark,[[-4,-7],[0,-8],[4,-5],[5,-4],[0,-6],[-2,-6]]);
      if(top) {
        facet(c,top,[[-10,shoulder],[-5,peak+1],[split,peak],[7,peak+3],[4,-8],[0,-9],[-4,-7],[-7,-8]]);
        facet(c,mix(top,mid,.35),[[-10,shoulder],[-6,-8],[-3,-7],[0,-9],[2,-7],[-5,-6]]);
      }
      R(c,-12,-1,5,1,dark);
      R(c,8,-1,5,1,dark);
    },
  };
}

function stalagmite(h: number, stone: [string, string, string]): Stamp {
  return {
    h,
    hw: 8,
    draw(c, r) {
      for (let k = 0; k < h; k++) {
        const t = k / h;
        const w = 0.5 + 7 * Math.pow(t, 1.6) + (r(k) - 0.5) * 1.2;
        row(c, -h + k, -w, w, stone[1], stone[0], stone[2], r, k);
      }
    },
  };
}

function column(h: number, broken: boolean, stone: [string, string, string], w = 4): Stamp {
  return {
    h,
    hw: w + 3,
    draw(c, r) {
      R(c, -w - 3, -3, w * 2 + 6, 3, stone[1]);
      R(c, -w - 3, -3, w * 2 + 6, 1, stone[0]);
      R(c, -w - 2, -5, w * 2 + 4, 2, stone[2]);
      const top = -h + (broken ? 0 : 5);
      for (let y = top; y < -5; y++) {
        // каннелюры: чередование света и тени
        for (let x = -w; x < w; x++) {
          if (broken && y < top + 7 && r(x + 20) * 8 > y - top + (x + w) * 0.4) continue;
          R(c, x, y, 1, 1, x === -w ? stone[0] : x >= w - 2 ? stone[2] : (x & 1) === 0 ? stone[1] : stone[0]);
        }
        if (y >= top + 8 && r(y+300)>.9) {
          const x=-w+Math.floor(r(y)*(w*2-2));
          R(c,x,y,2,1,stone[2]);
          R(c,x+1,y+1,1,1,mix(stone[1],stone[2],.65));
        }
      }
      // барабаны колонны
      for (let y = -5 - 14; y > top + 4; y -= 14) R(c, -w, y, w * 2, 1, stone[2]);
      if (!broken) {
        R(c, -w - 2, -h + 2, w * 2 + 4, 3, stone[1]);
        R(c, -w - 3, -h, w * 2 + 6, 2, stone[0]);
        R(c, w - 1, -h + 2, 3, 3, stone[2]);
      }
    },
  };
}

function arch(stone: [string, string, string]): Stamp {
  const col = column(52, false, stone, 5);
  return {
    h: 84,
    hw: 34,
    draw(c, r, glow) {
      c.save();
      c.translate(-25, 0);
      col.draw(c, r, glow);
      c.translate(50, 0);
      col.draw(c, (i) => r(i + 500), glow);
      c.restore();
      // свод: полукольцо, с одной стороны обрушено
      for (let a = 0; a <= 96; a++) {
        const an = Math.PI * (a / 96);
        if (a > 66 && r(a) > 0.25 + (96 - a) * 0.02) continue;
        for (let t = 0; t < 7; t++) {
          const rad = 22 + t;
          R(c, -Math.cos(an) * rad, -52 - Math.sin(an) * rad, 1, 1, t >= 5 ? stone[0] : t === 0 ? stone[2] : a % 12 === 0 ? stone[2] : stone[1]);
        }
      }
      R(c, -2, -83, 4, 6, stone[0]);
      R(c, 1, -83, 1, 6, stone[2]);
      for(let j=1;j<7;j++) {
        const ang=Math.PI*j/10;
        const x=-Math.cos(ang)*25, y=-52-Math.sin(ang)*25;
        R(c,x,y,1,2,mix(stone[0],stone[1],.35));
      }
    },
  };
}

function statue(stone: [string, string, string], lamp: string): Stamp {
  return {
    h: 42,
    hw: 8,
    draw(c, r, glow) {
      R(c, -8, -8, 16, 8, stone[1]);
      R(c, -8, -8, 16, 1, stone[0]);
      R(c, 4, -7, 4, 7, stone[2]);
      // фигура в халате
      for (let k = 0; k < 22; k++) {
        const w = 3 + k * 0.12 + (k > 16 ? 1 : 0);
        row(c, -30 + k, -w, w, stone[1], stone[0], stone[2], r, k);
      }
      R(c, -2, -35, 4, 5, stone[1]);
      R(c, -2, -35, 1, 5, stone[0]);
      R(c, -1, -33, 2, 1, stone[2]);
      for(let y=-27;y<-10;y+=4) {
        R(c,-2,y,1,3,mix(stone[0],stone[1],.35));
        R(c,2,y+1,1,2,stone[2]);
      }
      R(c, -3, -37, 6, 2, stone[2]); // чалма
      // поднятая рука с чароғом
      R(c, 3, -29, 2, 1, stone[1]);
      R(c, 5, -33, 1, 5, stone[1]);
      glow(5.5, -36, 22, lamp, 0.3, 0.2);
    },
    lit(c) {
      R(c, 4, -37, 3, 3, lamp);
      R(c, 5, -36, 1, 1, '#ffffff');
    },
  };
}

function cairn(stone: [string, string, string], snow: string | null): Stamp {
  return {
    h: 24,
    hw: 10,
    draw(c, r) {
      let y = 0;
      for (let i = 0; i < 5; i++) {
        const w = 9 - i * 1.7 + r(i) * 1.5;
        const hh = 5 - (i > 2 ? 1 : 0);
        const ox = (r(i + 10) - 0.5) * 3;
        for (let k=0;k<hh;k++) {
          const l=Math.max(-10,ox-w+(k===0?2:k===hh-1?1:0));
          const rr=Math.min(10,ox+w-(k===0?1:k===hh-1?2:0));
          row(c,y-hh+k,l,rr,k===hh-1?mix(stone[1],stone[2],.55):stone[1],stone[0],stone[2],r,i*8+k);
          if(k===1 && w>3)R(c,Math.max(-9,Math.round(ox-w*.45)),y-hh+k,2,1,mix(stone[0],stone[1],.3));
        }
        y -= hh;
        if (snow && i === 4) R(c, ox - w + 1, y, w * 2 - 2, 1, snow);
      }
    },
  };
}

// ───────────── город ─────────────

function lamp(color: string): Stamp {
  return {
    h: 48,
    hw: 9,
    draw(c, _r, glow) {
      R(c, -1, -46, 2, 46, '#2a2440');
      R(c, 0, -46, 1, 46, '#15101f');
      R(c, -2, -3, 4, 3, '#2a2440');
      // изогнутый кронштейн
      R(c, -1, -48, 6, 1, '#2a2440');
      R(c, 5, -47, 2, 1, '#2a2440');
      R(c, 4, -46, 5, 2, '#1a1428');
      glow(6.5, -42, 54, color, 0.5, 0.05);
    },
    lit(c) {
      R(c, 5, -44, 3, 1, color);
      R(c, 6, -44, 1, 1, '#ffffff');
    },
  };
}

function tank(): Stamp {
  return {
    h: 34,
    hw: 13,
    draw(c, r) {
      for (const x of [-10, -3, 3, 9]) R(c, x, -14, 1, 14, '#1c1630');
      R(c, -11, -8, 22, 1, '#1c1630');
      for (let k = 0; k < 15; k++) row(c, -29 + k, -12, 12, '#3a2e58', '#54447a', '#221a38', r, k);
      R(c, -12, -24, 24, 1, '#1c1630');
      R(c, -12, -18, 24, 1, '#1c1630');
      for (let k = 0; k < 5; k++) R(c, -12 + k * 2.4, -34 + k, 24 - k * 4.8, 1, k === 0 ? '#54447a' : '#2e2448');
      for(const yy of [-25,-19]) for(let x=-10;x<10;x+=5) {
        R(c,x,yy,1,1,'#77658f');
        R(c,x,yy+1,1,1,'#251d39');
      }
      for(let k=0;k<7;k++) R(c,-8,-28+k,1,1,k<4?'#796a99':'#5a4975');
      R(c,-7,-32,14,1,'#514369');
      // лесенка
      R(c, 9, -29, 1, 29, '#54447a');
      for (let y = -27; y < 0; y += 4) R(c, 9, y, 3, 1, '#54447a');
    },
  };
}

function billboard(neon: string): Stamp {
  return {
    h: 40,
    hw: 21,
    draw(c, r, glow) {
      R(c, -14, -22, 2, 22, '#1c1630');
      R(c, 12, -22, 2, 22, '#1c1630');
      for (let y = -20; y < -2; y += 6) {
        R(c, -13, y, 26, 1, '#1c1630');
      }
      R(c, -20, -40, 40, 19, '#120c22');
      R(c, -19, -39, 38, 17, '#1e1638');
      // Framed local poster: stylized ridge / street skyline and a small pictogram.
      const ink=mix(neon,'#1e1638',.52), paper='#34264a';
      R(c,-17,-37,17,12,paper);
      facet(c,ink,[[-16,-27],[-12,-33],[-9,-30],[-5,-35],[-1,-27]]);
      facet(c,mix(neon,'#1e1638',.73),[[-16,-26],[-12,-31],[-8,-28],[-5,-33],[-1,-26]]);
      R(c,-3,-36,2,2,'#b79690');
      for(let i=0;i<3;i++){
        R(c,3,-35+i*4,8+Math.floor(r(i)*7),1,i===0?ink:'#665275');
        if(i===0)R(c,3,-34,5,1,ink);
      }
      R(c,2,-25,14,1,'#493456');
      R(c,-18,-38,36,1,'#534061');
      glow(0, -30, 46, neon, 0.32, 0.25);
    },
    lit(c) {
      c.fillStyle = neon;
      c.fillRect(-20, -40, 40, 1);
      c.fillRect(-20, -22, 40, 1);
      c.fillRect(-20, -40, 1, 19);
      c.fillRect(19, -40, 1, 19);
    },
  };
}

// ───────────── озеро ─────────────

function rack(): Stamp {
  return {
    h: 26,
    hw: 15,
    draw(c, r) {
      R(c, -13, -24, 2, 24, '#3a2a22');
      R(c, 11, -24, 2, 24, '#3a2a22');
      R(c, -15, -24, 30, 1, '#5a4030');
      R(c, -15, -23, 30, 1, '#2a1c16');
      R(c,-13,-20,2,1,'#7a6046');
      R(c,11,-20,2,1,'#7a6046');
      for(let y=-17;y<-2;y+=4){R(c,-13,y,1,2,'#6a4c38');R(c,11,y,1,2,'#6a4c38');}
      for (let x = -10; x <= 8; x += 4) {
        const len = 5 + Math.floor(r(x + 20) * 4);
        R(c, x, -22, 1, 2, '#2a1c16');
        R(c, x - 1, -20, 3, len, '#8ab0b0');
        R(c, x, -20, 1, len, '#c8e4e0');
        R(c, x - 1, -20 + len, 3, 1, '#4a6a70');
      }
    },
  };
}

function boat(): Stamp {
  return {
    h: 10,
    hw: 18,
    draw(c, r) {
      // Open wooden hull, bowed gunwale, internal ribs and two thwarts.
      const tip=Math.floor(r(1)*2);
      facet(c,'#241b19',[[-18,-9],[-12,-8],[11,-8],[17,-10+tip],[15,-4],[9,-1],[-9,-1],[-15,-4]]);
      facet(c,'#6b4d37',[[-16,-8],[-11,-7],[11,-7],[16,-9+tip],[14,-4],[8,-2],[-8,-2],[-14,-4]]);
      facet(c,'#352821',[[-16,-8],[-11,-7],[11,-7],[15,-8+tip],[11,-4],[-10,-4]]);
      facet(c,'#a17b53',[[-17,-9],[-12,-8],[11,-8],[17,-10+tip],[16,-9+tip],[11,-7],[-12,-7]]);
      for(const x of [-8,3]) {
        R(c,x,-7,3,2,'#95724c');
        R(c,x,-6,3,1,'#65452f');
      }
      R(c,-12,-3,23,1,'#493022');
      for(const x of [-9,-3,4,10])R(c,x,-3,1,1,'#a37a51');
    },
  };
}

function lantern(color: string): Stamp {
  return {
    h: 32,
    hw: 6,
    draw(c, _r, glow) {
      R(c, -1, -30, 2, 30, '#2a2226');
      R(c, -1, -31, 6, 1, '#2a2226');
      R(c, 4, -30, 1, 3, '#1a1418');
      R(c, 2, -27, 5, 7, mix(color, '#000000', 0.45));
      glow(4.5, -24, 40, color, 0.5, 0.12);
    },
    lit(c) {
      R(c, 3, -26, 3, 5, color);
      R(c, 4, -25, 1, 3, '#ffffff');
    },
  };
}

/** Водоросли: несколько стеблей, изогнутых течением. */
function kelp(h: number, col: [string, string, string]): Stamp {
  return {
    h,
    hw: 8,
    draw(c, r) {
      for (let s = 0; s < 3; s++) {
        const x0 = (s - 1) * 4 + (r(s) - 0.5) * 3;
        const hh = h * (0.55 + r(s + 5) * 0.45);
        const ph = r(s + 9) * 6;
        for (let k = 0; k < hh; k++) {
          const x = x0 + Math.sin(k / 5 + ph) * (1.5 + k * 0.03);
          R(c, x, -k - 1, 2, 1, k % 7 < 4 ? col[1] : col[2]);
          if (k % 6 === 2 && k < hh - 3) R(c, x + (k % 12 < 6 ? 2 : -2), -k - 2, 2, 2, col[0]);
        }
      }
    },
  };
}

// ───────────── пещеры ─────────────

function bigCrystal(colors: [string, string, string], glowCol: string, k0 = 1): Stamp {
  return {
    h: Math.round(48 * k0),
    hw: Math.round(17 * k0),
    draw(c, r, glow) {
      const shard = (x: number, hh: number, w: number, lean: number): void => {
        hh *= k0;
        w *= k0;
        x *= k0;
        for (let k = 0; k < hh; k++) {
          const t = k / hh;
          const ww = t < 0.2 ? (w * t) / 0.2 : w * (1 - (t - 0.2) * 0.25);
          const cx = x + lean * (1 - t) * hh * 0.5;
          R(c, cx - ww, -hh + k, ww * 2, 1, colors[1]);
          R(c, cx - ww, -hh + k, Math.max(1, ww * 0.6), 1, colors[0]);
          R(c, cx + ww * 0.3, -hh + k, Math.max(1, ww * 0.7), 1, colors[2]);
          if (r(k + x * 3) > 0.9) R(c, cx - ww * 0.2, -hh + k, 1, 1, '#ffffff');
        }
      };
      shard(-8, 24 + r(1) * 8, 3, -0.3);
      shard(7, 20 + r(2) * 8, 3, 0.35);
      shard(0, 38 + r(3) * 8, 4, 0.05);
      shard(-3, 14, 2.5, -0.5);
      shard(4, 12, 2.5, 0.6);
      glow(0, -20 * k0, 60 * k0, glowCol, 0.5, 0.12);
    },
  };
}

function bigMushroom(cap: [string, string, string], glowCol: string, k0 = 1): Stamp {
  const sh = Math.round(20 * k0);
  const cw = 12 * k0;
  const ch = Math.round(9 * k0);
  return {
    h: sh + ch + 1,
    hw: Math.round(cw) + 1,
    draw(c, r, glow) {
      const sw = k0 > 1.3 ? 4 : 3;
      for (let k = 0; k < sh; k++) {
        const x = -Math.floor(sw / 2) + Math.round(Math.sin(k / 6) * 1.5);
        R(c, x, -k - 1, sw, 1, k % 5 === 0 ? '#8a80a8' : '#b8b0d0');
        R(c, x + sw - 1, -k - 1, 1, 1, '#6a608a');
      }
      for (let k = 0; k < ch; k++) {
        const w = cw * Math.sqrt(1 - Math.pow(1 - (k + 1) / ch, 2));
        row(c, -sh - ch - 1 + k, -w, w, cap[1], cap[0], cap[2], r, k);
      }
      for (let x = -Math.round(cw) + 2; x <= cw - 2; x += 2) R(c, x, -sh - 1, 1, 1 + Math.floor(r(x + 20) * 3), cap[2]);
      for(let i=0;i<5;i++){
        const k=2+Math.floor(r(i+121)*Math.max(1,ch-4));
        const width=cw*Math.sqrt(1-Math.pow(1-(k+1)/ch,2));
        const x=Math.round((r(i+193)-.5)*width*1.35);
        R(c,x,-sh-ch-1+k,1+(i%2),1,mix(cap[0],'#ffffff',.48));
      }
      for(let x=-Math.floor(cw*.7);x<cw*.7;x+=3) R(c,x,-sh-2,1,1,mix(cap[0],cap[2],.45));
      glow(0, -sh, 44 * k0, glowCol, 0.45, 0.1);
    },
  };
}

// ───────────── Памир ─────────────

function flags(): Stamp {
  const cols = ['#4a7ad8', '#f0f4ff', '#d8483a', '#4aa85a', '#e8c040'];
  return {
    h: 46,
    hw: 27,
    draw(c) {
      R(c, -24, -46, 2, 46, '#3a3240');
      R(c, -23, -46, 1, 46, '#221c28');
      R(c, -26, -3, 6, 3, '#4a5068');
      // верёвка провисает к колышку
      for (let k = 0; k <= 46; k++) {
        const t = k / 46;
        const x = -23 + k;
        const y = -45 + t * 39 + Math.sin(t * Math.PI) * 7;
        R(c, x, y, 1, 1, '#2a2430');
        if (k % 5 === 2 && k < 44) {
          const col = cols[Math.floor(k / 5) % 5]!;
          R(c, x - 1, y + 1, 3, 4, col);
          R(c, x + 1, y + 1, 1, 4, mix(col, '#000000', 0.3));
          R(c, x - 1, y + 5, 1, 1, col);
        }
      }
      R(c, 23, -6, 1, 6, '#3a3240');
    },
  };
}

function yurt(): Stamp {
  return {
    h: 30,
    hw: 24,
    draw(c, r, glow) {
      // стены
      for (let k = 0; k < 14; k++) row(c, -14 + k, -22, 22, '#b8b0a0', '#e0d8c8', '#7a7468', r, k);
      // узорный пояс
      for (let x = -22; x < 22; x += 4) {
        R(c, x, -14, 2, 2, '#b83a2a');
        R(c, x + 2, -13, 2, 1, '#2a4a8a');
      }
      // купол
      for (let k = 0; k < 14; k++) {
        const w = 5 + 18 * Math.sin((Math.PI / 2) * ((k + 1) / 14));
        row(c, -28 + k, -w, w, '#c8c0b0', '#f0e8d8', '#8a8478', r, k + 30);
      }
      R(c, -4, -30, 8, 2, '#5a4030');
      // стяжки
      for (const x of [-12, 0, 12]) for (let k = 0; k < 13; k++) R(c, x * (0.3 + (0.7 * k) / 13), -28 + k, 1, 1, '#7a7468');
      // Felt seams, woven belt and the wooden doorway surround.
      for(let x=-20;x<20;x+=5) {
        R(c,x,-9,1,7,'#969082');
        R(c,x+1,-8,1,4,'#c8c0b2');
      }
      R(c,-22,-5,44,1,'#8a8072');
      for(let x=-20;x<20;x+=4)R(c,x,-4,2,1,'#aa6855');
      R(c,-5,-13,10,1,'#8a5441');
      R(c,-5,-12,1,12,'#79503c');
      R(c,4,-12,1,12,'#79503c');
      // вход
      R(c, -4, -12, 8, 12, '#2a1810');
      glow(0, -6, 36, '#ffb060', 0.45, 0.2);
    },
    lit(c) {
      R(c, -3, -11, 6, 11, '#ffb060');
      R(c, -2, -9, 4, 9, '#ffe0a0');
      R(c, -3, -12, 6, 1, '#b83a2a');
    },
  };
}

// ───────────── Гиссар ─────────────

function banner(cloth: [string, string], emblem: string): Stamp {
  return {
    h: 56,
    hw: 9,
    draw(c, r) {
      R(c, -1, -52, 2, 52, '#2a1c1e');
      R(c, 0, -52, 1, 52, '#160c0e');
      R(c, -1, -56, 2, 4, '#8a8088');
      R(c, 0, -57, 1, 1, '#c8c0c8');
      R(c, -1, -50, 9, 1, '#2a1c1e');
      for (let k = 0; k < 26; k++) {
        const w = 7 - (k > 21 && r(k) > 0.4 ? Math.floor(r(k + 9) * 4) : 0);
        R(c, 1, -49 + k, w, 1, cloth[0]);
        R(c, 1 + Math.max(0,w-2),-49+k,Math.min(2,w),1,cloth[1]);
        if(w>4 && k%6!==0) R(c,2,-49+k,1,1,mix(cloth[0],emblem,.24));
        if(w>5 && k%7<3)R(c,4,-49+k,1,1,mix(cloth[0],cloth[1],.38));
      }
      // знак: ромб
      R(c, 4, -42, 1, 5, emblem);
      R(c, 3, -41, 3, 3, emblem);
      R(c, 2, -40, 5, 1, emblem);
    },
  };
}

function brazier(): Stamp {
  return {
    h: 22,
    hw: 7,
    draw(c, _r, glow) {
      R(c, -5, -10, 1, 10, '#2a2024');
      R(c, 4, -10, 1, 10, '#2a2024');
      R(c, -1, -9, 2, 9, '#1a1216');
      R(c, -6, -13, 12, 3, '#3a2c30');
      R(c, -6, -13, 12, 1, '#5a4448');
      R(c, -5, -10, 10, 1, '#1a1216');
      glow(0, -17, 58, '#ff7a2a', 0.6, 0.45);
    },
    lit(c) {
      R(c, -4, -15, 8, 2, '#ff5a1a');
      R(c, -3, -17, 6, 2, '#ff8a2a');
      R(c, -2, -19, 3, 2, '#ffc040');
      R(c, -1, -21, 2, 2, '#ffe890');
      R(c, 2, -18, 1, 1, '#ffc040');
    },
  };
}

function spears(): Stamp {
  return {
    h: 36,
    hw: 11,
    draw(c) {
      R(c, -9, -14, 1, 14, '#2a1c1e');
      R(c, 8, -14, 1, 14, '#2a1c1e');
      R(c, -10, -15, 20, 1, '#3a2c30');
      for (const [x, lean] of [
        [-6, 0.08],
        [0, -0.04],
        [5, 0.1],
      ] as const) {
        for (let k = 0; k < 32; k++) R(c, x + lean * k, -k - 1, 1, 1, '#4a3a3e');
        R(c, x + lean * 32 - 1, -35, 3, 2, '#8a8088');
        R(c, x + lean * 34, -37, 1, 2, '#c8c0c8');
      }
      // круглый щит
      for (let k = 0; k < 9; k++) {
        const w = 4.5 * Math.sqrt(1 - Math.pow((k - 4) / 4.5, 2));
        R(c, -w, -11 + k, w * 2, 1, k < 3 ? '#7a1a24' : '#5a1018');
      }
      R(c, -1, -8, 2, 2, '#d8a84a');
    },
  };
}

function fence(): Stamp {
  return {
    h: 13,
    hw: 19,
    draw(c, r) {
      for (const x of [-17, -6, 5, 16]) {
        const hh = 11 + Math.floor(r(x + 30) * 3);
        R(c, x, -hh, 2, hh, '#3a2a22');
        R(c, x, -hh, 1, hh, '#5a4030');
      }
      R(c, -18, -9, 36, 1, '#4a3428');
      R(c, -18, -5, 36, 1, '#3a2a22');
      R(c,-18,-8,36,1,'#39291f');
      R(c,-18,-4,36,1,'#2e211b');
      for(const x of [-17,-6,5,16]) {
        R(c,x,-9,1,1,'#a47b50');
        R(c,x,-5,1,1,'#8f6b49');
      }
    },
  };
}

/** Стог сена с жердью. */
function haystack(): Stamp {
  return {
    h: 24,
    hw: 15,
    draw(c, r) {
      for (let k = 0; k < 22; k++) {
        const w = 3 + 11 * Math.sin((Math.PI / 2) * Math.min(1, (k + 1) / 15));
        row(c, -22 + k, -w, w, '#d8b860', '#f4dc90', '#9a7a38', r, k);
      }
      R(c, 0, -26, 1, 5, '#5a4030');
      for (let k=0;k<22;k++) {
        const y=-3-Math.round(r(k+9)*13);
        const half=3+11*Math.sin(Math.PI*.5*Math.min(1,(y+23)/15));
        const x=Math.round((r(k)-.5)*Math.max(2,half*1.5));
        R(c,x,y,1,2,k%3===0?'#eed288':'#aa843c');
        if(k%4===0)R(c,x+1,y-1,1,1,'#f4dc90');
      }
    },
  };
}

// ───────────── с потолка ─────────────

function vines(h: number, col: [string, string, string]): Stamp {
  return {
    h,
    hw: 8,
    hang: true,
    draw(c, r) {
      for (let s = 0; s < 5; s++) {
        let x = (s - 2) * 3 + (r(s) - 0.5) * 2;
        const len = h * (0.35 + r(s + 5) * 0.65);
        for (let k = 0; k < len; k++) {
          x += (r(s * 40 + k) - 0.5) * 0.7;
          R(c, x, k, 1, 1, k % 5 < 3 ? col[1] : col[2]);
          if (k % 4 === 1) R(c, x + (r(s * 9 + k) > 0.5 ? 1 : -1), k, 1, 1, col[0]);
        }
        R(c, x - 1, len, 3, 2, col[0]);
      }
    },
  };
}

function stalactite(h: number, stone: [string, string, string]): Stamp {
  return {
    h,
    hw: 8,
    hang: true,
    draw(c, r) {
      for (let k = 0; k < h; k++) {
        const w = 0.5 + 7 * Math.pow(1 - k / h, 1.6) + (r(k) - 0.5) * 1.2;
        row(c, k, -w, w, stone[1], stone[0], stone[2], r, k);
      }
      // спутник поменьше
      const h2 = Math.round(h * 0.45);
      for (let k = 0; k < h2; k++) {
        const w = 0.5 + 3 * Math.pow(1 - k / h2, 1.4);
        row(c, k, 6 - w, 6 + w, stone[1], stone[0], stone[2], r, k + 90);
      }
    },
  };
}

function chainLamp(h: number, color: string): Stamp {
  return {
    h,
    hw: 4,
    hang: true,
    draw(c, _r, glow) {
      for (let k = 0; k < h - 8; k++) R(c, k % 4 < 2 ? 0 : 1, k, 1, 1, k % 2 ? '#4a4460' : '#221c30');
      R(c, -1, h - 9, 4, 1, '#221c30');
      R(c, -2, h - 8, 6, 7, mix(color, '#000000', 0.5));
      R(c, -1, h - 1, 4, 1, '#221c30');
      glow(1, h - 4, 44, color, 0.5, 0.15);
    },
    lit(c) {
      R(c, -1, h - 7, 4, 5, color);
      R(c, 0, h - 6, 2, 3, '#ffffff');
    },
  };
}

function hangBanner(h: number, cloth: [string, string], emblem: string): Stamp {
  return {
    h,
    hw: 7,
    hang: true,
    draw(c, r) {
      R(c, -7, 0, 14, 2, '#2a1c1e');
      for (let k = 0; k < h - 2; k++) {
        // раздвоенный низ
        const cutw = k > h - 9 ? Math.max(0, k - (h - 9)) * 0.7 : 0;
        R(c, -5, 2 + k, 10, 1, cloth[0]);
        R(c, 2, 2 + k, 3, 1, cloth[1]);
        if (cutw > 0) c.clearRect(Math.round(-cutw), 2 + k, Math.round(cutw * 2), 1);
        if (k > h - 12 && r(k) > 0.7) c.clearRect(-5, 2 + k, 1, 1);
      }
      const ey = Math.round(h * 0.3);
      R(c, 0, ey, 1, 7, emblem);
      R(c, -1, ey + 1, 3, 5, emblem);
      R(c, -2, ey + 2, 5, 3, emblem);
      R(c, -3, ey + 3, 7, 1, emblem);
    },
  };
}

/** Нити светляков: тонкие пряди со светящейся каплей на конце. */
function threads(h: number, color: string): Stamp {
  return {
    h,
    hw: 8,
    hang: true,
    draw(c, r, glow) {
      for (let s = 0; s < 4; s++) {
        const x = (s - 1.5) * 4 + (r(s) - 0.5) * 2;
        const len = Math.round(h * (0.4 + r(s + 5) * 0.6));
        for (let k = 0; k < len; k++) if (k % 3 !== 2) R(c, x, k, 1, 1, mix(color, '#141030', 0.6));
        R(c, x, len, 1, 2, color);
        R(c, x, len + 1, 1, 1, '#ffffff');
        if (s % 2 === 0) glow(x, len, 16, color, 0.4, 0.2);
      }
    },
  };
}

// ───────────── новые предметы среднего плана ─────────────

/** Мазар: горка камней, шест с рогами архара и лоскутами — святое место у дороги. */
function mazar(stone: [string, string, string], snow: string | null): Stamp {
  return {
    h: 44,
    hw: 13,
    draw(c, r) {
      for (let k = 0; k < 9; k++) {
        const w = 12 - k * 0.9 + (r(k) - 0.5) * 2;
        row(c, -9 + k, -w, w, stone[1], k < 2 && snow ? snow : stone[0], stone[2], r, k);
      }
      for (let i = 0; i < 6; i++) R(c, -10 + i * 4 + Math.floor(r(i + 9) * 2), -4 - Math.floor(r(i + 20) * 3), 2, 1, stone[2]);
      R(c, -1, -40, 2, 32, '#5a4030');
      R(c, 0, -40, 1, 32, '#2e2018');
      // рога: две спирали наружу
      for (const dir of [-1, 1]) {
        for (let t = 0; t <= 22; t++) {
          const a = Math.PI * 0.5 - t * 0.2;
          const rr = 1.5 + t * 0.26;
          const x = dir * (2 + Math.cos(a) * rr + t * 0.12);
          const y = -38 - Math.sin(a) * rr * 0.9;
          R(c, x, y, t < 12 ? 2 : 1, t < 8 ? 2 : 1, t % 3 === 0 ? '#a89878' : '#e8dcc0');
        }
      }
      // лоскуты на шесте
      const cloth = ['#d83a3a', '#f4ecd8', '#3a6ac8', '#e8c040'];
      for (let i = 0; i < 4; i++) {
        const y = -32 + i * 5;
        const len = 3 + Math.floor(r(i + 40) * 3);
        R(c, 1, y, len, 1, cloth[i]!);
        R(c, 1 + len - 1, y + 1, 1, 2, cloth[i]!);
      }
    },
  };
}

/** Каменный дом с плоской крышей: торчат балки, в окошке свет. */
function stoneHut(stone: [string, string, string], roof: string): Stamp {
  return {
    h: 30,
    hw: 22,
    draw(c, r, glow) {
      for (let y = -20; y < 0; y++) {
        const course = Math.floor((y + 20) / 4);
        for (let x = -18; x < 18; x += 1) {
          const bx = Math.floor((x + 18 + (course & 1) * 3) / 6);
          const seam = (y + 20) % 4 === 0 || (x + 18 + (course & 1) * 3) % 6 === 0;
          const block=r(bx*7+course*13);
          const color=block>.64?mix(stone[1],stone[0],.30):block<.24?mix(stone[1],stone[2],.26):stone[1];
          const relief=(y+20)%4===1?mix(color,stone[0],.28):color;
          R(c,x,y,1,1,seam?stone[2]:x < -14?mix(relief,stone[0],.35):relief);
        }
      }
      R(c, 14, -20, 4, 20, stone[2]);
      // крыша-настил с глиной и балками
      R(c, -21, -23, 42, 3, '#5a4030');
      R(c, -21, -23, 42, 1, '#8a6a48');
      for (let x = -20; x < 21; x += 5) R(c, x, -20, 2, 1, '#3a2818');
      R(c, -19, -26, 38, 3, roof);
      R(c, -17, -27, 30, 1, roof);
      for(let x=-17;x<17;x+=3) {
        const d=Math.floor(r(x+713)*2);
        R(c,x,-26+d,2,1,mix(roof,stone[2],.25));
      }
      R(c,-14,-13,10,1,mix(stone[0],stone[1],.45));
      R(c,3,-15,8,1,mix(stone[0],stone[1],.4));
      R(c,3,-9,8,1,stone[2]);
      // дверь и окно
      R(c, -12, -12, 7, 12, '#2a1c14');
      R(c, -12, -13, 7, 1, '#5a4030');
      R(c, 4, -14, 6, 5, '#1a120c');
      glow(7, -12, 34, '#ffb060', 0.4, 0.2);
    },
    lit(c) {
      R(c, 5, -13, 4, 3, '#ffb060');
      R(c, 5, -13, 2, 1, '#ffe0a0');
    },
  };
}

// A low shepherd’s shelter rather than a prefab building: the samovar stands
// in the open recess, under a flat snow-covered roof with visible timber ends.
function kishlakShelter(stone: [string, string, string]): Stamp {
  return {
    h: 54,
    hw: 55,
    draw(c, r, glow) {
      R(c, -50, -41, 99, 41, stone[2]);
      for (let j = 0; j < 8; j++) {
        const y = -39 + 5 * j;
        for (let x = -49 + (j % 2) * 4; x < 49; x += 8) {
          const px = x < -48 ? -48 : x, w = Math.min(7, 49 - px);
          R(c, px, y, w, 4, mix(stone[1], stone[0], 0.16 + r(x + 71 * j) * 0.23));
          R(c, px, y, w, 1, mix(stone[1], stone[0], 0.47));
        }
      }
      R(c, -32, -35, 66, 35, '#262735');
      R(c, -28, -32, 59, 32, '#302e3d');
      R(c, -25, -1, 51, 1, '#6a4f48');
      for (const x of [-36, 35]) {
        R(c, x, -41, 6, 40, '#5b3d34');
        R(c, x, -41, 2, 40, '#a17556');
        R(c, x - 1, -27, 8, 2, '#bf9470');
        R(c, x - 2, -4, 10, 4, stone[1]);
      }
      // A narrow woven panel, stitched to the inner purlin, behind the NPCs.
      R(c, 14, -32, 13, 24, '#673747');
      for (let j = 0; j < 4; j++) {
        const y = -30 + j * 6;
        R(c, 16, y, 9, 1, '#bf755d');
        R(c, 19, y + 1, 3, 2, '#d2ab75');
        R(c, 20, y + 3, 1, 1, '#d2ab75');
      }
      for (let x = 14; x < 27; x += 2) R(c, x, -8, 1, 2, '#d2ab75');
      R(c, -55, -47, 110, 5, '#5b3b32');
      R(c, -53, -45, 105, 1, '#a77854');
      for (let x = -50; x <= 50; x += 10) R(c, x, -43, 4, 3, '#382a2e');
      for (let x = -54; x < 53; x += 1) {
        const depth = Math.round(r(x + 271) * 2);
        R(c, x, -51 + depth, 1, 4, '#d9e4f6');
        if (depth < 2) R(c, x, -51 + depth, 1, 1, '#f1f5fc');
      }
      R(c, 29, -54, 9, 6, stone[1]);
      R(c, 28, -54, 10, 2, stone[0]);
      glow(0, -15, 46, '#ffab66', 0.26, 0.18);
    },
  };
}

/** Согдийский алтарь огня: ступенчатый постамент и чаша с пламенем. */
function fireAltar(stone: [string, string, string]): Stamp {
  return {
    h: 36,
    hw: 10,
    draw(c, _r, glow) {
      R(c, -10, -5, 20, 5, stone[1]);
      R(c, -10, -5, 20, 1, stone[0]);
      R(c, -7, -9, 14, 4, stone[1]);
      R(c, -7, -9, 14, 1, stone[0]);
      R(c, -4, -22, 8, 13, stone[1]);
      R(c, -4, -22, 2, 13, stone[0]);
      R(c, 2, -22, 2, 13, stone[2]);
      // резьба: ромбы
      for (let y = -19; y < -11; y += 4) {
        R(c, -1, y, 2, 1, stone[2]);
        R(c, -2, y + 1, 4, 1, stone[2]);
        R(c, -1, y + 2, 2, 1, stone[2]);
      }
      R(c, -8, -26, 16, 4, stone[1]);
      R(c, -8, -26, 16, 1, stone[0]);
      R(c, -7, -23, 14, 1, stone[2]);
      R(c, 7, -9, 3, 4, stone[2]);
      R(c, 4, -26, 4, 4, stone[2]);
      glow(0, -30, 64, '#ff9a3a', 0.6, 0.45);
    },
    lit(c) {
      R(c, -6, -28, 12, 2, '#ff6a1a');
      R(c, -5, -30, 10, 2, '#ff8a2a');
      R(c, -3, -33, 6, 3, '#ffb040');
      R(c, -1, -36, 3, 3, '#ffe890');
      R(c, 3, -32, 1, 2, '#ffc040');
      R(c, -5, -31, 1, 1, '#ffc040');
    },
  };
}

/** Механизм: бронзовая шестерня в каменной раме, ось и противовес на цепи. */
function cogwheel(stone: [string, string, string]): Stamp {
  return {
    h: 40,
    hw: 17,
    draw(c) {
      // рама
      R(c, -16, -36, 4, 36, stone[1]);
      R(c, -16, -36, 1, 36, stone[0]);
      R(c, 12, -36, 4, 36, stone[1]);
      R(c, 15, -36, 1, 36, stone[2]);
      R(c, -17, -38, 34, 3, stone[1]);
      R(c, -17, -38, 34, 1, stone[0]);
      // шестерня
      const cx = 0;
      const cy = -20;
      for (let y = -13; y <= 13; y++)
        for (let x = -13; x <= 13; x++) {
          const d = Math.sqrt(x * x + y * y);
          const a = Math.atan2(y, x);
          const tooth = Math.cos(a * 10) > 0.3;
          if (d > (tooth ? 12.5 : 10.5)) continue;
          if (d < 3) {
            R(c, cx + x, cy + y, 1, 1, d < 1.5 ? '#2a1808' : '#6a4418');
            continue;
          }
          // спицы
          const spoke = Math.abs(Math.sin(a * 3)) < 0.22 && d < 9;
          if (d > 4.5 && d < 8.5 && !spoke) {
            R(c, cx + x, cy + y, 1, 1, '#1e1208');
            continue;
          }
          const lightK = (-x - y) / (d + 0.01);
          R(c, cx + x, cy + y, 1, 1, lightK > 0.5 ? '#e8b85a' : lightK < -0.4 ? '#7a5020' : '#b8843a');
        }
      // противовес на цепи
      for (let y = -34; y < -12; y += 2) R(c, 10, y, 1, 1, '#4a3a2a');
      R(c, 8, -12, 5, 6, '#4a3a2a');
      R(c, 8, -12, 5, 1, '#7a6a4a');
    },
  };
}

/** Обломок согдийской стены: ниша и резной пояс, верх обрушен. */
function wallRuin(stone: [string, string, string]): Stamp {
  return {
    h: 46,
    hw: 20,
    draw(c, r) {
      for (let y = -44; y < 0; y++) {
        const cut = -44 + Math.floor(Math.abs(Math.sin(y * 0.3)) * 3);
        for (let x = -20; x < 20; x++) {
          const top = -44 + Math.floor((r(x + 100) * 0.6 + (x > 4 ? (x - 4) * 0.9 : 0)) * 1.2);
          if (y < top || y < cut - 50) continue;
          const course = Math.floor((y + 44) / 6);
          const seam = (y + 44) % 6 === 5 || (x + 20 + (course & 1) * 5) % 10 === 9;
          const bx=Math.floor((x+20+(course&1)*5)/10);
          const k=r(course*41+bx*13+210);
          const face=k<.3?mix(stone[1],stone[2],.32):k>.7?mix(stone[1],stone[0],.24):stone[1];
          R(c,x,y,1,1,seam?stone[2]:x < -17?stone[0]:x>16?stone[2]:(y+44)%6===0?mix(face,stone[0],.28):face);
        }
      }
      // ниша со стрельчатым верхом
      for (let i = 0; i < 20; i++) {
        const half = i < 6 ? Math.round(Math.sqrt(Math.max(0, 36 - (6 - i) * (6 - i)))) : 6;
        R(c, -12 - half + 6, -30 + i, half * 2, 1, stone[2]);
      }
      // пояс-жемчужник
      R(c, -20, -12, 40, 1, stone[0]);
      for (let x = -19; x < 20; x += 4) R(c, x, -10, 2, 2, stone[0]);
      R(c, -20, -8, 40, 1, stone[2]);
    },
  };
}

/** Жеода: расколотый камень, внутри кристаллы светятся. */
function geode(col: [string, string, string], glowCol: string): Stamp {
  return {
    h: 22,
    hw: 14,
    draw(c, r, glow) {
      for (let k = 0; k < 20; k++) {
        const t = (k + 1) / 20;
        const w = 13 * Math.sqrt(1 - Math.pow(1 - t, 2)) + (r(k) - 0.5) * 1.5;
        row(c, -20 + k, -w, w, '#28204c', '#3d3272', '#17132e', r, k);
      }
      glow(0, -10, 40, glowCol, 0.45, 0.15);
      this.lit!(c, r);
    },
    lit(c, r) {
      // полость: тёмный край и щётка кристаллов
      for (let k = 0; k < 12; k++) {
        const w = 7 * Math.sqrt(1 - Math.pow((k - 6) / 6.5, 2));
        R(c, -w, -16 + k, w * 2, 1, '#0e0a1e');
      }
      for (let i = 0; i < 7; i++) {
        const x = -6 + i * 2;
        const l = 2 + Math.floor(r(i + 30) * 5);
        R(c, x, -5 - l, 1, l, col[1]);
        R(c, x, -5 - l, 1, 1, col[0]);
        R(c, x + 1, -5 - Math.max(1, l - 2), 1, Math.max(1, l - 2), col[2]);
      }
    },
  };
}

/** Лавовая отдушина: бугор с раскалённой трещиной. */
function lavaVent(): Stamp {
  return {
    h: 14,
    hw: 13,
    draw(c, r, glow) {
      for (let k = 0; k < 12; k++) {
        const t = (k + 1) / 12;
        const w = 12 * Math.pow(t, 0.6) + (r(k) - 0.5) * 1.5;
        row(c, -12 + k, -w, w, '#2a1a24', '#4a2a2e', '#140a10', r, k);
      }
      glow(0, -8, 46, '#ff6a2a', 0.5, 0.35);
      this.lit!(c, r);
    },
    lit(c, r) {
      let x = -1;
      for (let y = -12; y < -1; y++) {
        x += Math.round((r(y + 60) - 0.5) * 2);
        R(c, x, y, 2, 1, y < -9 ? '#ffd060' : '#ff6a1a');
        if (r(y + 80) > 0.6) R(c, x + 2, y, 1, 1, '#c83a10');
      }
      R(c, -1, -13, 3, 1, '#ffe890');
    },
  };
}

/** Тандыр: глиняная печь, в горловине жар. */
function tandoor(): Stamp {
  return {
    h: 16,
    hw: 9,
    draw(c, r, glow) {
      for (let k = 0; k < 14; k++) {
        const w = 8 - Math.pow(Math.max(0, 4 - k), 2) * 0.35 - (k > 10 ? 0 : 0);
        row(c, -14 + k, -w, w, '#b87a4a', '#d89a68', '#7a4a2a', r, k);
      }
      R(c, -8, -2, 16, 2, '#6a3a1e');
      for(const y of [-8,-5]) {
        R(c,-6,y,12,1,'#97613e');
        R(c,-5,y+1,5,1,'#ca8958');
      }
      R(c,3,-10,1,3,'#825333');
      R(c,4,-7,1,2,'#825333');
      R(c, -4, -15, 8, 2, '#5a3018');
      glow(0, -15, 30, '#ff8a3a', 0.5, 0.4);
    },
    lit(c) {
      R(c, -3, -15, 6, 1, '#ff8a3a');
      R(c, -2, -15, 4, 1, '#ffd060');
    },
  };
}

/** Топчан с курпачой, подушками и чайником. */
function topchan(rug: string): Stamp {
  return {
    h: 16,
    hw: 20,
    draw(c) {
      for (const x of [-18, -1, 16]) R(c, x, -8, 2, 8, '#5a3418');
      R(c, -19, -9, 38, 2, '#8a5a32');
      R(c, -19, -9, 38, 1, '#c08a52');
      R(c, -18, -11, 36, 2, rug);
      for(let x=-17;x<17;x+=4) {
        R(c,x,-11,2,1,'#ffd27a');
        R(c,x+1,-10,1,1,mix(rug,'#ffd27a',.55));
        R(c,x,-8,1,1,'#b78048');
      }
      R(c, -17, -15, 7, 4, '#e85a2a');
      R(c, -16, -15, 5, 1, '#ffb05a');
      R(c, 9, -14, 8, 3, '#3a8a6a');
      R(c, -3, -14, 5, 3, '#e8e8f0');
      R(c, -4, -13, 1, 2, '#e8e8f0');
      R(c, -2, -13, 3, 1, '#3a6ac8');
    },
  };
}

/** Гребенщик: кустарник тугаев с розовыми метёлками. */
function tamarisk(bloom: string): Stamp {
  return {
    h: 32,
    hw: 15,
    draw(c, r) {
      for (let i = 0; i < 9; i++) {
        const lean = (i - 4) * 1.4 + (r(i) - 0.5) * 2;
        const len = 16 + Math.floor(r(i + 10) * 14);
        for (let k = 0; k < len; k++) {
          const t = k / len;
          const x = lean * t * t * 1.6;
          R(c, x, -k, 1, 1, k < len * 0.4 ? '#4a3a26' : '#6a7a4a');
          if (k > len * 0.45 && r(i * 40 + k) > 0.45) R(c, x + (r(i * 50 + k) > 0.5 ? 1 : -1), -k, 1, 1, k > len * 0.7 ? bloom : mix(bloom, '#6a7a4a', 0.5));
        }
        R(c, lean * 1.6, -len, 1, 2, mix(bloom, '#ffffff', 0.3));
      }
    },
  };
}

/** Густой камыш с початками. */
function reedClump(h: number, leaf: [string, string, string]): Stamp {
  return {
    h,
    hw: 10,
    draw(c, r) {
      for (let i = 0; i < 14; i++) {
        const x0 = -8 + Math.floor(r(i) * 17);
        const len = Math.round(h * (0.55 + r(i + 20) * 0.45));
        const lean = (r(i + 40) - 0.5) * 6;
        for (let k = 0; k < len; k++) {
          const t = k / len;
          const x=x0+lean*t*t;
          R(c,x,-k,1,1,t>.7?leaf[0]:r(i)>.5?leaf[1]:leaf[2]);
          if(k>3 && k<len-5 && k%9===4 && r(i*23+k)>.48) {
            const side=r(i+k+230)>.5?1:-1;
            for(let j=1;j<=3;j++) {
              const u=Math.round(x)+side*j;
              if(u>=-10&&u<10)R(c,u,-k-j,1,1,j===3?leaf[0]:leaf[1]);
            }
          }
        }
        if (r(i + 60) > 0.6) {
          R(c, x0 + lean - 0.5, -len + 1, 2, 5, '#6a3a1e');
          R(c, x0 + lean - 0.5, -len + 1, 1, 4, '#8a5a2e');
        }
      }
    },
  };
}

/** Бронзовая пушка на лафете. */
function cannon(): Stamp {
  return {
    h: 16,
    hw: 17,
    draw(c) {
      // колёса
      for (const wx of [-8, 6]) {
        for (let y = -6; y <= 6; y++)
          for (let x = -6; x <= 6; x++) {
            const d = Math.sqrt(x * x + y * y);
            if (d > 6.2) continue;
            const spoke = Math.abs(x) < 1 || Math.abs(y) < 1;
            if (d > 4.8 || spoke || d < 1.5) R(c, wx + x, -6 + y, 1, 1, d > 4.8 ? '#4a2a18' : '#6a3a20');
          }
      }
      // ствол
      for (let k = 0; k < 26; k++) {
        const x = -14 + k;
        const y = -10 - k * 0.28;
        const w = k < 4 ? 5 : 4;
        R(c, x, y - w / 2, 1, w, '#9a6a2a');
        R(c, x, y - w / 2, 1, 1, '#e8b85a');
        R(c, x, y + w / 2 - 1, 1, 1, '#5a3a14');
      }
      R(c, 11, -19, 2, 6, '#5a3a14');
      R(c, -15, -12, 2, 5, '#5a3a14');
    },
  };
}

/** Сторожевая башня из сырца: зубцы, бойница с огнём. */
function tower(): Stamp {
  return {
    h: 62,
    hw: 12,
    draw(c, r, glow) {
      for (let y = -54; y < 0; y++) {
        const w = 9 + Math.floor((y + 54) / 18);
        for (let x = -w; x < w; x++) {
          const course = Math.floor((y + 54) / 5);
          const seam = (y + 54) % 5 === 4 || (x + 12 + (course & 1) * 4) % 8 === 7;
          R(c, x, y, 1, 1, seam ? '#2e1416' : x < -w + 2 ? '#8a4632' : x > w - 3 ? '#2e1416' : r(course * 5 + ((x + 12) >> 3)) > 0.5 ? '#663028' : '#5a2a22');
        }
      }
      // зубцы
      for (let x = -10; x < 10; x += 5) {
        R(c, x, -62, 3, 8, '#663028');
        R(c, x, -62, 3, 1, '#8a4632');
      }
      R(c, -11, -55, 22, 2, '#48201e');
      R(c,-10,-52,20,1,'#95614a');
      for(let y=-48;y<-5;y+=10) {
        const x=-7+Math.floor(r(y+910)*12);
        R(c,x,y,3,1,'#824636');
        R(c,x+1,y+1,1,1,'#3d1b1a');
      }
      R(c,-2,-41,5,1,'#a35c42');
      R(c,-2,-40,1,11,'#48201e');
      R(c,2,-40,1,11,'#48201e');
      R(c, -1, -40, 3, 10, '#0a0204');
      glow(0.5, -35, 30, '#ff8a3a', 0.4, 0.3);
    },
    lit(c) {
      R(c, -1, -38, 3, 7, '#ff8a3a');
      R(c, 0, -37, 1, 5, '#ffd06a');
    },
  };
}

/** Бельевая верёвка между двух столбов. */
function laundry(): Stamp {
  return {
    h: 34,
    hw: 26,
    draw(c, r) {
      R(c, -24, -32, 2, 32, '#2a2440');
      R(c, 22, -30, 2, 30, '#2a2440');
      const cols = ['#ff7ac0', '#7ad8ff', '#f4ecd8', '#ffb060', '#c8a0ff', '#3fe0d0'];
      for (let x = -22; x < 22; x++) {
        const t = (x + 22) / 44;
        R(c, x, -31 + 2 * t + Math.sin(t * Math.PI) * 5, 1, 1, '#120c22');
      }
      let x = -19;
      for (let i = 0; x < 18; i++) {
        const w = 4 + Math.floor(r(i) * 4);
        const t = (x + w / 2 + 22) / 44;
        const y = -30 + 2 * t + Math.sin(t * Math.PI) * 5;
        const col = mix(cols[Math.floor(r(i + 10) * cols.length)]!, '#1e1638', 0.35);
        const hh = 5 + Math.floor(r(i + 20) * 6);
        R(c, x, y, w, hh, col);
        R(c,x,y,w,1,mix(col,'#ffffff',.3));
        R(c,x+w-1,y+1,1,hh-1,mix(col,'#1e1638',.4));
        R(c,x+1,y+2,1,Math.max(1,hh-3),mix(col,'#ffffff',.15));
        R(c,x,y+hh-1,w,1,mix(col,'#1e1638',.26));
        if (r(i + 30) > 0.5) R(c, x + 1, y + hh, w - 2, 2, col);
        x += w + 2;
      }
    },
  };
}

/** Соляная горка с кристаллами. */
function saltPile(): Stamp {
  return {
    h: 14,
    hw: 13,
    draw(c, r) {
      for (let k = 0; k < 12; k++) {
        const t = (k + 1) / 12;
        const w = 12 * Math.pow(t, 0.7) + (r(k) - 0.5) * 1.6;
        row(c, -12 + k, -w, w, '#e8dcd4', '#ffffff', '#b8a0a0', r, k);
      }
      for(let k=0;k<5;k++){
        const x=-8+k*4, yy=-3-Math.floor(r(k+155)*5);
        facet(c,'#b8a0a0',[[x-2,yy+1],[x,yy-1],[x+3,yy],[x+1,yy+2]]);
        R(c,x,yy-1,2,1,'#fff4f0');
      }
      for (let i = 0; i < 4; i++) {
        const x = -7 + i * 5;
        R(c, x, -14 + Math.floor(r(i + 5) * 4), 2, 3, '#ffffff');
        R(c, x + 1, -13 + Math.floor(r(i + 5) * 4), 1, 2, '#c8b0b8');
      }
    },
  };
}

// ───────────── зоны ─────────────

interface ZoneScenery {
  haze: string;
  hazeA: number;
  out: Stamp[];
  /** Внутри помещений (за спиной — стена). */
  inn: Stamp[];
  /** С потолка. */
  hang: Stamp[];
  /** На дне, под водой. */
  wet: Stamp[];
  /** Одна вещь на столько клеток пола. */
  every: number;
}

let zoneCache: Partial<Record<ZoneId, ZoneScenery>> = {};

function zoneScenery(zid: ZoneId): ZoneScenery {
  const hit = zoneCache[zid];
  if (hit) return hit;
  let z: ZoneScenery;
  switch (zid) {
    case 'city': {
      const l1 = lamp('#ffb060');
      const l2 = lamp('#7af0e8');
      z = { haze: '#2a1650', hazeA: 0.26, out: [l1, tank(), billboard('#ff3d8b'), laundry(), l2, billboard('#3fe0d0'), tandoor()], inn: [l1, l2], wet: [], hang: [chainLamp(28, '#ffb060'), chainLamp(40, '#7af0e8'), chainLamp(20, '#ff7ac0')], every: 7 };
      break;
    }
    case 'varzob': {
      const leaf: [string, string, string] = ['#5a8a5a', '#2e5a44', '#183830'];
      const gold: [string, string, string] = ['#e8b85a', '#b8843a', '#6a4a26'];
      const stone: [string, string, string] = ['#8a8a94', '#5a5a66', '#34343e'];
      z = { haze: '#3a5a6c', hazeA: 0.3, out: [chinar(92, 34, leaf), poplar(88, leaf), pine(66, leaf, null), chinar(70, 27, gold), boulder('#5a8a4a', stone), mazar(stone, null), pine(48, leaf, null), fence(), poplar(70, gold), stoneHut(stone, '#6a5a3a'), chinar(56, 22, leaf), pine(38, leaf, null)], inn: [boulder(null, stone), stalagmite(30, stone), stalagmite(44, stone)], wet: [boulder(null, stone), kelp(22, ['#6aa86a', '#3a7a52', '#1e4a3a'])], hang: [vines(44, ['#8ac86a', '#3a7a44', '#1e4a30']), stalactite(22, stone), vines(28, ['#8ac86a', '#3a7a44', '#1e4a30']), stalactite(34, stone)], every: 4 };
      break;
    }
    case 'lake': {
      const leaf: [string, string, string] = ['#4a9a8a', '#226a62', '#0e3c3c'];
      const stone: [string, string, string] = ['#6a8a94', '#3a5a66', '#1c343e'];
      z = { haze: '#0e3a48', hazeA: 0.34, out: [willow(leaf, 78, 32), rack(), lantern('#7af0e8'), stoneHut(stone, '#3a6a5a'), willow(leaf, 56, 24), boat(), reedClump(34, ['#8ad8b8', '#3a8a7a', '#1e5a52']), poplar(70, leaf), lantern('#ffc070')], inn: [lantern('#7af0e8'), boulder(null, stone), stalagmite(28, stone), stalagmite(42, stone)], wet: [kelp(58, ['#5ad0b0', '#2a8a7a', '#145a58']), column(40, true, stone, 5), kelp(36, ['#8ae0a0', '#3a9a72', '#1a5a50']), boulder('#3a8a7a', stone), boat(), column(64, false, stone, 5), kelp(46, ['#5ad0b0', '#2a8a7a', '#145a58'])], hang: [vines(40, ['#7ad8c0', '#2a8a7a', '#145a58']), stalactite(26, stone), vines(26, ['#7ad8c0', '#2a8a7a', '#145a58'])], every: 4 };
      break;
    }
    case 'ruins': {
      const stone: [string, string, string] = ['#e8c890', '#b08850', '#6a4a2c'];
      z = { haze: '#7a3e2a', hazeA: 0.3, out: [column(74, false, stone, 5), arch(stone), column(30, true, stone, 5), fireAltar(stone), statue(stone, '#ffd46b'), wallRuin(stone), deadTree(56, ['#4a2e22', '#2a1810']), cogwheel(stone), column(52, true, stone), column(46, false, stone)], inn: [column(60, false, stone, 5), statue(stone, '#ffd46b'), cogwheel(stone), column(28, true, stone, 5), fireAltar(stone), column(44, false, stone)], wet: [column(28, true, stone, 5)], hang: [chainLamp(34, '#ffd46b'), vines(30, ['#c8a05a', '#7a5a32', '#4a321e']), chainLamp(22, '#ffb060'), vines(44, ['#c8a05a', '#7a5a32', '#4a321e'])], every: 4 };
      break;
    }
    case 'caves': {
      const stone: [string, string, string] = ['#5a4a9e', '#32286a', '#181238'];
      const things = [caveCrystal(['#e8dcff', '#a88cff', '#5a3ab8'], '#9a7aff', 1.5), caveRock(52, stone), bigMushroom(['#9af8ec', '#3ac8c0', '#1a6a78'], '#5ef0e0', 1.7), caveCrystal(['#d8fff8', '#5ef0e0', '#1a8a90'], '#5ef0e0'), caveRock(30, stone), bigMushroom(['#e0b0ff', '#a060d8', '#4a2a80'], '#c080ff'), caveCrystal(['#e8dcff', '#a88cff', '#5a3ab8'], '#9a7aff', 0.8), geode(['#ffffff', '#5ef0e0', '#1a8a90'], '#5ef0e0'), lavaVent(), geode(['#ffffff', '#c0a8ff', '#5a3ab8'], '#9a7aff')];
      z = { haze: '#140e34', hazeA: 0.34, out: things, inn: things, wet: [caveRock(30, stone), caveCrystal(['#d8fff8', '#5ef0e0', '#1a8a90'], '#5ef0e0', 0.8)], hang: [caveRock(44, stone, true), threads(40, '#5ef0e0'), caveRock(28, stone, true), threads(28, '#c080ff'), caveRock(36, stone, true)], every: 4 };
      break;
    }
    case 'pamir': {
      const leaf: [string, string, string] = ['#4a6a8a', '#28405e', '#14223a'];
      const stone: [string, string, string] = ['#9aa4c0', '#5a6488', '#2e3654'];
      z = { haze: '#28386c', hazeA: 0.3, out: [flags(), yurt(), pine(62, leaf, '#e8f0ff'), mazar(stone, '#f0f6ff'), cairn(stone, '#f0f6ff'), stoneHut(stone, '#f0f6ff'), pine(44, leaf, '#e8f0ff'), flags(), pine(34, leaf, '#e8f0ff')], inn: [cairn(stone, null), stalagmite(32, ['#c8e0ff', '#7a9ad8', '#3a4e8a']), stalagmite(46, ['#c8e0ff', '#7a9ad8', '#3a4e8a'])], wet: [], hang: [stalactite(36, ['#e8f4ff', '#9ac0f0', '#4a6ab0']), stalactite(22, ['#e8f4ff', '#9ac0f0', '#4a6ab0']), stalactite(28, stone)], every: 5 };
      break;
    }
    case 'tugai': {
      // туранга, ивы и сухостой у воды
      const leaf: [string, string, string] = ['#a8b85a', '#6a7a34', '#3a4420'];
      const gold: [string, string, string] = ['#e8c85a', '#b8903a', '#6a5226'];
      const stone: [string, string, string] = ['#8a8068', '#5a5240', '#343024'];
      const weed: [string, string, string] = ['#9ac86a', '#5a8a42', '#2e4a26'];
      z = { haze: '#4a4a2a', hazeA: 0.28, out: [poplar(90, leaf), willow(leaf, 74, 30), tamarisk('#f0a0c8'), deadTree(58, ['#4a3a26', '#2a2014']), reedClump(40, ['#e8d890', '#8a9a4a', '#4a5a2a']), poplar(72, gold), fence(), willow(gold, 54, 24), tamarisk('#e890b8'), boulder('#8a9a4a', stone), poplar(60, leaf), topchan('#a83a2a'), lantern('#ffc070')], inn: [boulder(null, stone), lantern('#ffc070')], wet: [kelp(46, weed), boulder('#6a8a4a', stone), kelp(30, weed)], hang: [vines(40, ['#b8c86a', '#6a8a3a', '#3a4a22']), vines(26, ['#b8c86a', '#6a8a3a', '#3a4a22'])], every: 4 };
      break;
    }
    case 'asht': {
      // урюк в цвету, юрты, плетни, стога и сушилки
      const bloom: [string, string, string] = ['#fff0f4', '#f4b8cc', '#b8708c'];
      const bloom2: [string, string, string] = ['#ffffff', '#f8d0d8', '#c890a0'];
      const leaf: [string, string, string] = ['#b8c86a', '#7a8a3c', '#445022'];
      const stone: [string, string, string] = ['#c8a888', '#8a6a52', '#4a362c'];
      z = { haze: '#8a5a4a', hazeA: 0.22, out: [chinar(58, 22, bloom), fence(), haystack(), tandoor(), chinar(46, 18, bloom2), yurt(), saltPile(), poplar(84, leaf), topchan('#c8283a'), fence(), chinar(64, 24, bloom), rack(), boulder('#d8d890', stone), haystack()], inn: [boulder(null, stone), fence()], wet: [boulder('#fff4f0', stone)], hang: [vines(30, ['#f8c8d8', '#c88aa0', '#7a4a5a']), vines(20, ['#d8e08a', '#8a9a48', '#4a5a26'])], every: 4 };
      break;
    }
    case 'under': {
      const stone: [string,string,string] = ['#555660','#2a2b33','#101116'];
      const things = [boulder(null,stone),column(38,true,stone,4),wallRuin(stone),deadTree(46,['#32323a','#15151b']),cairn(stone,null)];
      z = { haze:'#111017', hazeA:.34, out:things, inn:things, wet:[], hang:[caveRock(30,stone,true),caveRock(44,stone,true)], every:5 };
      break;
    }
    default: {
      const things = [banner(['#8a1a24', '#4a0a12'], '#d8a84a'), brazier(), spears(), cannon(), banner(['#2a1c2e', '#140c18'], '#c8343a'), brazier()];
      z = { haze: '#3a0a12', hazeA: 0.2, out: [...things, tower(), deadTree(52, ['#2a1216', '#140608'])], inn: things, wet: [], hang: [hangBanner(44, ['#8a1a24', '#4a0a12'], '#d8a84a'), chainLamp(30, '#ff7a2a'), hangBanner(34, ['#2a1c2e', '#140c18'], '#c8343a'), chainLamp(44, '#ff7a2a')], every: 4 };
    }
  }
  zoneCache[zid] = z;
  return z;
}

/** Сбросить кэш (для тестов и горячей перезагрузки). */
export function resetScenery(): void {
  zoneCache = {};
}

const TMP = 192;
let tmp: HTMLCanvasElement | null = null;

export interface SceneGlow {
  x: number;
  y: number;
  r: number;
  color: string;
  a: number;
  flicker: number;
}

/** Одна клетка, рядом с которой средний план не ставится (житель, чайхана, табличка). */
export interface SceneAvoid {
  x: number;
  y: number;
  /** Сколько клеток слева и справа держать свободными. */
  l: number;
  r: number;
}

/** Что и где стоит в комнате. Считается один раз при входе: пробитая стена картину не меняет. */
export interface ScenePlan {
  architecture?: (ctx: C2, glows: SceneGlow[]) => void;
  manualKey?: string;
  zid: ZoneId;
  seed: number;
  /** far — дальний ряд: гуще дымка, рисуется первым и может выглядывать из-за ближнего. */
  items: { st: Stamp; x: number; gy: number; tx: number; ty: number; far: boolean }[];
  /** gy у висящих — нижняя грань потолка. */
}

/** Стабильные именованные виды ручного оформления; не зависят от порядка случайных списков. */
function manualStamps(zid: ZoneId): Record<string, { name: string; st: Stamp }> {
  const z = ZONES[zid];
  const stone: [string, string, string] = [z.rock[4], z.rock[3], z.rock[1]];
  const leaf: [string, string, string] = [z.top[0], z.top[1], z.rock[1]];
  const snow = zid === 'pamir' ? '#e8f0ff' : null;
  return {
    rock: { name: 'Камень', st: boulder(snow, stone) },
    cairn: { name: 'Каменная пирамида', st: cairn(stone, snow) },
    pine: { name: 'Ель', st: pine(44, leaf, snow) },
    column: { name: 'Колонна', st: column(44, false, stone) },
    broken_column: { name: 'Сломанная колонна', st: column(28, true, stone) },
    hut: { name: 'Каменное укрытие', st: stoneHut(stone, snow ?? z.rock[4]) },
    flags: { name: 'Флажки', st: flags() },
    ...(zid === 'pamir' ? { kishlak_shelter: { name: 'Каменный навес', st: kishlakShelter(stone) } } : {}),
    fence: { name: 'Ограда', st: fence() },
    lantern: { name: 'Фонарь', st: lantern(z.accent2) },
    crystal: { name: 'Кристалл', st: zid === 'caves' ? caveCrystal([z.accent2, z.accent, z.rock[3]], z.accent) : bigCrystal([z.accent2, z.accent, z.rock[3]], z.accent) },
    stalagmite: { name: 'Сталагмит', st: zid === 'caves' ? caveRock(30, stone) : stalagmite(30, stone) },
    stalactite: { name: 'Сталактит', st: zid === 'caves' ? caveRock(28, stone, true) : stalactite(28, stone) },
    chain_lamp: { name: 'Фонарь на цепи', st: chainLamp(28, z.accent2) },
    vines: { name: 'Свисающие лианы', st: vines(28, leaf) },
  };
}

export const MAX_DECORATIONS = 128;

export function decorationCatalog(zid: ZoneId): { kind: string; name: string; h: number; hw: number; hang: boolean }[] {
  return Object.entries(manualStamps(zid)).map(([kind, { name, st }]) => ({ kind, name, h: st.h, hw: st.hw, hang: !!st.hang }));
}

function manualItem(d: DecorationDef, st: Stamp): ScenePlan['items'][number] {
  return { st, x: d.x * TILE + TILE / 2, gy: (d.y + (st.hang ? 1 : 0)) * TILE, tx: d.x, ty: d.y, far: !!d.far };
}

/** Проверки только оформления: опора и перекрытия — предупреждения, ошибочные координаты — отказ. */
export function decorationIssues(def: RoomDef): { level: 'error' | 'warn'; text: string }[] {
  const result: { level: 'error' | 'warn'; text: string }[] = [];
  if (!def.decorations?.length) return result;
  if (def.decorations.length > MAX_DECORATIONS) return [{ level: 'error', text: `decorations: не больше ${MAX_DECORATIONS} объектов` }];
  const { map } = parseRoom(def);
  const catalog = manualStamps(def.zone);
  for (const [i, d] of def.decorations.entries()) {
    const at = `decorations[${i}]`;
    const st = Object.hasOwn(catalog, d.kind) ? catalog[d.kind]!.st : undefined;
    if (!st || !Number.isInteger(d.x) || !Number.isInteger(d.y) || d.x < 0 || d.x >= map.w || d.y < 0 || d.y >= map.h || (d.far !== undefined && typeof d.far !== 'boolean')) {
      result.push({ level: 'error', text: `${at}: неизвестный вид или неверные координаты/слой` });
      continue;
    }
    const item = manualItem(d, st);
    const left = Math.floor((item.x - st.hw) / TILE);
    const right = Math.floor((item.x + st.hw - 1) / TILE);
    const top = st.hang ? d.y + 1 : Math.floor((item.gy - st.h) / TILE);
    const bottom = st.hang ? Math.ceil((item.gy + st.h) / TILE) - 1 : d.y - 1;
    if (left < 0 || right >= map.w || top < 0 || bottom >= map.h) {
      result.push({ level: 'error', text: `${at}: объект выходит за границу комнаты` });
      continue;
    }
    const support = map.get(d.x, d.y);
    if (support !== T.SOLID && support !== T.ICE && (st.hang || support !== T.ONEWAY)) result.push({ level: 'warn', text: `${at}: нет опоры для декорации` });
    let blocked = false;
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
      const t = map.get(x, y);
      if (t === T.SOLID || t === T.ICE || t === T.BREAK || t === T.FAKE) blocked = true;
    }
    if (blocked) result.push({ level: 'warn', text: `${at}: декорация пересекает стену или скрытый проход` });
  }
  return result;
}

/** Ручной слой добавляется даже в авторские комнаты; коллизии и карта не меняются. */
export function addManualScenery(plan: ScenePlan, decorations: readonly DecorationDef[] | undefined): ScenePlan {
  if (!decorations?.length) return plan;
  const catalog = manualStamps(plan.zid);
  plan.manualKey = JSON.stringify(decorations);
  for (const d of decorations.slice(0, MAX_DECORATIONS)) {
    if (!Object.hasOwn(catalog, d.kind)) continue;
    plan.items.push(manualItem(d, catalog[d.kind]!.st));
  }
  return plan;
}

/** Выбрать места и предметы среднего плана. */
export function planScenery(map: Tilemap, zid: ZoneId, backMask: Uint8Array | null, seed: number, avoid: SceneAvoid[], density = 1): ScenePlan {
  const plan: ScenePlan = { zid, seed, items: [] };
  if (density === 0) return plan;
  const zs = zoneScenery(zid);
  const open = (tx: number, ty: number): boolean => {
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return false;
    const t = map.data[ty * map.w + tx]!;
    return t === T.EMPTY || t === T.BACKWALL;
  };
  // настил рисуется поверх среднего плана: дерево может стоять за мостками
  const air = (tx: number, ty: number): boolean => open(tx, ty) || (tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && map.data[ty * map.w + tx] === T.ONEWAY);
  const floor = (tx: number, ty: number): boolean => {
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return false;
    const t = map.data[ty * map.w + tx]!;
    return t === T.SOLID || t === T.ICE;
  };
  const water = (tx: number, ty: number): boolean => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && map.data[ty * map.w + tx] === T.WATER;
  const cand: { tx: number; ty: number; h: number }[] = [];
  for (let ty = 2; ty < map.h; ty++)
    for (let tx = 1; tx < map.w - 1; tx++) {
      if (!floor(tx, ty) || !(open(tx, ty - 1) || (zs.wet.length > 0 && water(tx, ty - 1)))) continue;
      if (avoid.some((e) => tx - e.x >= -e.l && tx - e.x <= e.r && Math.abs(e.y - (ty - 1)) <= 3)) continue;
      cand.push({ tx, ty, h: hash2(tx, ty, seed + 301) });
    }
  cand.sort((a, b) => a.h - b.h);
  const want = Math.max(1, Math.round((cand.length / zs.every) * density));
  for (const cnd of cand) {
    if (plan.items.length >= want) break;
    const { tx, ty } = cnd;
    const indoor = backMask !== null && backMask[(ty - 1) * map.w + tx] === 1;
    const wet = water(tx, ty - 1);
    const list = wet ? zs.wet : indoor ? zs.inn : zs.out;
    // через раз берём самое крупное, что помещается: высокое небо просит высоких деревьев
    const big = hash2(tx, ty, seed + 305) < 0.5;
    const order = big ? [...list].sort((a, b) => b.h * b.hw - a.h * a.hw) : list;
    const first = big ? 0 : Math.floor(hash2(tx, ty, seed + 302) * list.length);
    const far = hash2(tx, ty, seed + 304) < 0.4;
    const x = tx * TILE + 8 + Math.round((hash2(tx, ty, seed + 303) - 0.5) * 8);
    const gy = ty * TILE;
    // первый подходящий по месту предмет из списка, начиная со случайного
    for (let k = 0; k < list.length; k++) {
      const s = order[(first + k) % list.length]!;
      // под водой огни не горят
      if (wet && s.lit) continue;
      const tx0 = Math.floor((x - s.hw) / TILE);
      const tx1 = Math.floor((x + s.hw) / TILE);
      const ty0 = Math.floor((gy - s.h) / TILE);
      // в своём ряду предметы не слипаются; ряды друг друга перекрывают — получается глубина
      const gap = far ? 6 : 10;
      let ok = !plan.items.some((p) => (p.far === far ? Math.abs(p.gy - gy) < 48 && x + s.hw + gap > p.x - p.st.hw && x - s.hw - gap < p.x + p.st.hw : Math.abs(p.gy - gy) < 48 && Math.abs(p.x - x) < 10));
      // рядом уже стоит такой же — берём другой, чтобы не было строя близнецов
      if (ok && plan.items.some((p) => p.st === s && Math.abs(p.x - x) < 150 && Math.abs(p.gy - gy) < 64)) ok = false;
      for (let cx = tx0; ok && cx <= tx1; cx++) {
        // под предметом — пол, над полом — воздух на всю высоту
        if (!floor(cx, ty)) ok = false;
        for (let cy = ty0; ok && cy < ty; cy++) if (!air(cx, cy) && !(wet && water(cx, cy))) ok = false;
      }
      if (ok) {
        plan.items.push({ st: s, x, gy, tx, ty, far });
        break;
      }
    }
  }
  // ── с потолка: лианы, сталактиты, фонари на цепях ──
  const ceil: { tx: number; ty: number; h: number }[] = [];
  for (let ty = 0; ty < map.h - 4; ty++)
    for (let tx = 1; tx < map.w - 1; tx++) {
      if (!floor(tx, ty) || !open(tx, ty + 1) || !open(tx, ty + 2)) continue;
      if (avoid.some((e) => tx - e.x >= -e.l && tx - e.x <= e.r && Math.abs(e.y - (ty + 2)) <= 3)) continue;
      ceil.push({ tx, ty, h: hash2(tx, ty, seed + 321) });
    }
  ceil.sort((a, b) => a.h - b.h);
  const wantC = Math.round((ceil.length / (zs.every * 2)) * density);
  let nC = 0;
  for (const cnd of ceil) {
    if (nC >= wantC) break;
    const { tx, ty } = cnd;
    const x = tx * TILE + 8 + Math.round((hash2(tx, ty, seed + 323) - 0.5) * 8);
    const gy = (ty + 1) * TILE;
    const first = Math.floor(hash2(tx, ty, seed + 322) * zs.hang.length);
    for (let k = 0; k < zs.hang.length; k++) {
      const s = zs.hang[(first + k) % zs.hang.length]!;
      let ok = !plan.items.some((p) => p.st.hang && Math.abs(p.gy - gy) < 48 && Math.abs(p.x - x) < (p.st === s ? 90 : 28));
      const tx0 = Math.floor((x - s.hw) / TILE);
      const tx1 = Math.floor((x + s.hw) / TILE);
      // до пола остаётся место: висящее не должно путаться под ногами
      const ty1 = Math.floor((gy + s.h) / TILE) + 2;
      for (let cx = tx0; ok && cx <= tx1; cx++) {
        if (!floor(cx, ty)) ok = false;
        for (let cy = ty + 1; ok && cy <= ty1; cy++) if (!air(cx, cy)) ok = false;
      }
      if (ok) {
        plan.items.push({ st: s, x, gy, tx, ty, far: false });
        nC++;
        break;
      }
    }
  }
  return plan;
}

/** Нарисовать средний план в задний слой комнаты и добавить его огни. */
export function paintScenery(bc: C2, plan: ScenePlan, glows: SceneGlow[]): void {
  plan.architecture?.(bc, glows);
  if (plan.items.length === 0) return;
  const zs = zoneScenery(plan.zid);
  tmp ??= makeCanvas(TMP, TMP);
  const tc = tmp.getContext('2d', { willReadFrequently: true })!;
  const order = [...plan.items].sort((a, b) => Number(b.far) - Number(a.far));
  for (const it of order) {
    const { st, x, gy, tx, ty } = it;
    const r: Rnd = (i) => hash2(tx * 31 + i, ty * 17 + i * 7, plan.seed + 310);
    const glow: Glow = (dx, dy, rad, color, a, flicker = 0) => {
      glows.push({ x: x + dx, y: gy + dy, r: rad, color, a, flicker });
    };
    tc.setTransform(1, 0, 0, 1, 0, 0);
    tc.globalCompositeOperation = 'source-over';
    tc.clearRect(0, 0, TMP, TMP);
    const oy = st.hang ? 2 : TMP - 2;
    tc.translate(TMP / 2, oy);
    st.draw(tc, r, glow);
    // дымка зоны поверх: предмет уходит в глубину
    tc.setTransform(1, 0, 0, 1, 0, 0);
    tc.globalCompositeOperation = 'source-atop';
    tc.fillStyle = rgba(zs.haze, it.far ? zs.hazeA + 0.24 : zs.hazeA);
    tc.fillRect(0, 0, TMP, TMP);
    tc.globalCompositeOperation = 'source-over';
    if (st.lit && !it.far) {
      tc.translate(TMP / 2, oy);
      st.lit(tc, r);
      tc.setTransform(1, 0, 0, 1, 0, 0);
    }
    bc.drawImage(tmp, x - TMP / 2, gy - oy);
  }
}
