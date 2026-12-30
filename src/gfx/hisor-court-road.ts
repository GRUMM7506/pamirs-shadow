import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#402931',IRON='#75656a',COPPER='#aa815e',PALE='#d6b89a',CLAY='#915d50';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** The two marks are retained testimony only after the actual two-ring
 * traverse is earned. The old watch, Safar and native rings never change. */
export function courtRoadBraceFrame(c:C,cx:number,floorY:number,earned:boolean):void{
 if(!earned||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(floorY)-27;
 // A worn bracket impression, not an interactive ring.
 for(const d of [-1,1]){
  const u=x+d*6;
  stroke(c,DARK,u-3,y-5,u+3,y-5,2);stroke(c,IRON,u-3,y-4,u+3,y-4);
  stroke(c,COPPER,u-3,y-4,u-3,y+2);stroke(c,CLAY,u+3,y-4,u+3,y+2);
  stroke(c,DARK,u-2,y+3,u+2,y+3,2);ink(c,PALE,u-2,y-4,3);
 }
 stroke(c,COPPER,x-7,y+7,x+7,y+7);ink(c,PALE,x-3,y+7,7);
}
