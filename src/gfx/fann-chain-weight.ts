import {line} from './bossfx';

export type ChainWeightPhase='idle'|'moving'|'returning'|'docked';
const DARK='#302838', FRAME='#51475b', EDGE='#988592', COPPER='#b88f6b',
  PALE='#e1c9aa', WET='#556d78', METAL='#796a7a', LIGHT='#9e9d9b';
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Small linked drive chain, terminating on the very same load that
 * the actor moves. The rail and winch bearings are actual static
 * architecture; this painter adds neither a floor nor a new input. */
function chain(c:CanvasRenderingContext2D,x:number,y:number,u:number,v:number):void{
  const dx=u-x,dy=v-y,length=Math.hypot(dx,dy);
  if(length<4)return;
  const ax=dx/length,ay=dy/length;
  stroke(c,DARK,x,y,u,v,3);
  for(let d=3;d<length-2;d+=6){
    const cx=x+ax*d,cy=y+ay*d;
    stroke(c,METAL,cx-ax*2-ay,cy-ay*2+ax,cx+ax*2-ay,cy+ay*2+ax,1);
    stroke(c,EDGE,cx-ax*2+ay,cy-ay*2-ax,cx+ax*2+ay,cy+ay*2-ax,1);
  }
}
/** Centers are true guide endpoints in camera pixels, progress is
 * the actor's real load position (0 wet, 1 dock), never elapsed art
 * time. No additive illumination, strobe, simulated motion or audio. */
export function chainWeightFrame(c:CanvasRenderingContext2D,wetX:number,wetY:number,dryX:number,dryY:number,
  progress:number,phase:ChainWeightPhase):void{
  if(![wetX,wetY,dryX,dryY,progress].every(Number.isFinite))return;
  const p=Math.max(0,Math.min(1,progress)),x=Math.round(wetX+(dryX-wetX)*p),y=Math.round(wetY+(dryY-wetY)*p);
  // The guide is above body height. The chain runs along the fixed
  // rail from the dry drive wheel, then down to the travelling cheek.
  chain(c,dryX,dryY-43,x,y-43);
  chain(c,x,y-43,x,y-9);
  ink(c,DARK,x-7,y-46,15,7);ink(c,FRAME,x-6,y-45,13,5);
  ink(c,EDGE,x-5,y-45,3,2);ink(c,EDGE,x+3,y-45,3,2);
  ink(c,COPPER,x-2,y-42,5,3);
  // Two steel cheeks clasp a weighted, bevelled ingot. An amber bolt
  // catches only at the real dock; water staining stays on its body.
  ink(c,DARK,x-13,y-5,27,11);ink(c,DARK,x-10,y-8,21,15);
  ink(c,FRAME,x-10,y-5,21,10);ink(c,METAL,x-7,y-7,15,2);
  ink(c,EDGE,x-10,y-4,2,8);ink(c,WET,x-7,y+3,15,2);
  ink(c,DARK,x-4,y-11,9,5);ink(c,EDGE,x-3,y-11,7,2);
  ink(c,DARK,x-4,y-9,9,3);ink(c,COPPER,x-3,y-8,7,2);
  for(const d of [-1,1]){
    ink(c,DARK,x+d*10-2,y-3,5,6);ink(c,METAL,x+d*10-1,y-2,3,4);
    ink(c,LIGHT,x+d*10,y-2,1,1);
  }
  // Silhouette alone distinguishes a caught load from a load moving
  // or returning. A named plate must not appear before this lock.
  if(phase==='docked'&&p===1){
    ink(c,DARK,x-5,y-6,11,11);ink(c,COPPER,x-4,y-5,9,9);
    ink(c,PALE,x-3,y-4,7,1);ink(c,DARK,x-3,y-1,7,1);
    ink(c,DARK,x-3,y+1,5,1);ink(c,PALE,x-2,y+3,5,1);
  }else{
    ink(c,DARK,x-3,y-5,7,9);ink(c,WET,x-2,y-4,5,7);
    ink(c,LIGHT,x-1,y-3,3,1);
  }
}

/** Local mechanical witness: attached grip turns on the actual winch
 * drum, and an enclosed needle advances as far as the real load.
 * Stable when muted or when the guided object is outside the camera. */
export function chainWinchFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,progress:number,phase:ChainWeightPhase):void{
  if(![cx,floorY,progress].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY),p=Math.max(0,Math.min(1,progress));
  const angle=-Math.PI/4+p*2*Math.PI,y=v-22,x2=Math.round(u+Math.cos(angle)*20),y2=Math.round(y+Math.sin(angle)*20);
  stroke(c,DARK,u,y,x2,y2,4);stroke(c,COPPER,u,y,x2,y2,2);
  ink(c,DARK,x2-3,y2-3,7,7);ink(c,METAL,x2-2,y2-2,5,5);ink(c,EDGE,x2-1,y2-2,3,1);
  // A sliding bright collar inside the fixed pressure column; the
  // terminal state gains a physical bolt, not an extra collectible.
  const n=v-12-Math.round(18*p);
  ink(c,DARK,u+23,n-1,7,3);ink(c,p===1&&phase==='docked'?PALE:COPPER,u+24,n,5,2);
  if(p===1&&phase==='docked'){
    ink(c,DARK,u+22,v-35,9,5);ink(c,EDGE,u+23,v-34,7,3);ink(c,PALE,u+25,v-33,3,1);
  }
}
