import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';
import { cisternDryWayfinding } from './sogd-workshop-wayfinding';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];

const voidStone = '#27252b', mortar = '#43383b', earth = '#685450';
const fired = '#765c52', clay = '#946f59', lime = '#ac8c6b';
const drift = '#655c5c', coolStone = '#505458', worn = '#777777';
const oak = '#57433c', grain = '#8b654e', iron = '#56545b';

function block(c:C, x:number, y:number, w:number, h:number, color:string):void {
  if(w<=0||h<=0)return;
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function facet(c:C, color:string, points:readonly P[]):void {
  c.fillStyle=color;
  const lo=Math.floor(Math.min(...points.map(p=>p[1])));
  const hi=Math.ceil(Math.max(...points.map(p=>p[1])));
  for(let y=lo;y<hi;y++){
    const row=y+.5, cuts:number[]=[];
    for(let i=0;i<points.length;i++){
      const a=points[i]!, b=points[(i+1)%points.length]!;
      if((a[1]<=row)===(b[1]<=row))continue;
      cuts.push(a[0]+(b[0]-a[0])*(row-a[1])/(b[1]-a[1]));
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i+=2) {
      const l=Math.round(cuts[i-1]!),r=Math.round(cuts[i]!);
      if(r>l)c.fillRect(l,y,r-l,1);
    }
  }
}

function courses(c:C,l:number,r:number,top:number,floor:number,cool:boolean):void {
  block(c,l,top,r-l,floor-top,mortar);
  for(let y=top+1,n=0;y<floor-3;y+=8,n++){
    for(let x=l-18+(n%2)*9,i=0;x<r;x+=18,i++){
      const a=Math.max(l,x),w=Math.min(r,x+17)-a;
      const stone=cool ? ((n+i*2)%5===0?worn:coolStone) : ((n+i*2)%5===0?clay:fired);
      block(c,a,y,w,Math.min(7,floor-y),stone);
      if((n+i)%4===2)block(c,a+1,y,w-4,1,cool?drift:lime);
      if((n*2+i)%7===1)block(c,a+2,y+4,w-7,1,cool?mortar:earth);
    }
  }
  block(c,l,floor-3,r-l,3,mortar);
}

function pier(c:C,x:number,top:number,floor:number,cool:boolean):void {
  const shade=cool?coolStone:fired, edge=cool?worn:lime;
  block(c,x-7,top,14,floor-top,voidStone);
  block(c,x-5,top+3,10,floor-top-7,shade);
  block(c,x-4,top+7,2,floor-top-13,edge);
  for(let y=top+12;y<floor-8;y+=13){
    block(c,x-5,y,10,1,mortar);
    block(c,x-3,y+3,3,1,cool?drift:clay);
  }
  block(c,x-9,top,18,4,shade);
  block(c,x-10,floor-5,20,5,mortar);
  block(c,x-8,floor-5,15,2,shade);
}

function lantern(c:C,lights:SceneGlow[],x:number,y:number,r:number,a:number):void {
  block(c,x-6,y-8,12,15,voidStone);
  block(c,x-4,y-5,8,9,fired);
  block(c,x-2,y-5,4,8,'#c39568');
  block(c,x-1,y-4,2,5,'#e2b587');
  block(c,x-7,y+3,14,4,mortar);
  block(c,x-5,y+3,10,1,lime);
  lights.push({x,y,r,a,color:'#daae7d',flicker:.014});
}

function jug(c:C,x:number,floor:number,size:number,color:string):void {
  const h=size+9;
  facet(c,voidStone,[[x-4,floor-h],[x+4,floor-h],[x+4,floor-h+5],
    [x+size,floor-7],[x+size-2,floor-3],[x+5,floor],[x-5,floor],
    [x-size+2,floor-3],[x-size,floor-8],[x-3,floor-h+5]]);
  facet(c,color,[[x-3,floor-h+2],[x+3,floor-h+2],[x+3,floor-h+5],
    [x+size-2,floor-7],[x+size-3,floor-3],[x+4,floor-1],[x-4,floor-1],
    [x-size+3,floor-3],[x-size+2,floor-8],[x-2,floor-h+5]]);
  block(c,x-4,floor-h+1,8,2,clay);
  block(c,x-size+3,floor-5,Math.max(5,size-2),1,clay);
  block(c,x-size+3,floor-7,2,2,lime);
}

function washBasin(c:C,x:number,floor:number,w:number):void {
  const top=floor-24;
  const left=x-w/2,right=x+w/2;
  facet(c,voidStone,[[left,top+5],[left+9,top],[right-8,top],[right,top+4],[right-5,floor-4],
    [right-11,floor],[left+9,floor],[left+4,floor-4]]);
  facet(c,drift,[[left+6,top+7],[right-6,top+7],[right-9,floor-4],[left+9,floor-4]]);
  // Dry alkaline sediment and a few old tool marks: no horizontal
  // blue shine, ripples or dripping effect in a walkable dry room.
  facet(c,'#76685f',[[left+9,top+9],[right-9,top+9],[right-13,top+14],[left+15,top+14]]);
  for(let i=0;i<7;i++){
    const dx=left+11+i*(w-25)/7, y=top+10+(i*3)%5;
    block(c,dx,y,6+i%4,1,i%3===1?lime:mortar);
  }
  facet(c,worn,[[left,top+5],[left+9,top],[right-8,top],[right,top+4],[right-4,top+9],
    [right-10,top+4],[left+11,top+4],[left+5,top+9]]);
  block(c,left+15,floor-5,w-29,2,coolStone);
  block(c,left+17,floor-9,w-31,1,mortar);
}

function glazedCrate(c:C,x:number,floor:number):void {
  // Short trestle with rows of small individual tiles, visibly an object
  // in front of a backing wall, not a glowing navigation platform.
  block(c,x-2,floor-24,38,24,voidStone);
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const px=x+i*8,py=floor-23+j*8;
    const shades=['#5d7672','#6f817b','#818b80','#756b58'] as const;
    block(c,px,py,7,7,shades[(i*3+j*2)%4]!);
    block(c,px+1,py+1,5,1,'#a29a7c');
    for(let k=0;k<3;k++)block(c,px+3-k,py+2+k,1+2*k,1,(i+j)%2?'#7a9b8f':'#57676a');
  }
  block(c,x-4,floor-8,42,4,oak);
  block(c,x-1,floor-8,37,1,grain);
  for(const px of [x,x+30]){
    block(c,px-1,floor-19,3,19,oak);
    block(c,px,floor-15,1,7,grain);
  }
  block(c,x+2,floor-3,30,2,oak);
}

function shallowArch(c:C,l:number,r:number,top:number,floor:number,cool=false):void {
  const mid=(l+r)/2, depth=Math.min(28,Math.round((r-l)*.22));
  // Blind banded masonry, with no doorway cut into the silhouette.
  facet(c,cool?coolStone:earth,[[l,top+depth],[l+10,top+depth-14],[mid,top],
    [r-10,top+depth-14],[r,top+depth],[r,floor],[l,floor]]);
  for(let y=top+depth+9,j=0;y<floor-3;y+=8,j++){
    block(c,l+7,y,r-l-14,1,mortar);
    for(let x=l+13+(j%2)*10;x<r-8;x+=21)block(c,x,y-6,1,6,mortar);
  }
  for(let i=0;i<=15;i++){
    const u=i/15,x=l+(r-l)*u,y=top+depth*Math.abs(2*u-1)**1.6;
    block(c,x-5,y-3,11,7,mortar);
    block(c,x-4,y-2,8,4,cool?drift:clay);
    if(i%3===0)block(c,x-3,y-2,6,1,cool?worn:lime);
  }
  pier(c,l,top+depth,floor,cool);
  pier(c,r,top+depth,floor,cool);
}

function treadSocket(c:C,x:number,y:number,outward:number):void {
  const near=x+2*outward;
  block(c,Math.min(near,near+10*outward),y+2,12,5,voidStone);
  block(c,Math.min(near,near+9*outward),y+3,10,2,grain);
  block(c,near-1,y+4,3,6,iron);
  block(c,near,y+4,1,2,worn);
}

// The old campaign has overt water decorations; this surveyed room is dry,
// and only the three-cell native authored basin gets these visuals.
export function cisternArchitecture(room:RoomDef) {
  if(room.id!=='r_sogd_cistern'||room.w!==3||room.h!==2||
      room.footprint?.join('/')!=='111/001'||!room.ents?.some(e=>e.type==='start')||
      room.rows[11]?.slice(28,40)!=='============')return undefined;
  return(c:C,lights:SceneGlow[]):void=>{
    const t=TILE, terrace=11*t, basin=15*t, low=29*t;

    // Worn lime at hand height, field jars and a carried wooden yoke. Keep
    // the real west opening and its actual walk plane clear.
    courses(c,2*t,11*t,2*t,terrace,false);
    shallowArch(c,2.4*t,10.6*t,4*t,terrace);
    jug(c,3.8*t,terrace,6,'#765753');
    jug(c,4.75*t,terrace,5,'#6b5c59');
    jug(c,8.3*t,terrace,8,'#544e54');
    const yokeY=terrace-15;
    facet(c,oak,[[6*t,yokeY-2],[6.6*t,yokeY],[7.2*t,yokeY-2],
      [7.2*t,yokeY+1],[6.6*t,yokeY+4],[6*t,yokeY+1]]);
    for(const x of [6.05,7.15]){
      block(c,x*t,yokeY+1,1,10,grain);
      block(c,x*t-2,yokeY+10,5,4,oak);
    }
    lantern(c,lights,9.9*t,8.6*t,31,.13);

    // The counterweight's moving grate and the open mouth belong to the
    // game. Only anchored jambs and bolt seats are drawn in the back layer.
    for(const x of [11.85,18.7])pier(c,x*t,1.18*t,terrace,true);
    for(const y of [2,5,8]){
      treadSocket(c,12*t+2,y*t,-1);
      treadSocket(c,18.8*t,y*t,1);
    }
    for(const x of [12,17.9]){
      block(c,x*t-3,t,11,5,iron);
      block(c,x*t,t+2,4,2,worn);
    }

    // The shallow masonry tank runs under a real walk-over set of boards.
    // White deposits sit on the inner basin rather than looking like water.
    courses(c,28.3*t,39.4*t,terrace,basin,true);
    washBasin(c,33.9*t,basin,9.45*t);
    for(const x of [28.6,39.3]){
      pier(c,x*t,terrace+1,basin,true);
      block(c,x*t-11,terrace+2,22,3,iron);
      block(c,x*t-8,terrace+3,16,1,grain);
    }
    // The real recovery board has a socket in the left rim and a
    // slender support foot in the dry tank rather than an unsupported tip.
    treadSocket(c,29*t+2,13*t,-1);
    block(c,32.65*t,13*t+4,5,basin-(13*t+4),voidStone);
    block(c,32.65*t+1,13*t+5,2,basin-(13*t+5),grain);
    for(const x of [31,34,37]){
      block(c,x*t-2,terrace+4,5,7,mortar);
      block(c,x*t,terrace+4,2,4,worn);
    }
    shallowArch(c,22*t,27.6*t,3.5*t,terrace,true);
    jug(c,23.3*t,terrace,7,'#796357');
    jug(c,24.5*t,terrace,5,'#60575a');

    // Boxed glazing is enough to show tiles passed through here. Leave a
    // deliberate visual difference from the worn human-width route below.
    courses(c,42*t,54*t,2*t,terrace,false);
    shallowArch(c,42*t,54*t,3.5*t,terrace);
    glazedCrate(c,44.3*t,terrace);
    glazedCrate(c,48.4*t,terrace);
    for(const x of [52.2,53.0])jug(c,x*t,terrace,5,'#625d59');
    lantern(c,lights,52.4*t,7.85*t,34,.15);
    cisternDryWayfinding(room)?.(c);

    for(const [l,r,top] of [[56,63.8,4.25],[65.5,70.5,4.5]] as const){
      courses(c,l*t,r*t,3*t,terrace,true);
      shallowArch(c,l*t,r*t,top*t,terrace,true);
    }
    // Two wet-worn piers descend into the actual survey bay. The small
    // riveted brackets remain below real one-way boards (no false ledges).
    for(const x of [71.75,81.1])pier(c,x*t,8.2*t,low,true);
    for(const y of [11,14,17,20,23,26]){
      const row=room.rows[y]??'';
      for(let x=71;x<82;){
        if(row[x]!=='='){x++;continue;}
        const l=x;
        while(x<82&&row[x]==='=')x++;
        treadSocket(c,l*t+1,y*t,-1);
        treadSocket(c,x*t-2,y*t,1);
      }
    }
    lantern(c,lights,72.3*t,16.3*t,30,.14);
    lantern(c,lights,72.4*t,23.8*t,31,.13);

    // Matte low inspection back wall; no art pretends an opening into the
    // neighbouring Hall of Names. Do not put an attractor on the heart.
    courses(c,62*t,71.2*t,24*t,low,true);
    courses(c,81.8*t,87.8*t,23*t,low,true);
    for(const [x,y,d] of [[64.6,25.4,1],[70.3,26.1,-1],[85,25.3,-1]] as const){
      const px=x*t,py=y*t;
      facet(c,mortar,[[px,py],[px+d*5,py+5],[px+d*2,py+11],[px+d*7,py+17],
        [px+d*4,py+19],[px,py+12],[px+d*3,py+6]]);
    }
  };
}
