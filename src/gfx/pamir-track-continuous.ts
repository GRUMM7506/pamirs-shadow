import {line} from './bossfx';

export type TrackContinuousPhase='idle'|'armed'|'wall'|'swap'|'bounce'|'hook'|'flight'|'earned'|'miss';
const DARK='#303743', IRON='#45596b', ICE='#8dabbc', PALE='#d2e2e5',
  STEEL='#648397', HEMP='#b5a58e', RED='#a66a56', THREAD='#edc9a1';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Real, flush ice facet: the pale bevel is always visible. A
 * recessed fractured streak is evidence of a genuine rebound,
 * never a floating contact target, flashing light or arrow. */
export function trackContinuousFacetFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,phase:TrackContinuousPhase):void{
  if(![leftX,floorY,width].every(Number.isFinite)||width<16||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),u=Math.round((a+b)/2);
  ink(c,DARK,a,v,b-a,8);ink(c,STEEL,a+1,v+1,b-a-2,6);ink(c,ICE,a+2,v+1,b-a-4,4);ink(c,PALE,a+1,v,b-a-2,2);
  for(let x=a+4;x<b-4;x+=12){stroke(c,IRON,x,v+3,Math.min(x+5,b-2),v+6,2);stroke(c,PALE,x+1,v+2,Math.min(x+5,b-2),v+5);}
  if(['bounce','hook','earned'].includes(phase)){
    stroke(c,DARK,u-8,v+2,u-2,v+4,2);stroke(c,DARK,u-2,v+4,u+3,v+3,2);stroke(c,DARK,u+3,v+3,u+8,v+6,2);
    stroke(c,PALE,u-6,v+2,u-2,v+3);
  }
}
/** Actual local pennant cloth is raised on the existing grounded
 * flagstaff only after uninterrupted supported proof. The stitched
 * bent cord is a witness, not a HUD instruction or new anchor. */
export function trackContinuousFlagFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite)||!earned)return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-44;
  for(let j=0;j<22;j++){
    const end=x+28-Math.floor(j/3);
    ink(c,DARK,x+1,y+j,end-x);
    if(j>0&&j<21)ink(c,RED,x+2,y+j,end-x-2);
    if(j===2||j===18)ink(c,HEMP,x+2,y+j,end-x-2);
  }
  const pts=[[x+4,y+9],[x+8,y+5],[x+12,y+14],[x+15,y+10],[x+19,y+7],[x+22,y+10]] as const;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,DARK,a,b,u,w,3);
  }
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,THREAD,a,b,u,w);
  }
  ink(c,THREAD,x+1,y+1,3,3);ink(c,THREAD,x+1,y+19,3,3);
}
