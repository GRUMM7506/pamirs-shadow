import { TILE as t } from '../config';
import type { RoomDef } from '../world/room';
import { isAuthoredSill, SILL_LAYOUT } from '../world/sill-route';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Paint = (c: CanvasRenderingContext2D, lights: SceneGlow[]) => void;
const ink = '#272735', iron = '#545967', cold = '#7d8c9b', brass = '#b28b59';
const stone = (r: RoomDef, x: number, y: number) => r.rows[y]?.[x] === '#';
const air = (r: RoomDef, x: number, y: number) => r.rows[y]?.[x] === '.';

function gauge(c: CanvasRenderingContext2D, r: RoomDef): void {
  // Recessed staff gauge: bolted to the west rock above the sounding bank.
  // It has no light, numbers, order marks, or apparent landing surface.
  if (![35, 36].every(y => stone(r, 0, y) && air(r, 1, y))) return;
  const x = t + 5, y = 35*t + 2;
  c.fillStyle = ink;
  c.fillRect(t-2, y+3, 8, 3);
  c.fillRect(t-2, y+24, 8, 4);
  c.fillRect(x, y, 12, 28);
  c.fillStyle = iron;
  c.fillRect(x+2, y+2, 8, 24);
  c.fillStyle = brass;
  line(c, x+4, y+4, x+4, y+23);
  for (const [offset,width] of [[4,4],[8,3],[12,5],[16,3],[20,4]] as const)
    line(c, x+5, y+offset, x+width+4, y+offset);
  c.fillStyle = cold;
  c.fillRect(x+2, y+1, 2, 2);
  c.fillRect(x+2, y+25, 2, 2);
}

function archBaffle(c: CanvasRenderingContext2D, r: RoomDef): void {
  // An old retaining knee on the dry Arch threshold, unmistakably in back.
  // Do not paint it when not actually attached to the landing.
  const [x,y] = SILL_LAYOUT.start, f = y+1;
  if (!stone(r,x,f) || !air(r,x,f-1) || !air(r,x,f-2)) return;
  const px=x*t+2, py=f*t;
  c.fillStyle=ink;
  c.fillRect(px,py-24,6,24);
  c.fillRect(px-2,py-4,11,4);
  line(c,px+5,py-17,px+14,py-3,3);
  c.fillStyle=iron;
  c.fillRect(px+1,py-22,3,18);
  line(c,px+5,py-16,px+12,py-4);
  c.fillStyle=brass;
  c.fillRect(px+2,py-19,2,2);
}

export function waterGaugeSillArchitecture(r: RoomDef): Paint | undefined {
  if (r.zone !== 'caves' || !isAuthoredSill(r)) return undefined;
  return c => {
    c.save();
    archBaffle(c,r);
    gauge(c,r);
    c.restore();
  };
}
