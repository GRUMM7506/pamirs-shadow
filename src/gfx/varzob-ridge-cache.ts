import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type RidgeCachePhase='idle'|'grip'|'launch'|'entered';
const DARK='#37413e',IRON='#69766c',EDGE='#b0b9a9',WOOL='#b5a58e',FLEECE='#d0c3a8',RUST='#927963',WOOD='#8b7454',HEMP='#b7a17a',CLOTH='#776e5d',INK='#554b3d';
const unit=(v:number)=>Math.max(0,Math.min(1,v));
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** Fixed shepherd's bent hook and caught wool on real wall; the
 * local wool moves only from witnessed grip/release. Not a Hook anchor. */
export function ridgeCacheWoolFrame(c:C,wallX:number,cy:number,side:1|-1,phase:RidgeCachePhase,progress:number):void{
 if(![wallX,cy,progress].every(Number.isFinite))return;const d=side===-1?-1:1,x=Math.round(wallX),y=Math.round(cy),q=unit(progress);
 ink(c,DARK,x-2,y-8,4,14);ink(c,IRON,x-1,y-7,2,12);ink(c,EDGE,x-1,y-6,2,1);ink(c,RUST,x-2,y+4,4,2);
 stroke(c,DARK,x,y-2,x+d*7,y-2,3);stroke(c,IRON,x,y-3,x+d*7,y-3,2);
 stroke(c,DARK,x+d*7,y-2,x+d*9,y+2,3);stroke(c,IRON,x+d*7,y-3,x+d*9,y+1,2);
 const pull=phase==='grip'?Math.round(q*3):phase==='launch'?Math.round((1-q)*6):0;
 const u=x+d*(8+pull),v=y+2;
 ink(c,DARK,u-3,v-3,7,7);ink(c,WOOL,u-2,v-4,5,8);ink(c,FLEECE,u-3,v-2,6,3);
 for(let i=0;i<3;i++)stroke(c,i%2?FLEECE:WOOL,u,v+i-1,u+d*(2+i),v+4+i);
}
/** Hand-tied fabric pouch and carved wooden pastoral token, only
 * genuine local available unclaimed state. No currency glow. */
export function ridgeCacheTokenFrame(c:C,cx:number,floorY:number,opened:boolean,claimed:boolean):void{
 if(!opened||claimed||![cx,floorY].every(Number.isFinite))return;const x=Math.round(cx),f=Math.round(floorY),y=f-12;
 // Irregular squat folded pouch rests on the physical tray.
 for(let i=0;i<11;i++){const w=i<3?5:Math.max(2,7-Math.floor((i-3)*.4));ink(c,INK,x-8-w,y-12+i,2*w+1);ink(c,CLOTH,x-8-w+1,y-12+i,2*w-1);if(i>3)ink(c,HEMP,x-8-w+2,y-12+i,1);}
 stroke(c,INK,x-12,y-11,x-4,y-11,3);stroke(c,HEMP,x-12,y-11,x-4,y-11);
 ink(c,INK,x+2,y-11,13,10);ink(c,WOOD,x+3,y-10,11,8);ink(c,HEMP,x+4,y-10,9);
 for(const a of [x+6,x+10]){ink(c,INK,a,y-7,2,4);ink(c,INK,a-1,y-5,1,2);}
}
// Exact scoped closed face: muted Varzob slate beds, no visible lock.
export function ridgeCacheRockFace(c:C,x:number,y:number):void{
 const base='#31292d',shadow='#201b20',middle='#3e3438',grain='#4b3e40',wear='#58494a';
 ink(c,base,x,y,16,80);
 const courses=[0,5,12,16,24,31,36,44,51,55,63,70,75,80];
 for(let i=0;i<courses.length-1;i++){
  const a=courses[i]!,b=courses[i+1]!,h=b-a,cut=4+(i*7%8),step=(i%3)-1;
  ink(c,i%3===1?middle:'#372e32',x,y+a,cut,h-1);
  ink(c,i%4===2?'#2a2428':middle,x+cut,y+a+Math.max(0,step),16-cut,h-1-Math.max(0,step));
  ink(c,shadow,x,y+b-1,cut);ink(c,shadow,x+cut,y+Math.min(79,b-1+step),16-cut);
  ink(c,grain,x+(i*5%4),y+a+1,Math.max(2,cut-2));ink(c,i%3===0?wear:grain,x+cut+1,y+a+1+Math.max(0,step),Math.max(1,14-cut));
  if(h>=5){ink(c,shadow,x+cut-1,y+a+2,1,2);ink(c,'#2a2428',x+(i*3%8),y+b-2,2);}
 }
}
