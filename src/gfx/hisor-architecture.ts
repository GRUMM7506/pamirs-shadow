import { TILE } from '../config';
import { HISOR_DUNGEON_LAYOUT,isAuthoredHisorDungeon } from '../world/expedition-hisor-dungeon';
import type { RoomDef } from '../world/room';
import { hash2 } from '../engine/rng';

/** Сырцовые арки и дерево в пристройках, отдельно от коллизии старой крепости. */
export function hisorArchitecture(id: string): ((c: CanvasRenderingContext2D) => void) | undefined {
  if (id !== 'h_seal_test' && id !== 'h_watch_change' && id !== 'h_open_ledger') return;
  return (c) => {
    const px = (ink: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = ink;
      c.fillRect(x, y, w, h);
    };
    const arch = (x: number, top: number, w: number, end: number) => {
      const rise = Math.ceil(w * 0.8);
      for (let y = top; y < end; y++) {
        const t = Math.max(0, 1 - (y - top) / rise);
        const r = Math.round(w * Math.sqrt(1 - t * t));
        px('#2c1c26', x - r, y, 2 * r + 1, 1);
        if (r < 6) continue;
        for (const d of [-1, 1]) {
          const bx = x + d * r - 4;
          px(y % 9 === 0 ? '#49303a' : '#74443e', bx, y, 9, 1);
          if (y % 9 !== 0) px('#9a6250', bx + 1, y, 1, 1);
        }
        if (y % 10 === 0 && y > top + rise) {
          for (let i = x - r + 12; i < x + r - 9; i += 17) {
            const h = hash2(i, y, 329);
            px('#45303a', i + Math.floor(h * 6), y, 4 + Math.floor(h * 6), 1);
          }
        }
      }
    };
    const beam = (x: number, y: number, w: number) => {
      px('#492d35', x, y, w, 7);
      px('#785040', x + 1, y + 1, w - 2, 3);
      px('#a37554', x + 2, y + 1, w - 4, 1);
      for (let i = x + 8; i < x + w - 3; i += 13) px('#c28660', i, y + 3, 1, 1);
    };
    const pillar = (x: number, y: number, h: number) => {
      px('#503334', x, y, 10, h);
      px('#8e5d4a', x + 1, y, 2, h);
      for (let i = 7; i < h; i += 11) px('#aa795a', x + 2, y + i, 6, 1);
    };
    if (id === 'h_seal_test') {
      arch(52, 139, 33, 233);
      arch(328, 72, 81, 227);
      arch(444, 145, 21, 231);
      beam(160, 176, 64);
      pillar(164, 180, 55);
      pillar(215, 180, 55);
      for (const x of [67, 258, 429]) {
        px('#6a3a3c', x, 221, 15, 15);
        px('#a3634b', x - 1, 219, 17, 3);
        px('#422a31', x + 2, 219, 11, 1);
      }
    } else if (id === 'h_watch_change') {
      arch(115, 115, 52, 237);
      arch(312, 83, 78, 232);
      arch(442, 155, 24, 236);
      for (const x of [207, 263]) pillar(x, 213, 23);
      beam(202, 225, 77); // рамка настоящего люка, не новая платформа
      beam(61, 205, 77);
      for (const x of [72, 96, 118]) {
        pillar(x, 208, 28);
        px('#b28662', x + 2, 197, 5, 7);
      }
    } else {
      arch(105, 31, 83, 225);
      arch(267, 49, 61, 225);
      arch(410, 112, 48, 235);
      for (const x of [88, 197, 225, 309]) pillar(x, 73, 163);
      for (const [x, y, w] of [[92, 80, 118], [221, 112, 102], [280, 176, 91]]) beam(x, y, w);
      for (const [left, top, w] of [[96, 80, 104], [226, 112, 86], [312, 191, 45]]) {
        for (let x = left; x < left + w; x += 6) {
          const n = hash2(x, top, 151);
          const h = 4 + Math.round(n * 8);
          px(n > 0.55 ? '#845245' : '#634044', x + 1, top - h, 3, h);
          px('#a77a64', x + 1, top - h + 1, 2, 1);
        }
      }
      for (const [x, y] of [[248, 88], [152, 54]]) {
        px('#b28a69', x, y - 38, 1, 38);
        for (let d = -35; d < 0; d += 5) px('#5f4347', x, y + d, 2, 2);
      }
    }
  };
}


/** A bracket under the intake lintel, mounted against the actual side wall. */
export function hisorDungeonIntakeArchitecture(def:RoomDef):((c:CanvasRenderingContext2D)=>void)|undefined {
  if(!isAuthoredHisorDungeon(def))return;
  const [tx,ty]=HISOR_DUNGEON_LAYOUT.intakeLamp;
  const x=tx*TILE,y=ty*TILE;
  return c=>{
    c.fillStyle='#694a42';
    c.fillRect(x-1,y+5,8,3);
    c.fillRect(x,y+7,2,10);
    c.fillStyle='#956749';
    c.fillRect(x,y+5,8,1);
    c.fillStyle='#563039';
    c.fillRect(x+5,y+5,7,11);
    c.fillStyle='#dc9e5b';
    c.fillRect(x+6,y+7,5,7);
    c.fillStyle='#fff0b2';
    c.fillRect(x+7,y+8,2,4);
    c.fillStyle='#a66d44';
    c.fillRect(x+5,y+15,7,1);
  };
}
