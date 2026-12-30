import { hash2 } from '../../src/engine/rng';
import { T } from '../../src/engine/tilemap';
import type { PixelJob, RoomPixels } from '../../src/gfx/room-pixels';
import type { ZoneId } from '../../src/world/zones';

/** Учебная комната: толща, пустоты, ниши, лёд, ломаные и фальшивые стены, вода. */
export function sample(zid: ZoneId, indoor: boolean): PixelJob {
  const w = 34, h = 19;
  const rock = new Uint8Array(w * h);
  const back = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = hash2(x >> 2, y >> 2, 5), i = y * w + x;
    const edge = x === 0 || y === h - 1 || (indoor && y < 3);
    rock[i] = edge || n > 0.62 ? T.SOLID : y > h - 4 ? T.WATER : T.EMPTY;
    if (rock[i] === T.SOLID && !edge) rock[i] = n > 0.95 ? T.ICE : n > 0.9 ? T.BREAK : n > 0.85 ? T.FAKE : T.SOLID;
    if (indoor && rock[i] !== T.SOLID && x > 5) back[i] = 1;
  }
  return { w, h, rock, back: indoor ? back : null, zid, seed: 77, soften: indoor && zid === 'caves' };
}

export function pixelHash(p: RoomPixels): string {
  let h = 0x811c9dc5;
  for (const layer of [p.front, p.back, p.fake, p.din]) {
    h = Math.imul(h ^ (layer?.length ?? 1), 0x01000193);
    if (layer) for (let i = 0; i < layer.length; i++) h = Math.imul(h ^ layer[i]!, 0x01000193);
  }
  return (h >>> 0).toString(16);
}
