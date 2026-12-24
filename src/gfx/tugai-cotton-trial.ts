import {line} from './bossfx';

export type CottonBalePhase='idle'|'rolling'|'caught'|'pulling'|'retrieving'|'settled';
const DARK='#3d4839', SHADOW='#80755c', CLOTH='#bdad8b', PALE='#d8caab',
  THREAD='#e9dac0', ROPE='#9f8155', GOLD='#cfad76', IRON='#5b624e';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** A genuine moving bale instead of a box: octagonal compressed
 * cloth, uneven woven tufts and tied strap bands rotate together in
 * the native actor's pixel radius. Art never drives its motion or hitbox.
 * The outline retains its size through every phase. */
export function cottonBaleFrame(c:CanvasRenderingContext2D,cx:number,cy:number,angle:number,phase:CottonBalePhase):void{
  if(![cx,cy,angle].every(Number.isFinite))return;
  const x=Math.round(cx),y=Math.round(cy),a=Math.cos(angle),b=Math.sin(angle),tension=phase==='caught'||phase==='pulling'||phase==='settled';
  // Rasterize the same native radius every frame. The deterministic
  // fibre/seam marks are in object-space, so nothing blinks or slides
  // independently when the bale rolls.
  for(let dy=-12;dy<=12;dy++){
    let start=0,last='';
    const flush=(dx:number)=>{if(last)ink(c,last,x+start,y+dy,dx-start);};
    for(let dx=-12;dx<=13;dx++){
      let col='';
      if(dx<=12){
        const u=dx*a+dy*b,v=-dx*b+dy*a,ax=Math.abs(u),ay=Math.abs(v);
        const radius=u*u+v*v,edge=Math.min(11-ax,10-ay,(17-ax-ay)*.72);
        if(edge>=0&&radius<=132.25){
          const iu=Math.round(u),iv=Math.round(v),twist=(Math.abs(iu*17+iv*31)%13);
          if(edge<1.05||radius>118)col=DARK;
          else if(Math.abs(ax-5.5)<1.35){
            col=Math.abs(ax-5.5)<.5?(tension?GOLD:ROPE):ROPE;
            // Cross-lashed rope knots stay at fixed object-space sides.
            if(Math.abs(v-2)<1.4&&Math.abs(ax-5.5)<.9)col=DARK;
          }else if(ay>8||ax>9)col=SHADOW;
          else if(v>5||u>8)col=SHADOW;
          else if(twist===0||v<-6)col=THREAD;
          else if(twist===1||twist===2)col=PALE;
          else col=CLOTH;
          // A broken old stitched seam, not a second buckle or label.
          if(Math.abs(v+1.5)<.7&&Math.abs(u)<4&&Math.abs(iu)%3===0)col=SHADOW;
        }
      }
      if(col!==last){flush(dx);start=dx;last=col;}
    }
  }
  // The caught/settled state relies on the actual rope, not glowing
  // recoloring or enlarged interactive art. Real water compositing
  // handles moisture; retrieving may also follow a dry interruption.
}

/** The same physically attached draw-line leads from the actual
 * winch/hand bracket to the real moving bale. No rope during free
 * rolling. The return is a shallow slack curve, not a solid walkway. */
export function cottonLineFrame(c:CanvasRenderingContext2D,anchorX:number,anchorY:number,baleX:number,baleY:number,
  phase:CottonBalePhase,progress:number):void{
  if(![anchorX,anchorY,baleX,baleY,progress].every(Number.isFinite))return;
  if(phase==='idle'||phase==='rolling')return;
  const a=Math.round(anchorX),t=Math.round(anchorY),b=Math.round(baleX),v=Math.round(baleY),
    dx=b-a,dy=v-t,length=Math.hypot(dx,dy);
  if(length>640)return;
  const p=Math.max(0,Math.min(1,progress));
  const slack=phase==='retrieving'?4:phase==='settled'?3:phase==='caught'?2:0;
  const midX=Math.round((a+b)/2),midY=Math.round((t+v)/2)+slack;
  stroke(c,DARK,a,t,midX,midY,3);stroke(c,DARK,midX,midY,b,v,3);
  stroke(c,ROPE,a,t,midX,midY);stroke(c,ROPE,midX,midY,b,v);
  // A small moving lashing at the actual winch eye follows progress.
  // It remains within the real mount and isn't a freestanding meter.
  ink(c,DARK,a-4,t-3,9,7);ink(c,IRON,a-3,t-2,7,5);
  const pin=a-2+Math.round(4*p);
  ink(c,phase==='settled'?THREAD:GOLD,pin,t-1,2,3);
}
