import {hash2} from '../engine/rng';
import {line} from './bossfx';

// Warm silt, never the bright green of the neighboring reeds or a gold reward glow.
export const POPLAR_MUD_COLOR='#826f54';
const BARK='#453b32';
const CAMBIUM='#918167';
const canopy=['#303f35','#495b46','#607357','#788565'] as const;

type Ink=(color:string,x:number,y:number,w:number,h:number)=>void;

/** Separate crooked branches and silvery bark, rather than a generic reed silhouette. */
export function drawTuranga(ctx:CanvasRenderingContext2D,x:number,floor:number,seed:number,size=1):void{
  const rx=(n:number)=>Math.round(x+n*size),ry=(n:number)=>Math.round(floor+n*size);
  const box:Ink=(c,dx,dy,w,h)=>{
    ctx.fillStyle=c;ctx.fillRect(rx(dx),ry(dy),Math.max(1,Math.round(w*size)),Math.max(1,Math.round(h*size)));
  };
  const branch=(c:string,dx:number,dy:number,ax:number,ay:number,w=1)=>{
    ctx.fillStyle=c;line(ctx,rx(dx),ry(dy),rx(ax),ry(ay),Math.max(1,Math.round(w*size)));
  };
  const flip=seed%2===0?-1:1;
  const bend=6*flip;
  branch('#353832',-2,0,bend,-40,9);
  branch(BARK,0,0,bend,-39,6);
  branch(CAMBIUM,1,-4,bend+1,-36,2);
  for(const [dx,dy,w] of [[-13,-1,13],[1,-2,17],[-10,-4,9]] as const)box(BARK,dx,dy,w,2);
  const limbs=[[bend,-40,-27,-63,16],[bend,-47,-4,-82,19],
    [bend,-43,22,-70,17],[bend,-39,30,-48,13]] as const;
  for(const [i,[sx,sy,ex,ey,width]] of limbs.entries()){
    branch(BARK,sx,sy,ex,ey,5);
    branch('#766951',sx,sy-2,ex,ey-1,1);
    for(let yd=-11;yd<=9;yd+=2)for(let xd=-width;xd<=width;xd+=3){
      const f=hash2(i*43+xd,yd,seed),shape=(xd/width)**2+(yd/12)**2;
      if(shape>0.55+f*.63)continue;
      box(canopy[(Math.floor(f*7)+Math.floor((11-yd)*.12))%canopy.length]!,ex+xd,ey+yd,3+Math.floor(f*5),2);
    }
  }
  // Pale scars and gnarled root lines remain visible beneath the canopy.
  for(let k=0;k<5;k++){
    const dy=-7-k*6;
    box(k%2===0?'#4d4538':CAMBIUM,(Math.abs(dy)/40)*bend-1,dy,4-k%3,1);
  }
}

export function drawBankReeds(ctx:CanvasRenderingContext2D,ink:Ink,x:number,floor:number,seed:number):void{
  for(let i=-13;i<=13;i+=4){
    const h=7+Math.round(hash2(i,1,seed)*17),lean=Math.round(8*hash2(i,2,seed))-2;
    ctx.fillStyle=hash2(i,3,seed)>.55?'#85834f':'#616b49';
    line(ctx,x+i,floor,x+i+lean,floor-h);
    if(h>17)ink('#8c7350',x+i+lean-1,floor-h-2,3,4);
  }
}
