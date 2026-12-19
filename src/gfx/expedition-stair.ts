import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function stairArchitecture(room: RoomDef) {
  if (room.id !== 'r_stair' || room.footprint?.length !== 4) return undefined;
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    const t = TILE;
    const box = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const line = (a: number, b: number, x: number, y: number, col: string): void => {
      const n = Math.max(Math.abs(a - x), Math.abs(b - y));
      for (let i = 0; i <= n; i++) box(a + (x - a) * i / (n || 1), b + (y - b) * i / (n || 1), 1, 1, col);
    };
    const ink = '#38211b', warm = '#805139', clay = '#a4724f', ochre = '#d3a278', rim = '#596968';
    // An arch has full-depth jambs at the actual rock/floor. Step the
    // vault in small courses to keep clay distinct from the lake's rounded rock.
    function vault(x: number, floor: number, w: number, h: number, closed: boolean): void {
      const top = floor - h;
      for (let j = 0; j < 8; j++) {
        const lip = Math.round((1 - Math.sqrt(Math.max(0, 1 - (j / 8 - 1) ** 2))) * w / 2);
        box(x + lip, top + j * 3, w - lip * 2, 4, j % 2 ? clay : warm);
        box(x + lip + 1, top + j * 3, w - lip * 2 - 2, 1, ochre);
      }
      for (const xx of [x, x + w - 8]) {
        box(xx - 1, top + 24, 9, h - 24, ink);
        for (let yy = top + 25; yy < floor; yy += 7) {
          box(xx, yy, 7, 5, yy % 3 ? warm : clay);
          box(xx + 1, yy, 5, 1, ochre);
        }
      }
      if (closed) {
        box(x + 9, top + 22, w - 18, h - 22, '#644737');
        for (let yy = top + 26; yy < floor - 3; yy += 7) {
          box(x + 9, yy, w - 18, 1, ink);
          box(x + (yy % 2 ? w / 3 : w * 2 / 3), yy, 1, 6, ink);
        }
      }
    }
    vault(54 * t + 5, 28 * t, 90, 96, false); // lake sluice
    vault(1 * t + 3, 11 * t, 66, 88, true); // sealed west tower
    vault(34 * t + 5, 28 * t, 76, 77, true); // lower survey niche
    // An excavated freight well runs inside the old retaining wall.
    // Fixed guide rails stay in the stone; the crate itself rides the rails.
    box(40 * t, 28 * t, 10 * t, 38 * t, '#574939');
    for(let by=29;by<65;by++) {
      box(40 * t,by*t,10*t,1,'#484035');
      for(let x=1;x<10;x+=2)box((40+x)*t+(by%2)*5,by*t,1,t,'#4a3d34');
    }
    for(const x of [41,45]) {
      box(x*t,28*t,3,36*t,'#2b2d2b');
      box(x*t+1,28*t,1,36*t,'#8f7853');
      for(let y=28;y<64;y+=3)box(x*t-3,y*t+1,9,3,'#876e4a');
    }
    // Load-bearing, riveted timber stays: two open-backed boards are old
    // bridges between retaining faces, not strips suspended in space.
    for (const [x, y, off] of [[35, 20, -1], [39, 22, 1], [35, 25, -1], [50, 22, 1]]) {
      const xx = x! * t + 6, yy = y! * t;
      box(xx - 4, yy + 2, 8, 5, ink);
      line(xx, yy + 4, xx + off! * 22, yy + 21, ink);
      line(xx + 1, yy + 4, xx + off! * 22 + 1, yy + 21, warm);
      box(xx - 1, yy + 4, 3, 2, ochre);
    }
    // Water stains and a copper handgrip on the real inlet landing.
    for (let i = 0; i < 6; i++) box(53 * t + i * 9, 28 * t - 4 - ((i * 7) % 18), 2, 4, rim);
    box(52 * t - 2, 25 * t - 9, 8, 3, '#b68b5e');
    box(52 * t + 4, 25 * t - 7, 2, 7, ink);
    for (const [x, y] of [[12, 10], [40, 21], [52, 24]]) {
      const xx = x! * t + 8, yy = (y! + 1) * t - 6;
      box(xx - 3, yy, 6, 6, ink);
      box(xx - 2, yy + 1, 4, 4, '#dda567');
      lights.push({ x: xx, y: yy + 2, r: 30, a: .18, color: '#e2ac78', flicker: .014 });
    }
  };
}
