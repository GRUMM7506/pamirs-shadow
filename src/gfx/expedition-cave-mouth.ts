import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import { isAuthoredCaveMouth } from '../world/cave-mouth';
import type { SceneGlow } from './scenery';

type C = CanvasRenderingContext2D;
type P = readonly [number,number];
const shadow='#211d32', deep='#302943', rock='#423952', cleft='#393147';
const cold='#626077', mica='#79798b', darkSteel='#4d495a', oak='#655450';

function box(c:C,color:string,x:number,y:number,w:number,h:number):void {
  if(w<=0||h<=0)return;
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function shard(c:C,color:string,points:readonly P[]):void {
  c.fillStyle=color;
  const ys=points.map(p=>p[1]);
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
    const row=y+.5,cross:number[]=[];
    for(let i=0;i<points.length;i++){
      const a=points[i]!,b=points[(i+1)%points.length]!;
      if((a[1]<=row)===(b[1]<=row))continue;
      cross.push(a[0]+(row-a[1])/(b[1]-a[1])*(b[0]-a[0]));
    }
    cross.sort((a,b)=>a-b);
    for(let i=1;i<cross.length;i+=2){
      const l=Math.round(cross[i-1]!),r=Math.round(cross[i]!);
      if(r>l)c.fillRect(l,y,r-l,1);
    }
  }
}

function vein(c:C,x:number,y:number,dir:number):void {
  shard(c,cleft,[[x,y],[x+6*dir,y+6],[x+4*dir,y+12],[x+13*dir,y+19],
    [x+10*dir,y+22],[x-1*dir,y+12],[x+1*dir,y+7]]);
  for(let i=0;i<10;i++){
    const u=i<4?i*.5:2+(i-4)*1.4;
    const v=i<4?i*2:7+(i-4)*2;
    if(i===3||i===7)continue;
    box(c,i===1||i===8?mica:cold,x+u*dir,y+v,2,1);
  }
}

function rockBank(c:C,l:number,r:number,top:number,floor:number,key:number,warm=false):void {
  const s=r-l, rise=Math.min(24,(floor-top)/2);
  shard(c,shadow,[[l,floor],[l,top+rise],[l+s*.16,top+rise-8],[l+s*.26,top],
    [l+s*.5,top+rise*.36],[l+s*.72,top+rise*.17],[r,top+rise],[r,floor]]);
  shard(c,warm?'#4d3c43':deep,[[l+3,floor],[l+s*.12,top+rise],[l+s*.32,top+rise*.43],
    [l+s*.51,top+rise*.75],[l+s*.72,top+rise*.45],[r-4,top+rise+5],[r-3,floor]]);
  shard(c,warm?'#514048':rock,[[l+7,floor],[l+s*.22,floor-18],[l+s*.45,floor-22],
    [l+s*.58,floor-12],[l+s*.76,floor-16],[r-6,floor-8],[r-4,floor]]);
  // Subtle broken strata keep wide facets from reading as flat panels.
  for(let x=l+26,i=0;x<r-27;x+=43,i++){
    const y=top+rise+8+(i*29+key*11)%Math.max(8,Math.floor(floor-top-rise-22)), d=i%2?1:-1;
    if(y+12>=floor)continue;
    shard(c,warm?'#55434a':'#37304a',[[x,y-5],[x+d*8,y-4],[x+d*18,y+3],
      [x+d*12,y+7],[x+d*4,y+12],[x-d,y+3]]);
    box(c,warm?'#664d50':'#4b4159',x+d*6,y+5,4,1);
  }
  for(let x=l+12,i=0;x<r-15;x+=22,i++){
    const y=floor-6-(i*13+key*7)%Math.max(7,Math.floor(floor-top-rise-8));
    box(c,i%4===0?cold:(warm?'#705650':cleft),x,y,3+i%5,1);
    if(i%3===1)box(c,warm?'#705650':cleft,x+2,y+2,6,1);
  }
}

function upright(c:C,x:number,top:number,floor:number):void {
  box(c,shadow,x-5,top,10,floor-top);
  box(c,oak,x-4,top+3,8,floor-top-6);
  box(c,'#8a7465',x-3,top+5,1,floor-top-9);
  for(let y=top+10;y<floor-4;y+=19){
    box(c,darkSteel,x-5,y,10,4);
    box(c,cold,x-3,y,6,1);
    box(c,mica,x+1,y+2,1,1);
  }
  for(const y of [top,floor-4])box(c,darkSteel,x-7,y,14,4);
}

function socket(c:C,x:number,y:number,dir:number):void {
  const end=x+11*dir,l=Math.min(x,end);
  box(c,shadow,l-1,y+2,13,5);
  box(c,oak,l,y+3,11,2);
  box(c,darkSteel,end-2,y+4,4,5);
  box(c,mica,end-1,y+5,1,1);
}

export function caveMouthArchitecture(room:RoomDef) {
  if(!isAuthoredCaveMouth(room)||!room.ents?.some(e=>e.type==='save'))return undefined;
  return(c:C,lights:SceneGlow[]):void=>{
    const t=TILE,floor=11*t,low=28*t;
    // Cold cave texture inside a real reveal; gate state controls visibility.
    shard(c,'#443c58',[[0,6.1*t],[3.25*t,7.15*t],[5*t,9.4*t],[4.55*t,floor],[0,floor]]);
    shard(c,'#514c68',[[0,6.4*t],[1.9*t,7.25*t],[3.1*t,9.2*t],[2.8*t,floor],[0,floor]]);
    lights.push({x:2*t,y:8.7*t,r:32,a:.11,color:'#a6bfd1',flicker:0});
    rockBank(c,5*t,16.6*t,3.6*t,floor,1);
    vein(c,10.2*t,7.3*t,-1);
    vein(c,13.8*t,8.8*t,1);

    // The native samovar owns the canopy, light and interaction.
    rockBank(c,16.9*t,31.9*t,4*t,floor,2,true);
    shard(c,'#59464a',[[17.9*t,9.9*t],[18.35*t,9.55*t],[18.9*t,9.8*t],[19.6*t,floor],[18*t,floor]]);
    vein(c,29.9*t,8.65*t,-1);
    rockBank(c,31.75*t,40.8*t,3.4*t,floor,3);
    for(const x of [41.8,48.15])upright(c,x*t,.88*t,floor);
    for(const y of [2,5,8]){
      if(room.rows[y]?.[42]==='=')socket(c,42*t+2,y*t,-1);
      if(room.rows[y]?.[47]==='=')socket(c,48*t-2,y*t,1);
    }
    for(const x of [42.3,47.7]){
      box(c,darkSteel,x*t-2,t+2,5,9);
      box(c,cold,x*t-1,t+3,2,3);
    }

    rockBank(c,48.8*t,62.6*t,2.7*t,floor,4);
    vein(c,55.5*t,6.6*t,1);
    vein(c,57.4*t,7.3*t,-1);
    rockBank(c,62.8*t,70.9*t,3.65*t,9*t,5);
    rockBank(c,80*t,89.7*t,4.05*t,floor,6);
    vein(c,83.4*t,7.4*t,1);

    // Supports tie each real landing back to the packed sides of the cut.
    rockBank(c,90.8*t,101.25*t,12.2*t,low,7);
    for(const x of [91.15,101.2])upright(c,x*t,8.75*t,low);
    for(const y of [11,14,17,20,23,26]){
      const row=room.rows[y]??'';
      const l=row[91]==='='?91:92;
      if(row[l]==='=')socket(c,l*t+2,y*t,-1);
      if(row[100]==='=')socket(c,101*t-2,y*t,1);
    }
    rockBank(c,102.2*t,116.8*t,20.8*t,low,8);
    for(const [x,y,d] of [[104.5,23.5,1],[112.7,24,-1],[115.1,22.5,-1]] as const)vein(c,x*t,y*t,d);
    if(room.rows[28]?.[102]==='=')socket(c,102*t+2,28*t,-1);
    if(room.rows[28]?.[108]==='=')socket(c,109*t-2,28*t,1);
  };
}
