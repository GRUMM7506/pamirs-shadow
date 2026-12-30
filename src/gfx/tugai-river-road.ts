import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#3b4b3c',BARK='#746249',PALE='#c9b88a',WATER='#628b79',EDGE='#a99b75';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** Two old root contours on actual read plaque only after the genuine
 * underwater passage, air pocket and second root witness. No exit cue. */
export function riverRoadTraceFrame(c:C,cx:number,floorY:number,earned:boolean):void{
 if(!earned||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(floorY)-24;
 for(const d of [-1,1]){
  const u=x+d*6;
  stroke(c,DARK,u-4,y-3,u,y-6,2);stroke(c,PALE,u-3,y-3,u,y-5);
  stroke(c,BARK,u,y-6,u+3,y-3,2);stroke(c,EDGE,u+2,y-4,u+4,y+2);
 }
 for(const [dx,w] of [[-9,7],[1,8]] as const)ink(c,WATER,x+dx,y+5,w,1);
}
