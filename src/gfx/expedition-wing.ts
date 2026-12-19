import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import { isAuthoredWingShrine } from '../world/wing-shrine';

type C = CanvasRenderingContext2D;
type P = readonly [number,number];
const dark='#292333', cool='#3c344a', cleft='#453c52';
const metal='#5e5969', timber='#64534f', edge='#8b7a75';

function dot(c:C,col:string,x:number,y:number,w:number,h:number):void {
  if(w<=0||h<=0)return;
  c.fillStyle=col;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function facet(c:C,col:string,points:readonly P[]):void {
  c.fillStyle=col;
  const ys=points.map(p=>p[1]);
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
    const mid=y+.5,list:number[]=[];
    for(let i=0;i<points.length;i++){
      const a=points[i]!,b=points[(i+1)%points.length]!;
      if((a[1]<=mid)===(b[1]<=mid))continue;
      list.push(a[0]+(b[0]-a[0])*(mid-a[1])/(b[1]-a[1]));
    }
    list.sort((a,b)=>a-b);
    for(let i=1;i<list.length;i+=2){
      const lo=Math.round(list[i-1]!),hi=Math.round(list[i]!);
      if(hi>lo)c.fillRect(lo,y,hi-lo,1);
    }
  }
}

function backing(c:C,l:number,r:number,top:number,floor:number,warm=false):void {
  const w=r-l, d=Math.min(28,(floor-top)*.32);
  facet(c,dark,[[l,top+d],[l+w*.18,top+d*.35],[l+w*.58,top],
    [l+w*.84,top+d*.54],[r,top+d],[r,floor],[l,floor]]);
  facet(c,warm?'#55454e':cool,[[l+4,top+d+2],[l+w*.24,top+d*.45],[l+w*.58,top+3],
    [l+w*.83,top+d*.67],[r-4,top+d+2],[r-3,floor],[l+3,floor]]);
  for(let x=l+14,i=0;x<r-15;x+=21,i++){
    const y=top+d+6+(i*17)%Math.max(6,Math.floor(floor-top-d-15));
    if(y+8>=floor)continue;
    facet(c,warm?'#61515a':cleft,[[x,y],[x+7,y-2],[x+13,y+1],[x+8,y+5],[x+1,y+4]]);
    if(i%3===1)dot(c,warm?'#796066':metal,x+2,y,4,1);
  }
}

function pier(c:C,x:number,top:number,floor:number,warm=false):void {
  dot(c,dark,x-5,top,10,floor-top);
  dot(c,warm?'#66515a':timber,x-3,top+2,6,floor-top-5);
  dot(c,warm?'#936e6a':edge,x-2,top+3,1,floor-top-8);
  for(let y=top+12;y<floor-5;y+=14){
    dot(c,metal,x-5,y,10,3);
    dot(c,edge,x+2,y+1,1,1);
  }
  for(const y of [top,floor-4])dot(c,metal,x-7,y,14,4);
}

function sockets(c:C,room:RoomDef,l:number,r:number,rows:readonly number[]):void {
  for(const y of rows){
    const row=room.rows[y]??'';
    for(let x=l;x<=r;){
      if(row[x]!=='='){x++;continue;}
      const start=x;
      while(x<=r&&row[x]==='=')x++;
      for(const [u,d] of [[start*TILE+2,-1],[x*TILE-2,1]] as const){
        const v=u+d*12,h=y*TILE;
        dot(c,dark,Math.min(u,v)-1,h+2,14,5);
        dot(c,timber,Math.min(u,v),h+3,12,2);
        dot(c,metal,v-2,h+4,4,6);
        dot(c,edge,v,h+5,1,1);
      }
    }
  }
}

function relief(c:C,x:number,floor:number):void {
  const y=floor-49;
  // A shallow sandstone medallion, not a niche or a doorway.
  for(let j=-28;j<=28;j++){
    const w=Math.floor(46*Math.sqrt(Math.max(0,1-(j/29)**2)));
    dot(c,'#382d3b',x-w,y+j,2*w+1,1);
    if(w>3)dot(c,j%5===1?'#68525a':'#624c57',x-w+3,y+j,2*w-5,1);
  }
  const shape=(col:string,p:readonly P[],dir=1)=>facet(c,col,p.map(([u,v])=>[x+u*dir,y+v] as const));
  for(const d of [-1,1]){
    shape('#4b3a45',[[2,8],[8,-5],[22,-19],[44,-10],[32,1],[19,6],[9,14]],d);
    for(let i=0;i<5;i++){
      const u=8+i*5,v=-3-i*2.2;
      shape(i%2?'#96716c':'#866461',[[u,v],[u+12,v-7],[u+8,v-1],
        [u+5,v+7],[u-2,v+11],[u+2,v+2]],d);
      dot(c,'#ba8f77',x+d*(u+3),y+v,2,1);
    }
  }
  shape('#a47c6e',[[0,-9],[5,-12],[9,-9],[5,-6],[4,3],[1,11],[4,18],[0,16],
    [-4,19],[-3,11],[-6,7],[-3,2],[-5,-4]]);
  shape('#b18d77',[[0,-10],[0,-15],[4,-12],[5,-16],[6,-12],[8,-11],[4,-8]]);
  dot(c,dark,x+4,y-9,1,1);
  dot(c,'#51434d',x-28,floor-7,56,7);
  dot(c,'#87686a',x-24,floor-7,48,1);
}

export function wingSanctuaryArchitecture(room:RoomDef) {
  if(!isAuthoredWingShrine(room)||!room.ents?.some(e=>e.type==='start')||
      !room.ents.some(e=>e.type==='shrine'&&e.ability==='double'))return undefined;
  return(c:C):void=>{
    const t=TILE,floor=11*t,altar=9*t,low=29*t;
    backing(c,2.2*t,10.85*t,3.4*t,floor);
    if (room.rows[6]?.[0] === '.') {
      for (const y of [5.95,10.85]) {
        dot(c,metal,0,y*t,1.4*t,2);
        dot(c,edge,t/3,y*t,6,1);
      }
      pier(c,1.4*t,5.45*t,floor);
    }

    // Actual closed roof throat. Its grate and aperture are gameplay, not paint.
    for(const x of [11.75,18.2])pier(c,x*t,1.15*t,floor);
    sockets(c,room,12,17,[2,5,8]);
    for(const x of [12.65,17.4]){
      dot(c,metal,x*t-3,t+1,6,7);
      dot(c,edge,x*t-1,t+3,2,2);
    }
    backing(c,18.5*t,24.3*t,4*t,floor);
    backing(c,24.2*t,37.8*t,1.5*t,altar,true);
    for(const x of [23.6,37.4])pier(c,x*t,3.4*t,floor,true);
    relief(c,30.5*t,altar);
    backing(c,39.4*t,46.8*t,3.4*t,floor);

    backing(c,47*t,64.25*t,1.9*t,floor);
    if(room.rows[5]?.[54]==='='){
      for(const x of [54.5,61.55]){
        dot(c,dark,x*t-1,t,3,4*t);
        dot(c,metal,x*t,t+4,1,4*t-8);
        dot(c,edge,x*t-3,t+1,7,3);
        dot(c,metal,x*t-3,5*t-3,7,6);
      }
      sockets(c,room,54,61,[5]);
    }
    for(let i=0;i<5;i++)dot(c,edge,47.7*t+i*7,floor-2-i%2,3,1);

    backing(c,67.25*t,76.5*t,12.2*t,low);
    for(const x of [67.8,77.2])pier(c,x*t,9.65*t,low);
    sockets(c,room,68,76,[11,14,17,20,23,26]);
    backing(c,78*t,87.5*t,23.4*t,low);
  };
}
