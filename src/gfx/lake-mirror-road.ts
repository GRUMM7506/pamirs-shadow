import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#273a3d',PATINA='#587b78',COPPER='#a8825a',PALE='#dbc6a2',TEAL='#a4c8bc',INK='#52635f';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** Small mounted mechanical current witness in the dry pocket. Both
 * wet follower in actual live current and dry lever respond to exact
 * signed native Current.flow, no independent clock. */
export function mirrorRoadCurrentFrame(c:C,cx:number,cy:number,flow:number,maxFlow:number):void{
 if(![cx,cy,flow,maxFlow].every(Number.isFinite)||maxFlow<=0)return;
 const x=Math.round(cx),y=Math.round(cy),s=Math.max(-1,Math.min(1,flow/maxFlow));
 const dx=Math.round(13*s),drop=Math.round(13-5*Math.abs(s));
 stroke(c,DARK,x,y,x+dx,y+drop,5);stroke(c,COPPER,x,y,x+dx,y+drop,3);stroke(c,PALE,x,y-1,x+dx,y+drop-1);
 ink(c,DARK,x+dx-4,y+drop-2,9,7);ink(c,PATINA,x+dx-3,y+drop-1,7,5);ink(c,TEAL,x+dx-2,y+drop-1,5);
 ink(c,DARK,x-3,y-3,7,7);ink(c,COPPER,x-2,y-2,5,5);ink(c,PALE,x-1,y-2,2);
 const px=x+96,py=y+53,pdx=Math.round(8*s);
 stroke(c,DARK,px,py-7,px+pdx,py+5,4);stroke(c,PATINA,px,py-7,px+pdx,py+5,2);stroke(c,COPPER,px,py-7,px+pdx,py+5);
 stroke(c,DARK,px+pdx-3,py+3,px+pdx+3,py+7,3);stroke(c,TEAL,px+pdx-2,py+3,px+pdx+2,py+6);
}
/** Local earned survey plaque under the actual f18 return tread. */
export function mirrorRoadTraceFrame(c:C,cx:number,floorY:number,earned:boolean):void{
 if(!earned||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(floorY)-19;
 for(const d of [-1,1]){stroke(c,INK,x+d*8,y-5,x+d*3,y,2);stroke(c,PALE,x+d*7,y-5,x+d*3,y-1);stroke(c,TEAL,x+d*3,y-1,x+d*1,y+4);}
 ink(c,COPPER,x-2,y+6,5);
}
