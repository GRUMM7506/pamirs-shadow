/**
 * Атмосфера комнаты: силуэты переднего плана вне фокуса (ближе камеры, чуть размыты),
 * косые лучи света и туман у пола. Всё запекается один раз на зону — в кадре только drawImage.
 */
import { FRAME, UI_H, VIEW_H, VIEW_W } from '../config';
import { hash2, hashStr, Rng } from '../engine/rng';
import { ZONES, type ZoneId } from '../world/zones';
import { blurred, softNoise, stretched } from './backgrounds';
import { bakeBlizzard, weatherAt, wrapImg } from './bgfx';
import { makeCanvas, mix, rgba } from './canvas';
import { bakeScale, HD, snap } from './hd';
import { graphics } from './graphics';
import { fannForegroundTop } from './fann-visual';
import { ByteBudgetCache, canvasBytes, RENDER_CACHE_BUDGET, rgbaBytes } from './resource-cache';
import { ATMOS_HEIGHT as FH, ATMOS_WIDTH as FW, ATMOS_SHAFT_HEIGHT as SHAFT_H, ATMOS_SHAFT_WIDTH as SHAFT_W } from './atmos-baked-format';

/** Во сколько раз передний план быстрее камеры. */
export const FG_PAR = 1.35;

export interface Atmos {
  /** Силуэты у пола и у потолка (FW×FH, по краю — вплотную). */
  bottom: HTMLCanvasElement;
  top: HTMLCanvasElement;
  /** Качание растений на ветру (0 — жёсткие предметы). */
  sway: number;
  shaft: HTMLCanvasElement | null;
  fog: HTMLCanvasElement | null;
  /** Масштаб, в котором запечены слои. */
  k: number;
  zid: ZoneId;
  /** Палитра при создании: запечённый набор не подменяет изменённый модом. */
  palette: string;
  /** Струи метели (только там, где она бывает). */
  blizzard: HTMLCanvasElement | null;
}

type Ctx = CanvasRenderingContext2D;

/** Валун: неровный купол из кривых. */
function boulder(c: Ctx, cx: number, base: number, w: number, h: number, rng: Rng): void {
  c.beginPath();
  c.moveTo(cx - w / 2, base + 2);
  c.bezierCurveTo(cx - w * rng.range(0.5, 0.62), base - h * rng.range(0.5, 0.9), cx - w * rng.range(0.1, 0.3), base - h * rng.range(0.95, 1.1), cx + w * rng.range(-0.05, 0.15), base - h);
  c.bezierCurveTo(cx + w * rng.range(0.3, 0.45), base - h * rng.range(0.9, 1.05), cx + w * rng.range(0.5, 0.62), base - h * rng.range(0.3, 0.6), cx + w / 2, base + 2);
  c.closePath();
  c.fill();
}

/** Травинка: изогнутый клин. */
function blade(c: Ctx, x: number, base: number, h: number, lean: number, w: number): void {
  c.beginPath();
  c.moveTo(x - w, base + 1);
  c.quadraticCurveTo(x + lean * 0.3, base - h * 0.6, x + lean, base - h);
  c.quadraticCurveTo(x + lean * 0.45 + w, base - h * 0.55, x + w, base + 1);
  c.closePath();
  c.fill();
}

function tuft(c: Ctx, x: number, base: number, h: number, n: number, rng: Rng, lean = 0): void {
  for (let i = 0; i < n; i++) blade(c, x + rng.range(-7, 7), base, h * rng.range(0.45, 1), (lean + rng.range(-0.3, 0.3)) * h, rng.range(0.7, 1.4));
}

/** Клин: сталагмит, сосулька, наконечник. */
function spike(c: Ctx, cx: number, y0: number, w: number, h: number, down: boolean, bend = 0): void {
  const tip = down ? y0 + h : y0 - h;
  c.beginPath();
  c.moveTo(cx - w / 2, y0);
  c.quadraticCurveTo(cx - w * 0.12 + bend * 0.4, (y0 + tip) / 2, cx + bend, tip);
  c.quadraticCurveTo(cx + w * 0.12 + bend * 0.4, (y0 + tip) / 2, cx + w / 2, y0);
  c.closePath();
  c.fill();
}

/** Натёчный столб: бусины натёка друг на друге, сужаются кверху, макушка круглая — не остриё. */
function dripstone(c: Ctx, cx: number, base: number, w: number, h: number, rng: Rng): void {
  const n = 4 + Math.floor(h / 14);
  let x = cx;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const rx = (w / 2) * (1 - t * 0.55) * rng.range(0.88, 1.1);
    const ry = (h / n) * rng.range(0.7, 0.95);
    x += rng.range(-1.2, 1.2);
    c.beginPath();
    c.ellipse(x, base - t * h - ry * 0.6, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.beginPath();
  c.arc(x, base - h + w * 0.12, w * 0.24, 0, Math.PI * 2);
  c.fill();
}

/** Пещерный гриб: тонкая ножка и шляпка-купол. */
function mushroom(c: Ctx, x: number, base: number, h: number, cap: number, lean: number): void {
  c.beginPath();
  c.moveTo(x - 1.2, base);
  c.quadraticCurveTo(x + lean * 0.5, base - h / 2, x + lean - 0.8, base - h);
  c.lineTo(x + lean + 0.8, base - h);
  c.quadraticCurveTo(x + lean * 0.5 + 1.4, base - h / 2, x + 1.2, base);
  c.closePath();
  c.fill();
  c.beginPath();
  c.ellipse(x + lean, base - h, cap, cap * 0.55, 0, Math.PI, Math.PI * 2);
  c.closePath();
  c.fill();
}

/** Провисающий провод или ветка. */
function wire(c: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, w = 0.9): void {
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
  c.stroke();
}

function bake(zid: ZoneId, seed: number, which: 'bottom' | 'top'): HTMLCanvasElement {
  const z = ZONES[zid];
  const BAKE = bakeScale();
  const cv = makeCanvas(FW * BAKE, FH * BAKE);
  const c = cv.getContext('2d')!;
  c.scale(BAKE, BAKE);
  const rng = new Rng(seed + (which === 'top' ? 991 : 17));
  // почти чёрный с оттенком зоны: передний план вне света
  const ink = mix(z.darkTint, '#000000', 0.2);
  c.fillStyle = ink;
  c.strokeStyle = ink;
  c.lineCap = 'round';
  const B = FH; // нижний край
  // огоньки вне фокуса (боке): кладутся поверх размытого силуэта, светятся сложением
  const bokeh: [number, number, string, number][] = [];
  // кластеры: силуэты группами с пустыми промежутками, чтобы не закрывать игру
  let x = rng.range(20, 120);
  while (x < FW - 60) {
    const kind = rng.next();
    if (which === 'bottom') {
      switch (zid) {
        case 'city':
          if (kind < 0.35) {
            // спутниковая тарелка на штанге
            c.fillRect(x + 14, B - 46, 2, 46);
            c.beginPath();
            c.ellipse(x + 13, B - 52, 12, 7, -0.7, 0, Math.PI * 2);
            c.fill();
            wire(c, x + 13, B - 52, x + 26, B - 62, 0, 1.2);
          } else if (kind < 0.7) {
            // антенна с перекладинами и вытяжная труба
            c.fillRect(x + 6, B - 84, 1.6, 84);
            for (let k = 0; k < 4; k++) c.fillRect(x - 3 + k, B - 78 + k * 7, 20 - k * 2, 1.4);
            bokeh.push([x + 6.8, B - 86, '#ff3a5a', 5]);
            c.fillRect(x + 20, B - 30, 13, 30);
            c.fillRect(x + 18, B - 33, 17, 4);
          } else {
            // перила крыши
            c.fillRect(x, B - 34, 70, 1.8);
            c.fillRect(x, B - 22, 70, 1.2);
            for (let i = 0; i <= 70; i += 14) c.fillRect(x + i, B - 34, 1.8, 34);
          }
          break;
        case 'varzob':
          if (kind < 0.55) boulder(c, x, B, rng.range(38, 66), rng.range(20, 30), rng);
          tuft(c, x + rng.range(-12, 24), B, rng.range(30, 52), 9, rng, 0.25);
          if (kind > 0.6) {
            // зонтик борщевика
            const sx = x + 30;
            const sh = rng.range(46, 64);
            wire(c, sx, B, sx + 5, B - sh, -3, 1.3);
            for (let k = -3; k <= 3; k++) {
              wire(c, sx + 5, B - sh, sx + 5 + k * 4, B - sh - 9 + Math.abs(k), -1, 0.7);
              c.beginPath();
              c.arc(sx + 5 + k * 4, B - sh - 9 + Math.abs(k), 1.6, 0, 6.3);
              c.fill();
            }
          }
          break;
        case 'lake':
        case 'tugai':
          // камыш с початками
          for (let i = 0; i < 7; i++) {
            const sx = x + i * rng.range(4, 9);
            const sh = rng.range(40, 84);
            const l = rng.range(-10, 10);
            wire(c, sx, B, sx + l, B - sh, -4, 1.1);
            if (rng.chance(0.65)) {
              c.beginPath();
              c.ellipse(sx + l * 0.93, B - sh * 0.93, 1.9, 5.5, l * 0.012, 0, Math.PI * 2);
              c.fill();
            }
          }
          tuft(c, x + 12, B, 22, 8, rng, 0.2);
          break;
        case 'asht':
          if (kind < 0.45) {
            // плетень: колья и две жерди
            for (let i = 0; i < 5; i++) {
              const h = rng.range(15, 24);
              c.fillRect(x + i * 9, B - h, 3, h);
            }
            c.fillRect(x - 3, B - 14, 44, 2);
            c.fillRect(x - 3, B - 8, 44, 2);
          } else if (kind < 0.75) boulder(c, x, B, rng.range(26, 40), rng.range(14, 22), rng);
          else {
            // стог
            c.beginPath();
            c.moveTo(x - 2, B);
            c.bezierCurveTo(x, B - 32, x + 30, B - 32, x + 32, B);
            c.closePath();
            c.fill();
          }
          tuft(c, x + 36, B, 18, 6, rng, 0.3);
          break;
        case 'ruins':
          if (kind < 0.4) {
            // обломок колонны с капителью и каннелюрами
            const h = rng.range(26, 38);
            c.fillRect(x, B - h, 15, h);
            c.fillRect(x - 3, B - h - 4, 21, 4);
            c.fillRect(x - 1, B - h - 7, 17, 3);
          } else if (kind < 0.7) {
            // кувшин-хум
            c.beginPath();
            c.moveTo(x + 2, B);
            c.bezierCurveTo(x - 10, B - 14, x - 6, B - 28, x + 5, B - 30);
            c.lineTo(x + 3, B - 35);
            c.lineTo(x + 15, B - 35);
            c.lineTo(x + 13, B - 30);
            c.bezierCurveTo(x + 24, B - 28, x + 28, B - 14, x + 16, B);
            c.closePath();
            c.fill();
          } else boulder(c, x, B, rng.range(30, 46), rng.range(18, 26), rng);
          tuft(c, x + 26, B, 16, 5, rng, 0.3);
          break;
        case 'caves':
          // натёчные столбы на круглом основании и грибы со светящимися шляпками — явно декор,
          // не шипы: ни одного острого конца
          boulder(c, x + 4, B, rng.range(40, 60), rng.range(10, 16), rng);
          dripstone(c, x, B - 4, rng.range(13, 19), rng.range(30, 50), rng);
          if (kind < 0.6) dripstone(c, x + rng.range(14, 20), B - 3, rng.range(8, 12), rng.range(16, 28), rng);
          if (kind < 0.5) {
            const mx = x - rng.range(14, 22);
            for (let i = 0; i < 3; i++) mushroom(c, mx + i * 6, B - 2, rng.range(8, 16), rng.range(3.5, 6), rng.range(-2, 2));
            bokeh.push([mx + 6, B - rng.range(10, 16), rng.pick(['#a88cff', '#7ae8ff']), rng.range(6, 9)]);
          }
          break;
        case 'pamir':
          boulder(c, x, B, rng.range(40, 70), rng.range(20, 30), rng);
          if (kind < 0.45) {
            // каменный тур (пирамидка) — знак тропы
            boulder(c, x + 30, B - 16, 16, 9, rng);
            boulder(c, x + 30, B - 24, 12, 8, rng);
            boulder(c, x + 30, B - 31, 8, 6, rng);
          } else tuft(c, x + 34, B, 14, 5, rng, 0.5);
          break;
        case 'hisor':
          if (kind < 0.5) {
            // копья в стойке
            for (let i = 0; i < 4; i++) {
              const lx = x + i * 6;
              const l = (i - 1.5) * 2.5;
              wire(c, lx, B, lx + l, B - 78, 0, 1.3);
              spike(c, lx + l, B - 76, 4.5, 9, false);
            }
            c.fillRect(x - 4, B - 26, 28, 2);
          } else {
            // древко с рваным знаменем
            c.fillRect(x, B - 88, 2, 88);
            c.beginPath();
            c.moveTo(x + 2, B - 86);
            c.quadraticCurveTo(x + 12, B - 82, x + 22, B - 86);
            c.lineTo(x + 19, B - 74);
            c.lineTo(x + 23, B - 66);
            c.lineTo(x + 14, B - 68);
            c.lineTo(x + 10, B - 58);
            c.lineTo(x + 2, B - 62);
            c.closePath();
            c.fill();
          }
          break;
      }
    } else {
      switch (zid) {
        case 'city':
          wire(c, x, rng.range(0, 5), x + rng.range(90, 170), rng.range(0, 7), rng.range(8, 16));
          if (kind < 0.5) wire(c, x + 20, 0, x + rng.range(110, 190), rng.range(2, 6), rng.range(12, 20), 0.7);
          if (kind > 0.6) {
            // фонарик-гирлянда на проводе
            c.fillRect(x + 60, 8, 1, 8);
            c.beginPath();
            c.ellipse(x + 60.5, 20, 3.5, 4.5, 0, 0, 6.3);
            c.fill();
            bokeh.push([x + 60.5, 21, rng.pick(['#ff3d8b', '#3fe0d0', '#ffd23f']), 7]);
          }
          break;
        case 'varzob':
        case 'lake':
        case 'tugai':
        case 'asht':
          // свисающие ветки с листьями
          for (let i = 0; i < 5; i++) {
            const sx = x + i * rng.range(6, 12);
            const sh = rng.range(14, 44);
            const l = rng.range(-8, 8);
            wire(c, sx, -2, sx + l, sh, 0, 0.9);
            for (let y = 6; y < sh; y += 5) {
              const t = y / sh;
              const lx = sx + l * t * t;
              c.beginPath();
              c.ellipse(lx + (y % 10 ? 2.5 : -2.5), y, 3, 1.3, y % 10 ? 0.6 : -0.6, 0, 6.3);
              c.fill();
            }
          }
          break;
        case 'ruins':
        case 'hisor':
          if (kind < 0.55) {
            // цепь
            const len = rng.range(18, 48);
            c.lineWidth = 1;
            for (let y = 0; y < len; y += 5) {
              c.beginPath();
              c.ellipse(x, y + 2.5, y % 10 ? 1.4 : 2.2, 3, 0, 0, 6.3);
              c.stroke();
            }
            if (zid === 'hisor') {
              // клетка
              c.fillRect(x - 7, len, 14, 2);
              c.fillRect(x - 7, len + 20, 14, 2);
              for (let k = -6; k <= 6; k += 4) c.fillRect(x + k, len, 1, 20);
            } else {
              // светильник
              c.beginPath();
              c.moveTo(x - 5, len);
              c.lineTo(x + 5, len);
              c.lineTo(x + 3, len + 9);
              c.lineTo(x - 3, len + 9);
              c.fill();
              bokeh.push([x, len + 6, '#ffb060', 8]);
            }
          } else c.fillRect(x - 10, 0, 44, 5);
          break;
        case 'caves': {
          // сосульки-сталактиты с каплей на конце
          const h1 = rng.range(22, 46);
          spike(c, x, 0, rng.range(12, 22), h1, true, rng.range(-3, 3));
          c.beginPath();
          c.arc(x, h1 + 3, 1.6, 0, Math.PI * 2);
          c.fill();
          spike(c, x + rng.range(10, 16), 0, rng.range(7, 11), rng.range(10, 24), true);
          break;
        }
        case 'pamir':
          c.fillRect(x - 22, 0, 64, 3);
          for (let i = 0; i < 7; i++) spike(c, x - 18 + i * 9, 3, 4.5, rng.range(6, 20), true);
          break;
      }
    }
    x += which === 'bottom' ? rng.range(170, 340) : rng.range(110, 260);
  }
  // вне фокуса: лёгкое размытие + контровой свет по верхней кромке
  const soft = blurred(cv, 2.5);
  const sc = soft.getContext('2d')!;
  sc.globalCompositeOperation = 'source-atop';
  const g = sc.createLinearGradient(0, 0, 0, FH * BAKE);
  const rimCol = mix(ink, z.accent, 0.35);
  if (which === 'bottom') {
    g.addColorStop(0, rgba(rimCol, 0.55));
    g.addColorStop(0.6, rgba(rimCol, 0));
  } else {
    g.addColorStop(0.3, rgba(rimCol, 0));
    g.addColorStop(1, rgba(rimCol, 0.5));
  }
  sc.fillStyle = g;
  sc.fillRect(0, 0, FW * BAKE, FH * BAKE);
  if (zid === 'caves' && which === 'bottom') {
    // пещерная дымка по силуэтам снизу: они уходят в туман, а не стоят чёрными зубьями
    const m = sc.createLinearGradient(0, FH * BAKE * 0.45, 0, FH * BAKE);
    m.addColorStop(0, rgba(z.fog, 0));
    m.addColorStop(1, rgba(z.fog, 0.32));
    sc.fillStyle = m;
    sc.fillRect(0, 0, FW * BAKE, FH * BAKE);
  }
  sc.globalCompositeOperation = 'lighter';
  sc.setTransform(BAKE, 0, 0, BAKE, 0, 0);
  for (const [bx, by, col, r] of bokeh) {
    for (const off of [0, -FW, FW]) {
      const gg = sc.createRadialGradient(bx + off, by, 0, bx + off, by, r);
      gg.addColorStop(0, rgba(mix(col, '#ffffff', 0.5), 0.9));
      gg.addColorStop(0.35, rgba(col, 0.55));
      gg.addColorStop(1, rgba(col, 0));
      sc.fillStyle = gg;
      sc.fillRect(bx + off - r, by - r, r * 2, r * 2);
    }
  }
  return soft;
}

function bakeShaft(color: string): HTMLCanvasElement {
  // косой луч: мягкие края, затухание вниз, внутри — несколько тонких струй
  const w = 110;
  const h = UI_H + 60;
  const lean = h * 0.36;
  const k = bakeScale();
  const cv = makeCanvas((w + lean) * k, h * k);
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  const strand = (x0: number, ww: number, a: number): void => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(0.55, rgba(color, a * 0.45));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x0, 0);
    c.lineTo(x0 + ww, 0);
    c.lineTo(x0 + ww * 1.5 + lean, h);
    c.lineTo(x0 - ww * 0.3 + lean, h);
    c.closePath();
    c.fill();
  };
  strand(8, 84, 0.1);
  strand(20, 22, 0.12);
  strand(52, 12, 0.1);
  strand(70, 20, 0.08);
  return blurred(cv, 6 * k);
}

const cache = new ByteBudgetCache<ZoneId, Atmos>('atmosphere', RENDER_CACHE_BUDGET.atmosphere, { maxEntries: 2, track: true });

export function atmosPalette(zid: ZoneId): string {
  const z = ZONES[zid];
  return `${z.darkTint}|${z.accent}|${z.fog}`;
}

/** Проверка не меняет LRU/статистику и никогда не вызывает генератор. */
export function peekAtmos(zid: ZoneId, k = bakeScale()): Atmos | null {
  const a = cache.peek(zid);
  return a?.k === k && a.palette === atmosPalette(zid) ? a : null;
}

/** Только полностью загруженный набор; не заменяем синхронный fallback активной сцены. */
export function installBakedAtmos(a: Atmos): boolean {
  if (peekAtmos(a.zid, a.k)) return false;
  return cache.set(a.zid, a, canvasBytes(a.bottom, a.top, a.shaft, a.fog, a.blizzard));
}

export function getAtmos(zid: ZoneId): Atmos {
  const k = bakeScale();
  if (!peekAtmos(zid, k)) cache.delete(zid);
  const hit = cache.get(zid);
  if (hit) return hit;
  const seed = hashStr(zid) & 0xffff;
  const z = ZONES[zid];
  const shafts = zid === 'varzob' || zid === 'lake' || zid === 'ruins' || zid === 'hisor' || zid === 'pamir' || zid === 'tugai' || zid === 'asht';
  const fogs = zid === 'varzob' || zid === 'lake' || zid === 'caves' || zid === 'pamir' || zid === 'hisor' || zid === 'city' || zid === 'tugai' || zid === 'ruins';
  const shaftColor = zid === 'ruins' ? '#ffcf8a' : zid === 'hisor' ? '#ff9a6a' : zid === 'pamir' ? '#cfe4ff' : zid === 'varzob' ? '#ffe8d0' : zid === 'tugai' ? '#ffe8a0' : zid === 'asht' ? '#fff0d8' : '#d8fff4';
  const estimated = rgbaBytes(FW * k, FH * k) * 2 + (shafts ? rgbaBytes(SHAFT_W * k, SHAFT_H * k) : 0) + (fogs ? rgbaBytes(720 * k, 64 * k) : 0) + (zid === 'pamir' ? rgbaBytes(256 * k, 135 * k) : 0);
  cache.prepare(estimated);
  const a: Atmos = {
    bottom: bake(zid, seed, 'bottom'),
    top: bake(zid, seed, 'top'),
    sway: zid === 'varzob' || zid === 'lake' || zid === 'tugai' || zid === 'asht' ? 1 : zid === 'pamir' || zid === 'ruins' ? 0.4 : 0,
    shaft: shafts ? bakeShaft(shaftColor) : null,
    fog: fogs ? stretched(softNoise(240, 24, seed + 5, zid === 'city' ? '#b060c0' : zid === 'hisor' ? '#a8584e' : z.fog, 26, 8, 0.28, 2.2, (t) => Math.pow(Math.sin(Math.min(1, t * 1.08) * Math.PI), 1.4) * (0.35 + 0.65 * t)), 720, 64) : null,
    k,
    zid,
    palette: atmosPalette(zid),
    blizzard: zid === 'pamir' ? bakeBlizzard(seed + 9) : null,
  };
  cache.set(zid, a, canvasBytes(a.bottom, a.top, a.shaft, a.fog, a.blizzard));
  return a;
}

function wrapX(c: Ctx, img: HTMLCanvasElement, ox: number, y: number, w: number, h: number): void {
  let x = -(((ox % w) + w) % w);
  x = snap(x);
  for (; x < VIEW_W + 1; x += w) c.drawImage(img, x, y, w, h);
}

/**
 * Передний план. Силуэты у пола стоят на «линии пола» комнаты (floorY) и живут в ближнем
 * плане: смещаются быстрее камеры и по X, и по Y. Свисающие — от потолка, видны у верха комнаты.
 */
/** Радиус «окна» в переднем плане вокруг героя и сколько силуэта там остаётся. */
const HOLE_R = 34;
const HOLE_KEEP = 0.45;
let fgBuf: HTMLCanvasElement | null = null;
let fgCtx: Ctx | null = null;
let fgS = 0;
let hole: HTMLCanvasElement | null = null;

/** Мягкое пятно для выреза: полное в середине (~20 px), к краю сходит на нет. */
function holeSprite(): HTMLCanvasElement {
  if (hole) return hole;
  const n = 64;
  hole = makeCanvas(n, n);
  const h = hole.getContext('2d')!;
  const g = h.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.6, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  h.fillStyle = g;
  h.fillRect(0, 0, n, n);
  return hole;
}

/**
 * Полоса силуэтов. Если герой за ней — полоса рисуется через запасной холст, и вокруг героя
 * в ней вырезается мягкое окно: силуэт там полупрозрачный и не прячет голову. Холст один
 * на всё время (пересоздаётся только при смене масштаба), в кадре ничего не создаётся.
 */
function band(c: Ctx, img: HTMLCanvasElement, ox: number, y: number, skew: number, pivot: number, hx: number, hy: number): void {
  const yy = snap(y);
  if (hx < -HOLE_R || hx > VIEW_W + HOLE_R || hy < yy - HOLE_R || hy > yy + FH + HOLE_R) {
    if (skew) {
      c.save();
      c.transform(1, 0, skew, 1, -skew * (yy + pivot), 0);
      wrapX(c, img, ox, yy, FW, FH);
      c.restore();
    } else wrapX(c, img, ox, yy, FW, FH);
    return;
  }
  const S = HD.s;
  if (!fgBuf || fgS !== S || fgBuf.width !== VIEW_W * S) {
    fgS = S;
    fgBuf = makeCanvas(VIEW_W * S, FH * S, true); // перерисовывается каждый кадр
    fgCtx = fgBuf.getContext('2d')!;
  }
  const b = fgCtx!;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.clearRect(0, 0, fgBuf.width, fgBuf.height);
  b.imageSmoothingEnabled = true;
  b.setTransform(S, 0, S * skew, S, -S * skew * pivot, 0);
  wrapX(b, img, ox, 0, FW, FH);
  b.setTransform(S, 0, 0, S, 0, 0);
  b.globalCompositeOperation = 'destination-out';
  b.globalAlpha = 1 - HOLE_KEEP;
  b.drawImage(holeSprite(), hx - HOLE_R, hy - yy - HOLE_R, HOLE_R * 2, HOLE_R * 2);
  b.globalAlpha = 1;
  b.globalCompositeOperation = 'source-over';
  c.drawImage(fgBuf, 0, 0, fgBuf.width, fgBuf.height, 0, yy, VIEW_W, FH);
}

/**
 * Передний план. Силуэты у пола стоят на «линии пола» комнаты (floorY) и живут в ближнем
 * плане: смещаются быстрее камеры и по X, и по Y. Свисающие — от потолка, видны у верха комнаты.
 * hx, hy — герой на экране: вокруг него силуэты становятся полупрозрачными.
 */
export function drawForeground(c: Ctx, a: Atmos, worldX: number, camY: number, floorY: number, hasCeil: boolean, time = 0, hx = -999, hy = -999, anchorBottom = false, bottomOffset = 0): void {
  if (!graphics().foreground) return;
  c.imageSmoothingEnabled = true;
  if (floorY > 0) {
    const sf = floorY - camY;
    const base = sf + (sf - FRAME.oy - UI_H * 0.8) * (FG_PAR - 1) - FH + 22;
    const yb = (anchorBottom ? fannForegroundTop(base, FH, VIEW_H) : base) + bottomOffset;
    if (yb < VIEW_H && yb + FH > 0) {
      // растения качаются: сдвиг верха при неподвижном основании
      const k = a.sway > 0 ? Math.sin(time * 0.021) * 0.035 * a.sway + Math.sin(time * 0.047 + 1) * 0.015 * a.sway : 0;
      band(c, a.bottom, worldX * FG_PAR, yb, k, FH, hx, hy);
    }
  }
  if (hasCeil) {
    const yt = -camY * FG_PAR - 6;
    if (yt + FH > 0) {
      const k = a.sway > 0 ? Math.sin(time * 0.018 + 2) * 0.03 * a.sway : 0;
      band(c, a.top, worldX * FG_PAR + 300, yt, k, 0, hx, hy);
    }
  }
  c.imageSmoothingEnabled = false;
}

/** Лучи света: 2–3 на комнату, место от хэша комнаты, лёгкое дыхание яркости. */
export function drawShafts(c: Ctx, a: Atmos, roomId: string, roomW: number, camX: number, camY: number, time: number, strength: number): void {
  if (!graphics().shafts || !a.shaft || strength <= 0) return;
  const h = hashStr(roomId);
  const n = 2 + (h % 2);
  c.globalCompositeOperation = 'lighter';
  c.imageSmoothingEnabled = true;
  for (let i = 0; i < n; i++) {
    const wx = hash2(i, 3, h) * Math.max(VIEW_W, roomW - 80);
    const x = wx - camX * 0.9;
    if (x > VIEW_W || x + SHAFT_W < 0) continue;
    const pulse = 0.6 + 0.4 * Math.sin(time * 0.012 + i * 2.1);
    c.globalAlpha = Math.min(1, strength * pulse);
    c.drawImage(a.shaft, snap(x), snap(-24 - camY * 0.9 * 0.15), SHAFT_W, SHAFT_H);
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = false;
}

/** Туман у пола комнаты, медленно плывёт двумя слоями навстречу. */
export function drawFog(c: Ctx, a: Atmos, worldX: number, camY: number, floorY: number, time: number): void {
  const detail = graphics().fog;
  if (detail === 0 || !a.fog || floorY <= 0) return;
  const H = 64;
  const y = floorY - camY - H + 9;
  if (y > VIEW_H || y + H < 0) return;
  c.imageSmoothingEnabled = true;
  c.globalAlpha = detail === 1 ? 0.35 : 0.5;
  wrapX(c, a.fog, worldX * 1.1 + time * 0.15, y, 720, H);
  if (detail === 2) {
    c.globalAlpha = 0.35;
    wrapX(c, a.fog, -worldX * 0.9 - time * 0.1 + 400, y + 8, 720, H);
  }
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = false;
}

/**
 * Погода-события поверх сцены: в грозу — короткий отсвет молнии на всём, в метель — белая
 * мгла и косые снежные струи. Слабо, чтобы герой и враги читались; на крыше и в помещении — нет.
 */
export function drawWeather(c: Ctx, a: Atmos, worldX: number, time: number, indoor: boolean): void {
  const detail = graphics();
  if (indoor || detail.weather === 0) return;
  const strength = detail.weather === 1 ? 0.5 : 1;
  const w = weatherAt(a.zid, time);
  if (w.flash > 0 && detail.flashes) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = w.flash * 0.09 * strength;
    c.fillStyle = '#8a7ad8';
    c.fillRect(-2, -2, VIEW_W + 4, VIEW_H + 4);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  if (a.blizzard && w.k > 0.02) {
    c.globalAlpha = 0.1 * w.k * strength;
    c.fillStyle = '#dfe8f4';
    c.fillRect(-2, -2, VIEW_W + 4, VIEW_H + 4);
    // струи несутся быстрее камеры: ближний план
    c.globalAlpha = 0.6 * w.k * strength;
    const oy = (time * 0.9) % 135;
    // у каждой полосы свой сдвиг и скорость — и они едут вместе с ней, а не остаются на месте экрана:
    // иначе раз в 150 тиков все струи разом прыгали вбок
    const turn = Math.floor((time * 0.9) / 135);
    for (let y = oy - 135, i = 0; y < VIEW_H; y += 135, i++) {
      const id = i - turn;
      wrapImg(c, a.blizzard, worldX * 1.3 + time * (7 + (((id % 3) + 3) % 3) * 1.5) + id * 90, y, 256, 135);
    }
    c.globalAlpha = 1;
  }
}
