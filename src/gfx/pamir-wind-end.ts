import {TILE} from '../config';
type C=CanvasRenderingContext2D;
const DARK='#322f3b',WOOD='#65494a',EDGE='#ac8874',HEMP='#bca48d',IRON='#576875',SNOW='#dce9e9';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
/** The lower emergency ladder is absent until its seven actual native
 * one-way solids have been deployed by the upper lever. Slat coordinates
 * come from the actor, not a second timer; no closed-state false support. */
export function windEndLadderFrame(c:C,leftX:number,width:number,slatYs:readonly number[],deployed:boolean):void{
 if(!deployed||width<12||slatYs.length===0||!Number.isFinite(leftX)||!Number.isFinite(width)||!slatYs.every(Number.isFinite))return;
 const first=Math.min(...slatYs),last=Math.max(...slatYs),top=first-2*TILE,bottom=last+TILE;
 const left=leftX+3,right=leftX+width-5;
 for(const x of [left,right]){
  ink(c,DARK,x-1,top,4,bottom-top);ink(c,HEMP,x,top+1,2,bottom-top-1);
  ink(c,IRON,x-3,top,8,5);ink(c,SNOW,x-2,top,6);
  ink(c,IRON,x-3,bottom-4,8,4);
 }
 for(const y of slatYs){
  ink(c,DARK,leftX,y,width,7);ink(c,WOOD,leftX+1,y+1,width-2,5);ink(c,EDGE,leftX+2,y,width-4,1);
  for(const x of [left+2,right-2]){ink(c,DARK,x-2,y+2,5,5);ink(c,HEMP,x-1,y+2,3,3);}
  for(let x=leftX+10;x<leftX+width-8;x+=9)ink(c,EDGE,x,y+4,2);
 }
}
/** An actual fixed lever has two physical detents. No light or waypoint. */
export function windEndLeverFrame(c:C,cx:number,floorY:number,deployed:boolean):void{
 const cy=floorY-21,dx=deployed?9:-9;
 for(let n=0;n<=9;n++){const x=cx+Math.round(dx*n/9),y=cy-n;ink(c,DARK,x-2,y-1,5,3);ink(c,IRON,x-1,y-1,3,2);}
 ink(c,DARK,cx+dx-3,cy-11,7,6);ink(c,WOOD,cx+dx-2,cy-10,5,4);ink(c,EDGE,cx+dx-2,cy-10,5);
}
