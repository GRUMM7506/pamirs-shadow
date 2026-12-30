import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type PaperPhase='idle'|'aligned'|'carrying'|'earned';
const DARK='#38313e', WOOD='#70584d', BRASS='#b58c67', GOLD='#dcc294', IRON='#746570', PALE='#dfd1af', PARCH='#c1a98a', RUST='#8b675d';
const unit=(v:number)=>Math.max(0,Math.min(1,v));
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function peg(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,BRASS,x-1,y-1,3,3);ink(c,GOLD,x,y-1,1);
}
/** The genuine local lamp pivot and exact actor-provided target.
 * Only a clear tested ray receives the small visible warm center
 * line. No spreading beam outside native LOS, no global light,
 * ability charge, sound or separate timing. */
export function paperLampFrame(c:C,cx:number,cy:number,beamEndX:number,beamEndY:number,_phase:PaperPhase,_progress:number,visible:boolean):void{
  if(![cx,cy,beamEndX,beamEndY].every(Number.isFinite))return;
  c.save();
  const x=Math.round(cx),y=Math.round(cy),a=Math.round(beamEndX),b=Math.round(beamEndY);
  const hyp=Math.hypot(a-x,b-y)||1,dx=(a-x)/hyp,dy=(b-y)/hyp,headX=x+Math.round(dx*7),headY=y+Math.round(dy*7);
  if(visible){
    // Draw at most the real central ray, then conceal it under
    // physical lamp housing. Endpoint exactly matches actor target.
    stroke(c,'#a88c70',x,y,a,b,1);
    ink(c,GOLD,a,b,1);
  }
  ink(c,DARK,x-7,y-7,15,15);ink(c,IRON,x-6,y-6,13,13);ink(c,BRASS,x-5,y-5,11,3);
  peg(c,x,y);
  stroke(c,DARK,x,y,headX,headY,7);stroke(c,BRASS,x,y,headX,headY,4);
  ink(c,DARK,headX-3,headY-3,7,7);
  ink(c,BRASS,headX-2,headY-2,5,5);
  ink(c,visible?GOLD:'#8e7868',headX-1,headY-1,3,3);
  c.restore();
}
/** Small handwritten correction made by two actual archival hands:
 * broad block-like charcoal strokes and a separately slanted rust
 * annotation. Not a reproduced letter, numbered fresco or microtext
 * puzzle; the readable clean tab and contrasting seam are physical. */
function sheet(c:C,x:number,y:number,carry:boolean):void{
  const w=carry?15:37,h=carry?11:21,a=x-Math.floor(w/2);
  for(let j=0;j<h;j++){
    const inset=j===0||j===h-1?1:j>h-4?j%2:0;
    ink(c,DARK,a+inset,y+j,w-2*inset);
    ink(c,j>h-4?PARCH:PALE,a+inset+1,y+j,w-2*inset-2);
  }
  if(carry){
    ink(c,RUST,a+4,y+4,7,1);ink(c,DARK,a+3,y+6,8,1);
    ink(c,GOLD,a+w-3,y+1,2,8);
  }else{
    for(const [j,n] of [[5,22],[8,20],[11,23],[14,14]] as const)ink(c,'#6a5557',a+4,y+j,n);
    for(const [dx,dy] of [[3,0],[7,1],[10,0],[14,1]] as const)
      stroke(c,RUST,a+dx+7,y+13+dy,a+dx+10,y+16+dy);
    // Wide seam and clean right edge: physically obvious without
    // reading text or relying on hue. Dark stitching on left, pale tab right.
    ink(c,'#78626a',a+25,y+2,2,h-4);
    for(let j=3;j<h-3;j+=4)ink(c,DARK,a+24,y+j,4,1);
    ink(c,GOLD,a+w-6,y+2,5,h-4);ink(c,'#ece1c4',a+w-3,y+2,2,h-4);
  }
}
/** Literal seam plate on the exposed right rock face. The middle
 * physical notch lies exactly on the actual tested ray endpoint;
 * the top and bottom detents illuminate different positions.
 * Shape—not color alone—distinguishes the central sewn seam. */
export function paperSeamFrame(c:C,cx:number,cy:number,phase:PaperPhase,_progress:number):void{
  c.save();
  const x=Math.round(cx),y=Math.round(cy);
  ink(c,DARK,x-12,y-11,20,20);ink(c,WOOD,x-11,y-10,18,18);
  ink(c,PARCH,x-9,y-8,16,15);
  ink(c,PALE,x-8,y-7,14,2);
  // Actual paper seam notch at the receiver point. Both halves
  // have visibly different grain and stitched crossing marks.
  ink(c,DARK,x-2,y-7,4,13);
  for(const j of [-6,-2,2,5])ink(c,RUST,x-4,y+j,8,1);
  ink(c,phase==='idle'?BRASS:GOLD,x-1,y-1,3,3);
  peg(c,x+5,y-8);peg(c,x+5,y+6);
  c.restore();
}
/** Physical table leaf. Lifted page departs actual desk while
 * carried, after alignment lamplight reveals separate hands. */
export function paperPageFrame(c:C,cx:number,floorY:number,phase:PaperPhase,progress:number):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),y=v-43,p=unit(progress);
  ink(c,DARK,x-24,y,49,32);ink(c,WOOD,x-22,y+2,45,28);
  ink(c,BRASS,x-21,y+2,43,1);
  ink(c,DARK,x-20,y+5,41,22);ink(c,IRON,x-19,y+6,39,20);
  if(phase==='idle'){
    ink(c,PARCH,x-18,y+7,36,19);
    ink(c,'#968775',x-17,y+8,34,1);
    ink(c,'#78626a',x+7,y+10,2,15);
    for(let j=10;j<25;j+=4)ink(c,DARK,x+6,y+j,4,1);
    ink(c,PALE,x+14,y+9,3,15);
  }else if(phase==='aligned'){
    sheet(c,x,y+6-Math.round(p*3),false);
  }else{
    // A genuine departed sheet leaves the worn empty receiving plate.
    ink(c,'#655965',x-17,y+8,35,16);
    for(const z of [-12,11]){ink(c,BRASS,x+z,y+9,3,2);ink(c,DARK,x+z,y+11,3,1);}
  }
  for(const d of [-1,1])peg(c,x+d*21,y+7);
  ink(c,DARK,x-24,y+28,49,3);
  c.restore();
}
/** The exact carried/received paper remains recognizable at
 * native player scale. No separate inventory or collectible. */
export function paperSheetFrame(c:C,cx:number,cy:number,pose:'held'|'latch',direction:1|-1=1):void{
  c.save();
  const x=Math.round(cx),y=Math.round(cy)-5;
  if(pose==='held'){sheet(c,x,y,true);ink(c,DARK,x+direction*5-1,y+7,3,3);}
  else{
    // Received page is fixed above the actual lower plate, not a
    // second article at the upper desk. Its lower edge meets the
    // plate at f−28; physical clip holds both visible hands.
    sheet(c,x,Math.round(cy)-29,false);
    ink(c,DARK,x-5,Math.round(cy)-12,11,5);ink(c,BRASS,x-4,Math.round(cy)-11,9,3);
    ink(c,GOLD,x-3,Math.round(cy)-11,7,1);
  }
  c.restore();
}
/** Real rooted lower bolt on a small plate, physically retracts
 * as actual local latch animation progresses; no old gate duplicate. */
export function paperLatchFrame(c:C,cx:number,floorY:number,opened:boolean,progress:number):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),y=v-31;
  const shift=Math.round(13*(opened?unit(progress):0));
  ink(c,DARK,x-23,y,47,23);ink(c,WOOD,x-21,y+2,43,19);
  ink(c,BRASS,x-20,y+2,41,1);
  ink(c,DARK,x-16,y+6,33,11);ink(c,IRON,x-15,y+7,31,9);
  const u=x-12+shift;
  ink(c,DARK,u,y+5,20,13);ink(c,BRASS,u+1,y+6,18,11);
  ink(c,GOLD,u+2,y+6,16,1);peg(c,u+15,y+10);
  for(const d of [-1,1])peg(c,x+d*19,y+5);
  c.restore();
}
