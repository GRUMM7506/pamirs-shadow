import { TILE } from '../config';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredFannAscent } from '../world/fann-ascent';
import { ASCENT_LAYOUT as A } from '../world/expedition-ascent';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];
const t = TILE, dark = '#302838', rock = '#40364b', iron = '#6c5f6b', oldPine = '#70575a';

function pix(c: C, tone: string, points: readonly P[]) {
  c.fillStyle = tone;
  const yv = points.map(p => p[1]);
  for (let y = Math.floor(Math.min(...yv)); y < Math.ceil(Math.max(...yv)); y++) {
    const f = y + .5, xs: number[] = [];
    for (let k = 0; k < points.length; k++) {
      const a = points[k]!, b = points[(k + 1) % points.length]!;
      if ((a[1] <= f) === (b[1] <= f)) continue;
      xs.push(a[0] + (b[0] - a[0])*(f-a[1])/(b[1]-a[1]));
    }
    xs.sort((a,b) => a-b);
    for (let k = 1; k < xs.length; k += 2) {
      const l = Math.round(xs[k - 1]!), r = Math.round(xs[k]!);
      if (r > l) c.fillRect(l,y,r-l,1);
    }
  }
}
const face=(c:C,color:string,p:readonly P[])=>pix(c,color,p.map(([x,y])=>[x*t,y*t]));

function seamRock(c:C,x:number,y:number,w:number,h:number,k:number) {
  face(c,dark,[[x,y+1.35],[x+w*.21,y+.7],[x+w*.46,y+1.19],[x+w*.72,y],
    [x+w,y+.91],[x+w,y+h],[x,y+h]]);
  face(c,rock,[[x,y+2.3],[x+w*.22,y+1.23],[x+w*.48,y+1.98],[x+w*.78,y+.64],
    [x+w,y+1.55],[x+w,y+h-.65],[x,y+h-.18]]);
  for(let i=1;i<w-1;i+=2.6){
    const x0=x+i,y0=y+2.1+((i*1.77+k)%Math.max(1.2,h-3.4));
    face(c,'#55465e',[[x0-.38,y0+.2],[x0+.23,y0-.15],[x0+.78,y0+.05],[x0+.46,y0+.42],[x0,y0+.38]]);
  }
}

function support(c:C,room:RoomDef) {
  for(let y=1;y<room.rows.length;y++){
    const row=room.rows[y]!;
    for(let x=1;x<row.length-1;){
      if(row[x]!=='='){x++;continue;}
      const first=x++;
      while(row[x]==='=')x++;
      const u=(first+.38)*t, v=(x-.38)*t, f=y*t;
      for(const [end,dir] of [[u,-1],[v,1]] as const){
        c.fillStyle=iron;
        c.fillRect(Math.round(end)-3,f+1,6,5);
        c.fillStyle=oldPine;
        c.fillRect(Math.round(end+dir*3)-2,f+4,5,1);
      }
      for(const col of [first,x-1]){
        let prev=y;
        while(prev>0&&room.rows[prev-1]?.[col]!=='#')prev--;
        if(!prev||y-prev<1)continue;
        const u=col*t+8,top=prev*t;
        c.fillStyle='#5b4b60';c.fillRect(u,top+1,2,f-top);
        c.fillStyle='#89737c';c.fillRect(u-2,top+2,6,2);
      }
    }
  }
}

function jaggedBrace(c:C,x:number,y:number,dir:number) {
  const mark=(col:string,b:readonly P[]) => face(c,col,b.map(([u,v]) => [x+dir*u*.46,y+v]));
  mark('#292538',[[0,0],[2.5,-.14],[3.3,.04],[3,.15],[3.24,.35],[2.74,.46],[2.86,.68],[0,.57]]);
  mark(oldPine,[[.12,.08],[2.52,.03],[3.06,.12],[2.78,.26],[3.01,.42],[2.78,.55],[.12,.45]]);
  mark('#996f62',[[.15,.1],[2.48,.06],[3.06,.12],[2.68,.17],[.15,.16]]);
  mark(iron,[[.52,-.12],[.75,-.1],[.75,.58],[.52,.62]]);
}

export function fannAscentArchitecture(room:RoomDef) {
  if(!isAuthoredFannAscent(room)||!room.ents?.some(e=>e.type==='enemy'&&e.kind==='bat'))return undefined;
  return(c:C):void=>{
    c.save();
    c.beginPath();
    for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++){
      if(room.footprint?.[j]?.[i]==='1')c.rect(i*CELL_W*t,j*CELL_H*t,CELL_W*t,CELL_H*t);
    }
    c.clip();
    c.save();
    c.globalAlpha=.47;
    seamRock(c,1,1,58,15,2);
    seamRock(c,30,16,59,17,5);
    seamRock(c,31,33,28,18,9);
    c.restore();
    // The real east opening is a rock-cut entrance with sunk timber
    // feet. Leave baked textures visible instead of painting a flat wall.
    if (room.rows[25]?.[89]==='.') {
      const v=28*t, roof=22.88*t;
      for(const x of [86.2,89.0]) {
        const a=x*t;
        c.fillStyle='#3b344b';c.fillRect(a-4,roof,8,v-roof);
        c.fillStyle='#625260';c.fillRect(a-2,roof+3,4,v-roof-7);
        c.fillStyle=iron;c.fillRect(a-5,roof+1,10,3);c.fillRect(a-6,v-5,12,5);
      }
      c.fillStyle='#665564';c.fillRect(Math.round(85.7*t),Math.round(roof),Math.round(4.3*t),3);
    }
    for(const [x,y,m] of [[14,2,3],[20,1,5],[33,2,3],[77,18,3]] as const){
      face(c,'#50566e',[[x-.6,y],[x+.3,y-.12],[x+.7,y+.8],[x+.2,y+m],[x-.4,y+1.1]]);
      face(c,'#617383',[[x,y],[x+.31,y],[x+.45,y+.9],[x+.2,y+m],[x+.04,y+1.5]]);
    }
    support(c,room);
    const [batX,batY]=A.bat;
    const perch=A.batRoof[3]+1;
    if (room.rows[perch-1]?.[batX]==='#') {
      face(c,'#554858',[[batX+.2,perch],[batX+.8,perch],[batX+.72,batY-.3],[batX+.45,batY+.05]]);
      face(c,'#786577',[[batX+.28,perch],[batX+.39,perch],[batX+.52,batY-.16],[batX+.38,batY-.38]]);
    }
    const [landingLeft,landingRight,landingFloor]=A.target;
    const [launchLeft,launchFloor]=A.launch;
    const [hoodLeft,,,hoodBottom]=A.hood;
    if (room.rows[landingFloor]?.[landingLeft]==='=')
      jaggedBrace(c,landingRight+.35,landingFloor+.28,1);
    if (room.rows[launchFloor]?.[launchLeft]==='#')
      jaggedBrace(c,launchLeft+.12,launchFloor+.36,-1);
    // A recessed copper nail points at the real lip, not at an invented platform.
    if (room.rows[hoodBottom]?.[hoodLeft]==='#') {
      c.fillStyle='#857165';
      c.fillRect(hoodLeft*t+4,(hoodBottom+1)*t-4,4,3);
      c.fillStyle='#bb8d72';
      c.fillRect(hoodLeft*t+5,(hoodBottom+1)*t-4,2,1);
    }
    c.restore();
  };
}
