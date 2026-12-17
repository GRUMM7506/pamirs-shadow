import { fallsLayout } from '../world/falls-layout';
import { TILE, VIEW_H } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

/** Hand-painted roadside scenery, baked behind the actors and collision tiles. */
export function varzobStreet(room: RoomDef) {
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    const T = TILE, ink = '#202332';
    function box(x: number, y: number, w: number, h: number, color: string): void {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function glow(x: number, y: number, color: string, r = 30, a = .22): void {
      lights.push({ x, y, color, r, a, flicker: .04 });
    }
    function lamp(x: number, y: number): void {
      box(x, y, 1, 9, '#3d3944');
      box(x - 4, y + 8, 9, 2, ink);
      box(x - 3, y + 10, 7, 9, '#a48760');
      box(x - 1, y + 11, 2, 6, '#edc58a');
      box(x - 4, y + 19, 9, 2, ink);
      glow(x, y + 14, '#e5b87a');
    }
    function gauge(x: number, top: number, bottom: number): void {
      box(x - 2, top, 6, bottom - top, ink);
      box(x, top, 3, bottom - top, '#aa9b7c');
      for (let y = top + 3, n = 0; y < bottom - 2; y += 6, n++) {
        box(x, y, n % 3 ? 2 : 4, 1, '#393c49');
        if (n % 3 === 0) box(x - 5, y, 2, 2, '#7f8071');
      }
    }
    function cable(x: number, y: number, end: number, dy: number, sag: number): void {
      for (let xx = x; xx <= end; xx++) {
        const u = (xx - x) / (end - x);
        box(xx, y + dy * u + 4 * sag * u * (1 - u), 1, 1, '#53505b');
      }
    }
    function water(left: number, top: number, width: number, depth: number): void {
      // Broken, subdued streaks sit in empty space below the dry bank, never on treads.
      for (let i = 0; i < width; i += 5) {
        const x = left + i, y = top + (i * 7 % Math.max(1, depth));
        const tile = room.rows[Math.floor(y / T)]?.[Math.floor(x / T)];
        if (tile !== '.' && tile !== '~') continue;
        box(x, y, 3 + i % 7, 1, i % 3 ? '#3c6775' : '#739495');
        if (i % 4 === 0) box(x + 2, y - 2, 2, 1, '#8aa4a0');
      }
    }
    function spray(x: number, y: number, width: number, height: number): void {
      for (let i = 0; i < 58; i++) {
        const xx = x + (i * 31 % width), yy = y + (i * 47 % height);
        if (!'.~'.includes(room.rows[Math.floor(yy / T)]?.[Math.floor(xx / T)] ?? '#')) continue;
        box(xx, yy, i % 7 ? 1 : 2, i % 4 ? 1 : 3, i % 3 ? '#547683' : '#86a6a6');
      }
    }
    function cascade(cx: number, half: number, bottom: number): void {
      ctx.save();
      for (let i = -half; i < half; i += 2) {
        const edge = Math.abs(i) / half;
        const x = cx + i, seed = (i + half) * 157;
        ctx.globalAlpha = (.78 - edge * edge * .65);
        box(x, 0, 2, bottom, seed % 5 ? '#367993' : '#549aab');
        for (let y = seed % 89; y < bottom; y += 71 + seed % 53) {
          box(x, y, 1, 13 + seed % 49, '#a4d6ce');
          box(x, y - 6, 1, 3, '#95c7cc');
        }
      }
      for (let i = 0; i < 130; i++) {
        const dx = i * 47 % (half * 3) - half * 1.5;
        ctx.globalAlpha = .12 + (i % 5) * .06;
        box(cx + dx, bottom - 32 + Math.abs(dx) * .2 + i * 17 % 26, 5 + i % 13, 2 + i % 8, '#c2e1df');
      }
      ctx.restore();
    }
    const falls = fallsLayout[room.id];
    if (falls) for (const [center, width] of falls.streams)
      cascade(center * T, width * T / 2, falls.surface * T);
    // Anchor each upright to the next deck or the rock ceiling.
    for (const [row, line] of room.rows.entries()) {
      for (const deck of line.matchAll(/=+/g)) {
        const left = deck.index! * T, right = left + deck[0].length * T;
        const y = row * T;
        for (const side of [1, -1]) {
          const x = side > 0 ? left + 10 : right - 12;
          let anchor = row - 1;
          while (anchor > 0 && !'#='.includes(room.rows[anchor][Math.floor(x / T)])) anchor--;
          const top = anchor * T;
          box(x, top, 3, y - top + 26, '#292936');
          box(x, top, 1, y - top + 26, '#68605a');
          for (let i = 0; i < 18; i++) box(x + side * i, y + 24 - i, 2, 3, '#493d39');
          box(x - 2, y + 17, 7, 5, '#34343c');
          box(x, y + 18, 2, 2, '#9c8267');
        }
      }
    }
    switch (room.id) {
      case 'v_foot': {
        // A squat, round-nosed regional bus, parked on the actual boarding floor.
        const x = 21 * T, floor = 11 * T, y = floor - 67;
        box(x + 7, y + 6, 176, 52, ink);
        box(x + 13, y, 158, 6, '#6d6856');
        box(x + 6, y + 8, 179, 43, '#ab945d');
        box(x + 3, y + 19, 184, 29, '#b8a36c');
        box(x + 7, y + 45, 177, 14, '#70664d');
        box(x + 9, y + 42, 175, 3, '#78523e');
        for (let i = 0; i < 6; i++) {
          box(x + 15 + i * 23, y + 10, 20, 25, '#3a4651');
          box(x + 17 + i * 23, y + 12, 16, 17, i % 2 ? '#576d73' : '#627779');
          box(x + 18 + i * 23, y + 13, 2, 13, '#80908a');
          box(x + 16 + i * 23, y + 30, 18, 3, '#333c49');
        }
        box(x + 155, y + 10, 23, 25, '#303d49');
        box(x + 158, y + 12, 17, 20, '#6d8587');
        box(x + 169, y + 14, 2, 16, '#94a19a');
        box(x + 180, y + 24, 9, 2, '#4f4b47');
        box(x + 187, y + 20, 3, 8, '#333743');
        for (const wheel of [36, 145]) {
          box(x + wheel - 11, floor - 23, 23, 17, '#3f3a3e');
          box(x + wheel - 9, floor - 20, 19, 19, '#191f2a');
          box(x + wheel - 5, floor - 17, 11, 12, '#69716c');
          box(x + wheel - 2, floor - 14, 5, 5, '#303c46');
        }
        box(x + 10, y + 48, 15, 3, '#b9ad82');
        box(x + 171, y + 47, 10, 4, '#d1c397');
        box(x + 2, y + 56, 183, 3, '#464b4b');
        // Pixel route plate 04, distinct from game text and collectibles.
        box(x + 70, y + 2, 24, 7, '#292c35');
        box(x + 74, y + 3, 5, 5, '#d9ca93');
        box(x + 75, y + 4, 3, 3, '#292c35');
        box(x + 84, y + 3, 1, 3, '#d9ca93');
        box(x + 88, y + 3, 1, 5, '#d9ca93');
        box(x + 84, y + 5, 5, 1, '#d9ca93');
        // Ticket window below the street: solid plaster base, no door-shaped recess.
        const bx = 21 * T, by = 29 * T - 72;
        box(bx, by, 119, 72, '#343440');
        box(bx + 5, by + 5, 109, 3, '#71635a');
        box(bx + 17, by + 20, 68, 25, '#242d3a');
        box(bx + 20, by + 23, 62, 18, '#577073');
        for (let i = 0; i < 5; i++) box(bx + 27 + i * 11, by + 23, 1, 19, '#343f4a');
        box(bx + 46, by + 35, 14, 9, '#202a36');
        box(bx + 18, by + 45, 67, 2, '#756658');
        box(bx + 24, by + 10, 54, 6, '#685b50');
        for (let i = 0; i < 5; i++) box(bx + 29 + i * 9, by + 12, 4, 2, '#ac9876');
        lamp(bx + 101, by + 9);
        break;
      }
      case 'v_road_canopies':
        for (const [left, right] of [[0, 6], [14, 19], [27, 32], [40, 45], [53, 59]]) {
          const x = left * T + 3, w = (right - left + 1) * T - 6, y = 11 * T - 55;
          for (const px of [x + 6, x + w - 9]) {
            box(px, y, 4, 55, '#443b40');
            box(px + 1, y, 1, 55, '#90725b');
          }
          for (let i = 0; i < w; i++) {
            const rise = Math.floor(Math.min(i, w - i) / 4);
            const stripe = Math.floor(i / 9) % 2;
            box(x + i, y - rise, 1, rise + 5, stripe ? '#8d4742' : '#bd8556');
            box(x + i, y - rise, 1, 2, '#d6a565');
            box(x + i, y + 4, 1, 2 + i % 9, stripe ? '#68373b' : '#995e43');
          }
          box(x, y + 2, w, 2, '#473739');
          lamp(x + Math.floor(w / 2), y + 5);
        }
        break;
      case 'v_road_transfer': {
        const x = 7 * T, bottom = 31 * T;
        for (const side of [-1, 1]) {
          box(x + side * 13, 28, 4, bottom - 28, '#343e4b');
          box(x + side * 13 + 1, 28, 1, bottom - 28, '#6b7376');
        }
        for (let y = 36; y < bottom - 16; y += 25) {
          for (let k = 0; k < 25; k++) box(x - 10 + k, y + k, 1, 1, '#454f59');
        }
        box(x - 22, 27, 48, 8, '#454b53');
        for (const cx of [x - 10, x + 15]) {
          box(cx - 6, 20, 13, 13, ink);
          box(cx - 4, 22, 9, 9, '#8b795d');
          box(cx - 1, 24, 3, 5, '#37424c');
        }
        cable(x + 15, 24, 54 * T, 30, 12);
        for (const cx of [10 * T + 5, 14 * T - 5]) box(cx, 34, 1, 25 * T - 34, '#444c58');
        lamp(52 * T, 5 * T);
        break;
      }
      case 'v_river':
        water(17 * T, 12 * T, 21 * T, 3 * T);
        water(64 * T, 48 * T - 24, 18 * T, 20);
        gauge(53 * T, 39 * T, 48 * T);
        gauge(15 * T, 7 * T, 11 * T);
        break;
      case 'v_camp': {
        const floor = 30 * T, x = 13 * T;
        for (const dx of [-9, -3, 3, 9]) box(x + dx, floor - 3 - Math.abs(dx) % 4, 5, 3, '#7d7666');
        box(x - 7, floor - 7, 15, 3, '#694d40');
        box(x - 4, floor - 13, 9, 8, '#b17045');
        box(x - 2, floor - 19, 4, 12, '#dfa765');
        box(x, floor - 14, 2, 8, '#f4d198');
        glow(x, floor - 11, '#efab61', 64, .38);
        for (let i = 0; i < 6; i++) box(x + i % 3 * 2, floor - 28 - i * 7, 2, 2, '#55535a');
        // Nets and rod are beside the fisherman at (20,29), away from the stair.
        const nx = 23 * T;
        box(nx, floor - 38, 2, 38, '#655c50');
        for (let i = 0; i < 24; i++) box(nx + i, floor - 38 - i, 1, 2, '#746b58');
        box(nx + 23, floor - 60, 1, 45, '#53616a');
        for (let yy = 0; yy < 21; yy += 4) for (let xx = 0; xx < 26; xx += 4) box(nx + xx, floor - 24 + yy + xx % 3, 2, 1, '#55606a');
        box(24 * T, floor - 12, 12, 12, '#424b52');
        box(24 * T + 2, floor - 14, 8, 2, '#7c7d6c');
        break;
      }
      case 'v_gorge':
        gauge(3 * T, 35 * T, 45 * T);
        cable(20 * T, 33 * T, 26 * T, 8 * T, 2);
        for (let i = 0; i < 7; i++) {
          const x = (2 + i * 3) * T, y = (14 + i * 4) * T;
          box(x, y, 9, 2, '#4f5559');
          box(x + 4, y + 2, 2, 5, '#3c444e');
        }
        break;
      case 'v_falls':
        spray(39 * T, 2 * T, 10 * T, 60 * T);
        spray(38 * T, 60 * T, 20 * T, 4 * T);
        gauge(18 * T, 6 * T, 11 * T);
        gauge(19 * T, 39 * T, 45 * T);
        break;
      case 'v_spray':
        spray(31 * T, 2 * T, 5 * T, 28 * T);
        spray(49 * T, 2 * T, 5 * T, 28 * T);
        water(10 * T, 30 * T, 16 * T, 12);
        gauge(54 * T, 23 * T, 28 * T);
        break;
    }
  };
}

/** Falling highlights and spray are animated independently of pool ripples. */
export function drawFallingWater(ctx: CanvasRenderingContext2D, room: RoomDef, camX: number, camY: number, time: number) {
  const falls = fallsLayout[room.id];
  if (!falls) return;
  const surface = falls.surface * TILE;
  ctx.save();
  ctx.translate(-camX, -camY);
  for (const [center, width] of falls.streams) {
    const cx = center * TILE, span = width * TILE;
    for (let i=0; i<span; i+=3) {
      const x = cx - span / 2 + i;
      ctx.fillStyle = i%5 ? '#95dbec66' : '#d0f9ff8c';
      const period = 103 + i%27;
      for (let y = (i*79 + time*(3+i%4)) % period; y < surface; y += period) {
        if (y < camY-24 || y > camY+VIEW_H) continue;
        const tile = Math.floor(x / TILE), row = Math.floor(y / TILE);
        if (room.rows[row][tile] !== '.' || room.rows[row + 1][tile] !== '.') continue;
        ctx.fillRect(x,y,1,6+i%11);
        ctx.fillRect(x+1,y+2,1,3);
      }
      const t = (time+i*11)%31;
      const dx = Math.round((i-span/2)*(1+t/70));
      const top = surface - Math.round(t*(31-t)*(5+i%7)/110);
      ctx.fillStyle = '#d3ffffac';
      ctx.fillRect(cx+dx,top,2,2);
      ctx.fillRect(x,surface-2-i%3,4,3);
    }
  }
  ctx.restore();
}
