import {line} from './bossfx';

export type PipeTrialPhase='idle'|'armed'|'landed'|'miss';
const DARK='#312735', METAL='#746277', DULL='#8e7883', AMBER='#d4a173',
  PALE='#ecd0a6', RUST='#b37875', SPENT='#98686d';
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}
function contact(c:CanvasRenderingContext2D,u:number,v:number,color:string,half=9):void{
  // Two small side contacts attached to the existing low striker.
  // They never extend over a gap or announce a hit that did not occur.
  for(const d of [-1,1]){
    ink(c,DARK,u+d*half-2,v-5,5,4);
    ink(c,color,u+d*half-1,v-4,3,2);
  }
}
function chevron(c:CanvasRenderingContext2D,u:number,v:number,color:string):void{
  stroke(c,DARK,u-6,v-24,u,v-31,3);stroke(c,DARK,u+6,v-24,u,v-31,3);
  stroke(c,color,u-6,v-24,u,v-31,1);stroke(c,color,u+6,v-24,u,v-31,1);
}
function cross(c:CanvasRenderingContext2D,u:number,v:number,color:string):void{
  stroke(c,DARK,u-5,v-12,u+5,v-4,3);stroke(c,DARK,u+5,v-12,u-5,v-4,3);
  stroke(c,color,u-5,v-12,u+5,v-4,1);stroke(c,color,u+5,v-12,u-5,v-4,1);
}
function matched(c:CanvasRenderingContext2D,u:number,v:number,color:string):void{
  stroke(c,DARK,u-6,v-7,u-2,v-3,3);stroke(c,DARK,u-2,v-3,u+6,v-12,3);
  stroke(c,color,u-6,v-7,u-2,v-3,1);stroke(c,color,u-2,v-3,u+6,v-12,1);
}
/** Muted, local mechanical feedback. Coordinates are the two genuine
 * contact supports in camera space; the actor alone supplies phase
 * and elapsed progress from real Pogo and actual landing. Idle is two
 * dim contacts, armed raises the high bracket (shape and a remaining
 * meter), missed closes to a cross, landed keeps a small matched mark.
 * No full-screen brightness, flicker, particles, aura or sound. */
export function pipeTrialFrame(c:CanvasRenderingContext2D,lowX:number,lowY:number,highX:number,highY:number,
  phase:PipeTrialPhase,progress:number):void{
  if(![lowX,lowY,highX,highY,progress].every(Number.isFinite)||highY>=lowY)return;
  const l=Math.round(lowX),lv=Math.round(lowY),h=Math.round(highX),hv=Math.round(highY);
  if(phase==='idle'){
    contact(c,l,lv+7,DULL);contact(c,h,hv,METAL,5);return;
  }
  if(phase==='armed'){
    contact(c,l,lv+7,AMBER);contact(c,h,hv,PALE,5);
    // A single steady point and chevron indicate the actual upper
    // target, not a new platform. Timing is the native state's
    // remaining pressure, not a simulated exercise in the art layer.
    chevron(c,h,hv,AMBER);
    const travel=Math.max(0,Math.min(1,progress)),height=18,left=Math.round(height*(1-travel));
    const x=h+12,y=hv-29;
    ink(c,DARK,x-1,y-1,5,height+2);ink(c,METAL,x,y,3,height);
    if(left>0)ink(c,PALE,x,y+height-left,3,left);
    return;
  }
  if(phase==='miss'){
    contact(c,l,lv+7,SPENT);contact(c,h,hv,METAL,5);
    cross(c,l,lv,RUST);cross(c,h,hv,SPENT);
    return;
  }
  if(phase==='landed'){
    contact(c,l,lv+7,PALE);contact(c,h,hv,PALE,5);
    matched(c,h,hv,PALE);matched(c,l,lv,AMBER);
  }
}
