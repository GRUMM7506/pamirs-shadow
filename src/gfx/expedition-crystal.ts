import { TILE } from '../config';
import { CELL_H, CELL_W, type RoomDef } from '../world/room';
import { isAuthoredCrystal } from '../world/crystal-route';

type C = CanvasRenderingContext2D;
type P = readonly [number,number];
const soot='#211c30', shale='#302942', face='#3c3450', thin='#584d69';
const darkWood='#4c4145', brown='#6e5c53', iron='#535061';

function rect(c:C,col:string,x:number,y:number,w:number,h:number):void {
  if(w<=0||h<=0)return;
  c.fillStyle=col;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function pixels(c:C,col:string,points:readonly P[]):void {
  c.fillStyle=col;
  const ys=points.map(p=>p[1]);
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
    const Y=y+.5, cuts:number[]=[];
    for(let i=0;i<points.length;i++){
      const a=points[i]!,b=points[(i+1)%points.length]!;
      if((a[1]<=Y)===(b[1]<=Y))continue;
      cuts.push(a[0]+(b[0]-a[0])*(Y-a[1])/(b[1]-a[1]));
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i+=2){
      const l=Math.round(cuts[i-1]!),r=Math.round(cuts[i]!);
      if(r>l)c.fillRect(l,y,r-l,1);
    }
  }
}

function strata(c:C,l:number,r:number,top:number,f:number,seed:number):void {
  const w=r-l,d=Math.min(46,(f-top)/2);
  pixels(c,soot,[[l,top+d],[l+.16*w,top+d*.5],[l+.44*w,top+d*.16],
    [l+.64*w,top],[r,top+d*.48],[r,f],[l,f]]);
  pixels(c,shale,[[l+4,top+d+3],[l+.23*w,top+d*.62],[l+.38*w,top+d*.48],
    [l+.66*w,top+d*.2],[r-4,top+d*.68],[r-3,f],[l+3,f]]);
  for(let x=l+14,i=0;x<r-17;x+=29,i++){
    const y=top+d+5+(i*17+seed*11)%Math.max(9,Math.floor(f-top-d-20));
    if(y+10>=f)continue;
    const v=i%2?1:-1;
    pixels(c,face,[[x,y],[x+7*v,y+2],[x+13*v,y+8],[x+4*v,y+10],[x-3*v,y+3]]);
    if(i%3!==1)rect(c,thin,x+v*6,y+6,3,1);
  }
}

function column(c:C,x:number,top:number,floor:number):void {
  rect(c,soot,x-6,top,12,floor-top);
  rect(c,darkWood,x-4,top+2,8,floor-top-4);
  rect(c,brown,x-2,top+5,1,floor-top-9);
  for(let y=top+12;y<floor-7;y+=19){
    rect(c,iron,x-6,y,12,4);
    rect(c,thin,x-5,y,10,1);
    rect(c,'#8b8190',x+2,y+1,1,1);
  }
  for(const y of [top,floor-5])rect(c,iron,x-8,y,16,4);
}

function sockets(c:C,room:RoomDef,l:number,r:number,ys:readonly number[]):void {
  for(const y of ys){
    const row=room.rows[y]??'';
    for(let x=l;x<=r;){
      if(row[x]!=='='){x++;continue;}
      const a=x;
      while(x<=r&&row[x]==='=')x++;
      const fy=y*TILE;
      for(const [u,dir] of [[a*TILE+2,-1],[x*TILE-2,1]] as const){
        const end=u+dir*12;
        rect(c,soot,Math.min(u,end)-1,fy+2,14,5);
        rect(c,brown,Math.min(u,end),fy+3,12,2);
        rect(c,iron,end-2,fy+4,4,6);
        rect(c,'#8b8190',end,fy+5,1,1);
      }
    }
  }
}

function hangingCrystal(c:C):void {
  const draw=(color:string,p:readonly P[]):void=>pixels(c,color,p.map(([x,y])=>[x*TILE,y*TILE] as const));
  // A smoky vein grows into the real ceiling; neither flat platform nor lamp.
  draw(soot,[[71.2,.9],[78.3,.89],[83.1,2.15],[84,4.2],[79.2,4.0],[74.9,3.02],[71.8,2.95]]);
  c.save();
  c.globalAlpha=.72;
  draw('#4d5b73',[[73.65,1.3],[77.9,1.1],[80.75,3.35],[79.25,6.85],[76.55,10.7],
    [74.25,8.15],[72.85,5.1]]);
  draw('#39405f',[[72.85,5.1],[73.65,1.3],[74.95,3.55],[75.85,8.4],[76.55,10.7],[74.25,8.15]]);
  draw('#64818c',[[74.95,3.55],[77.9,1.1],[79.0,3.7],[78.25,6.62],[76.55,10.7],[75.85,8.4]]);
  draw('#4b7584',[[79.0,3.7],[80.75,3.35],[79.25,6.85],[76.55,10.7],[78.25,6.62]]);
  draw('#a0aab4',[[77.9,1.1],[78.12,1.38],[76.15,3.37],[75.54,3.6],[76.05,3.12]]);
  draw('#4b526a',[[75.0,5.26],[76.4,5.85],[77.16,5.51],[78.7,6.22],[78.47,6.47],[77.04,5.82],[76.34,6.13]]);
  draw('#8a9baf',[[75.82,7.75],[76.47,9.91],[76.55,10.7],[76.22,10.08],[75.67,7.88]]);
  c.restore();
  draw('#45465e',[[80.8,2.3],[82.3,2.09],[82.7,4.2],[82,5.5],[81.44,4.33]]);
}

export function crystalGalleryArchitecture(room:RoomDef) {
  if(!isAuthoredCrystal(room)||!room.ents?.some(e=>e.type==='start'))return undefined;
  return(c:C):void=>{
    const t=TILE;
    c.save();
    c.beginPath();
    for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++){
      if(room.footprint?.[j]?.[i]==='1')c.rect(i*CELL_W*t,j*CELL_H*t,CELL_W*t,CELL_H*t);
    }
    c.clip();

    strata(c,1.1*t,10.7*t,21.65*t,28*t,1);
    strata(c,18.2*t,32.9*t,20.5*t,28*t,2);
    strata(c,7.3*t,22.3*t,29.4*t,43*t,3);
    for(const x of [10.8,18.2])column(c,x*t,26.2*t,43*t);
    sockets(c,room,11,17,[28,31,34,37,40]);
    if (room.rows[50]?.[13] === '.') {
      // New lower collar at the foot of the west bank, anchored to its
      // actual side rock. The weak rose colour is repeated in the Fork.
      strata(c, 9.3*t, 20.5*t, 40.4*t, 50*t, 13);
      for (const x of [12.35,17.65]) column(c, x*t, 42.3*t, 50.1*t);
      sockets(c, room,13,17,[43,46,49]);
    }


    strata(c,30.25*t,44.1*t,9.1*t,28*t,4);
    for(const x of [33.9,43.13])column(c,x*t,12.15*t,28*t);
    sockets(c,room,34,42,[13,16,19,22,25]);
    strata(c,43*t,57.2*t,4.9*t,13*t,5);

    // Only the upper spans receive detail. The missing center stays empty.
    strata(c,57.9*t,71.5*t,3.15*t,12*t,6);
    strata(c,78.9*t,91.4*t,3.4*t,12*t,7);
    hangingCrystal(c);
    strata(c,92.7*t,101.75*t,5.0*t,14*t,8);

    strata(c,102.1*t,113.3*t,10.55*t,28*t,9);
    for(const x of [102.85,113.15])column(c,x*t,11.5*t,28*t);
    sockets(c,room,102,113,[14,17,20,23,26]);
    strata(c,113.65*t,123.9*t,19.2*t,28*t,10);
    strata(c,128.3*t,145.8*t,20.2*t,28*t,11);
    if(room.rows[25]?.[149]==='.') {
      // Real dry lipped opening into Dripstone: match its iron/wood
      // footing, without accenting the separate trench below.
      column(c,148.55*t,23*t,28*t);
      rect(c,iron,148.4*t,23*t-3,1.6*t,4);
      rect(c,thin,148.45*t,28*t-2,1.55*t,2);
    }

    strata(c,123.6*t,145.6*t,29.7*t,62*t,12);
    column(c,124.8*t,27.4*t,37*t+7);
    column(c,146.05*t,34.75*t,62*t);
    for(const [x,top,bottom] of [[133.35,28.6,40],[128.8,37,46],[139.35,40,49],
      [140.35,43,49],[141.35,46,49],[135.8,46,58.45]] as const)column(c,x*t,top*t,bottom*t);
    sockets(c,room,124,146,[28,31,34,37,40,43,46,49,52,55,58]);
    // The native gate sits between these low roof braces.
    if (room.rows[67]?.[133]==='.' && room.rows[67]?.[136]==='.') {
      for (const x of [132.72,137.25])column(c,x*t,61.85*t,67.3*t);
      sockets(c,room,133,136,[64,66]);
    }
    c.restore();
  };
}
