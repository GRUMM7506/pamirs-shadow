import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { ASH_GATE,ASH_LAYOUT as A,isAuthoredAsh } from '../world/ash-route';
import { CLAY_LAYOUT, isAuthoredClay } from '../world/clay-route';
import type { RoomDef } from '../world/room';
import { line } from './bossfx';
import type { SceneGlow } from './scenery';

type Painter=(ctx:CanvasRenderingContext2D,glows:SceneGlow[])=>void;
type Face=readonly [number,number,number];
type Span=readonly [number,number,number];
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
const p=(x:number)=>Math.round(x*TILE);
const CHALK='#999188', BLACK='#423b37', ASH='#746b62';
const SOOT='#433c3a', CINDER='#5d5148';
const ground=(r:RoomDef,x:number,f:number)=>tile(r,x,f)==='#'&&tile(r,x,f-1)==='.';
function px(c:CanvasRenderingContext2D,col:string,x:number,y:number,w=1,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,s:number,t:number,w=1):void{
  c.fillStyle=col;line(c,x,y,s,t,w);
}

function ashLip(c:CanvasRenderingContext2D,r:RoomDef,[l,right,f]:Span):void{
  for(let x=l;x<=right;x++){
    if(!ground(r,x,f))continue;
    const left=p(x),y=p(f),s=hash2(x,f,160);
    px(c,'#53483f',left+1,y-2,14,2);
    px(c,ASH,left+2+Math.floor(s*6),y-2,6,1);
    for(let j=0;j<3;j++){
      const k=hash2(x,j,44), off=2+Math.floor(k*11);
      px(c,j===0?CHALK:CINDER,left+off,y-4+Math.floor(hash2(x,j,47)*3),1+(j%2));
    }
  }
}

function coldHearth(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(![tx-1,tx,tx+1].every(x=>ground(r,x,f)))return;
  const x=p(tx+.5),y=p(f);
  // Broken kiln skirt (low, horizontally filled), with old soot feathering up the solid rear wall.
  // This is not a black doorway and has no active fire, emissive edge or light.
  for(let scan=0;scan<29;scan++){
    const width=25-Math.floor(scan*.57),w=width+Math.floor(hash2(tx,scan,160)*7);
    const left=x-Math.floor(w*.51)+Math.floor(scan*.15);
    const sy=y-7-scan;
    px(c,scan%5===0?'#55483f':SOOT,left,sy,w,1);
    if(scan%3===0)px(c,'#51453f',left+w,sy,4,1);
  }
  for(let row=0;row<10;row++){
    const left=Math.abs(4-row),w=37-left*2;
    px(c,row%3===0?'#827062':'#65564a',x-18+left,y-10+row,w,1);
    for(let j=4;j<w-1;j+=8)px(c,'#55483f',x-18+left+j,y-10+row,1,1);
  }
  px(c,BLACK,x-13,y-12,27,4);
  for(let j=0;j<15;j++){
    const off=(j*17)%26-13,k=j%4;
    px(c,j%5===0?CHALK:CINDER,x+off,y-11-k,1+j%3,1+j%2);
  }
  // One collapsed kiln slat and dark uneven coals; merely local background debris.
  stroke(c,'#4b4037',x-21,y-3,x-13,y-7,2);
  stroke(c,'#6c5b4c',x-25,y-2,x-17,y-5);
}

function ashTrough(c:CanvasRenderingContext2D,r:RoomDef,tx:number,f:number):void{
  if(!ground(r,tx,f))return;
  const x=p(tx+.5),y=p(f);
  px(c,BLACK,x-10,y-2,20,2);
  for(let k=0;k<5;k++)px(c,k%2?'#786557':'#625145',x-11+k,y-7+k,22-k*2,1);
  px(c,'#9b8a75',x-10,y-8,20,1);
  for(let i=0;i<7;i++)px(c,i%2===0?CHALK:ASH,x-7+i*2,y-7+(i%3),1,1);
  stroke(c,'#5b4c41',x-13,y-3,x-17,y-1,2);
}

function seat(c:CanvasRenderingContext2D,r:RoomDef,x:number,f:number,stone:number,y:number):void{
  if(tile(r,x,f)!=='='||tile(r,stone,y)!=='#')return;
  const u=p(x+.5),v=p(f)+4,a=p(stone+(stone<x?.98:.02)),b=p(y)+5;
  stroke(c,'#4b4139',u,v,a,b,5);
  stroke(c,'#8a725c',u,v-1,a,b-1,2);
  px(c,'#ab967e',u-3,v-2,6,3);
  px(c,'#c5ad8b',u-1,v-1,2,1);
}

function shelfShaft(c:CanvasRenderingContext2D,r:RoomDef,l:number,right:number,treads:readonly number[]):void{
  for(const f of treads)for(const [x,d] of [[l,-1],[right,1]] as const){
    // Keep the rear knee short and visibly on the actual masonry shoulder.
    for(let j=0;j<=2;j++)if(tile(r,x+d,f+j)==='#'){
      seat(c,r,x,f,x+d,f+j);
      break;
    }
  }
}

function footing(c:CanvasRenderingContext2D,r:RoomDef,x:number,top:number,floor:number,treads:readonly number[]):void{
  if(tile(r,x,top)!=='='||tile(r,x,floor)!=='#')return;
  const u=p(x+.5),y=p(top)+4,bottom=p(floor)+2;
  px(c,'#55463d',u-2,y,5,bottom-y);
  px(c,'#8d7661',u+1,y,1,bottom-y);
  for(const f of treads)if(f>=top&&tile(r,x,f)==='='){
    px(c,'#9c8671',u-4,p(f)+1,8,4);
    px(c,'#c0aa8d',u-2,p(f)+2,2,1);
  }
}

function lipOpen(r:RoomDef,[l,rr,y]:Face):boolean{
  return Array.from({length:rr-l+1},(_,i)=>tile(r,l+i,y)).every(v=>v==='.')&&
    !!r.ents?.some(e=>e.type==='gate'&&e.flag===ASH_GATE&&e.x===l&&e.y===y&&e.w===rr-l+1&&e.h===1);
}

export function ashArchitecture(room:RoomDef,ashRoom?:RoomDef,clayRoom?:RoomDef,base?:Painter):Painter|undefined{
  const native=isAuthoredAsh(room);
  const ash=native?room:ashRoom,clay=isAuthoredClay(room)?room:clayRoom;
  if(!ash||!isAuthoredAsh(ash))return base;
  const linked=!!clay&&isAuthoredClay(clay)&&lipOpen(clay,A.clay.clay)&&lipOpen(ash,A.clay.ash);
  const apron=linked&&room===clay;
  if(!native&&!apron)return base;
  return(c,glows)=>{
    if(!native)base?.(c,glows);
    c.save();
    if(native){
      ashLip(c,room,A.upper.work);
      ashTrough(c,room,35,A.upper.work[2]);
      coldHearth(c,room,48,A.upper.work[2]);
      ashTrough(c,room,22,A.shaft.landing[2]);
      ashLip(c,room,A.shaft.landing);
      if(linked){
        const {span:[l,right],treads}=A.shaft;
        shelfShaft(c,room,l,right,treads);
      }
      // No model of either specimen or copied sign: the local actor renders authenticated state.
    }
    if(apron){
      const [l,right]=A.clay.clay;
      const [first,lower]=A.clayTreads;
      // The roof's first hanging tread bolts up into actual clay cheeks; the lower
      // pair stands on a rear wooden leg bedded into the current workshop floor.
      seat(c,room,l,first,l-1,first-1);
      seat(c,room,right,first,right+1,first-1);
      footing(c,room,right,lower,CLAY_LAYOUT.matrix[1]+1,A.clayTreads);
    }
    c.restore();
  };
}
