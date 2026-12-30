/** Visible branching cracks, only for actual breakable tiles. */
import { TILE } from '../config';
import { ZONES, type ZoneId } from '../world/zones';
import { Pix } from './pixels';
import { fracturePalette } from './terrain-relief';

export const FRACTURE_VARIANTS = 8;
export function fracturePixels(id: ZoneId, variant: number): Pix {
  const p = new Pix(TILE, TILE);
  const { core, rim, glint, chip } = fracturePalette(ZONES[id]);
  // Share entry and exit points across tiles. Only the fault in between varies.
  const mirror = variant & 1;
  const X = (x: number) => mirror ? 15 - x : x;
  const middle = 4 + (variant >> 1);
  const bend = 5 + ((variant * 5) % 6);
  const branch = (pts: number[][]) => {
    for (let i = 1; i < pts.length; i++) {
      const [x,y] = pts[i-1]!, [u,v] = pts[i]!;
      p.line(X(x! + 1), y!, X(u! + 1), v!, rim);
      p.line(X(x!), y!, X(u!), v!, core);
    }
  };
  branch([[7,0],[middle,3],[middle+2,bend-2],[middle,bend],[middle+3,13],[7,15]]);
  branch([[middle,bend],[middle+4,bend-1],[13,2+variant]]);
  p.set(X(middle+2),bend,glint);
  p.set(X(middle-1),bend+1,chip);
  p.set(X(middle-2),bend+2,core);
  p.set(X(middle+1),bend+2,chip);
  // A hairline shaded cut, with only part of the bevel catching light.
  for(let y=0;y<TILE;y++) for(let x=0;x<TILE;x++) {
    if(!p.get(x,y)) continue;
    const i = (y*TILE+x)*4;
    if(p.data[i]! > 100) p.data[i+3] = 28 + (x*17+y*13+variant*7)%55;
    else p.data[i+3] = 176 + (x+y)%62;
  }
  return p;
}
const cache=new Map<string,HTMLCanvasElement>();
export function fractureTile(id: ZoneId, variant: number):HTMLCanvasElement {
  const v=variant%FRACTURE_VARIANTS,key=`${id}:${v}`;
  const hit=cache.get(key);if(hit)return hit;
  const c=fracturePixels(id,v).toCanvas();cache.set(key,c);return c;
}
