import { TILE } from '../config';
import { WEST_GATE_LAYOUT } from '../world/expedition-west-gate';
import type { RoomDef } from '../world/room';
import { isAuthoredGateTop } from '../world/sogd-evacuation';
import type { SceneGlow } from './scenery';

const umbra='#3c3038', shadow='#514047', fired='#8c695e', clay='#ad8571';
const lime='#c1a181', ochre='#997159', willow='#755851';
const damp='#5a6470', stone='#788086', silty='#66585d';

export function westGateArchitecture(room:RoomDef) {
  if(!isAuthoredGateTop(room))return undefined;
  return(ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, terrace=WEST_GATE_LAYOUT.floor*t, survey=WEST_GATE_LAYOUT.bottomFloor*t;
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<=0||h<=0)return;
      ctx.fillStyle=c;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    };
    function stonewall(l:number,r:number,top:number,floor:number,wet=false):void{
      box(l,top,r-l,floor-top,wet?silty:ochre);
      for(let i=0,y=top+2;y<floor-2;i++,y+=8){
        const stagger=i%2===0?0:9;
        for(let j=0,x=l-18+stagger;x<r;j++,x+=18){
          const a=Math.max(l,x),w=Math.min(r,x+17)-a;
          const c=wet?((i+j)%5===0?stone:damp):((i+2*j)%5===0?clay:fired);
          box(a,y,w,6,c);
          if(w>5&&(i+3*j)%6===2)box(a+1,y,w-4,1,wet?stone:lime);
          if(w>8&&(i+j)%8===3)box(a+w-3,y+3,2,1,shadow);
        }
      }
      box(l,floor-3,r-l,3,wet?umbra:shadow);
    }
    function pier(x:number,top:number,floor:number,cool=false):void{
      box(x-7,top,14,floor-top,umbra);
      box(x-6,top+3,11,floor-top-8,cool?damp:fired);
      box(x-5,top+5,2,floor-top-10,cool?stone:lime);
      for(let y=top+12;y<floor-7;y+=16){
        box(x-6,y,11,2,shadow);
        box(x-3,y+5,3,1,cool?stone:clay);
      }
      box(x-9,top,18,4,cool?stone:clay);
      box(x-8,floor-5,16,5,umbra);
      box(x-5,floor-3,10,2,cool?damp:fired);
    }
    function battlement(l:number,r:number,top:number,floor:number):void{
      stonewall(l,r,top+8,floor);
      for(let x=l;x+11<r;x+=22){
        box(x,top,13,10,fired);
        box(x,top,12,2,lime);
        box(x+10,top+3,3,5,ochre);
      }
      box(l,top+8,r-l,3,clay);
      box(l,top+14,r-l,2,ochre);
    }
    function blindVent(x:number,y:number):void{
      box(x-4,y-3,8,2,clay);
      box(x-5,y-1,10,16,shadow);
      box(x-3,y,6,13,umbra);
      box(x-6,y+14,12,2,ochre);
    }

    // Terracotta outer wall, no imitation interactive doorway. Empty heights
    // and the spaces between the merlons retain the real outdoor sky.
    const a=27*t,b=34*t,c=51*t,d=58*t;
    battlement(a,b,12.8*t,terrace);
    battlement(c,d,12.35*t,terrace);
    stonewall(b,c,15.25*t,terrace);
    for(const x of [29.3,32.3,52.85,55.9])blindVent(x*t,18.1*t);
    for(const x of [33.6,51.4])pier(x*t,16*t,terrace);
    // A broad blind inset backs the implemented leaves and notice. Even an
    // opened ceremonial face will not suggest an actual hole westward.
    const left=37.1*t,right=47.9*t,shoulder=20.55*t,rise=2.6*t;
    box(left+2,shoulder,right-left-4,terrace-shoulder,umbra);
    for(let i=0;i<=21;i++){
      const u=i/21,x=left+u*(right-left),y=shoulder-rise+rise*(2*u-1)**2;
      box(x-5,y-3,11,7,shadow);
      box(x-4,y-2,9,4,i%3===0?lime:clay);
      box(x-3,y-1,6,1,fired);
    }
    for(const x of [37.1,47.9])pier(x*t,shoulder,terrace);
    box(35.75*t,terrace-3,13.45*t,3,shadow);
    box(36*t,terrace-3,13*t,1,clay);
    // Roadside work and shallow sill give the safe eastern approach scale
    // without putting a foreground post in front of the running hero.
    for(const [l,r] of [[62,65],[69,73],[79,84]] as const){
      stonewall(l*t,r*t,24*t,terrace);
      box(l*t-1,24*t-2,(r-l)*t+2,2,clay);
    }
    for(const [x,w,h] of [[62.4,13,12],[64.1,12,14],[81,18,18],[82.45,12,14]] as const){
      const px=x*t,y=terrace-h;
      box(px-1,y,w+2,h,umbra);
      box(px+1,y+1,w-2,h-2,willow);
      box(px+1,y+2,w-2,2,clay);
      box(px+w/2-1,y+3,2,h-5,ochre);
    }
    // The water-carriers' surveyed steps turn down within colder rock.
    // Brackets extend to a load-bearing pier at each staggered board.
    for(const x of [11.6,27.6])pier(x*t,27*t,survey,true);
    for(const [l,r,row] of WEST_GATE_LAYOUT.treads){
      const y=row*t;
      const toRight=l>15;
      const a=Math.min((toRight?r:l)*t,(toRight?27.4:11.7)*t);
      const b=Math.max((toRight?r:l)*t,(toRight?27.4:11.7)*t);
      box(a,y+2,b-a+9,6,umbra);
      box(a+1,y+3,b-a+5,2,damp);
      box((toRight?r:l)*t+4,y+6,5,6,shadow);
      box((toRight?r:l)*t+4,y+6,2,2,stone);
    }
    for(const [x,y] of [[27,34],[12.2,42.8]] as const){
      box(x*t-5,y*t-7,10,13,umbra);
      box(x*t-3,y*t-5,6,9,ochre);
      box(x*t-1,y*t-4,2,6,clay);
      lights.push({x:x*t,y:y*t,r:35,a:.14,color:'#e4b584',flicker:.012});
    }
  };
}
