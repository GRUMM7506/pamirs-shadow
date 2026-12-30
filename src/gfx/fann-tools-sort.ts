import {line} from './bossfx';

type HammerPose='bench'|'rack'|'held';
const DARK='#30283b', STEEL='#a294a7', EDGE='#d2c1c5', SHADE='#62596c', IRON='#827486',
  WOOD='#816553', WARM='#b99a79', GRIP='#53404a';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Matching shallow cuts use the same material and geometry, not
 * arbitrary answer colors. A single notch and two separated notches
 * remain legible on both the pale steel face and the copper rack plate. */
export function toolNotches(c:CanvasRenderingContext2D,cx:number,y:number,n:1|2):void{
  if(n!==1&&n!==2||![cx,y].every(Number.isFinite))return;
  for(const dx of n===1?[0]:[-4,4]){
    ink(c,DARK,cx+dx-1,y,3,4);
    ink(c,EDGE,cx+dx-1,y+3,3);
  }
}
function head(c:CanvasRenderingContext2D,x:number,y:number,n:1|2,d:1|-1):void{
  // The same weight and peen on both hammers. Only the old incised
  // count differs; shape, size, brightness and metal stay identical.
  const a=x-9;
  ink(c,DARK,a-1,y+1,21,8);ink(c,DARK,a+2,y,15,10);
  ink(c,SHADE,a,y+2,19,6);ink(c,STEEL,a+2,y+1,15,7);
  ink(c,IRON,a+3,y+5,13,3);ink(c,EDGE,a+3,y+1,13,1);
  ink(c,EDGE,x+d*8-1,y+3,2,4);ink(c,SHADE,x-d*7-1,y+2,2,6);
  toolNotches(c,x,y+1,n);
}
function handle(c:CanvasRenderingContext2D,hx:number,hy:number,ux:number,uy:number):void{
  stroke(c,DARK,hx-2,hy,ux-2,uy,5);
  stroke(c,WOOD,hx-1,hy,ux-1,uy,3);
  stroke(c,WARM,hx,hy+1,ux,uy-2,1);
  stroke(c,GRIP,ux-1,uy-3,ux-1,uy,3);
}
/** True held or placed tool. For bench/rack, floorY is the native
 * supported deck and the tool sits on its worktop/hook. For held,
 * cx/floorY are the actor's actual hand grip anchor. No fixed props
 * paint a tool that has already been picked up or placed elsewhere. */
export function toolsHammer(c:CanvasRenderingContext2D,cx:number,floorY:number,notches:1|2,pose:HammerPose,direction:1|-1=1):void{
  if(![cx,floorY].every(Number.isFinite)||notches!==1&&notches!==2)return;
  const u=Math.round(cx),v=Math.round(floorY);
  if(pose==='held'){
    const x=u+direction*9,y=v-17;
    handle(c,x,y+7,u,v);head(c,x,y,notches,direction);
  }else if(pose==='bench'){
    // Slight leaning haft with the same hammer head, resting on the
    // cutting bench's true worktop at f−16 (not above the surface).
    handle(c,u-3,v-32,u+7,v-17);
    head(c,u-3,v-41,notches,1);
  }else if(pose==='rack'){
    handle(c,u-1,v-35,u-1,v-18);
    head(c,u-1,v-42,notches,1);
  }
}
/** Only the local solved actor may reveal the folded note at the
 * existing dry stand. This paper carries no baked answer or name;
 * the real localized human text belongs to the runtime read. */
export function toolsNote(c:CanvasRenderingContext2D,cx:number,floorY:number,shown:boolean):void{
  if(!shown||![cx,floorY].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY),x=u-8,y=v-37;
  ink(c,DARK,x-1,y,18,23);ink(c,'#8d796d',x,y+1,16,21);
  ink(c,'#cbb79b',x+1,y+2,14,18);ink(c,'#e0caae',x+2,y+2,10,2);
  ink(c,'#968075',x+3,y+7,10);ink(c,'#968075',x+3,y+11,8);ink(c,'#968075',x+3,y+15,10);
  ink(c,'#8b7069',x+12,y+17,3,4);ink(c,'#f0d7b7',x+11,y+19,4,2);
  ink(c,'#a17f67',u-1,y,3,2);
}
