import { TILE } from '../config';
import { GATE_INSIDE_LAYOUT } from '../world/expedition-gate-inside';
import type { RoomDef } from '../world/room';
import { isAuthoredGateInside } from '../world/sogd-evacuation';
import type { SceneGlow } from './scenery';

const ink='#26242d', shale='#42414e', relief='#534852', mud='#685356';
const cold='#596775', chalk='#827f7b', timber='#584743', oak='#896554';
const clay='#8e645b', warm='#bd8c69';

export function gateInsideArchitecture(room:RoomDef) {
  if(!isAuthoredGateInside(room))return undefined;
  return(ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE,r=GATE_INSIDE_LAYOUT,level=r.hallFloor*t,elbow=r.lowerFloor*t;
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<=0||h<=0)return;
      ctx.fillStyle=c;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    };
    function blockCourses(l:number,r:number,y0:number,floor:number,damp=false):void{
      box(l,y0,r-l,floor-y0,ink);
      for(let i=0,y=y0+2;y<floor-3;i++,y+=8){
        for(let j=0,x=l-20+(i%2)*9;x<r;j++,x+=20){
          const a=Math.max(l,x), w=Math.min(r,x+19)-a;
          box(a,y,w,6,damp?((i+j)%6===3?cold:shale):((i+j)%5===4?mud:relief));
          if(w>=9&&(i+2*j)%8===1)box(a+2,y,w-6,1,damp?chalk:clay);
          if(w>=8&&(i*j)%7===2)box(a+w-4,y+2,2,1,ink);
        }
      }
      box(l,floor-3,r-l,3,ink);
    }
    function post(x:number,top:number,floor:number,faced=false):void{
      box(x-7,top,14,floor-top,ink);
      box(x-5,top+4,10,floor-top-8,faced?timber:cold);
      box(x-4,top+5,2,floor-top-10,faced?oak:chalk);
      for(let y=top+12;y<floor-7;y+=11){
        box(x-5,y,10,2,ink);
        box(x-3,y+4,3,1,faced?clay:shale);
      }
      box(x-8,top,16,4,faced?oak:shale);
      box(x-8,floor-5,16,5,ink);
      box(x-5,floor-4,10,2,relief);
    }
    function lantern(x:number,y:number,r:number,a:number):void{
      box(x-6,y-8,12,14,ink);
      box(x-4,y-5,8,10,timber);
      box(x-2,y-5,4,7,warm);
      box(x-6,y+3,12,3,relief);
      lights.push({x,y,r,a,color:'#d8a477',flicker:.009});
    }
    function jars(x:number,floor:number,w:number,h:number):void{
      for(let r=0;r<h;r++){
        const a=r<=2?3-r:r>h-4?r-h+4:0;
        box(x+a,floor-h+r,w-2*a,1,r%4===0?ink:clay);
        if(r>1&&r<h-2)box(x+a+2,floor-h+r,2,1,oak);
      }
      box(x+2,floor-h,w-4,2,relief);
    }

    // Upper hatch liner and anchored treads. The centre is reserved for the
    // actual opening so a preview never gets obscured by a painted plate.
    for(const x of [11.8,18.6])post(x*t,1.2*t,level,true);
    for(const row of r.catchTreads)for(const x of [r.mouth-1,r.mouth+5]){
      box(x*t-2,row*t+2,10,6,ink);
      box(x*t+1,row*t+2,7,2,oak);
      box(x*t+2,row*t+5,3,2,clay);
    }
    lantern(18.75*t,7.6*t,37,.16);

    // The small waiting alcoves use staggered, low lintels, rather than the
    // symmetrical public facade. A rough shelf is tied to the ground.
    for(const [l,r,y] of [[3,10,3.4],[22.5,32,3.15],[51,61,3.35],[64,70,4.2]] as const){
      blockCourses(l*t,r*t,y*t,level);
      for(const x of [l,r])post(x*t,y*t,level);
      box(l*t,y*t-2,(r-l)*t,4,ink);
      box(l*t+2,y*t-1,(r-l)*t-4,1,mud);
    }
    box(24*t,level-15,6*t,3,ink);
    box(24*t+2,level-15,6*t-4,1,oak);
    for(const x of [24.3,29.6])box(x*t,level-12,3,12,timber);
    jars(24.8*t,level-15,13,12);
    jars(26.55*t,level-15,17,14);
    jars(28.6*t,level-15,11,9);
    jars(53.6*t,level,14,16);
    jars(55.1*t,level,11,12);
    lantern(30.65*t,7.65*t,35,.13);

    // Actual blind inner face at the same world X as the public board above.
    // The simulator draws the slit, leaf and marks above this blind wall.
    blockCourses(35*t,49*t,3.2*t,level,true);
    box(38*t,4.15*t,8.35*t,level-4.15*t,ink);
    box(38.35*t,4.4*t,7.6*t,level-4.4*t,shale);
    for(const x of [37.4,47])post(x*t,3.5*t,level);
    box(36.25*t,3.25*t,12*t,5,ink);
    box(36.4*t,3.25*t,11.7*t,1,chalk);
    box(37.3*t,level-3,9.6*t,2,relief);

    // East bend echoes the survey shaft, but here the joints are cold stone
    // and no light or sigil marks the solid future Fault wall.
    blockCourses(62*t,66.65*t,11.4*t,elbow,true);
    blockCourses(78*t,87.4*t,12*t,elbow,true);
    for(const x of [66.5,78.35])post(x*t,9.4*t,elbow);
    for(const [start,end,row] of r.lowerTreads){
      const y=row*t+2,a=Math.min(start,66.4)*t,b=Math.max(end,78.1)*t;
      box(a,y,b-a+6,6,ink);
      box(a+1,y+1,b-a+4,2,shale);
      box(start*t+2,y+3,9,3,cold);
      box(end*t+5,y+3,7,3,cold);
    }
    lantern(69.2*t,17.9*t,36,.15);
    jars(81.5*t,elbow,20,17);
  };
}
