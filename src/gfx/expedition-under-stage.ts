import { TILE as t } from '../config';
import { line } from './bossfx';
import type { RoomDef } from '../world/room';
import { isAuthoredUnderStage } from '../world/under-stage-route';

type Paint = (ctx: CanvasRenderingContext2D) => void;
const shade = '#302931';
const web = '#463941';
const rim = '#66545b';
const copper = '#997366';

function beam(c: CanvasRenderingContext2D, x: number, top: number, floor: number, trim: boolean): void {
  const cx = x * t + t / 2;
  const a = top * t, z = floor * t;
  c.fillStyle = shade;
  c.fillRect(cx - 8, a, 16, z - a);
  c.fillStyle = web;
  c.fillRect(cx - 5, a + 4, 10, z - a - 7);
  c.fillStyle = rim;
  c.fillRect(cx - 4, a + 7, 2, z - a - 14);
  c.fillRect(cx - 10, z - 4, 20, 4);
  c.fillRect(cx - 10, a, 20, 4);
  c.fillStyle = trim ? copper : rim;
  for (const y of [a + 6, z - 8]) c.fillRect(cx + 3, y, 2, 2);
}

function bearsOnStone(r: RoomDef, x: number, roof: number, floor: number): boolean {
  if (r.rows[roof]?.[x] !== '#' || r.rows[floor]?.[x] !== '#') return false;
  for (let y = roof + 1; y < floor; y++) if (r.rows[y]?.[x] !== '.') return false;
  return true;
}

/** All hardware sits in the background, against solid rock, with no
 * glow or animated strokes that compete with the active boss telegraphs. */
export function expeditionUnderStageArchitecture(r: RoomDef): Paint | undefined {
  if (!isAuthoredUnderStage(r) || r.zone !== 'under' || r.boss !== 'tigran') return undefined;
  return c => {
    c.save();
    // Three auditorium bays under a real roof. Each knee drops into a
    // full-height pier, so no floating balcony suggests a reachable shelf.
    for (const [x, dir] of [[37,1],[48,-1],[54,1],[65,-1],[71,1],[82,-1]] as const) {
      if (!bearsOnStone(r,x,3,15) || r.rows[3]?.[x+dir] !== '#') continue;
      beam(c,x,4,15,false);
      const cx=x*t+t/2, cy=4*t;
      c.fillStyle=shade;
      line(c,cx,cy+27,cx+dir*23,cy,5);
      c.fillStyle=rim;
      line(c,cx,cy+27,cx+dir*23,cy,1);
      c.fillRect(cx+dir*23-2,cy,5,3);
    }
    // Backstage stone jamb, visually denser and warmer than the empty
    // fighting floor. This is not the gate and has no prompts or light.
    for (const x of [5,17]) {
      let roof=10;
      while (roof>0&&r.rows[roof]?.[x]==='.') roof--;
      if (bearsOnStone(r,x,roof,11)) beam(c,x,roof+1,11,true);
    }
    // Sewn felt at the back of the two outer bays; asymmetrical torn
    // hems keep it distinct from a floor and leave the middle readable.
    for (const [left,right,depth] of [[39,46,45],[73,80,33]] as const) {
      if (!bearsOnStone(r,left,3,15) || !bearsOnStone(r,right,3,15) ||
          r.rows[3]?.slice(left,right+1)!=='#'.repeat(right-left+1)) continue;
      const lo=left*t+3, hi=(right+1)*t-3, py=4*t;
      for (let x=lo;x<hi;x++) {
        const n=x-lo, near=Math.min(n,hi-x-1);
        const h=depth-Math.max(0,13-near)-Math.floor(n/25)*2-(n%7===0?2:0);
        c.fillStyle=n%14<4?'#554047':n%14<9?'#493742':'#3e323d';
        c.fillRect(x,py,1,h);
        if (n%14===2) { c.fillStyle='#6c4d53'; c.fillRect(x,py+5,1,h-13); }
      }
      c.fillStyle=web;
      c.fillRect(lo,py,hi-lo,3);
      c.fillStyle=rim;
      for (let x=lo+3;x<hi;x+=14) c.fillRect(x,py+1,2,3);
    }
    c.restore();
  };
}
