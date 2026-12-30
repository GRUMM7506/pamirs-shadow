import { TILE } from '../config';
import type { RoomDef } from '../world/room';
import { isAuthoredNames } from '../world/sogd-names';
import type { SceneGlow } from './scenery';

type C = CanvasRenderingContext2D;
const seam = '#382f35', adobe = '#604d49', accent = '#94715e';
const ash = '#55545c', lime = '#ab9077', oak = '#54423d';

function px(c:C,col:string,x:number,y:number,w:number,h:number):void {
  if(w<=0||h<=0)return;
  c.fillStyle=col;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function plaster(c:C,l:number,r:number,top:number,floor:number,quiet:boolean):void {
  const width=r-l;
  // Blind masonry relief: never a second doorway.
  for(let y=top;y<floor;y++){
    const d=y-top, inset=Math.max(0,19-Math.floor(d/2));
    px(c,seam,l+inset,y,width-2*inset,1);
    if(y>=top+3&&y<floor-3)px(c,quiet?'#69534e':'#595055',l+inset+3,y,width-2*inset-6,1);
  }
  for(let y=top+8,j=0;y<floor-5;y+=8,j++){
    px(c,quiet?'#735c52':'#63585b',l+25,y,width-50,1);
    for(let x=l+24+(j%2)*8,i=0;x<r-25;x+=17,i++){
      px(c,quiet?adobe:'#4c464d',x,y+1,1,6);
      if((i+j*2)%7===1)px(c,quiet?accent:ash,x+2,y+2,5,1);
    }
  }
  px(c,adobe,l+6,floor-5,width-12,2);
  px(c,seam,l+3,floor-3,width-6,3);
}

function pilaster(c:C,x:number,top:number,floor:number):void {
  px(c,seam,x-6,top,12,floor-top);
  px(c,adobe,x-5,top+3,10,floor-top-8);
  px(c,accent,x-4,top+4,2,floor-top-10);
  for(let y=top+12;y<floor-4;y+=10)px(c,seam,x-4,y,9,1);
  px(c,ash,x-8,top,16,3);
  px(c,adobe,x-8,floor-5,16,4);
  px(c,accent,x-7,floor-5,13,1);
}

function lip(c:C,x:number,y:number,dir:number):void {
  const l=Math.min(x,x+10*dir);
  px(c,seam,l,y+2,10,5);
  px(c,accent,l+1,y+3,8,1);
  px(c,ash,x-2,y+4,4,5);
  px(c,lime,x,y+5,1,1);
}

function writingBench(c:C,x:number,floor:number,w:number):void {
  px(c,seam,x-2,floor-16,w+4,4);
  px(c,oak,x,floor-15,w,3);
  px(c,accent,x+2,floor-15,w-4,1);
  for(const a of [x+2,x+w-6]){
    px(c,oak,a,floor-12,4,12);
    px(c,adobe,a,floor-7,2,7);
  }
  px(c,oak,x+4,floor-5,w-8,2);
}

// Native entities own the lamp, evidence, lettering and public state.
export function namesArchitecture(room:RoomDef) {
  if(!isAuthoredNames(room)||!room.ents?.some(e=>e.type==='start'))return undefined;
  return(c:C,lights:SceneGlow[]):void=>{
    const t=TILE, main=28*t, desk=22*t, court=40*t;
    // The first piers sit behind the threshold rather than masking it.
    plaster(c,2*t,14*t,19.5*t,main,false);
    for(const x of [4.1,13.5])pilaster(c,x*t,21.5*t,main);
    plaster(c,16.2*t,26.8*t,20*t,main,false);
    for(const x of [27.9,30.4])pilaster(c,x*t,18*t,main);
    px(c,adobe,28.15*t,21.4*t,2.15*t,7);
    px(c,accent,28.3*t,21.48*t,1.7*t,1);
    for(const x of [28.45,30])px(c,ash,x*t,22*t,3,7);
    lip(c,35*t+2,25*t,-1);
    lip(c,41*t-2,25*t,1);

    // The quiet register above the receiving floor.
    plaster(c,41.5*t,62.5*t,17.5*t,desk,true);
    for(const x of [42,61.8])pilaster(c,x*t,18.3*t,desk);
    for(let i=0;i<17;i++){
      const x=45*t+i*13, y=18.12*t;
      if(i%7===4)continue;
      px(c,ash,x,y+2,10,3);
      px(c,'#797b76',x+2,y+1,6,1);
      px(c,accent,x+4,y,2,1);
      px(c,adobe,x+4,y+5,2,1);
    }
    const bx=59.25*t;
    writingBench(c,bx,desk,28);
    px(c,seam,bx+3,desk-22,8,3);
    px(c,'#756065',bx+4,desk-23,6,2);
    px(c,adobe,bx+5,desk-19,4,3);
    px(c,lime,bx+14,desk-19,10,3);
    for(let i=0;i<7;i++)px(c,accent,bx+12+i,desk-20-Math.floor(i/2),2,1);
    lights.push({x:53.5*t,y:desk-44,r:39,a:.11,color:'#d1b395',flicker:0});

    // Piers link the lower reading pockets and real return boards to stone.
    plaster(c,42.5*t,60.6*t,24.55*t,main,false);
    for(const x of [43.2,60.25])pilaster(c,x*t,25*t,main);
    plaster(c,62.2*t,71.3*t,30.2*t,court,false);
    plaster(c,82*t,88.4*t,29.8*t,court,false);
    plaster(c,70.15*t,81.85*t,31.7*t,court,false);
    for(const x of [71.5,81.8])pilaster(c,x*t,27.7*t,court);
    for(const y of [28,31,34,37]){
      const row=room.rows[y]??'';
      for(let x=71;x<83;){
        if(row[x]!=='='){x++;continue;}
        const l=x;
        while(x<83&&row[x]==='=')x++;
        lip(c,l*t+2,y*t,-1);
        lip(c,x*t-2,y*t,1);
      }
    }
    const tx=70.65*t;
    writingBench(c,tx,court,49);
    for(let i=0;i<3;i++){
      const x=tx+2+i*15,y=court-19-i%2;
      px(c,adobe,x,y-2,12,4);
      px(c,'#887664',x+1,y-3,10,2);
      px(c,seam,x+6,y-3,1,4);
    }
    for(const x of [77.15,78.55]){
      px(c,seam,x*t,court-15,17,15);
      px(c,oak,x*t+1,court-14,15,12);
      px(c,adobe,x*t+2,court-13,13,2);
      px(c,seam,x*t+6,court-10,6,2);
    }
  };
}
