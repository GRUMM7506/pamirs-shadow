import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';
import { YARD } from '../world/expedition-yard';

export function yardArchitecture(room: RoomDef) {
  if (room.id !== 'r_threshold_yard' || room.footprint?.length !== 3) return undefined;
  return (ctx: CanvasRenderingContext2D, lights: SceneGlow[]): void => {
    const t = TILE, ink = '#342823', clay = '#946647', brass = '#b78d59';
    const box = (x:number,y:number,w:number,h:number,col:string):void => {
      ctx.fillStyle = col; ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    const line = (x:number,y:number,u:number,v:number,col:string):void => {
      const n = Math.max(Math.abs(x-u),Math.abs(y-v));
      for (let i=0;i<=n;i++) box(x+(u-x)*i/(n||1),y+(v-y)*i/(n||1),1,1,col);
    };
    function post(x:number, deck:number, bed:number):void {
      box(x-6,deck,12,5,ink);
      box(x-3,deck+4,6,bed-deck-7,'#604c3c');
      box(x-2,deck+4,2,bed-deck-7,clay);
      box(x-6,bed-4,12,4,'#493d30');
      for (let y=deck+11;y<bed-5;y+=15) box(x-4,y,8,2,'#776b55');
    }
    function lintel(x:number,y:number,w:number):void {
      box(x,y,w,4,'#483328');
      box(x+2,y+4,w-4,11,clay);
      box(x+2,y+4,w-4,1,'#cca780');
      for(let i=7;i<w-7;i+=9) {
        box(x+i,y+6,4,5,'#6a4930');
        box(x+i+1,y+7,1,3,'#e4b586');
      }
    }
    function piers(x:number,y:number,w:number,bed:number):void {
      lintel(x,y,w);
      post(x+6,y+15,bed);
      post(x+w-6,y+15,bed);
    }
    function lamp(x:number,y:number):void {
      box(x-4,y-5,8,5,ink);
      box(x-3,y-5,6,4,brass);
      box(x-2,y-4,4,2,'#e9b972');
      lights.push({ x, y:y-4, r:31,a:.16,color:'#e5b17a',flicker:.018 });
    }
    // The wide entrance frames the lower workyard. Brass wheel support
    // attaches to the real gate's stone cap and to the clay footing.
    piers(85*t,22*t,5*t,28*t);
    const gx=(YARD.gateX+.5)*t, top=22*t, floor=28*t;
    piers(gx-29,top-17,58,floor);
    box(gx-18,top-5,36,12,ink);
    box(gx-15,top-4,30,7,'#795f4d');
    for (const x of [gx-13,gx+11]) box(x,top-2,3,2,'#e2bf8b');
    for (const x of [70, 85]) lamp((x+.55)*t,floor);
    for (const [x, deck, bed] of [[79,25,28],[82,25,28],[73,22,28],[76,22,28],[42,11,14],[47,11,14],[43,8,14],[46,8,14]]) {
      post((x!+.5)*t,deck!*t,bed!*t);
    }
    // Short stays using surface on the adjoining retaining wall.
    for (const x of [66, 69]) post((x + .5) * t, 19 * t, 20 * t);
    const landing = 63 * t;
    // The high deck is spliced sideways into the quay's retaining wall.
    box(landing - 17, 16 * t - 3, 24, 6, ink);
    line(landing + 7, 16 * t + 7, landing - 21, 15 * t + 7, brass);
    for (const [x,y,dx,dy] of [[63,31,-48,19],[67,34,35,20]]) {
      const xx=x!*t+7,yy=y!*t;
      box(xx-4,yy,8,4,ink);
      for (const k of [2,3,4]) line(xx,yy+k,xx+dx!,yy+dy!+k,k===2?brass:ink);
    }
    // Loaded irrigation boards run through the lower yard. Their posts
    // share the continuous foundation, not the edge of hollow sky.
    for (const [x,d] of [[67,37],[70,40],[74,40],[79,43]]) post((x!+.5)*t,d!*t,45*t);
    for(const x of [42,47]) {
      box(x*t+4,0,8,5*t,'#534f47');
      for(let y=6;y<5*t;y+=7) box(x*t+3,y,10,2,'#847457');
    }
    const court=(YARD.courtMouth+2)*t;
    const deck=45*t;
    post(court-2*t-10,deck-46,deck);
    post(court+2*t+10,deck-46,deck);
    lintel(court-2*t-14,deck-49,4*t+28);
    box(court-14,deck-45,27,3,'#85a19b');
    box(court-3,deck-42,6,3,'#b2c2ad');
    // The lower Hall has a recessed sill over its witnessed hatch.
    const gate=75*t, base=45*t;
    piers(gate-27,base-52,54,base);
    box(gate-24,base-7,12,7,'#66513e');
    box(gate+12,base-7,12,7,'#66513e');
  };
}

/** A few thin escape streams fall from the unlocked copper sleeve onto its board. */
export function drawYardBore(ctx: CanvasRenderingContext2D, camX: number, camY: number, ticks: number): void {
  const x = 44.5 * TILE - camX, y = 5 * TILE - camY, h = 3 * TILE;
  ctx.save();
  ctx.fillStyle = '#a3d2ca';
  ctx.globalAlpha = 0.24;
  ctx.fillRect(Math.round(x - 4), Math.round(y), 3, h);
  ctx.fillRect(Math.round(x + 5), Math.round(y), 1, h - 4);
  ctx.globalAlpha = 0.52;
  for (let i = 0; i < 6; i++) {
    const dy = (ticks + i * 9) % h;
    ctx.fillRect(Math.round(x - 4 + (i % 3)), Math.round(y + dy), 1, Math.min(5,h - dy));
  }
  ctx.restore();
}
