import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function watchArchitecture(room: RoomDef) {
  if (room.id !== 'r_watch' || room.footprint?.length !== 4) return undefined;
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    const t = TILE, umber = '#443026', black = '#35231e', clay = '#8f6248';
    const box = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const line = (x: number, y: number, ex: number, ey: number, col: string) => {
      const n = Math.max(Math.abs(x - ex), Math.abs(y - ey));
      for (let i = 0; i <= n; i++) box(x + (ex - x) * i / (n || 1), y + (ey - y) * i / (n || 1), 1, 1, col);
    };
    function post(x: number, cap: number, floor: number): void {
      box(x - 6, cap, 12, 4, '#82705d');
      box(x - 3, cap + 4, 6, floor - cap - 6, black);
      box(x - 2, cap + 4, 2, floor - cap - 6, '#937459');
      box(x - 6, floor - 3, 12, 3, umber);
      for (let y = cap + 10; y < floor - 4; y += 13) box(x - 3, y, 6, 2, '#746650');
    }
    function stairStay(x: number, y: number, dir: number, len: number): void {
      box(x - 4, y, 9, 4, black);
      for (const oy of [2, 3, 4]) line(x, y + oy, x + dir * len, y + 21 + oy, oy === 2 ? clay : umber);
      box(x - 1, y + 1, 2, 2, '#c2a078');
    }
    // A broad sheltered scribe's bay, fastened to the same welcome terrace
    // as the fresco. The sheltered wall is unlike the unroofed stairs.
    const floor = 11 * t, left = 42 * t, right = 49 * t;
    box(left - 2, floor - 51, right - left + 4, 5, umber);
    box(left + 3, floor - 55, right - left - 6, 4, clay);
    box(left + 2, floor - 48, right - left - 4, 46, '#68513e');
    for (let r = 5; r < 45; r += 8) {
      box(left + 7, floor - 48 + r, right - left - 14, 1, '#533b30');
      for (let x = left + 17 + (r % 3) * 3; x < right - 12; x += 16) box(x, floor - 48 + r, 1, 7, '#533b30');
    }
    post(left + 5, floor - 48, floor);
    post(right - 5, floor - 48, floor);
    box(left + 18, floor - 9, right - left - 36, 2, '#96765a');
    for (const x of [left + 11, right - 11]) {
      box(x - 3, floor - 5, 6, 5, umber);
      box(x - 2, floor - 5, 4, 3, '#d2a66e');
      lights.push({ x, y: floor - 4, r: 24, a: .15, color: '#dfb179', flicker: .016 });
    }
    // The vessel balcony is propped on the continuous main terrace.
    for (const x of [50, 54]) post(x * t + 8, 8 * t, floor);
    for (const [x, y, dir, len] of [[9,20,-1,30],[14,23,1,27],[24,29,1,75]]) {
      stairStay(x! * t + 6, y! * t, dir!, len!);
    }
    // The swing staircase's lower broad landings rest on the masonry
    // foundation, and the middle suspended tread reuses a load-bearing post.
    post(17 * t + 5, 28 * t, 35 * t);
    post(19 * t + 6, 32 * t + 2, 35 * t);
    for (const tx of [11,18]) post(tx * t + 7, 37 * t, 45 * t);
    // The rooftop culvert slots into the roof plates. Copper sleeves
    // descend to the only wet pipe, not into the route or off the tile map.
    for (const tx of [12,17]) {
      box(tx * t + 4, 0, 8, 5 * t, '#4a4e42');
      for (let y = 5; y < 5 * t; y += 8) {
        box(tx * t + 3, y, 10, 2, '#6e7867');
        box(tx * t + 4, y, 2, 1, '#bd9e6e');
      }
    }
    for (const x of [13,16]) post(x * t + 6, 8 * t + 1, 14 * t);
    // The lower loggia steps are mounted to the well's brick uprights.
    box(9*t,45*t,13*t,21*t,'#5c493d');
    for(let y=46;y<67;y++) {
      box(9*t,y*t,13*t,1,'#4c3a30');
      for(let x=10;x<22;x+=2)box(x*t+(y%2)*5,y*t,1,t,'#46392f');
    }
    for(const x of [9,21]) post(x*t+5,45*t,63*t);
    // The mouth is now open. The load-bearing arch stops above the
    // collar, and the little return boards attach to its side framing.
    const lo = 45 * t;
    box(0, 39 * t, 4 * t, 8, clay);
    box(0, 39 * t + 8, 2 * t, 3, '#a67852');
    post(5 * t + 3, 40 * t, lo);
    post(3 * t + 5, 42 * t, lo);

  };
}
