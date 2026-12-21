import { TILE } from '../config';
import { MEASURE_PIVOT_PIN, MEASURE_PIVOT_STAIRS } from '../world/expedition-measure-pivot';
import { MEASURE_PIVOT } from '../world/market-measure';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function measurePivotArchitecture(room:RoomDef) {
  if(room.id!==MEASURE_PIVOT||room.x!==-32||room.y!==0||room.footprint?.join('/')!=='10/11/10')return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE;
    const px=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<1||h<1)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    // Clay-lined bearing well. The weight hangs on its own iron guides,
    // while all the bright stone treads actually run down to foundations.
    const axle=(MEASURE_PIVOT_PIN.x+.75)*t, base=(MEASURE_PIVOT_PIN.y+1)*t;
    const stone='#5c4546', copper='#a97b54', iron='#392d38', mortar='#4c393e';
    for(let row=0;row<14;row++){
      const y=23*t+row*21,l=11*t+(row%3)*2,r=19*t+Math.floor(row/3)*3;
      px(l,y,r-l,20,row%2?'#533e40':'#564243');
      for(let x=l+17+row%2*8;x<r-8;x+=23)px(x,y+2,1,17,mortar);
    }
    for(const x of [axle-31,axle+36]){
      px(x,22*t,7,base-22*t,iron);
      px(x+1,22*t+2,2,base-22*t-2,'#75554a');
      for(let y=22*t+10;y<base;y+=28){
        px(x-3,y,12,5,stone);
        px(x-2,y+1,2,2,copper);
      }
    }
    const wheelY=28*t;
    for(let i=0;i<32;i++){
      const a=i/32*Math.PI*2;
      px(axle+27*Math.cos(a)-3,wheelY+27*Math.sin(a)-3,7,7,'#826158');
      if(i%2===0)px(axle+27*Math.cos(a)-2,wheelY+27*Math.sin(a)-2,4,3,copper);
    }
    for(const dy of [-12,9]){
      px(axle-18,wheelY+dy,37,4,iron);px(axle-17,wheelY+dy,34,1,stone);
    }
    px(axle-5,wheelY-16,11,34,iron);
    px(axle-2,wheelY-13,4,28,'#8a634e');
    for(let y=wheelY+28;y<base-73;y+=7){
      px(axle-3,y,6,4,iron);px(axle-1,y,2,4,'#9c775c');
    }
    px(axle-15,base-132,31,40,'#654d43');
    px(axle-15,base-132,31,3,copper);
    px(axle-13,base-127,3,30,'#8e6750');
    px(axle+13,base-127,3,31,iron);
    for(let k=-2;k<=2;k++)px(axle+k*4,base-120+Math.abs(k)*4,4,3,'#9d7b5b');
    // Mechanical habitat, not a lever puzzle painted into the background.
    for(const [l,r,y] of [...MEASURE_PIVOT_STAIRS,[9,15,44]] as const){
      const a=l*t,b=y*t,w=(r-l+1)*t;
      px(a+1,b-1,w-2,2,'#9b765c');
      px(a+3,b+2,w-6,3,'#6e5249');
    }
    const seam=59*t;
    px(seam-7,23*t-3,23,4,copper);
    px(seam-7,23*t+1,5,5*t-3,'#80594a');
    px(seam-7,28*t-3,23,3,'#9b765c');
    for(const [x,y,r] of [[54,25,49],[38,28,58],[23,34,47],[13,39,78]] as const){
      const a=x*t,b=y*t;
      px(a-4,b-7,8,10,iron);
      px(a-3,b-6,6,4,'#d6aa73');
      px(a-1,b-5,2,3,'#f3ce8a');
      lights.push({x:a,y:b-4,r,a:r===78?.49:.28,color:'#f2b879',flicker:.012});
    }
  };
}
