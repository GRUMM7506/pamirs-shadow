import { TILE } from '../config';
import { isAuthoredFannEcho } from '../world/fann-echo';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';

type C = CanvasRenderingContext2D;
const t = TILE;

function crystalFace(c: C, x: number, y: number, w: number, h: number, palest: boolean) {
  const facet = (color: string, points: readonly (readonly [number, number])[]) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x + points[0]![0], y + points[0]![1]);
    for (const [u, v] of points.slice(1)) c.lineTo(x + u, y + v);
    c.closePath();
    c.fill();
  };
  facet('#332e49', [[-w, 0], [-w+2, -h+8], [1, -h], [w, -h+12], [w+1, 0]]);
  facet(palest ? '#65567b' : '#4a4266', [[-w+2, 0], [-w+4, -h+9], [1, -h+2], [1, -2]]);
  facet('#3d3657', [[2, -h+2], [w-1, -h+13], [w, -1], [2, -2]]);
  c.fillStyle = palest ? '#9985a4' : '#6e6388';
  c.fillRect(x, y-h+8, 1, Math.floor(h*.44));
}

export function fannEchoArchitecture(room: RoomDef) {
  if (!isAuthoredFannEcho(room)) return undefined;
  const dial = room.ents?.find(e => e.type === 'echoDial');
  const grille = room.ents?.find(e => e.type === 'gate');
  if (!dial || !grille) return undefined;
  return (c: C) => {
    c.save();
    c.beginPath();
    for (let y=0;y<room.h;y++) for (let x=0;x<room.w;x++)
      if (room.footprint?.[y]?.[x]==='1') c.rect(x*CELL_W*t,y*CELL_H*t,CELL_W*t,CELL_H*t);
    c.clip();

    // Exposed crystal strata on the far planes, never in the role silhouettes.
    for (const [x,y] of [[2,11],[9,16],[22,18],[31,25],[49,26],[64,28],[81,28]] as const) {
      crystalFace(c,x*t,y*t,7,23,false);
      crystalFace(c,x*t+14,y*t,10,40,true);
      crystalFace(c,x*t+26,y*t,6,20,false);
    }

    // Bolted metal shoes differentiate the timber catch steps from loose rock.
    for (let y=1;y<room.rows.length;y++) {
      const row=room.rows[y]!;
      for (let x=1;x<row.length-1;x++) {
        if (row[x]!=='=' || (row[x-1]==='=' && row[x+1]==='=')) continue;
        c.fillStyle='#382c3c';
        c.fillRect(x*t+2,y*t+2,12,7);
        c.fillStyle='#745c65';
        c.fillRect(x*t+3,y*t+3,10,3);
        c.fillStyle='#a18581';
        c.fillRect(x*t+4,y*t+4,2,1);
      }
    }

    // The three channels are carved into one layered, uneven face of rock.
    const dx=dial.x*t,dy=dial.y*t;
    for (const [ox,oy,w] of [[-126,-92,49],[-79,-104,58],[-30,-111,62],[24,-100,56],[81,-94,71]] as const) {
      c.fillStyle='#252133';
      c.fillRect(dx+ox,dy+oy+10,w,54);
      c.fillRect(dx+ox+7,dy+oy,w-11,15);
      c.fillStyle='#42394f';
      c.fillRect(dx+ox+7,dy+oy,w-14,2);
      c.fillRect(dx+ox+1,dy+oy+11,12,2);
    }

    const gx=grille.x*t, top=grille.y*t, h=(typeof grille.h === "number" ? grille.h : 1)*t;
    for (const x of [gx-8,gx+18]) {
      c.fillStyle='#342b3d';
      c.fillRect(x-1,top-7,7,h+7);
      c.fillStyle='#695968';
      c.fillRect(x,top-7,3,h+7);
      for(let i=top+6;i<top+h;i+=16) {
        c.fillStyle='#bb9380';
        c.fillRect(x,i,2,2);
      }
    }
    c.fillStyle='#766170';
    c.fillRect(gx-8,top-7,33,4);
    c.fillStyle='#aa897b';
    c.fillRect(gx-5,top-7,27,1);
    c.restore();
  };
}
