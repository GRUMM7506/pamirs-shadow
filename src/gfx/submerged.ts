import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

/** Static, grounded architecture for the diving route. No interactive silhouettes. */
export function submergedStreet(room: RoomDef) {
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    if (room.zone !== 'lake') return;
    const t = TILE;
    const box = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const line = (x: number, y: number, u: number, v: number, c: string): void => {
      const n = Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y)));
      for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / (n || 1), y + ((v - y) * i) / (n || 1), 1, 1, c);
    };
    const tile = (x: number, y: number): string => room.rows[y]?.[x] ?? '#';
    const open = (x: number, y: number): boolean => '. ~w:'.includes(tile(x, y));
    const protectedAt = (x: number, y: number): boolean =>
      (room.ents ?? []).some((e) => {
        if (['current', 'enemy', 'bubbles', 'neon'].includes(e.type)) return false;
        const w = Number(e.w ?? 1),
          h = Number(e.h ?? 1);
        return x >= e.x - 3 && x <= e.x + w + 3 && y >= e.y - 3 && y <= e.y + h + 2;
      });
    function post(x: number, y: number, h: number): void {
      box(x, y - h, 7, h, '#293f44');
      box(x + 1, y - h, 2, h, '#697267');
      for (let v = y - h + 7; v < y; v += 17) {
        box(x - 1, v, 9, 2, '#969373');
        box(x + 4, v + 3, 1, 8, '#3a514e');
      }
      box(x - 3, y - 3, 13, 3, '#374d4b');
    }
    function masonry(x: number, y: number, w: number, h: number): void {
      box(x, y - h, w, h, '#344e55');
      for (let yy = 0; yy < h; yy += 9) {
        box(x, y - h + yy, w, 1, '#617777');
        for (let xx = yy % 18 ? 7 : 0; xx < w; xx += 17) box(x + xx, y - h + yy, 1, 9, '#223e49');
      }
      box(x - 2, y - h, w + 4, 3, '#84938a');
      box(x + 3, y - h + 4, 3, 3, '#8b9a8e');
    }
    function kelp(x: number, y: number, seed: number): void {
      for (let k = 0; k < 4; k++) {
        const h = 12 + ((seed + k * 11) % 26),
          xx = x + k * 4;
        let prev = xx;
        for (let yy = 0; yy < h; yy++) {
          const bend = Math.round(Math.sin(yy * 0.18 + k) * 3),
            px = xx + bend;
          line(prev, y - yy + 1, px, y - yy, k % 2 ? '#3b6b65' : '#315b59');
          prev = px;
          if (yy % 8 === 3) box(px + (k % 2 ? -4 : 1), y - yy, 4, 2, '#568076');
        }
      }
      box(x - 2, y - 2, 19, 2, '#61746b');
    }
    function jar(x: number, y: number): void {
      box(x + 3, y - 15, 8, 3, '#8a8270');
      box(x + 5, y - 12, 4, 3, '#716f61');
      box(x + 1, y - 9, 12, 7, '#706b5d');
      box(x + 3, y - 2, 8, 2, '#4c5e5b');
      box(x + 2, y - 8, 2, 5, '#a28e73');
      box(x + 10, y - 7, 3, 4, '#3d5657');
      line(x + 6, y - 8, x + 8, y - 4, '#394d4d');
    }
    // The stricken launch rests on the actual two-tile stone shelf, never in midwater.
    if (room.id === 'l_wreck') {
      const x = 8 * t,
        y = 12 * t,
        w = 18 * t;
      for (let i = 0; i < 7; i++) box(x + i * 5, y - 5 - i * 3, w - i * 10, 3, i % 2 ? '#655d4f' : '#80735c');
      box(x + 8, y - 26, w - 16, 4, '#aaa080');
      box(x + 14, y - 22, w - 28, 2, '#364d50');
      for (let i = 23; i < w - 20; i += 27) {
        line(x + i, y - 23, x + i + 6, y - 3, '#394e4e');
        box(x + i + 1, y - 17, 2, 2, '#b1a184');
      }
      const cab = x + 9 * t;
      box(cab, y - 66, 56, 40, '#4b6264');
      box(cab - 4, y - 70, 64, 5, '#a29c80');
      box(cab + 6, y - 60, 18, 21, '#253f4e');
      box(cab + 30, y - 60, 18, 21, '#294752');
      box(cab + 8, y - 58, 12, 2, '#71968e');
      box(cab + 32, y - 58, 12, 2, '#71968e');
      box(cab + 26, y - 64, 2, 36, '#9c957a');
      box(cab - 1, y - 32, 58, 3, '#847c62');
      line(x + 35, y - 25, x + 64, y - 76, '#576e6a');
      line(x + 64, y - 76, x + 114, y - 26, '#677a70');
      box(x + 62, y - 82, 3, 58, '#8b8770');
      for (let i = 0; i < 6; i++) box(x + 19 + i * 38, y - 9, 12, 2, '#3f6761');
      // A dim rescued lamp remains clear of the save point and the survivor.
      box(cab + 49, y - 47, 5, 8, '#d4ae70');
      lights.push({ x: cab + 51, y: y - 43, r: 36, a: 0.16, color: '#d4ae70', flicker: 0.02 });
    }
    if (room.id === 'l_pier') {
      for (const [l, r] of [
        [30, 35],
        [36, 51],
        [63, 68],
        [78, 95],
        [96, 102],
        [107, 118],
      ]) {
        const y = 11 * t;
        for (let x = l * t; x < (r + 1) * t; x += 12) {
          box(x, y, 11, 3, '#a39a78');
          box(x, y + 3, 11, 3, '#635f50');
        }
        for (const x of [l * t + 3, (r + 1) * t - 10]) {
          let bottom = 12;
          while (bottom < room.rows.length - 1 && tile(Math.floor(x / t), bottom) !== '#') bottom++;
          post(x, bottom * t, Math.max(6, bottom * t - y + 13));
        }
      }
      // Mooring coils and low bollards leave the evacuation checkpoint visible.
      for (const x of [32 * t, 80 * t, 113 * t]) {
        box(x, 11 * t - 13, 7, 13, '#485d59');
        box(x - 3, 11 * t - 13, 13, 3, '#92947a');
        box(x + 9, 11 * t - 3, 15, 2, '#ad9e79');
        box(x + 11, 11 * t - 5, 11, 1, '#6b715f');
      }
    }
    if (room.id === 'l_guide_bell') {
      const floor = 11 * t,
        left = 34 * t,
        right = 49 * t;
      post(left, floor, 116);
      post(right, floor, 116);
      box(left - 4, floor - 117, right - left + 15, 8, '#596659');
      box(left - 7, floor - 120, right - left + 21, 3, '#a6a07b');
      line(left + 6, floor - 109, left + 42, floor - 81, '#78806b');
      line(right, floor - 109, right - 36, floor - 81, '#78806b');
      box(left + 8, floor - 112, right - left - 9, 2, '#384d4a');
      // Empty crossbeam frames the separate bell mechanism drawn by the game.
      for (let i = 0; i < 3; i++) box(left - 2, floor - 88 + i * 21, 11, 2, '#b1a17a');
    }
    if (room.id === 'l_cave') {
      const floor = 11 * t;
      for (const x of [66 * t, 79 * t]) {
        masonry(x, floor, 18, 38);
        box(x - 3, floor - 41, 24, 4, '#a2aa91');
        box(x + 6, floor - 34, 3, 23, '#6f8a7f');
      }
      box(66 * t - 3, floor - 47, 13 * t + 24, 6, '#667d75');
      box(67 * t, floor - 50, 11 * t, 3, '#91a08b');
      for (let i = 0; i < 9; i++) box(68 * t + i * 16, floor - 44, 5, 2, '#acc0a0');
      // The alcove stays open around the swimmer's shrine at x72.
      lights.push({ x: 72 * t, y: floor - 28, r: 68, a: 0.12, color: '#75b8ac', flicker: 0.015 });
    }
    // Small, clustered underwater remains stand only on exposed real bedrock.
    // False rock, caches and breathing platforms receive no misleading markers.
    for (let y = 4; y < room.rows.length; y++)
      for (let x = 2; x < room.rows[y].length - 3; x++) {
        // Brass pilot lights flank the four-tile throat of each inverted diving bell.
        if (
          tile(x - 1, y) === '#' &&
          tile(x + 4, y) === '#' &&
          room.rows[y].slice(x, x + 4) === '~~~~' &&
          room.rows[y - 1].slice(x, x + 4) === '....' &&
          room.rows[y + 1]?.slice(x, x + 4) === '~~~~'
        ) {
          for (const px of [x * t - 5, (x + 4) * t + 5]) {
            const py = y * t;
            box(px - 4, py - 9, 8, 9, '#342d36');
            box(px - 3, py - 8, 6, 7, '#ab683c');
            box(px - 2, py - 7, 4, 5, '#ffe090');
            box(px - 1, py - 6, 2, 3, '#fffee5');
            lights.push({ x: px, y: py - 5, r: 39, a: 0.38, color: '#ffbb48', flicker: 0.02 });
          }
        }
        if (tile(x, y) !== '#' || !['~', 'w'].includes(tile(x, y - 1))) continue;
        if (!open(x, y - 2) || !open(x + 1, y - 1) || tile(x + 1, y) !== '#') continue;
        if (protectedAt(x, y) || protectedAt(x + 1, y)) continue;
        const seed = (x * 83 + y * 137 + room.id.length * 23) >>> 0;
        if (seed % 19 !== 0) continue;
        const px = x * t + 2,
          py = y * t;
        if (seed % 3 === 0) kelp(px, py, seed);
        else if (seed % 3 === 1) {
          jar(px, py);
          box(px + 16, py - 3, 9, 3, '#61746b');
        } else if (open(x, y - 3) && open(x + 1, y - 2)) {
          masonry(px, py, 23, 12);
          box(px + 5, py - 17, 12, 5, '#526e70');
          box(px + 6, py - 17, 9, 1, '#87958a');
        }
      }
  };
}

const swing = (time: number) => Math.round(18 * Math.sin((time * Math.PI) / 48));
export const bellReady = (time: number) => swing(time) >= 17;

export function diveMachine(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  bell: boolean,
  on: boolean,
  time: number,
) {
  const ink = '#102832',
    iron = '#49606a',
    edge = '#91abb2',
    gold = '#c98748',
    white = '#ffe2a1';
  const light = on ? '#67f5ca' : bell && bellReady(time) ? white : '#f65b69';
  const box = (u: number, v: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x + u), Math.round(y + v), w, h);
  };
  if (bell) {
    box(-5, -113, 10, 26, ink);
    box(-3, -112, 5, 26, gold);
    for (let j = 0; j < 25; j++) {
      const r = Math.round(9 + Math.sqrt(j) * 1.3 + (j * j) / 84);
      box(-r - 2, -94 + j, 2 * r + 4, 1, ink);
      box(-r, -94 + j, 2 * r, 1, gold);
      box(-r + 3, -94 + j, 4, 1, '#f7c77b');
      box(r - 7, -94 + j, 7, 1, '#94553c');
    }
    for (const h of [-88, -73, -70]) box(h === -88 ? -12 : -21, h, h === -88 ? 24 : 42, 1, white);
    box(-25, -69, 50, 5, ink);
    const dx = on ? 0 : swing(time);
    for (let j = 0; j < 22; j++) box((dx * j) / 21 - 1, -71 + j, 3, 2, edge);
    box(dx - 4, -54, 9, 9, ink);
    box(dx - 3, -53, 7, 7, light);
    box(20, -67, 5, 22, light);
    box(-1, -40, 3, 36, iron);
  } else {
    box(-47, -42, 75, 39, ink);
    box(-45, -40, 71, 33, iron);
    for (const u of [-54, 22]) {
      box(u, -28, 13, 27, ink);
      box(u + 2, -26, 9, 25, '#b54f37');
      for (const v of [-21, -9]) box(u - 1, v, 15, 3, edge);
    }
    for (let j = -15; j <= 15; j++) {
      const w = Math.floor(Math.sqrt(225 - j * j));
      box(-24 - w, -23 + j, 2 * w + 1, 1, Math.abs(j) > 13 ? edge : ink);
    }
    for (let k = 0; k < 5; k++)
      for (let r = 2; r <= 11; r++) {
        const a = (k * Math.PI * 2) / 5 + (on ? time * 0.12 : 0) + r * 0.06;
        box(-25 + r * Math.cos(a), -24 + r * Math.sin(a), 3, 3, on ? '#55cecb' : iron);
      }
    box(-27, -26, 6, 6, gold);
    box(-6, -36, 25, 10, ink);
    for (let i = 0; i < 5; i++) box(-3 + i * 4, -34, 2, 6, on || i === 0 ? light : iron);
  }
  box(-12, -5, 24, 5, ink);
  box(-10, -4, 20, 2, edge);
  box(-9, -22, 18, 18, ink);
  box(-7, -20, 14, 14, iron);
  box(-5, -18, 10, 9, light);
  box(-3, -17, 6, 2, white);
}
