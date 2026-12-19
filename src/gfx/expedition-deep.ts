import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

type C = CanvasRenderingContext2D;
type Pt = readonly [number, number];
const ink = '#24212b', silt = '#3b3540', seam = '#514653', earth = '#594850';
const clay = '#795f51', pale = '#9b7d5f', bronze = '#85634a';
const timber = '#51413d', grain = '#946a4e', cold = '#4e5761', chalk = '#747882';

function box(c: C, x: number, y: number, w: number, h: number, color: string): void {
  if (w <= 0 || h <= 0) return;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Integer facets avoid smooth diagonals over the original tile pixels.
function facet(c: C, color: string, points: readonly Pt[]): void {
  c.fillStyle = color;
  const lo = Math.floor(Math.min(...points.map(p => p[1]))), hi = Math.ceil(Math.max(...points.map(p => p[1])));
  for (let y = lo; y < hi; y++) {
    const cuts: number[] = [], mid = y + .5;
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!, b = points[(i+1)%points.length]!;
      if ((a[1] <= mid) === (b[1] <= mid)) continue;
      cuts.push(a[0] + (b[0]-a[0]) * (mid-a[1]) / (b[1]-a[1]));
    }
    cuts.sort((a,b)=>a-b);
    for (let i = 1; i < cuts.length; i+=2) {
      const l = Math.round(cuts[i-1]!), r = Math.round(cuts[i]!);
      if (r > l) c.fillRect(l,y,r-l,1);
    }
  }
}

function coursing(c: C, x0: number, x1: number, top: number, floor: number, wet: boolean): void {
  box(c,x0,top,x1-x0,floor-top,ink);
  for (let y = top+1, r = 0; y < floor-2; y+=7, r++) {
    const shift = r%2 ? 9 : 0;
    for (let x=x0-18+shift, n=0; x<x1; x+=18,n++) {
      const l=Math.max(x0,x), end=Math.min(x+17,x1), w=end-l;
      if (w<2)continue;
      const h=Math.min(6,floor-y);
      box(c,l,y,w,h,wet ? ((n+r)%4 ? silt : cold) : ((n+r)%5 ? seam : earth));
      if ((n+r*4)%5===1)box(c,l,y,Math.max(1,w-5),1,wet ? seam : clay);
      if ((n+r*7)%7===4)box(c,l+w-3,y+2,2,1,ink);
    }
  }
  box(c,x0,floor-3,x1-x0,3,ink);
}

function pier(c: C, x: number, top: number, floor: number, wet: boolean): void {
  const body = wet ? cold : clay, edge = wet ? chalk : pale;
  box(c,x-8,top,16,floor-top,ink);
  box(c,x-6,top+2,11,floor-top-5,body);
  box(c,x-5,top+4,2,floor-top-11,edge);
  box(c,x+3,top+5,2,floor-top-12,wet ? silt : earth);
  for(let y=top+13;y<floor-6;y+=13){
    box(c,x-6,y,11,1,ink);
    box(c,x-4,y+3,3,1,edge);
  }
  box(c,x-10,top,20,4,wet ? seam : bronze);
  box(c,x-10,floor-4,20,4,ink);
  box(c,x-8,floor-5,16,2,body);
}

function recess(c:C, l:number, r:number, top:number, floor:number, wet = false): void {
  const width = r-l, rise = Math.min(28, Math.floor(width*.32)), shoulder = top+rise;
  facet(c,silt,[[l,shoulder],[l+6,shoulder-11],[l+14,shoulder-19],
    [l+width/2,top],[r-14,shoulder-19],[r-6,shoulder-11],[r,shoulder],[r,floor],[l,floor]]);
  for(let y=shoulder+8,n=0;y<floor-2;y+=8,n++){
    box(c,l+6,y,width-12,1,ink);
    for(let x=l+13+(n%2)*9;x<r-8;x+=19)box(c,x,y-5,1,5,ink);
    for(let x=l+16+(n%2)*9;x<r-14;x+=31)box(c,x,y-6,5,1,seam);
  }
  for(let i=0;i<=14;i++){
    const u=i/14, x=l+width*u, y=top+rise*(Math.abs(2*u-1)**1.7);
    box(c,x-5,y-3,11,6,ink);
    box(c,x-4,y-2,8,3,wet ? (i%2 ? seam : cold) : (i%2 ? clay : bronze));
    if(i%3===0)box(c,x-3,y-2,5,1,wet ? chalk : pale);
  }
  pier(c,l,shoulder-1,floor,wet);
  pier(c,r,shoulder-1,floor,wet);
}

function lamp(c: C, lights: SceneGlow[], x: number, y: number, r: number, a: number): void {
  box(c,x-6,y-9,12,17,ink);
  box(c,x-4,y-6,8,12,clay);
  box(c,x-2,y-6,4,10,'#d19a62');
  box(c,x-1,y-3,2,5,'#ecbd81');
  box(c,x-7,y+4,14,3,ink);
  box(c,x-5,y+4,10,1,pale);
  for(const dx of [-4,4])box(c,x+dx,y-6,1,11,ink);
  lights.push({x,y,r,a,color:'#d9a475',flicker:.012});
}

function tablet(c:C, x:number, top:number, w:number, h:number, style:number): void {
  box(c,x-1,top-1,w+2,h+2,ink);
  facet(c,style===0 ? clay : cold,[[x,top+3],[x+4,top],[x+w-6,top],[x+w,top+4],
    [x+w,top+h-3],[x+w-3,top+h],[x+2,top+h],[x,top+h-2]]);
  box(c,x+5,top+2,w-10,1,style===0 ? pale : chalk);
  for(let row=0;row<3;row++){
    const y=top+7+row*4;
    for(let j=0;j<6;j++){
      const xx=x+4+j*4;
      if(xx+2>=x+w-2)continue;
      box(c,xx,y,1+((j+row+style)%3===1?1:0),2,ink);
      if((j+row)%3===0)box(c,xx+1,y+1,2,1,ink);
    }
  }
}

function scroll(c:C, x:number, y:number, w:number, flip=false):void {
  facet(c,ink,[[x,y-1],[x+w-2,y-3],[x+w,y],[x+w,y+2],[x+2,y+4],[x,y+2]]);
  box(c,x+2,y,w-5,2,'#ac9474');
  box(c,x+(flip ? w-4 : 2),y-2,3,5,'#c8ac80');
  box(c,x+Math.round(w/2),y,2,3,'#836355');
  box(c,x+4,y+1,Math.max(1,w-10),1,'#775e53');
}

function workbench(c:C, left:number, floor:number, width:number):void {
  const y=floor-15;
  for(const x of [left+5,left+width-8]){
    box(c,x-1,y+2,5,floor-y-2,ink);
    box(c,x,y+3,3,12,timber);
    box(c,x+1,y+4,1,8,grain);
    box(c,x-2,floor-3,7,3,ink);
  }
  box(c,left+3,y+10,width-6,2,timber);
  box(c,left,y-1,width,5,ink);
  box(c,left+1,y-1,width-2,2,grain);
  box(c,left+3,y+1,width-6,2,timber);
  for(let x=left+8;x<left+width-6;x+=14)box(c,x,y+1,1,2,pale);
  scroll(c,left+7,y-4,14);
  scroll(c,left+24,y-3,12,true);
  scroll(c,left+width-22,y-6,15);
}

// Render details only on the new surveyed room, never on the archive or
// the atlas placeholders. A background rivet supports a real one-way board.
export function deepRuinArchitecture(room:RoomDef) {
  if (room.id!=='r_deep' || room.w!==3 || room.h!==2 || room.footprint?.join('/')!=='111/001') return undefined;
  return (ctx:C, lights:SceneGlow[]):void => {
    const t=TILE, floor=11*t, lower=29*t;
    // The west record bench has shallow adobe courses and two fragments
    // embedded into a blind niche, not a newly accessible arch or puzzle.
    coursing(ctx,2*t,11*t,2*t,floor,false);
    recess(ctx,2.5*t,10.6*t,3*t,floor);
    tablet(ctx,4.35*t,5.1*t,25,21,0);
    tablet(ctx,7.8*t,5.6*t,22,21,1);
    workbench(ctx,4.2*t,floor,73);
    lamp(ctx,lights,9.6*t,7.9*t,36,.15);

    // Upper well: timber sides terminate on the ledge's own masonry.
    // Do not draw across the mouth or the existing gate at y1.
    for(const x of [11.8,18.6])pier(ctx,x*t,1.7*t,floor,true);
    for(const row of [2,5,8]){
      for(const x of [12,18]) {
        box(ctx,x*t+(x===18?0:4),row*t+3,10,5,ink);
        box(ctx,x*t+(x===18?2:4),row*t+3,6,2,bronze);
      }
    }

    // A sequence of spans separates the dry route from the heart ledge.
    // Colour contrasts are kept at the base of real bricks and sockets,
    // never under an otherwise unreachable graphic.
    for(const [l,r,top] of [[22,33,3.8],[34,44,3.3]] as const){
      coursing(ctx,l*t,r*t,2*t,floor,false);
      recess(ctx,l*t,r*t,top*t,floor);
    }
    lamp(ctx,lights,23.1*t,8.5*t,40,.16);
    lamp(ctx,lights,42.3*t,8*t,36,.12);
    coursing(ctx,45*t,58*t,2*t,floor,true);
    recess(ctx,46*t,57*t,2.6*t,floor,true);
    for(const [x,y] of [[44,9],[47,9],[50,7],[55,7]] as const) {
      const px=x*t+6, py=y*t+3;
      facet(ctx,ink,[[px-5,py],[px+5,py],[px+4,py+9],[px-1,py+16],[px-5,py+17]]);
      box(ctx,px-3,py+1,6,2,clay);
      box(ctx,px-2,py+3,2,8,cold);
    }
    // A low coping follows the lip before the break. No artificial bright
    // arrow, no stencil on any later wall and no occlusion of actual dangers.
    for(const x of [58.5,61.6])pier(ctx,x*t,5.7*t,floor,true);
    box(ctx,58*t,9.5*t,4*t,3,ink);
    for(let i=0;i<5;i++)box(ctx,58*t+3+i*12,9.5*t,6,1,cold);

    // In the elbow the stone turns along the drop, with darker warm mud
    // brick giving way to cold stone and sparse mineral deposits.
    coursing(ctx,61*t,67.5*t,10.9*t,lower,true);
    coursing(ctx,76.6*t,78*t,10.9*t,lower,true);
    for(const x of [68.3,77.2])pier(ctx,x*t,10.8*t,lower,true);
    for(const y of [11,14,17,20,23,26]){
      const row=room.rows[y]??'';
      for(let x=62;x<80;){
        if(row[x]!=='='){x++;continue;}
        const start=x;
        while(x<80&&row[x]==='=')x++;
        const end=x-1, side=(start+end)/2<73?start:end;
        const px=(side+.5)*t, py=y*t+2, direction=side<73?-1:1;
        facet(ctx,ink,[[px-10,py],[px+9,py],[px+6*direction,py+9],
          [px+3*direction,py+15],[px-5+3*direction,py+15]]);
        box(ctx,px-8,py+2,16,2,bronze);
        box(ctx,px+5*direction-2,py+5,4,8,cold);
        box(ctx,px-1,py+2,2,2,pale);
      }
    }
    lamp(ctx,lights,68.65*t,15.5*t,33,.18);
    lamp(ctx,lights,68.6*t,22*t,32,.14);

    // The lowest alcove reads as damp foundations rather than another
    // decorated doorway. Leave the reward pocket and future I/O face plain.
    coursing(ctx,78*t,88.9*t,21*t,lower,true);
    for(const [x,y,dx] of [[68.95,25,1],[70,26,-1],[73,25,1],[76.5,26,-1]] as const) {
      const px=x*t, py=y*t;
      facet(ctx,seam,[[px,py],[px+4*dx,py+5],[px+2*dx,py+10],[px+8*dx,py+21],
        [px+5*dx,py+21],[px-1*dx,py+11],[px+1*dx,py+6]]);
      box(ctx,px+3*dx,py+17,2,3,cold);
    }
  };
}
