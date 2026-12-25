import {line} from './bossfx';

export type CoinCagePhase='rest'|'rising'|'aligned'|'falling'|'docked';
const DARK='#392d31', WOOD='#6d4d40', COPPER='#a77b56', IRON='#555454', EDGE='#979083',
  PALE='#d6c4ac', BRASS='#b29969', THREAD='#c19b71';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Two actual measuring cups on their real grounded work
 * stations. The local measure leaves the actual pan after
 * the native action, not a checklist or success-colored icon. */
export function coinMeasureFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,index:0|1,checked:boolean):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-19;
  // Grounded shallow copper pan, physical two suspension ropes
  // from true wooden measure beam. Checked pan subtly rises.
  const panY=y-(checked?3:0);
  for(const d of [-1,1]){
    stroke(c,DARK,x+d*9,y-17,x+d*13,panY,3);stroke(c,THREAD,x+d*9,y-17,x+d*13,panY);
  }
  for(let j=0;j<7;j++){
    const w=13-Math.floor(j*1.25);ink(c,DARK,x-w,panY+j,2*w+1);
    if(j>0&&j<6)ink(c,COPPER,x-w+1,panY+j,2*w-1);
  }
  ink(c,DARK,x-14,panY-1,29,3);ink(c,BRASS,x-13,panY,27);ink(c,PALE,x-11,panY,23);
  // Unmeasured local standards rest on the actual pan.
  // A measured cup retains empty physical bowl, no fake item.
  if(!checked){
    const w=index===0?5:7;
    ink(c,DARK,x-w,panY-9,2*w+1,9);ink(c,IRON,x-w+1,panY-8,2*w-1,7);ink(c,COPPER,x-w+2,panY-8,2*w-3);
    for(let i=0;i<=index;i++)ink(c,PALE,x-2+i*3,panY-5,1,3);
  }
}
/** The unnumbered real weight: tapered old bronze block with
 * handle and wear, same object at rack, carrier and loaded
 * collider. No inventory badge or duplicate weight. */
export function coinWeightFrame(c:CanvasRenderingContext2D,cx:number,cy:number,pose:'rack'|'held'|'load',direction:1|-1=1):void{
  if(![cx,cy].every(Number.isFinite))return;
  const x=Math.round(cx),y=Math.round(cy),held=pose==='held';
  // Pinned carrying handle, distinct curved shape over the body.
  stroke(c,DARK,x-4,y-9,x-3,y-13,3);stroke(c,DARK,x-3,y-13,x+3,y-13,3);stroke(c,DARK,x+3,y-13,x+4,y-9,3);
  stroke(c,BRASS,x-3,y-9,x-2,y-12);stroke(c,BRASS,x-2,y-12,x+3,y-12);stroke(c,BRASS,x+3,y-12,x+3,y-9);
  for(let j=0;j<17;j++){
    const w=Math.min(9,6+Math.floor(j/4),16-j+5),u=x+(held?Math.round((j-8)*direction*.14):0),v=y-8+j;
    ink(c,DARK,u-w,v,2*w+1);
    if(j>0&&j<16){ink(c,IRON,u-w+1,v,2*w-1);ink(c,j%5===0?COPPER:'#82725e',u-w+2,v,2*w-3);}
    if(j===3||j===4)ink(c,BRASS,u-w+2,v,2*w-3);
  }
  ink(c,DARK,x-7,y+8,15,2);ink(c,COPPER,x-6,y+8,13,1);
}
/** Actual cage native contact, one open side and real slatted
 * uprights. The caller supplies the true collider x/y, width
 * and phase/progress; no independent travel animation or timer.
 * Optional physical rail Y is a real fixed roof anchor. */
export function coinCageFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,phase:CoinCagePhase,loaded:boolean,progress:number,railY?:number):void{
  if(![leftX,floorY,width,progress].every(Number.isFinite)||width<24||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),u=Math.round((a+b)/2),top=v-32;
  if(Number.isFinite(railY)&&railY!<top){
    const y=Math.round(railY!);stroke(c,DARK,u,y,u,top,4);stroke(c,IRON,u+1,y,u+1,top,2);
    for(let t=y+3;t<top-3;t+=6){ink(c,EDGE,u+1,t,1,3);ink(c,IRON,u-1,t,2,3);}
    ink(c,DARK,u-5,top-4,11,8);ink(c,COPPER,u-4,top-3,9,6);ink(c,EDGE,u-3,top-2,7);
  }
  // The cabin's rear supports come from the same actual deck;
  // no extra collision line above it. Thin front-free frame.
  for(const x of [a+4,b-5]){
    ink(c,DARK,x-3,top,7,v-top);ink(c,WOOD,x-2,top+1,5,v-top-1);ink(c,COPPER,x-1,top+2,1,v-top-3);
    for(let y=top+7;y<v-4;y+=8)ink(c,IRON,x-1,y,3,3);
    ink(c,DARK,x-4,v-5,9,7);ink(c,IRON,x-3,v-4,7,5);ink(c,EDGE,x-2,v-3,5);
  }
  ink(c,DARK,a+4,top,b-a-8,5);ink(c,WOOD,a+5,top+1,b-a-10,3);ink(c,COPPER,a+6,top+1,b-a-12);
  for(let x=a+12;x<b-10;x+=11){ink(c,IRON,x,top+5,2,18);ink(c,COPPER,x+1,top+6,1,16);}
  ink(c,DARK,a,v,b-a,7);ink(c,WOOD,a+1,v+1,b-a-2,5);ink(c,COPPER,a+2,v+1,b-a-4,2);
  for(let x=a+6;x<b-3;x+=12)ink(c,IRON,x,v+3,3,2);
  // Literal chalk stripe on actual left deck edge; it moves
  // with the collider and meets the fixed upper white pin.
  ink(c,PALE,a+1,v,7,2);ink(c,'#f0ddbd',a+2,v,5);
  // A physical loaded latch closes by actual supplied state;
  // small motion in its real face, not a phase-coded light.
  if(loaded){const q=Math.max(0,Math.min(1,progress)),shift=phase==='rising'?Math.round(q*3):3;ink(c,DARK,u-5,top+6,11,8);ink(c,IRON,u-4,top+7,9,6);ink(c,BRASS,u-3+shift,top+8,3,4);}
}
/** Real white chalk seam fixed to actual supported stop post.
 * The local latch witness appears only after genuine middle
 * stop proof, never an arrow or fake timing color. */
export function coinMarkerFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-18;
  ink(c,DARK,x-7,y-3,15,7);ink(c,IRON,x-6,y-2,13,5);ink(c,PALE,x-4,y-1,9,3);
  ink(c,'#f0ddbd',x-3,y-1,7,1);
  if(earned){ink(c,DARK,x-4,y+5,9,8);ink(c,BRASS,x-3,y+6,7,6);ink(c,EDGE,x-2,y+7,5,3);ink(c,DARK,x-1,y+8,3,1);}
}
