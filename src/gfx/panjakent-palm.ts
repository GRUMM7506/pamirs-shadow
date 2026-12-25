import {line} from './bossfx';

export type PalmProjectionPhase='idle'|'beam'|'shadow'|'aligned'|'earned';
const DARK='#382c2d', SHADOW='#493736', EDGE='#6d5446', OCHRE='#ad825d', PALE='#d3b184', CLAY='#9e654d';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** True horizontal projection onto the actual grounded ochre
 * receiving panel. The supplied `projectX` is the actual
 * projected index fingertip, never a second scripted timer.
 * The fixed bowl edge notch exists independently of phase;
 * a physical spatial coincidence, not a success color. */
export function palmProjectionFrame(c:CanvasRenderingContext2D,lampX:number,lampY:number,screenY:number,projectX:number|null,notchX:number,
  _phase:PalmProjectionPhase,screenLeft=lampX-16.5*16,screenRight=lampX-11.5*16):void{
  if(![lampX,lampY,screenY,notchX,screenLeft,screenRight].every(Number.isFinite)||screenRight<=screenLeft)return;
  const a=Math.round(screenLeft),b=Math.round(screenRight),v=Math.round(screenY),n=Math.round(notchX);
  // A small literal missing chip on the true ochre bowl edge.
  // Its dark U-cut is identical before and after alignment.
  if(n>=a+2&&n<b-2){
    ink(c,DARK,n-2,v-4,5,4);ink(c,EDGE,n-1,v-3,3,2);ink(c,PALE,n-2,v-5,1,3);ink(c,PALE,n+2,v-5,1,3);
  }
  if(projectX===null||!Number.isFinite(projectX))return;
  const x=Math.round(projectX);
  // Five distinct flattened fingers (index, middle, ring,
  // little, thumb). The index's leftmost physical edge is
  // exactly the ray solution x, not an appended arrow.
  const rows=[
    [-11,8,16],[-10,8,17],[-9,12,18],
    [-8,5,18],[-7,5,19],[-6,11,20],
    [-5,2,20],[-4,0,22],[-3,0,22],
    [-2,11,23],[-1,11,23],[0,11,23],
    [1,6,17],[2,6,16],[3,8,15],
  ] as const;
  for(const [dy,l,r] of rows){
    const lo=Math.max(a,x+l),hi=Math.min(b-1,x+r);if(lo>hi)continue;
    ink(c,dy===-10||dy===3?EDGE:DARK,lo,v+dy,hi-lo+1);
    if(hi-lo>2&&dy!==-10&&dy!==3)ink(c,SHADOW,lo+1,v+dy,hi-lo-1);
  }
}
/** Deliberate human restoration sketch. Six distinct fingers
 * (five upright digits and thumb) on a small real paper sheet,
 * not a new numbered fresco or map icon. Drawn only after the
 * genuine local palm proof, and no external collectible. */
export function palmSketchFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite)||!earned)return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-43;
  for(let j=0;j<35;j++){
    const w=17-(j===0||j===34?2:j%17===0?1:0);
    ink(c,DARK,x-w,y+j,2*w+1);ink(c,'#c0a082',x-w+1,y+j,2*w-1);
    if(j<=2)ink(c,PALE,x-w+2,y+j,2*w-3);
    if(j>30)ink(c,OCHRE,x-w+2,y+j,2*w-3);
  }
  // Five upright digits separated by actual paper gaps, plus
  // the sixth thumb to the left. Deliberately noncanonical,
  // penciled ochre strokes rather than a living creature.
  const digits=[[-8,10],[-4,6],[0,4],[4,7],[8,11]] as const;
  for(const [dx,t] of digits){
    stroke(c,'#725445',x+dx,y+t,x+dx,y+21,2);
    ink(c,CLAY,x+dx+1,y+t+2,1,Math.max(1,19-t));
  }
  for(let j=19;j<28;j++){
    const w=j<23?9:8-Math.floor((j-23)/2);ink(c,'#725445',x-w,y+j,2*w+1);ink(c,CLAY,x-w+1,y+j,2*w-1);
  }
  stroke(c,'#725445',x-9,y+21,x-14,y+16,3);stroke(c,CLAY,x-9,y+21,x-13,y+16);
  stroke(c,'#725445',x-13,y+18,x-10,y+24,2);
  ink(c,'#725445',x-4,y+27,9,5);ink(c,CLAY,x-3,y+27,7,5);
  // Small restoration hatching and real cloth pins only.
  for(const u of [x-11,x+11]){ink(c,DARK,u-2,y-2,5,5);ink(c,OCHRE,u-1,y-1,3,3);ink(c,PALE,u,y-1,1,2);}
}
