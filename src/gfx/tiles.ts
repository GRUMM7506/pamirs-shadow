/**
 * Стены и земля комнаты. Комната не складывается из повторяющихся тайлов: вся твёрдая масса
 * пишется попиксельно — кладка или порода по материалу зоны, свет на гранях, толща уходит
 * в черноту, по кромкам растёт трава и лежит снег, под карнизами висят корни и сосульки.
 * Столкновения остаются на сетке тайлов; рисунок отходит от неё не больше чем на 1–2 пикселя.
 */
import { isSubmergedFloorSpike } from './liquid-textures';
import { TILE } from '../config';
import { hash2, noise2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';
import { ZONES, type ZoneDef, type ZoneId } from '../world/zones';
import { hexRgb, makeCanvas, mix } from './canvas';
import { Pix } from './pixels';
import { paintScenery, type ScenePlan } from './scenery';
import { accentColors, accentFn, backMaterialTone, frontMaterialTone, lattice } from './wallart';
import { platformVariant, platformEdge, platformTile } from './platform-art';
import { fannBackAlpha } from './fann-visual';
import { sculptWalls } from './terrain-relief';
import { fractureTile, FRACTURE_VARIANTS } from './fracture-art';

/** Светящаяся деталь комнаты (окно, кристалл, неоновая кромка): идёт в слой света. */
export interface RoomGlow {
  x: number;
  y: number;
  r: number;
  color: string;
  a: number;
  flicker: number;
}

export interface RoomLayers {
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** Фальшивые стены — отдельный слой поверх героя, тает при входе. */
  fake: HTMLCanvasElement | null;
  glows: RoomGlow[];
  /** Кромки настилов (x, y, ширина подряд): в тёмных залах светятся сами — см. drawEdges. */
  edges: number[];
  edgeColor: string;
}

/**
 * Самосвечение кромок настилов в тёмных залах: темнота зоны их не гасит, платформу видно и вдали от
 * фонаря. Рисуется после света, «осветлением», по отрезкам в кадре — пара fillRect, без слоя.
 */
export function drawEdges(ctx: CanvasRenderingContext2D, L: RoomLayers, camX: number, camY: number, dark: number, vw: number, vh: number): void {
  const e = L.edges;
  if (e.length === 0) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = L.edgeColor;
  for (let i = 0; i < e.length; i += 3) {
    const x = e[i]! - camX;
    const y = e[i + 1]! - camY;
    const w = e[i + 2]!;
    if (x > vw || x + w < 0 || y > vh || y < -2) continue;
    ctx.globalAlpha = 0.6 * dark;
    ctx.fillRect(x, y, w, 1);
    ctx.globalAlpha = 0.22 * dark;
    ctx.fillRect(x, y + 1, w, 1);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

const PAD = TILE;
/** Согдийские резные пояса 8×4 (H — выпуклое, h — полутон, d — желобок, b — фон углубления). */
const FRIEZE = [
  ['bbHHHbbb', 'bH.d.Hbh', 'bH.d.Hbd', 'bbdddbbb'],
  ['Hbbbbbbh', 'bHbbbbhb', 'bbHbbhbb', 'bbbHhbbb'],
  ['bbbHHbbb', 'bbHHHHbb', 'bHHddHHb', 'HHddddHH'],
];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Яркость по глубине: от поверхности к толще. */
const DK = [1, .94, .81, .68, .54, .40, .29, .18];

/** Расстояние до ближайшей нулевой клетки (chamfer 3–4, единицы — трети пикселя). */
function chamfer(d: Uint16Array, w: number, h: number): void {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i]!;
      if (v === 0) continue;
      if (x > 0) v = Math.min(v, d[i - 1]! + 3);
      if (y > 0) {
        v = Math.min(v, d[i - w]! + 3);
        if (x > 0) v = Math.min(v, d[i - w - 1]! + 4);
        if (x < w - 1) v = Math.min(v, d[i - w + 1]! + 4);
      }
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i]!;
      if (v === 0) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1]! + 3);
      if (y < h - 1) {
        v = Math.min(v, d[i + w]! + 3);
        if (x < w - 1) v = Math.min(v, d[i + w + 1]! + 4);
        if (x > 0) v = Math.min(v, d[i + w - 1]! + 4);
      }
      d[i] = v;
    }
}

const tileCache = new Map<string, HTMLCanvasElement>();

/** Forged steel traps: a fixed silhouette makes the existing central hitbox readable. */
function spikeTile(zid: ZoneId, dir: 'up' | 'down' | 'left' | 'right', v: number, submerged = false): HTMLCanvasElement {
  const key = `${zid}|spike|${dir}|${v}|${submerged ? 1 : 0}`;
  let c = tileCache.get(key);
  if (c) return c;
  const p = new Pix(TILE, TILE);
  const edge = '#090e18';
  // Steel stays steel in every zone; only its reflected ambient light changes.
  const cold = zid === 'pamir' || zid === 'caves';
  const warm = zid === 'ruins' || zid === 'asht' || zid === 'tugai';
  const shadow = submerged ? '#314d59' : cold ? '#354e68' : warm ? '#514951' : '#3b4558';
  const steel = submerged ? '#91b7bb' : cold ? '#8caabd' : warm ? '#a49b93' : '#97a3b3';
  const light = submerged ? '#d5efdf' : cold ? '#d2ecf1' : warm ? '#e4d9c5' : '#dbe4ed';
  const put = (x: number, y: number, col: string): void => {
    if (dir === 'up') p.set(x, y, col);
    else if (dir === 'down') p.set(x, TILE - 1 - y, col);
    else if (dir === 'right') p.set(TILE - 1 - y, x, col);
    else p.set(y, x, col);
  };
  // Pixel stair steps, not antialiased triangles. All tips begin at y >= 4:
  // the trap's lethal rectangle is x=3..12, y=4..12 in tile coordinates.
  // Rotations retain the same central silhouette and never extend outside the tile.
  const tips = [5, 4, 6];
  const centers = [3, 8, 12];
  for (let i = 0; i < centers.length; i++) {
    const cx = centers[i]!;
    const tip = tips[i]!;
    for (let y = tip; y <= 12; y++) {
      const d = y - tip;
      const half = d < 3 ? 0 : d < 6 ? 1 : 2;
      for (let x = cx - half; x <= cx + half; x++) {
        const boundary = x === cx - half || x === cx + half;
        let col = boundary ? edge : x < cx ? light : x === cx ? steel : shadow;
        if (half === 0) col = d === 0 ? light : steel;
        // A short white glint on the cutting edge, a dark right bevel below.
        if (half > 0 && x === cx - half && d <= 5) col = light;
        if (half > 0 && x === cx && y === tip + 4) col = '#f2f5ed';
        if (y === 12 && !boundary) col = shadow;
        put(x, y, col);
      }
    }
    // Small collar anchors each tooth into the mounting rail.
    for (let x = cx - 1; x <= cx + 1; x++) put(x, 12, x === cx - 1 ? steel : shadow);
    // Controlled variation affects wear alone, never the lethal silhouette.
    if ((i + v) % 3 === 0) put(cx, 10, shadow);
  }
  // Continuous iron rail: amber/red enamel warns even against snow and bright stone.
  for (let x = 0; x < TILE; x++) {
    put(x, 13, edge);
    put(x, 14, '#40343a');
    put(x, 15, edge);
    if (x > 1 && x < TILE - 2) put(x, 14, (x + v * 2) % 6 < 3 ? (submerged ? '#d28a58' : '#bd653e') : '#704034');
  }
  for (const x of [1, TILE - 2]) {
    put(x, 13, '#a0a8b1');
    put(x, 14, '#515e70');
  }
  c = p.toCanvas();
  tileCache.set(key, c);
  return c;
}

type C2 = CanvasRenderingContext2D;
const px = (c: C2, x: number, y: number, col: string, w = 1, h = 1): void => {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
};

/** Запечь слои комнаты: задний (стены-фон) и передний (твёрдая масса, платформы, шипы, декор). */
export function bakeRoom(map: Tilemap, zid: ZoneId, backMask: Uint8Array | null, seed: number, scenery: ScenePlan | null = null, softenBack = false, bareFakeSurface?: readonly [left:number,right:number,y:number], wetSpikeVisuals = false, veiledTreads?: readonly (readonly [left:number,right:number,y:number])[]): RoomLayers {
  const z = ZONES[zid];
  const W = map.pw;
  const H = map.ph;
  const PW = W + PAD * 2;
  const PH = H + PAD * 2;
  const back = makeCanvas(W, H);
  const front = makeCanvas(W, H);
  const bc = back.getContext('2d')!;
  const fc = front.getContext('2d')!;
  const glows: RoomGlow[] = [];
  const edges: number[] = [];
  // Hidden treads still collide and draw as planks in the front layer, but
  // receive genuine procedural rock in the existing fading fake layer.
  // Store only the few specified tile indices; never clone the physics map
  // or allocate another full-room canvas. This also works on cropped previews.
  const veiled = veiledTreads?.length ? new Set<number>() : undefined;
  for (const [l,r,y] of veiledTreads ?? []) {
    if(y<0||y>=map.h)continue;
    for(let x=Math.max(0,l);x<=Math.min(r,map.w-1);x++)
      if(map.raw(x,y)===T.ONEWAY)veiled!.add(y*map.w+x);
  }
  const rockAt = (i:number):number => veiled?.has(i) ? T.FAKE : map.data[i]!;
  const solidish = (t: number): boolean => t === T.SOLID || t === T.BREAK || t === T.ICE || t === T.FAKE;
  const tileAt = (x: number, y: number): number => rockAt(Math.max(0, Math.min(map.h - 1, y)) * map.w + Math.max(0, Math.min(map.w - 1, x)));
  // за краем комнаты тайлы продолжаются — края не обводятся
  const solidAt = (x: number, y: number): boolean => solidish(tileAt(x, y));
  const mseed = zid.length * 101 + 7;

  // ── маска твёрдого в пикселях (с полем в один тайл) и два поля расстояний ──
  const din = new Uint16Array(PW * PH); // для твёрдого: до воздуха
  // Outdoor city rooms have no rock fringe. With no authored back wall
  // there are no pixels that can sample the exterior distance field.
  const needsRear = zid !== 'city' || !!backMask?.includes(1);
  const dout = new Uint16Array(needsRear ? PW * PH : 0);
  for (let ty = -1; ty <= map.h; ty++)
    for (let tx = -1; tx <= map.w; tx++) {
      const s = solidAt(tx, ty);
      const x0 = (tx + 1) * TILE;
      const y0 = (ty + 1) * TILE;
      for (let y = 0; y < TILE; y++) {
        const row = (y0 + y) * PW + x0;
        din.fill(s ? 60000 : 0, row, row + TILE);
        if (needsRear) dout.fill(s ? 0 : 60000, row, row + TILE);
      }
    }
  chamfer(din, PW, PH);
  if (needsRear) chamfer(dout, PW, PH);

  // ── палитры: тон × глубина ──
  const pal = z.rock.map(hexRgb);
  const lut = new Uint8Array(17 * 8 * 3);
  for (let t = 0; t < 17; t++) {
    const f = t / 4;
    const i0 = Math.min(3, Math.floor(f));
    const k = f - i0;
    for (let dpt = 0; dpt < 8; dpt++)
      for (let ch = 0; ch < 3; ch++) lut[(t * 8 + dpt) * 3 + ch] = (pal[i0]![ch]! * (1 - k) + pal[i0 + 1]![ch]! * k) * DK[dpt]!;
  }
  const tintRgb = hexRgb(z.darkTint);
  const blut = new Uint8Array(17 * 8 * 3);
  for (let t = 0; t < 17; t++) {
    const f = 0.45 + (t / 4) * 0.71;
    const i0 = Math.min(3, Math.floor(f));
    const k = f - i0;
    for (let ao = 0; ao < 8; ao++) {
      const br = (zid === 'caves' ? .38 : .24) + (zid === 'caves' ? .39 : .30) * (ao / 7);
      for (let ch = 0; ch < 3; ch++) blut[(t * 8 + ao) * 3 + ch] = (pal[i0]![ch]! * (1 - k) + pal[i0 + 1]![ch]! * k) * br + tintRgb[ch]! * 0.25;
    }
  }

  // вкрапления зоны: мох, наледь, жилы, штукатурка — своя таблица цвет × глубина
  const accent = accentFn(zid, W, H, mseed + 7);
  const ac = accentColors(zid, z);
  const alut = new Uint8Array(Math.max(1, ac.cols.length) * 8 * 3);
  ac.cols.forEach((col, i) => {
    const rgb = hexRgb(col);
    for (let dpt = 0; dpt < 8; dpt++) {
      const k = ac.glow[i] ? Math.max(DK[dpt]!, 0.62) : DK[dpt]!;
      for (let ch = 0; ch < 3; ch++) alut[(i * 8 + dpt) * 3 + ch] = rgb[ch]! * k;
    }
  });
  const tone = frontMaterialTone(z, W, H, mseed, seed);
  const backTone = needsRear ? backMaterialTone(z, W, H, mseed + 50, seed) : null;
  /** Глубина каймы задней породы вокруг твёрдого (px); 0 — зона без каймы. */
  const fringe = zid === 'caves' ? 46 : zid === 'varzob' || zid === 'lake' || zid === 'tugai' || zid === 'asht' ? 20 : zid === 'pamir' ? 22 : 0;
  // низ ближайшего твёрдого над клеткой (px). Кайма тает с высотой открытого воздуха над пикселем: у свода она
  // есть, а под открытым небом не рисуется — на светлом фоне зоны она ложилась тёмными зубчатыми «крыльями»
  // у столбов и читалась как шипы. В пещерах кайма остаётся везде — там она и даёт глубину.
  const ceilY = new Int32Array(map.w * map.h);
  for (let tx = 0; tx < map.w; tx++) {
    let last = -100000;
    for (let ty = 0; ty < map.h; ty++) {
      const i = ty * map.w + tx;
      if (solidish(rockAt(i)) || (backMask !== null && backMask[i] === 1)) last = (ty + 1) * TILE;
      ceilY[i] = last;
    }
  }
  // Only the eight mine rooms: extend the authored background mask in pixel space.
  // A tile-sized hole is covered, larger openings merge smoothly into the grotto.
  const backDistance = softenBack && backMask ? new Uint16Array(W * H) : null;
  if (backDistance && backMask) {
    backDistance.fill(60000);
    for (let ty = 0; ty < map.h; ty++)
      for (let tx = 0; tx < map.w; tx++) {
        if (backMask[ty * map.w + tx] !== 1) continue;
        for (let yy = 0; yy < TILE; yy++) {
          const start = (ty * TILE + yy) * W + tx * TILE;
          backDistance.fill(0, start, start + TILE);
        }
      }
    chamfer(backDistance, W, H);
  }
  const fringeN = lattice(seed + 40, W, H, 23, 23);
  const rough = z.material === 'rock' || z.material === 'pebble' || z.material === 'granite' || z.material === 'crystal';
  const fImg = fc.createImageData(W, H);
  const fd = fImg.data;
  const hasFake = map.data.includes(T.FAKE) || !!veiled?.size;
  const kImg = hasFake ? fc.createImageData(W, H) : null;
  const kd = kImg?.data;
  const bImg = needsRear ? bc.createImageData(W, H) : null;
  const bd = bImg?.data;

  for (let ty = 0; ty < map.h; ty++)
    for (let tx = 0; tx < map.w; tx++) {
      const t = rockAt(ty * map.w + tx);
      const sol = solidish(t);
      const isBack = !sol && backMask !== null && backMask[ty * map.w + tx] === 1;
      if (!sol && !isBack && fringe === 0) continue;
      const out = sol ? (t === T.FAKE && kd ? kd : fd) : bd!;
      for (let yy = 0; yy < TILE; yy++) {
        const y = ty * TILE + yy;
        for (let xx = 0; xx < TILE; xx++) {
          const x = tx * TILE + xx;
          const pi = (y + PAD) * PW + x + PAD;
          const o = (y * W + x) * 4;
          if (!sol) {
            // задняя стена: тот же материал, но приглушённый; у твёрдого — тень
            const d = dout[pi]! / 3;
            let alpha = 255;
            if (!isBack && backDistance) {
              const n = fringeN(x / 23, y / 23);
              const fgy = dout[pi + PW]! - dout[pi - PW]!;
              const rim = fringe * (0.45 + 0.95 * n) * (fgy < -2 ? 0.3 : 1);
              alpha = fannBackAlpha(backDistance[y * W + x]! / 3, d, rim, n);
              if (alpha === 0) continue;
            } else if (!isBack) {
              // кайма породы за стенами и под сводами: неровная, тает в фон
              if (d > fringe * 1.4) continue;
              let air = 1;
              if (zid !== 'caves') {
                const k = ty * map.w + tx;
                air = Math.min(1, (88 - (y - ceilY[k]!)) / 40);
                // рядом столбец под открытым небом — кайма сходит на нет к нему, без резкого среза по клетке
                const xx = x - tx * TILE;
                if (tx + 1 < map.w && y - ceilY[k + 1]! > 88) air = Math.min(air, (TILE - xx) / 12);
                if (tx > 0 && y - ceilY[k - 1]! > 88) air = Math.min(air, (xx + 1) / 12);
              }
              if (air <= 0) continue;
              const fgy = dout[pi + PW]! - dout[pi - PW]!;
              const thr = fringe * air * (0.45 + 0.95 * fringeN(x / 23, y / 23)) * (fgy < -2 ? 0.3 : 1);
              if (d > thr || (d > thr - 4 && BAYER[(y & 3) * 4 + (x & 3)]! / 16 > (thr - d) / 4)) continue;
            }
            let tn = backTone!(x, y);
            tn = Math.max(0, Math.min(16, Math.round(tn * 4)));
            const aoF = Math.min(7, (d / 22) * 7 + BAYER[(y & 3) * 4 + (x & 3)]! / 16);
            const li = (tn * 8 + Math.floor(aoF)) * 3;
            out[o] = blut[li]!;
            out[o + 1] = blut[li + 1]!;
            out[o + 2] = blut[li + 2]!;
            out[o + 3] = alpha;
            continue;
          }
          const d = din[pi]! / 3;
          const gx = din[pi + 1]! - din[pi - 1]!;
          const gy = din[pi + PW]! - din[pi - PW]!;
          // природный камень: кромка сбоку и снизу чуть выщерблена
          if (rough && d < 1.6 && gy <= 0 && hash2(x >> 1, y >> 1, seed + 3) > 0.62) continue;
          const dl = Math.min(7, Math.max(0, (d - 5) / 8) + BAYER[(y & 3) * 4 + (x & 3)]! / 16);
          const di = Math.floor(dl);
          if (accent && di < 7) {
            const a = accent(x, y, d, gx, gy);
            if (a > 0) {
              // свет граней ложится и на вкрапление
              const ai = ((a - 1) * 8 + Math.min(7, d < 1.4 && gy + gx < 0 ? di + 1 : di)) * 3;
              out[o] = alut[ai]!;
              out[o + 1] = alut[ai + 1]!;
              out[o + 2] = alut[ai + 2]!;
              out[o + 3] = 255;
              continue;
            }
          }
          let tn: number;
          if (di >= 7) tn = 1.35 + (fringeN(x / 23, y / 23) - .5) * .7;
          else {
            tn = tone(x, y);
            if (d < 4.5) {
              // свет сверху-слева: верхние и левые грани светлее, нижние и правые — в тени
              const bev = Math.max(-1, Math.min(1, (0.6 * gx + 0.8 * gy) / 5));
              tn += bev * (1 - d / 4.5) * 1.5;
              if (d < 1.4) tn = bev > 0.25 ? tn + 0.7 : 0.2;
            }
          }
          const ti = Math.max(0, Math.min(16, Math.round(tn * 4)));
          const li = (ti * 8 + di) * 3;
          out[o] = lut[li]!;
          out[o + 1] = lut[li + 1]!;
          out[o + 2] = lut[li + 2]!;
          out[o + 3] = 255;
        }
      }
    }
  // Relief spans many tiles; the fake-wall buffer is included without exposing its borders.
  sculptWalls(W,H,z,seed,fd,bd,kd);
  if (bImg) bc.putImageData(bImg, 0, 0);
  fc.putImageData(fImg, 0, 0);
  let fake: HTMLCanvasElement | null = null;
  if (kImg) {
    fake = makeCanvas(W, H);
    fake.getContext('2d')!.putImageData(kImg, 0, 0);
  }

  // глубина в пикселях в точке (для окон и декора)
  const depthAt = (x: number, y: number): number => din[(Math.max(-PAD, Math.min(H + PAD - 1, y)) + PAD) * PW + Math.max(-PAD, Math.min(W + PAD - 1, x)) + PAD]! / 3;

  // Fit three-storey proportions to the foreground. Check the complete opening:
  // four corners alone could span a notch or paint across a secret pocket.
  if (z.material === 'brick') {
    for (let y = 7; y + 30 < H; y += 40) {
      nextWindow: for (let x = 7; x + 26 < W; x += 32) {
        const mode = Math.floor(hash2(x, y, seed + 21) * 10);
        if (mode === 9) continue;
        const width = mode === 1 || mode === 3 ? 22 : 16;
        const height = mode === 3 ? 28 : 20;
        const top = y + 28 - height;
        const d = depthAt(x+8, top+10);
        if (d > 53) continue;
        for(let v = top-2; v <= y+30; v+=4)
          for(let u = x-2; u <= x+width+2; u+=4)
            if (depthAt(u,v) < 5) continue nextWindow;
        const warm = hash2(x,y,seed+22);
        const lit = mode !== 4 && warm < .32;
        const frame = '#21182b', trim = '#74516a';
        const glass = lit ? (warm < .21 ? '#e99359' : '#d16d62') : '#18213a';
        fc.save();
        fc.globalAlpha = Math.max(.38,1-d/78);
        for(let i=0;i<width;i++) {
          const inset = mode===2 ? Math.round(8-Math.sqrt(64-(i-8)**2)) : 0;
          px(fc,x+i,top+inset-2,trim,1,height-inset+2);
          px(fc,x+i,top+inset-1,frame,1,height-inset+1);
          if(i>0 && i<width-1) {
            px(fc,x+i,top+inset,glass,1,height-inset);
            px(fc,x+i,top+inset,lit?'#ffd18c':'#35405a',1,2);
          }
        }
        if (lit && warm<.05) {
          px(fc,x+4,top+8,frame,3,4);
          px(fc,x+3,top+12,frame,5,height-12);
        }
        px(fc,x+width/2,top,frame,1,height);
        px(fc,x,top+6,frame,width,1);
        if(mode===4) for(let i=0;i<height;i+=3) px(fc,x+1,top+i,'#69425b',width-2,2);
        if(mode===3||mode===5) {
          for(let i=1;i<width;i+=4) px(fc,x+i,y+20,frame,1,9);
          px(fc,x-1,y+19,trim,width+2,1);
          px(fc,x-1,y+20,frame,width+2,1);
        }
        if(mode===0||mode===1) for(let i=0;i<height;i++) {
          const n=1+Math.round(Math.abs(i-13)/3);
          px(fc,x+1,top+i,'#843c57',n,1);
          px(fc,x+width-n-1,top+i,'#a6535b',n,1);
        }
        if(mode===6) {
          px(fc,x+4,y+23,'#86505a',10,5);
          for(let i=4;i<14;i+=3) {
            px(fc,x+i,y+20,'#43776b',2,4);
            px(fc,x+i,y+19+(i%2),'#e55d78',2,2);
          }
        }
        if(mode===7) {
          px(fc,x+11,y+21,'#746780',10,7);
          for(let i=0;i<3;i++) px(fc,x+12,y+22+i*2,frame,6,1);
          px(fc,x+19,y+26,'#67b4a1');
        }
        px(fc,x-2,y+28,trim,width+4,1);
        px(fc,x-1,y+29,frame,width+2,2);
        if(lit) glows.push({x:x+width/2,y:top+10,r:23,color:glass,a:.15*fc.globalAlpha,flicker:0});
        fc.restore();
      }
    }
  }

  facadePass(fc, map, zid, z, seed, depthAt, solidAt, glows);
  // Move any facade strokes over false masonry onto its own fading layer.
  if (fake) {
    const wall = fake.getContext('2d')!;
    for(let i=0;i<map.data.length;i++) if(rockAt(i)===T.FAKE) {
      const x = (i % map.w)*TILE, y = Math.floor(i/map.w)*TILE;
      wall.drawImage(front,x,y,TILE,TILE,x,y,TILE,TILE);
      fc.clearRect(x,y,TILE,TILE);
    }
  }

  // ── у кромки воды: мокрая полоса на берегу и бахрома водорослей ──
  if (z.material !== 'brick') {
    const algae = mix(z.top[1], z.water, 0.5);
    const algaeL = mix(z.top[0], z.water, 0.35);
    for (let ty = 1; ty < map.h; ty++)
      for (let tx = 0; tx < map.w; tx++) {
        if (map.data[ty * map.w + tx] !== T.WATER || map.raw(tx, ty - 1, T.EMPTY) === T.WATER) continue;
        const sy = ty * TILE + 3;
        for (const side of [-1, 1]) {
          if (!solidAt(tx + side, ty)) continue;
          const x0 = side < 0 ? tx * TILE - 5 : (tx + 1) * TILE;
          for (let i = 0; i < 5; i++) {
            const x = x0 + i;
            const h1 = hash2(x, ty, seed + 131);
            fc.fillStyle = 'rgba(0,0,0,0.28)';
            fc.fillRect(x, sy - 2, 1, 10 + Math.floor(h1 * 4));
            px(fc, x, sy - 3 - Math.floor(h1 * 2), algaeL);
            px(fc, x, sy - 2, algae, 1, 2 + Math.floor(h1 * 3));
          }
        }
      }
  }

  // ── окна и ниши на задней стене ──
  if (backMask && (z.material === 'brick' || z.material === 'sandstone' || z.material === 'adobe')) {
    const isB = (tx: number, ty: number): boolean => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && backMask[ty * map.w + tx] === 1 && !solidish(rockAt(ty * map.w + tx));
    for (let ty = 1; ty < map.h - 2; ty += 3)
      for (let tx = 1 + ((ty / 3) & 1); tx < map.w - 1; tx += 4) {
        if (!(isB(tx, ty) && isB(tx, ty + 1) && isB(tx, ty - 1) && isB(tx - 1, ty) && isB(tx + 1, ty) && isB(tx, ty + 2))) continue;
        const h1 = hash2(tx, ty, seed + 31);
        if (h1 > 0.7) continue;
        const x = tx * TILE + 3;
        const y = ty * TILE + 2;
        if (z.material === 'brick') {
          // окно во двор: рама, переплёт, иногда свет
          px(bc, x - 1, y - 1, mix('#000000', z.rock[2], 0.6), 12, 16);
          const on = h1 < 0.2;
          const col = on ? (h1 < 0.1 ? '#ffb85a' : '#7ad8ff') : '#0a0618';
          px(bc, x, y, on ? mix('#000000', col, 0.75) : col, 10, 14);
          px(bc, x + 4, y, mix('#000000', z.rock[1], 0.7), 2, 14);
          px(bc, x, y + 6, mix('#000000', z.rock[1], 0.7), 10, 1);
          px(bc, x - 2, y + 15, mix('#000000', z.rock[3], 0.6), 14, 1);
          if (on) glows.push({ x: x + 5, y: y + 7, r: 30, color: col, a: 0.3, flicker: 0 });
        } else {
          // стрельчатая ниша
          const dk = mix('#000000', z.rock[0], 0.55);
          for (let i = 0; i < 14; i++) {
            const half = i < 5 ? Math.round(Math.sqrt(Math.max(0, 25 - (5 - i) * (5 - i)))) : 5;
            px(bc, x + 5 - half, y + i, dk, half * 2, 1);
          }
          px(bc, x - 1, y + 14, mix('#000000', z.rock[3], 0.5), 12, 1);
          if (h1 < 0.16) {
            // светильник в нише
            px(bc, x + 4, y + 10, '#ffb050', 2, 3);
            px(bc, x + 4, y + 9, '#fff0b0', 2, 1);
            glows.push({ x: x + 5, y: y + 10, r: 36, color: '#ffa040', a: 0.4, flicker: 0.25 });
          }
        }
      }
  }

  // ── средний план: деревья, фонари, колонны позади героя ──
  if (scenery) paintScenery(bc, scenery, glows);

  // солёный берег Ашта: поверхность в паре клеток от воды
  const salty = (tx: number, ty: number): boolean => {
    if (zid !== 'asht') return false;
    for (let yy = ty - 1; yy <= ty + 1; yy++) for (let xx = tx - 3; xx <= tx + 3; xx++) if (map.raw(xx, yy, T.EMPTY) === T.WATER) return true;
    return false;
  };

  // под открытым небом: над клеткой до самого верха комнаты ни стены, ни задника помещения
  const openSky = (tx: number, ty: number): boolean => {
    if (backMask && ty > 0 && backMask[(ty - 1) * map.w + tx] === 1) return false;
    for (let yy = ty - 1; yy >= 0; yy--) if (solidAt(tx, yy)) return false;
    return true;
  };

  /** Где уже горит свисающий кристалл (x, y): соседние в грозди своего огня не получают. */
  const hangLit: number[][] = [];

  // ── кромки: трава, снег, карнизы; низ: корни, сосульки, натёки ──
  const top0 = z.top[0];
  const top1 = z.top[1];
  const top2 = z.top[2];
  let boardStart=0;
  for (let ty = 0; ty < map.h; ty++)
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.data[ty * map.w + tx]!;
      const X = tx * TILE;
      const Y = ty * TILE;
      if (!solidish(t)) {
        if (t === T.ONEWAY) {
          const l = map.raw(tx - 1, ty, T.EMPTY) !== T.ONEWAY;
          const r = map.raw(tx + 1, ty, T.EMPTY) !== T.ONEWAY;
          if (l) boardStart=tx;
          // A later self-lit edge pass is rendered AFTER the fake-wall
          // layer. Covered treads must not betray the secret with it.
          if (!veiled?.has(ty*map.w+tx)) {
            if (l || veiled?.has(ty*map.w+tx-1)) edges.push(X, Y, TILE);
            else edges[edges.length - 1]! += TILE;
          }
          fc.drawImage(platformTile(zid, l, r, platformVariant(boardStart, ty, tx-boardStart, seed+3)), X, Y);
        } else if (t === T.SPIKE) {
          let dir: 'up' | 'down' | 'left' | 'right' = 'up';
          if (solidAt(tx, ty + 1)) dir = 'up';
          else if (solidAt(tx, ty - 1)) dir = 'down';
          else if (solidAt(tx - 1, ty)) dir = 'right';
          else if (solidAt(tx + 1, ty)) dir = 'left';
          fc.drawImage(spikeTile(zid, dir, Math.floor(hash2(tx, ty, seed) * 3), wetSpikeVisuals && isSubmergedFloorSpike(map,tx,ty)), X, Y);
          // A restrained warning reflection keeps the steel readable in dark caves.
          if (zid === 'caves' && (tx + ty) % 4 === 0) glows.push({ x: X + 8, y: Y + 8, r: 18, color: '#d88b57', a: 0.16, flicker: 0 });
        }
        continue;
      }
      const dc = t === T.FAKE && fake ? fake.getContext('2d')! : fc;
      const above = ty > 0 ? rockAt((ty - 1) * map.w + tx) : t;
      const below = ty < map.h - 1 ? rockAt((ty + 1) * map.w + tx) : t;
      const openTop = ty > 0 && !solidish(above);
      const openBot = ty < map.h - 1 && !solidish(below);
      const openL = tx > 0 && !solidAt(tx - 1, ty);
      const openR = tx < map.w - 1 && !solidAt(tx + 1, ty);
      const wet = above === T.WATER || above === T.LAVA;
      if (t === T.ICE) {
        fc.fillStyle = 'rgba(150,215,255,0.5)';
        fc.fillRect(X, Y, TILE, TILE);
        px(fc, X + 2, Y + 1, '#e8f8ff', 5, 1);
        px(fc, X + 10, Y + 3, '#e8f8ff', 3, 1);
        px(fc, X + 4, Y + 9, 'rgba(232,248,255,0.5)', 1, 4);
        if (openTop) px(fc, X, Y, '#f4fcff', TILE, 1);
      }
      if (t === T.BREAK) {
        const v = Math.floor(hash2(tx, ty, seed + 77) * FRACTURE_VARIANTS);
        const horizontal = tileAt(tx-1,ty) === T.BREAK || tileAt(tx+1,ty) === T.BREAK;
        fc.save();
        fc.translate(X + 8, Y + 8);
        if (horizontal) fc.rotate(Math.PI / 2);
        fc.drawImage(fractureTile(zid, v), -8, -8);
        fc.restore();
      }
      if (openTop && t !== T.ICE) {
        for (let c = 0; c < TILE; c++) {
          const x = X + c;
          const h1 = hash2(x, ty, seed + 5);
          const h2 = hash2(x, ty, seed + 6);
          const n = noise2(x / 5, ty * 3.1, seed);
          switch (z.material) {
            case 'rock':
            case 'pebble': {
              if (wet) {
                // дно: ил и редкие водоросли
                px(dc, x, Y, mix(z.rock[2], z.water, 0.4), 1, 2);
                if (h1 > 0.86) px(dc, x, Y - 2 - Math.floor(h2 * 4), mix(top1, z.water, 0.3), 1, 2 + Math.floor(h2 * 4));
                break;
              }
              if (salty(tx, ty)) {
                // соляная корка у солёной воды: белая, с торчащими кристалликами
                const th = 2 + Math.floor(n * 2.2);
                px(dc, x, Y, '#fffaf2', 1, 1);
                px(dc, x, Y + 1, '#f0e4dc', 1, th - 1);
                px(dc, x, Y + th, '#c8a8a0');
                if (h2 > 0.7) px(dc, x, Y + th + 1, '#e8d8d0', 1, 1 + Math.floor(h1 * 3));
                if (above === T.EMPTY && h1 > 0.78) {
                  const bh = 1 + Math.floor(h2 * 2.5);
                  px(fc, x, Y - bh, '#ffffff', 1, bh);
                  if (bh > 1) px(fc, x, Y - bh + 1, '#e0d0d8');
                }
                break;
              }
              if (z.material === 'pebble') {
                // берег: песок, галька, редкая осока
                const th = 2 + Math.floor(n * 2);
                px(dc, x, Y, h1 > 0.5 ? top0 : mix(top0, '#ffffff', 0.25));
                px(dc, x, Y + 1, top0, 1, th - 1);
                px(dc, x, Y + th, top1);
                if (h2 > 0.75) px(dc, x, Y + th + 1, top1, 1, 1 + Math.floor(h1 * 2));
                if (above === T.EMPTY) {
                  const gx2 = (x / 3) | 0;
                  const hp = hash2(gx2, ty, seed + 19);
                  // галька: камешки по 2–3 пикселя, светлые сверху
                  if (hp > 0.7 && x % 3 === 0) {
                    const pc = hp > 0.9 ? z.rock[4] : hp > 0.8 ? '#8a9aa0' : '#c8b890';
                    px(fc, x, Y - 1, pc, 3 - (hp > 0.85 ? 1 : 0), 1);
                    px(fc, x, Y - 1, mix(pc, '#ffffff', 0.4));
                  }
                  if (h1 > 0.86) {
                    const bh = 2 + Math.floor(h2 * 4);
                    px(fc, x, Y - bh, mix(top2, '#2a6a5a', 0.4), 1, bh);
                    px(fc, x, Y - bh, top2);
                  }
                }
                break;
              }
              const th = 2 + Math.floor(n * 2.6);
              px(dc, x, Y, h1 > 0.35 ? top2 : top0);
              px(dc, x, Y + 1, top0, 1, th - 1);
              px(dc, x, Y + th, top1);
              if (h2 > 0.78) px(dc, x, Y + th + 1, top1, 1, 1 + Math.floor(h1 * 3));
              if (above === T.EMPTY) {
                if (h1 > (zid === 'tugai' ? 0.3 : 0.45)) {
                  // в тугаях трава выше и наполовину сухая
                  const bh = 1 + Math.floor(h2 * (zid === 'tugai' ? 4.6 : 3));
                  const dry = zid === 'tugai' && hash2(x, ty, seed + 7) > 0.55;
                  px(fc, x, Y - bh, dry ? top2 : top0, 1, bh);
                  if (bh > 1) px(fc, x, Y - bh, dry ? mix(top2, '#ffffff', 0.3) : top2);
                }
                if (zid === 'asht' && h2 > 0.93) px(fc, x, Y - 1, h1 > 0.5 ? '#ffd0dc' : '#ffffff');
                if (h1 > 0.972) {
                  // цветок
                  const fcol = h2 > 0.6 ? '#ffe9a8' : h2 > 0.3 ? '#ff8ab0' : '#b8a0ff';
                  px(fc, x, Y - 4, top1, 1, 4);
                  px(fc, x - 1, Y - 5, fcol, 3, 1);
                  px(fc, x, Y - 6, fcol, 1, 3);
                  px(fc, x, Y - 5, '#ffffff');
                }
              }
              break;
            }
            case 'granite': {
              if (wet) break;
              // снег: пухлая шапка
              const th = 3 + Math.floor(n * 3.4);
              const up = n > 0.55 ? 1 : 0;
              px(dc, x, Y - up, top2, 1, 2 + up);
              px(dc, x, Y + 2, top0, 1, th - 2);
              px(dc, x, Y + th, (x + ty) & 1 ? top1 : top0);
              px(dc, x, Y + th + 1, top1, 1, h2 > 0.7 ? 2 : 1);
              break;
            }
            case 'crystal': {
              px(dc, x, Y, h1 > 0.5 ? z.rock[4] : z.rock[3]);
              if (h1 > 0.9 && above === T.EMPTY) px(fc, x, Y - 1, top0);
              break;
            }
            case 'sandstone': {
              // плита пола и резной пояс под ней
              px(dc, x, Y, top2);
              px(dc, x, Y + 1, top0);
              px(dc, x, Y + 2, top1);
              px(dc, x, Y + 3, z.rock[0]);
              if (!openBot) {
                // резной пояс: жемчужник, зигзаг или ступенчатые зубцы — свой на каждом отрезке стены
                const kind = Math.floor(hash2(X >> 6, ty, seed + 17) * FRIEZE.length);
                const pat = FRIEZE[kind]!;
                const cx = ((x % 8) + 8) % 8;
                for (let r = 0; r < 8; r++) {
                  const ch = r === 0 || r === 7 ? 'h' : r === 1 || r === 6 ? 'd' : pat[r - 2]![cx]!;
                  if (ch === '.') continue;
                  px(dc, x, Y + 4 + r, ch === 'H' ? z.rock[4] : ch === 'h' ? z.rock[3] : ch === 'd' ? z.rock[0] : z.rock[1]);
                }
              }
              if (h1 > 0.93 && above === T.EMPTY) px(fc, x, Y - 1 - Math.floor(h2 * 3), '#8a9a4a', 1, 1 + Math.floor(h2 * 3));
              break;
            }
            case 'brick': {
              // парапет с неоновой кромкой
              px(dc, x, Y, top0);
              px(dc, x, Y + 1, top1);
              px(dc, x, Y + 2, z.rock[0]);
              px(dc, x, Y + 3, z.rock[4]);
              px(dc, x, Y + 4, z.rock[3]);
              break;
            }
            case 'adobe': {
              px(dc, x, Y, z.rock[4]);
              px(dc, x, Y + 1, mix(z.rock[4], top0, 0.35));
              px(dc, x, Y + 2, z.rock[1]);
              if (h1 > 0.95) px(dc, x, Y, top0);
              break;
            }
          }
        }
        // свесы травы и снега с краёв уступа
        if ((z.material === 'rock' || z.material === 'pebble' || z.material === 'granite') && !wet) {
          const hang = z.material === 'granite' ? top0 : top1;
          if (openL) {
            px(fc, X - 1, Y, top0, 1, 3);
            px(fc, X - 2, Y + 1, top0, 1, 2);
            px(fc, X - 1, Y + 3, hang, 1, 2 + Math.floor(hash2(tx, ty, seed + 8) * 4));
          }
          if (openR) {
            px(fc, X + TILE, Y, top0, 1, 3);
            px(fc, X + TILE + 1, Y + 1, top0, 1, 2);
            px(fc, X + TILE, Y + 3, hang, 1, 2 + Math.floor(hash2(tx, ty, seed + 9) * 4));
          }
        }
        // предметы на поверхности
        // предметы стоят позади героя — в заднем слое
        const undecoratedVeil=t===T.FAKE&&bareFakeSurface&&ty===bareFakeSurface[2]&&tx>=bareFakeSurface[0]&&tx<=bareFakeSurface[1];
        if(above===T.EMPTY&&!undecoratedVeil)topDecor(bc,z,zid,tx,ty,X,Y,seed,glows,solidAt,salty(tx,ty),z.material==='adobe'&&openSky(tx,ty));
        if (z.material === 'brick' && tx % 5 === 2) glows.push({ x: X + 8, y: Y + 1, r: 34, color: top0, a: 0.17, flicker: 0 });
      }
      if (openBot && below === T.EMPTY) {
        for (let c = 0; c < TILE; c++) {
          const x = X + c;
          const h1 = hash2(x, ty, seed + 15);
          const h2 = hash2(x, ty, seed + 16);
          const yb = Y + TILE;
          switch (z.material) {
            case 'rock':
            case 'pebble': {
              if (salty(tx, ty - 1) || (zid === 'asht' && h1 > 0.985)) {
                // соляные сосульки: белые, короткие, с розоватым кончиком
                if (h1 > 0.82) {
                  const len = 2 + Math.floor(h2 * 5);
                  px(fc, x, yb, '#f4ece8', 1, len);
                  px(fc, x, yb + len - 1, '#e8c8d0');
                }
                break;
              }
              // мох и висячие корни; в тугаях корни длиннее и гуще
              const moss = mix(top1, z.rock[1], 0.4);
              if (h1 > 0.6) px(fc, x, yb - 1, moss, 1, 1 + (h2 > 0.6 ? 1 : 0));
              const rootP = zid === 'tugai' ? 0.86 : 0.93;
              if (h1 > rootP) {
                const len = 4 + Math.floor(h2 * (zid === 'tugai' ? 18 : 12));
                const root = zid === 'tugai' ? '#4a3420' : mix(top1, z.rock[1], 0.5);
                for (let k = 0; k < len; k++) px(fc, x + Math.round(Math.sin(k * 0.6 + h2 * 9) * 0.8), yb + k, k % 4 === 3 && zid !== 'tugai' ? top0 : root);
                if (zid === 'tugai' && len > 10) px(fc, x + Math.round(Math.sin(len * 0.6 + h2 * 9) * 0.8) - 1, yb + len, '#5a4228', 3, 1);
              } else if (zid === 'varzob' && h1 > 0.9) {
                // свисающий мох прядью
                const len = 3 + Math.floor(h2 * 6);
                px(fc, x, yb, moss, 1, len);
                px(fc, x, yb, top1, 1, 1);
              }
              break;
            }
            case 'granite':
              // сосульки: широкие у основания, с бликом; редкие — длинные
              if (h1 > 0.78) {
                const len = 3 + Math.floor(h2 * (h1 > 0.96 ? 14 : 8));
                px(fc, x, yb, '#7aa8d8', 1, len);
                px(fc, x, yb, '#e8f6ff', 1, Math.max(1, len - 3));
                if (len > 5) {
                  px(fc, x + 1, yb, '#5a88c0', 1, Math.round(len * 0.55));
                  px(fc, x - 1, yb, '#b8dcff', 1, Math.round(len * 0.3));
                }
                px(fc, x, yb + len, '#c8e8ff');
              } else if (h1 > 0.7) px(fc, x, yb, '#d8ecff', 1, 1);
              break;
            case 'crystal':
              // натёки и свисающие кристаллы, крупные светятся
              if (h1 > 0.965) {
                const len = 5 + Math.floor(h2 * 8);
                const col = h2 > 0.5 ? z.accent : '#5ef0e0';
                for (let k = 0; k < len; k++) {
                  const w = k < len - 3 ? 2 : 1;
                  px(fc, x, yb + k, mix(col, '#000000', 0.3), w, 1);
                  px(fc, x, yb + k, mix(col, '#ffffff', 0.4), 1, 1);
                }
                px(fc, x, yb + len, '#ffffff');
                // огонь — один на гроздь: каждый огонь комнаты стоит в каждом кадре
                if (!hangLit.some((q) => Math.abs(q[0]! - x) < 44 && Math.abs(q[1]! - yb) < 40)) {
                  hangLit.push([x, yb]);
                  glows.push({ x: x + 1, y: yb + len * 0.6, r: 26, color: col, a: 0.32, flicker: 0.1 });
                }
              } else if (h1 > 0.7) {
                const len = 2 + Math.floor(h2 * 8);
                px(fc, x, yb, z.rock[2], 1, len);
                if (len > 4) {
                  px(fc, x + 1, yb, z.rock[1], 1, len - 3);
                  px(fc, x, yb, z.rock[3], 1, 2);
                }
              }
              break;
            case 'brick':
              // потёки под карнизом, свисающие кабели с лампочкой, петли проводов
              if (h1 > 0.95) {
                const len = 4 + Math.floor(h2 * 9);
                px(fc, x, yb, z.rock[0], 1, len);
                px(fc, x - 1, yb + len, z.rock[1], 3, 2);
                if (h2 > 0.6) {
                  px(fc, x, yb + len + 1, '#ffd27a');
                  glows.push({ x: x + 0.5, y: yb + len + 2, r: 18, color: '#ffc060', a: 0.3, flicker: 0.2 });
                }
              } else if (h1 > 0.93 && c < 8) {
                // петля провода до соседнего крепления
                const span = 6 + Math.floor(h2 * 8);
                for (let i = 0; i <= span; i++) px(fc, x + i, yb + Math.round(Math.sin((i / span) * Math.PI) * (2 + span * 0.25)), '#0a0612');
              } else if (h1 > 0.75) px(fc, x, yb, z.rock[0], 1, 1 + (h2 > 0.7 ? 1 : 0));
              break;
            case 'sandstone':
            case 'adobe':
              if (h1 > 0.96) {
                const len = 3 + Math.floor(h2 * 7);
                for (let k = 0; k < len; k++) px(fc, x + Math.round(Math.sin(k * 0.8 + h2 * 5) * 0.7), yb + k, mix(z.rock[1], '#3a4a20', 0.4));
              } else if (h1 > 0.9) px(fc, x, yb, z.rock[1], 1, 1 + Math.floor(h2 * 2));
              break;
          }
        }
      }
    }
  return { back, front, fake, glows, edges, edgeColor: platformEdge(zid) };
}

/**
 * Детали фасадов поверх кладки: водосточные трубы и провода в городе, бойницы в Хисоре,
 * резные медальоны в руинах. Всё гаснет в толще вместе со стеной.
 */
function facadePass(
  c: C2,
  map: Tilemap,
  zid: ZoneId,
  z: ZoneDef,
  seed: number,
  depthAt: (x: number, y: number) => number,
  solidAt: (x: number, y: number) => boolean,
  glows: RoomGlow[],
): void {
  const fade = (col: string, d: number, k0 = 60): string => mix('#000000', col, Math.max(0.12, 1 - d / k0));
  if (zid === 'city') {
    // водосточные трубы: от парапета вниз, пока стена не уйдёт в черноту
    for (let ty = 1; ty < map.h; ty++)
      for (let tx = 1, last = -99; tx < map.w - 1; tx++) {
        if (!solidAt(tx, ty) || solidAt(tx, ty - 1) || hash2(tx, ty, seed + 41) > 0.06 || tx - last < 7) continue;
        last = tx;
        const x = tx * TILE + 3 + Math.floor(hash2(tx, ty, seed + 42) * 9);
        const y0 = ty * TILE + 5;
        // только на высоком доме: под карнизом есть стена хотя бы на два тайла
        if (depthAt(x, y0 + 26) < 12) continue;
        // колено у парапета
        px(c, x - 3, y0, fade('#6a6488', 0), 4, 2);
        px(c, x - 3, y0, fade('#9a94b8', 0), 4, 1);
        for (let y = y0 + 2; y < map.ph; y += 1) {
          const d = depthAt(x, y);
          if (d < 2 || d > 44 || depthAt(x + 2, y) < 2) break;
          px(c, x - 1, y, fade('#0c0818', d, 44), 1, 1);
          px(c, x, y, fade('#6a6490', d, 44), 1, 1);
          px(c, x + 1, y, fade('#3a3458', d, 44), 1, 1);
          px(c, x + 2, y, fade('#0c0818', d, 44), 1, 1);
          if ((y - y0) % 14 === 7) px(c, x - 1, y, fade('#8a84a8', d, 44), 4, 1);
        }
      }
    // провода между окнами: провисают по цепной линии
    for (let gy = 0; gy * 40 < map.ph; gy++)
      for (let gx = 0; gx * 56 < map.pw; gx++) {
        if (hash2(gx, gy, seed + 43) > 0.4) continue;
        const x0 = gx * 56 + Math.floor(hash2(gx, gy, seed + 44) * 20);
        const len = 24 + Math.floor(hash2(gx, gy, seed + 45) * 30);
        const y0 = gy * 40 + 10 + Math.floor(hash2(gx, gy, seed + 46) * 16);
        const sag = 3 + len / 10;
        const dA = depthAt(x0, y0);
        const dB = depthAt(x0 + len, y0);
        if (dA < 4 || dB < 4 || dA > 40 || dB > 40) continue;
        for (let i = 0; i <= len; i++) {
          const t = i / len;
          const y = Math.round(y0 + 4 * sag * t * (1 - t));
          const d = depthAt(x0 + i, y);
          if (d < 2) break;
          px(c, x0 + i, y, fade('#06040c', d * 0.5), 1, 1);
        }
      }
  } else if (zid === 'hisor') {
    // бойницы: узкая щель в обрамлении, за некоторыми — огонь
    for (let gy = 0; gy * 48 < map.ph; gy++)
      for (let gx = 0; gx * 40 < map.pw; gx++) {
        const h1 = hash2(gx, gy, seed + 51);
        if (h1 > 0.45) continue;
        const x = gx * 40 + 10 + Math.floor(hash2(gx, gy, seed + 52) * 18);
        const y = gy * 48 + 12 + Math.floor(hash2(gx, gy, seed + 53) * 16);
        const dmin = Math.min(depthAt(x - 3, y - 3), depthAt(x + 5, y - 3), depthAt(x - 3, y + 14), depthAt(x + 5, y + 14));
        const dmax = depthAt(x + 1, y + 5);
        if (dmin < 6 || dmax > 34) continue;
        const k = dmax;
        px(c, x - 2, y - 2, fade(z.rock[4], k), 7, 15);
        px(c, x - 1, y - 1, fade(z.rock[1], k), 5, 13);
        const fire = h1 < 0.12;
        px(c, x, y, fire ? fade('#ff8a3a', k * 0.4) : '#0a0204', 3, 11);
        px(c, x + 1, y, fire ? fade('#ffd06a', k * 0.4) : '#160608', 1, 11);
        px(c, x - 2, y + 11, fade(mix(z.rock[4], '#ffffff', 0.15), k), 7, 1);
        if (fire) glows.push({ x: x + 1.5, y: y + 5, r: 26, color: '#ff8a3a', a: 0.35 * Math.max(0.3, 1 - k / 40), flicker: 0.3 });
      }
  } else if (zid === 'ruins') {
    // резные медальоны: розетка в круглой раме
    for (let gy = 0; gy * 52 < map.ph; gy++)
      for (let gx = 0; gx * 60 < map.pw; gx++) {
        if (hash2(gx, gy, seed + 61) > 0.5) continue;
        const cx = gx * 60 + 14 + Math.floor(hash2(gx, gy, seed + 62) * 30);
        const cy = gy * 52 + 14 + Math.floor(hash2(gx, gy, seed + 63) * 22);
        const dmin = Math.min(depthAt(cx - 9, cy - 9), depthAt(cx + 9, cy - 9), depthAt(cx - 9, cy + 9), depthAt(cx + 9, cy + 9));
        const dc = depthAt(cx, cy);
        if (dmin < 5 || dc > 36) continue;
        const kind = hash2(gx, gy, seed + 64);
        for (let yy = -8; yy <= 8; yy++)
          for (let xx = -8; xx <= 8; xx++) {
            const r = Math.sqrt(xx * xx + yy * yy);
            const a = Math.atan2(yy, xx);
            let col: string | null = null;
            if (r <= 8.4 && r > 7.4) col = z.rock[4];
            else if (r <= 7.4 && r > 6.5) col = z.rock[0];
            else if (r <= 6.5) {
              // лепестки розетки (8 или 6) и серединка
              const petals = kind > 0.5 ? 8 : 6;
              const pr = 2.2 + 3.6 * Math.abs(Math.cos((a * petals) / 2));
              if (r < 1.5) col = z.top[2];
              else if (r < pr - 0.8) col = xx + yy < 0 ? z.rock[4] : z.rock[3];
              else if (r < pr + 0.2) col = z.rock[0];
              else col = z.rock[1];
            }
            if (col) px(c, cx + xx, cy + yy, fade(col, dc, 50), 1, 1);
          }
      }
  }
}

/** Предметы на верхних поверхностях: кристаллы, кондиционеры, антенны, зубцы, камни. */
function topDecor(
  c: C2,
  z: ZoneDef,
  zid: ZoneId,
  tx: number,
  ty: number,
  X: number,
  Y: number,
  seed: number,
  glows: RoomGlow[],
  solidAt: (x: number, y: number) => boolean,
  salt: boolean,
  sky: boolean,
): void {
  const h = hash2(tx, ty, seed + 11);
  const h2 = hash2(tx, ty, seed + 12);
  const h3 = hash2(tx, ty, seed + 13);
  /** Тонкий стебель с наклоном от земли (x0 у земли) вверх на len. */
  const stem = (x0: number, len: number, lean: number, col: string): void => {
    for (let k = 0; k < len; k++) px(c, x0 + Math.round((lean * k * k) / (len * len)), Y - 1 - k, col);
  };
  switch (z.material) {
    case 'crystal':
      if (h < 0.16) {
        // друза: три кристалла разной высоты, светится
        const col = h2 > 0.7 ? z.accent2 : h2 > 0.35 ? z.accent : '#5ef0e0';
        const shard = (x: number, len: number, lean: number): void => {
          for (let k = 0; k < len; k++) {
            const w = k > len - 3 ? 1 : 2 + (len > 8 && k < 3 ? 1 : 0);
            const xx = x + Math.round((lean * k) / len);
            px(c, xx, Y - 1 - k, mix(col, '#000000', 0.25), w, 1);
            px(c, xx, Y - 1 - k, mix(col, '#ffffff', 0.45), 1, 1);
          }
          px(c, x + Math.round(lean), Y - 1 - len, '#ffffff');
        };
        shard(X + 6, 7 + Math.floor(h2 * 6), -1);
        shard(X + 9, 4 + Math.floor(h * 30), 2);
        shard(X + 3, 3 + Math.floor(h2 * 3), -2);
        glows.push({ x: X + 8, y: Y - 6, r: 44, color: col, a: 0.5, flicker: 0.12 });
      } else if (h > 0.9) {
        // светящиеся грибы: шляпка с бликом, иногда пара
        const cap = h2 > 0.5 ? '#5ef0e0' : '#c080ff';
        const mush = (x: number, hh: number, w: number): void => {
          px(c, x, Y - hh, '#3a2a5a', 1, hh);
          px(c, x - (w >> 1), Y - hh - 2, cap, w, 2);
          px(c, x - (w >> 1) + 1, Y - hh - 3, mix(cap, '#ffffff', 0.6), w - 2, 1);
          px(c, x - (w >> 1), Y - hh - 1, mix(cap, '#000000', 0.35), w, 1);
        };
        mush(X + 7, 3 + Math.floor(h3 * 3), 5);
        if (h3 > 0.4) mush(X + 11, 2, 3);
        glows.push({ x: X + 7.5, y: Y - 4, r: 26, color: cap, a: 0.42, flicker: 0.1 });
      } else if (h > 0.8) {
        // россыпь мелких кристаллов
        for (let i = 0; i < 4; i++) {
          const x = X + 2 + Math.floor(hash2(tx, i, seed + 14) * 12);
          const l = 1 + Math.floor(hash2(tx, i, seed + 15) * 3);
          px(c, x, Y - l, i & 1 ? z.top[2] : z.accent, 1, l);
        }
      }
      break;
    case 'brick':
      if (h < 0.1 && solidAt(tx + 1, ty)) {
        // кондиционер
        px(c, X + 2, Y - 8, '#6a6a88', 12, 8);
        px(c, X + 2, Y - 8, '#9a9ab8', 12, 1);
        px(c, X + 3, Y - 6, '#22222e', 7, 5);
        px(c, X + 4, Y - 5, '#3a3a4e', 5, 1);
        px(c, X + 4, Y - 3, '#3a3a4e', 5, 1);
        px(c, X + 11, Y - 6, '#3fe0d0', 1, 1);
      } else if (h < 0.15) {
        // спутниковая тарелка
        px(c, X + 8, Y - 6, '#4a4266', 1, 6);
        px(c, X + 6, Y - 1, '#4a4266', 5, 1);
        for (let i = 0; i < 6; i++) px(c, X + 3 + i, Y - 12 + Math.round(Math.abs(i - 2.5) * 0.6), i < 3 ? '#b8b0d0' : '#8a82a8', 1, 5 - Math.round(Math.abs(i - 2.5)));
        px(c, X + 11, Y - 11, '#4a4266', 1, 3);
        px(c, X + 11, Y - 12, '#ff3d8b');
      } else if (h < 0.18) {
        // световой люк
        px(c, X + 3, Y - 4, '#2a2440', 10, 4);
        px(c, X + 4, Y - 3, '#7ad8ff', 8, 2);
        px(c, X + 4, Y - 3, '#c8f4ff', 3, 1);
        glows.push({ x: X + 8, y: Y - 3, r: 18, color: '#7ad8ff', a: 0.3, flicker: 0 });
      } else if (h > 0.9) {
        // антенна
        px(c, X + 8, Y - 14, '#4a4266', 1, 14);
        px(c, X + 5, Y - 11, '#4a4266', 7, 1);
        px(c, X + 6, Y - 8, '#4a4266', 5, 1);
        px(c, X + 8, Y - 15, '#ff3d8b');
        glows.push({ x: X + 8.5, y: Y - 14.5, r: 12, color: '#ff3d8b', a: 0.5, flicker: 0.6 });
      } else if (h > 0.82) {
        // вентиляционный грибок
        px(c, X + 6, Y - 4, '#4a4266', 4, 4);
        px(c, X + 4, Y - 6, '#6a6288', 8, 2);
        px(c, X + 4, Y - 6, '#8a82a8', 8, 1);
      } else if (h > 0.78) {
        // ведро-кашпо с фикусом
        px(c, X + 5, Y - 4, '#a85a3a', 6, 4);
        px(c, X + 5, Y - 4, '#d07a4a', 6, 1);
        for (let i = 0; i < 5; i++) px(c, X + 4 + i * 2 - (i > 2 ? 1 : 0), Y - 6 - ((i * 3) % 4), i & 1 ? '#3a9a5a' : '#5ac87a', 2, 2);
      }
      break;
    case 'adobe':
      if (sky && hash2(tx >> 2, ty, seed + 14) < 0.45) {
        // зубцы крепостной стены — только под открытым небом и отрезками по четыре клетки:
        // на чётной клетке зубец с бойницей, на нечётной — проём с низким парапетом
        if (tx % 2 === 0) {
          px(c, X + 2, Y - 7, z.rock[3], 12, 7);
          px(c, X + 2, Y - 7, z.rock[4], 12, 1);
          px(c, X + 2, Y - 6, z.rock[4], 1, 6);
          px(c, X + 13, Y - 6, z.rock[1], 1, 6);
          px(c, X + 7, Y - 5, z.rock[0], 2, 3);
          px(c, X + 7, Y - 5, z.rock[1], 2, 1);
        } else {
          px(c, X, Y - 2, z.rock[3], 16, 2);
          px(c, X, Y - 2, z.rock[4], 16, 1);
        }
      } else if (h > 0.93) {
        // брошенный щит
        px(c, X + 5, Y - 6, '#3a1a12', 7, 6);
        px(c, X + 6, Y - 5, '#8a3a2a', 5, 4);
        px(c, X + 8, Y - 4, '#d8a84a', 1, 2);
      }
      break;
    case 'sandstone':
      if (h < 0.07) {
        // осколок плиты
        px(c, X + 4, Y - 3, z.rock[3], 7, 3);
        px(c, X + 5, Y - 4, z.rock[4], 4, 1);
        px(c, X + 4, Y - 3, z.rock[4], 6, 1);
        px(c, X + 10, Y - 2, z.rock[1], 1, 2);
      } else if (h < 0.11) {
        // обломок капители
        px(c, X + 3, Y - 5, z.rock[2], 10, 5);
        px(c, X + 3, Y - 5, z.rock[4], 10, 1);
        for (let i = 0; i < 3; i++) px(c, X + 4 + i * 3, Y - 3, z.rock[1], 2, 2);
        px(c, X + 12, Y - 4, z.rock[1], 1, 4);
      } else if (h > 0.93) {
        // колючий куст
        for (let i = 0; i < 5; i++) stem(X + 5 + i * 2, 3 + Math.floor(hash2(tx, i, seed + 16) * 4), i - 2, i & 1 ? '#7a6a3a' : '#9a8a4a');
      } else if (h > 0.9) {
        // черепки
        px(c, X + 4, Y - 1, '#a85a2a', 3, 1);
        px(c, X + 9, Y - 2, '#c8743a', 2, 2);
        px(c, X + 12, Y - 1, '#8a4a22', 2, 1);
      }
      break;
    case 'granite':
      if (h < 0.08) {
        // заснеженный камень
        px(c, X + 4, Y - 4, z.rock[2], 8, 4);
        px(c, X + 5, Y - 5, z.rock[3], 6, 1);
        px(c, X + 4, Y - 6, '#ffffff', 7, 2);
        px(c, X + 5, Y - 7, '#ffffff', 4, 1);
        px(c, X + 11, Y - 3, z.rock[1], 1, 3);
      } else if (h < 0.1) {
        // рога архара на камне — памирская примета
        px(c, X + 5, Y - 3, z.rock[3], 6, 3);
        px(c, X + 5, Y - 4, '#ffffff', 6, 1);
        for (let i = 0; i < 6; i++) {
          const a = i * 0.55;
          px(c, X + 8 - Math.round(Math.sin(a) * 4), Y - 5 - Math.round((1 - Math.cos(a)) * 3), '#e8dcc0', 1, 1);
          px(c, X + 8 + Math.round(Math.sin(a) * 4), Y - 5 - Math.round((1 - Math.cos(a)) * 3), '#c8b898', 1, 1);
        }
      } else if (h > 0.92) {
        // ледяные иглы
        for (let i = 0; i < 4; i++) {
          const x = X + 3 + i * 3;
          const l = 2 + Math.floor(hash2(tx, i, seed + 17) * 5);
          px(c, x, Y - l, '#9ac8f0', 1, l);
          px(c, x, Y - l, '#ffffff', 1, 1);
        }
      }
      break;
    case 'rock':
    case 'pebble':
      if (salt) {
        // соляные друзы на берегу
        if (h < 0.18) {
          for (let i = 0; i < 4; i++) {
            const x = X + 3 + i * 3;
            const l = 2 + Math.floor(hash2(tx, i, seed + 18) * 4);
            px(c, x, Y - l, '#f4ece8', 2, l);
            px(c, x, Y - l, '#ffffff', 1, l);
            px(c, x + 1, Y - 1, '#c8a8a8', 1, 1);
          }
        }
        break;
      }
      if (h < 0.07) {
        // валун во мху
        px(c, X + 3, Y - 4, z.rock[2], 9, 4);
        px(c, X + 4, Y - 6, z.rock[3], 7, 2);
        px(c, X + 5, Y - 7, z.rock[4], 4, 1);
        px(c, X + 4, Y - 6, z.top[1], 3, 1);
        px(c, X + 11, Y - 4, z.rock[1], 1, 4);
      } else if (h > 0.93) {
        // куст
        px(c, X + 4, Y - 5, z.top[1], 8, 5);
        px(c, X + 5, Y - 7, z.top[1], 6, 2);
        px(c, X + 5, Y - 6, z.top[0], 4, 3);
        px(c, X + 6, Y - 7, z.top[2], 2, 1);
        px(c, X + 9, Y - 4, z.top[0], 2, 2);
        if (h2 > 0.5) px(c, X + 7, Y - 5, '#ff8ab0');
      } else if (h > 0.84) {
        if (zid === 'tugai' || z.material === 'pebble') {
          // рогоз: стебли с бархатными початками
          const n = 3 + Math.floor(h2 * 3);
          for (let i = 0; i < n; i++) {
            const x = X + 2 + Math.floor(hash2(tx, i, seed + 19) * 12);
            const l = 8 + Math.floor(hash2(tx, i, seed + 20) * 9);
            const lean = (hash2(tx, i, seed + 21) - 0.5) * 4;
            stem(x, l, lean, i & 1 ? '#6a7a3a' : '#8a9a4a');
            if (hash2(tx, i, seed + 22) > 0.35) {
              const tx2 = x + Math.round(lean * 0.8);
              px(c, tx2, Y - l + 1, '#6a3a1e', 2, 4);
              px(c, tx2, Y - l + 1, '#8a5a2e', 1, 3);
              px(c, tx2, Y - l - 1, '#6a7a3a', 1, 2);
            }
          }
        } else if (zid === 'asht') {
          // тюльпаны в траве
          for (let i = 0; i < 3; i++) {
            const x = X + 3 + i * 4 + Math.floor(hash2(tx, i, seed + 23) * 2);
            const l = 4 + Math.floor(hash2(tx, i, seed + 24) * 4);
            stem(x, l, 0, '#6a8a3a');
            px(c, x - 1, Y - l - 2, '#e8343a', 3, 2);
            px(c, x, Y - l - 3, '#ff6a5a', 1, 1);
            px(c, x - 1, Y - l - 3, '#b81a2a');
            px(c, x + 1, Y - l - 3, '#b81a2a');
          }
        } else {
          // папоротник: дуги вай с листочками
          for (let i = 0; i < 4; i++) {
            const dir = i & 1 ? 1 : -1;
            const len = 6 + Math.floor(hash2(tx, i, seed + 25) * 5);
            for (let k = 0; k < len; k++) {
              const fx = X + 8 + dir * Math.round(k * 0.7);
              const fy = Y - 1 - Math.round(Math.sin((k / len) * 2.2) * len * 0.7);
              px(c, fx, fy, k < 2 ? z.top[1] : z.top[0]);
              if (k > 1 && k % 2 === 0) px(c, fx, fy - 1, z.top[2]);
            }
          }
        }
      } else if (h < 0.1 && zid === 'varzob') {
        // опята у камня
        for (let i = 0; i < 3; i++) {
          const x = X + 5 + i * 3;
          px(c, x, Y - 2, '#e8dcc0', 1, 2);
          px(c, x - 1, Y - 3, '#c87a3a', 3, 1);
          px(c, x, Y - 4, '#e89a5a', 1, 1);
        }
      }
      break;
  }
}
