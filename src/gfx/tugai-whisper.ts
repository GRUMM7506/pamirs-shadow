import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type WhisperPhase='idle'|'quiet'|'ready'|'far'|'dive'|'landed'|'earned';
const DARK='#35463e', WOOD='#6d6552', REED='#8a8b58', GOLD='#b7a77a',
  LEAF='#749660', BLUE='#487d9c', SKY='#85c0c8', DUSK='#415c73', THREAD='#d1caa3';
const unit=(v:number)=>Math.max(0,Math.min(1,v));
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** The local transverse reed has a true root at floor−40px pivot's
 * foot. Its supplied bend comes from the same local time/weather
 * witness if present, quiet progress reduces it; not a game timer
 * or colored marker, no particles or audio dependence. */
export function whisperStemFrame(c:C,cx:number,cy:number,phase:WhisperPhase,progress:number,bend?:number):void{
  if(![cx,cy,progress].every(Number.isFinite))return;
  c.save();
  const x=Math.round(cx),y=Math.round(cy),p=unit(progress);
  const calm=phase==='idle'?1:phase==='quiet'?1-.72*p:.28;
  const q=Number.isFinite(bend)?Math.max(-1,Math.min(1,bend!))*calm:(phase==='idle'?-1:phase==='quiet'?-1+p*2:1)*calm;
  const u=x+Math.round(q*25),v=y-12+Math.round(Math.abs(q)*5);
  // Lower reed anchored to actual root; the upper joint noticeably
  // rocks crosswise while neighboring stems remain quiet.
  stroke(c,DARK,x,y+40,x-2,y+23,3);stroke(c,REED,x,y+40,x-2,y+23);
  stroke(c,DARK,x-2,y+23,x,y,3);stroke(c,REED,x-2,y+23,x,y);
  stroke(c,DARK,x,y,u,v,3);stroke(c,LEAF,x,y,u,v);stroke(c,GOLD,x,y-1,u,v-1);
  stroke(c,LEAF,x-2,y+13,x-9,y+7,2);stroke(c,GOLD,x-2,y+12,x-8,y+7);
  // Irregular reed leaf, visibly transverse, not an arrow or ledge.
  const dir=q<0?-1:1;
  stroke(c,DARK,u-dir*4,v+2,u+dir*7,v-3,4);
  stroke(c,LEAF,u-dir*4,v+2,u+dir*7,v-3,2);
  stroke(c,GOLD,u-dir*3,v+1,u+dir*5,v-3);
  ink(c,'#675b45',u-2,v-5,5,5);ink(c,'#675b45',u-1,v-7,3,2);
  ink(c,GOLD,u-1,v-5,2,3);ink(c,REED,u,v,1,2);
  c.restore();
}
/** Few kingfisher feathers lying on the real root, subtle natural
 * blue against tan mud; no collectible glow, air bubble or guide
 * arrow. Tied vane progress only changes their tiny physical tilt. */
export function whisperFeatherFrame(c:C,cx:number,floorY:number,phase:WhisperPhase,progress:number):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),p=phase==='quiet'?unit(progress):0;
  for(const [dx,dy,d] of [[-10,6,1],[3,5,-1],[11,4,-1]] as const){
    const u=x+dx,y=v-dy-1,tip=u+d*7,end=y-5+Math.round(p*2);
    // Narrow quill plus individual asymmetric barbs, avoiding
    // arrow-like chevrons or a bright collectible silhouette.
    stroke(c,DARK,u,y,tip,end,3);stroke(c,BLUE,u,y,tip,end,2);
    for(let i=2;i<7;i++){
      const a=u+d*i,b=y-Math.round(i*(y-end)/7);
      ink(c,BLUE,a,b-2-(i%2),1,3);
      if(i%2===0)ink(c,SKY,a,b-2-(i%2),1,1);
    }
    stroke(c,DUSK,u,y,u-d*2,y+1);
  }
  c.restore();
}
/** Grounded woven observational shutter, not a traversable gate:
 * actual actor opening rotates this SAME reed panel onto its fixed
 * hinge. Before earned observation the view stays screened. */
export function whisperFenceFrame(c:C,cx:number,floorY:number,opened:boolean,progress:number):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),top=v-36;
  const p=opened?unit(progress):0,w=Math.round(43-34*p),left=x-22;
  for(const d of [-1,1]){
    ink(c,DARK,x+d*21-3,top-3,7,v-top+3);
    ink(c,WOOD,x+d*21-2,top-2,5,v-top);
    ink(c,GOLD,x+d*21-1,top,1,v-top-4);
    ink(c,DARK,x+d*21-5,v-4,11,4);ink(c,REED,x+d*21-4,v-3,9,2);
  }
  // Real hinged same woven panel narrows toward its left support;
  // no synthetic reward text or open-looking gap before actual proof.
  for(let i=0;i<w;i++){
    const a=left+i,y=top+4+((i*5)%3);
    ink(c,DARK,a,y,1,28);ink(c,i%5===0?WOOD:REED,a,y+2,1,24);
    for(const j of [7,15,23])ink(c,(i+j)%5===0?DARK:GOLD,a,y+j,1);
  }
  ink(c,DARK,left-2,top+8,5,5);ink(c,THREAD,left-1,top+9,3,3);
  ink(c,DARK,left-2,v-9,5,5);ink(c,THREAD,left-1,v-8,3,3);
  c.restore();
}
