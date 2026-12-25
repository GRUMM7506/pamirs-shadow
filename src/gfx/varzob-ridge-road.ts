import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#34383a',ROCK='#65736c',PALE='#b0b6a5',WOOD='#927b64',CORD='#b6a88c',DUST='#8f8c78';
const unit=(v:number)=>Math.max(0,Math.min(1,v));
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** Local chips are only real contact/collapse feedback, not a false weak wall. */
export function ridgeWallChipFrame(c:C,wallX:number,cy:number,side:1|-1,progress:number,active:boolean):void{
 if(!active||![wallX,cy,progress].every(Number.isFinite))return;
 const d=side===-1?-1:1,x=Math.round(wallX),y=Math.round(cy),q=unit(progress);
 for(let i=0;i<3;i++){
  const u=x+d*(3+Math.round(q*(4+i*2))),v=y-5+i*5+Math.round(q*3);
  ink(c,DARK,u,v,3,3);ink(c,DUST,u,v,2);
 }
}
/** Short etched grip witness following actual consecutive contact. */
export function ridgeGripFrame(c:C,wallX:number,cy:number,side:1|-1,progress:number,complete:boolean):void{
 if(![wallX,cy,progress].every(Number.isFinite))return;
 const d=side===-1?-1:1,x=Math.round(wallX),y=Math.round(cy),n=complete?4:Math.floor(unit(progress)*4);
 for(let i=0;i<n;i++){
  const u=x+d*(2+i%2),v=y-7+i*4;
  ink(c,DARK,u-(d<0?5:0),v,5,2);ink(c,PALE,u-(d<0?4:0),v,4);
 }
}
/** Actual dynamic one-way crumbling slat. Frayed ties terminate
 * at the authored wall-end mounts; after collapse only torn ends
 * remain, never a ghost usable floor. */
export function ridgeCrumbFrame(c:C,leftX:number,floorY:number,width:number,progress:number,active:boolean):void{
 if(![leftX,floorY,width,progress].every(Number.isFinite)||width<=0)return;
 const x=Math.round(leftX),y=Math.round(floorY),w=Math.round(width),q=unit(progress);
 for(const d of [-1,1]){
  const end=d<0?x:x+w,a=end+d*16,v=y-16;
  ink(c,DARK,a-3,v-3,7,7);ink(c,WOOD,a-2,v-2,5,5);ink(c,PALE,a-1,v-2,2);
  if(active){
   stroke(c,DARK,a,v,end,y+3,4);stroke(c,WOOD,a,v,end,y+3,2);stroke(c,CORD,a,v-1,end,y+2);
  }else{
   stroke(c,DARK,a,v,a-d*6,v+6,3);stroke(c,CORD,a,v,a-d*6,v+6);
   ink(c,WOOD,a-d*7,v+7,2,2);
  }
 }
 if(!active)return;
 ink(c,DARK,x,y,w,7);
 for(let i=0;i<w;i+=9){
  const n=Math.min(8,w-i);ink(c,ROCK,x+i,y+1,n,4);ink(c,PALE,x+i+1,y+1,Math.max(0,n-2));
  if(q>.35&&i%18===0){ink(c,DARK,x+i+3,y+2,1,4);ink(c,DUST,x+i+2,y+7,2,2);}
 }
}
/** Grounded old full local plaque; no short variant or roof-specific
 * mutation. Only the genuinely earned approach mark is shown. */
export function ridgeApproachFrame(c:C,cx:number,floorY:number,earned:boolean):void{
 if(![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),f=Math.round(floorY),y=f-24;
 ink(c,DARK,x-4,f-15,9,15);ink(c,WOOD,x-3,f-14,7,14);
 ink(c,DARK,x-17,y-11,35,23);ink(c,WOOD,x-16,y-10,33,21);
 ink(c,ROCK,x-14,y-8,29,17);ink(c,PALE,x-13,y-7,27,1);
 for(const d of [-1,1]){
  ink(c,DARK,x+d*13-2,y-8,5,5);ink(c,WOOD,x+d*13-1,y-7,3,3);
  if(earned){stroke(c,DARK,x+d*9,y+6,x+d*5,y-4,2);stroke(c,PALE,x+d*8,y+5,x+d*5,y-4);}
 }
 if(earned)ink(c,CORD,x-2,y-2,5,2);
}
