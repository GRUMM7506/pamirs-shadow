import {line} from './bossfx';

export type TrackLeePhase='idle'|'armed'|'lee'|'braking'|'earned'|'miss';
const DARK='#303642', WOOD='#705c5d', IRON='#45586b', STEEL='#869baa', HEMP='#bba68e',
  SNOW='#d2dce3', CLOTH='#a16b59', THREAD='#e5c49f';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Two attached strips follow the caller's exact signed wind,
 * with no independent weather clock. Both move toward the same
 * direction; shorter lower strip remains readable below HUD. */
function ribbon(c:CanvasRenderingContext2D,x:number,y:number,wind:number,max:number,small=false):void{
  const q=Math.max(0,Math.min(1,Math.abs(wind)/max)),d=wind<0?-1:1,w=3+Math.round((small?11:24)*q),drop=(1-q)*(small?7:12);
  for(let i=0;i<=w;i++){
    const xx=x+d*i,t=i/Math.max(w,1),yy=y+Math.round(t*drop+Math.sin(t*4)*q*2),h=Math.max(2,(small?4:7)-Math.floor(t*2));
    ink(c,DARK,xx,yy,1,h+2);ink(c,CLOTH,xx,yy+1,1,h);
    if(i===Math.floor(w*.40))ink(c,SNOW,xx,yy+1,1,h);else ink(c,HEMP,xx,yy+1,1);
  }
  ink(c,DARK,x-2,y-2,5,6);ink(c,HEMP,x-1,y-1,3,4);
}
/** A windbreak built on the existing moving body. No second
 * platform or collider is drawn: the native deck stays in the
 * original renderer. Actual fabric billows according to the
 * supplied signed wind only, including after trial completion. */
export function trackLeeCarriageFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,wind:number,_phase:TrackLeePhase,max=.5):void{
  if(![leftX,floorY,width,wind,max].every(Number.isFinite)||width<24||width>128||max<=0)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),x=Math.round((a+b)/2),top=v+6,low=v+43;
  // Short actual trolley hangers reach overhead rail y6;
  // the native moving deck at y8 remains its own sprite.
  for(const u of [a+7,b-8]){
    stroke(c,DARK,u,v-32,u,v,3);stroke(c,STEEL,u+1,v-31,u+1,v-1);
    ink(c,DARK,u-4,v-33,9,5);ink(c,IRON,u-3,v-32,7,3);
  }
  // The actual native trolley rides overhead. A pair of vertical
  // tie-bars carry the windbreak DOWN into the walking lane,
  // rather than a fake walkable structure above the carriage.
  for(const u of [a+7,b-8]){
    ink(c,DARK,u-3,top,7,low-top);ink(c,WOOD,u-2,top+1,5,low-top-1);ink(c,HEMP,u-1,top+2,1,low-top-3);
    ink(c,IRON,u-5,top,11,7);ink(c,STEEL,u-4,top+1,9,2);
  }
  const d=wind<0?-1:1,q=Math.min(1,Math.abs(wind)/max),l=a+8,r=b-8;
  // Canvas hangs below the true body; edge posts stay fixed.
  for(let u=l;u<r;u++){
    const k=(u-l)/Math.max(1,r-l-1),sag=Math.round(Math.sin(k*Math.PI)*q*(2+d));
    ink(c,DARK,u,top+5+sag,1,30);ink(c,'#887576',u,top+6+sag,1,28);
    if((u-l)%10<2)ink(c,'#b0a096',u,top+6+sag,1,26);
    ink(c,HEMP,u,top+8+sag,1);ink(c,WOOD,u,top+31+sag,1,2);
  }
  ink(c,DARK,a+4,top,b-a-8,5);ink(c,IRON,a+5,top+1,b-a-10,3);ink(c,STEEL,a+6,top+1,b-a-12);
  ribbon(c,x,top+14,wind,max);ribbon(c,x,top+26,wind,max,true);
}
/** Local wind stream on a real exposed or lee zone. All marks
 * scale with actual native signed wind and supplied attenuation;
 * shade and taper identify flow direction, rather than an arrow
 * or additional timer. Weather particles can be disabled. */
export function trackLeeWindFrame(c:CanvasRenderingContext2D,leftX:number,planeY:number,width:number,wind:number,leeFactor:number,max=.5):void{
  if(![leftX,planeY,width,wind,leeFactor,max].every(Number.isFinite)||width<8||width>768||max<=0)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(planeY),d=wind<0?-1:1,
    q=Math.max(0,Math.min(1,Math.abs(wind)/max)),f=Math.max(0,Math.min(1,leeFactor)),s=q*f;
  if(s<.02)return;
  // Sparse, narrow flow streaks inside the caller's exact strip.
  // No horizontal full-width stroke that could masquerade as a ledge.
  const len=Math.max(2,Math.round(18*s)),step=40;
  for(let x=a+4;x+len+3<b;x+=step){
    for(let j=0;j<2;j++){
      const u=x+(j===1?10:0),y=v-22-j*18+(x%3);
      if(u+len>b-2)continue;
      for(let k=0;k<len;k++){
        const t=k/Math.max(1,len-1),xx=d===1?u+k:u+len-k-1;
        ink(c,t<.25?'#637d90':t<.70?'#92a8b5':'#b6c7cd',xx,y-Math.round(t*2),1,t>.5?2:1);
      }
    }
  }
}
/** Final local pológ is real fabric, with a small stitched
 * fastening visible only after whole native protected crossing,
 * brake and read proof. It is not an inventory item or glow. */
export function trackLeePologFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite)||!earned)return;
  const x=Math.round(cx)+8,v=Math.round(floorY),y=v-31;
  for(const d of [-1,1]){
    stroke(c,DARK,x+d*15,y-6,x+d*5,y+6,3);stroke(c,THREAD,x+d*15,y-6,x+d*5,y+6);
    stroke(c,DARK,x+d*5,y+6,x,y+2,3);stroke(c,HEMP,x+d*5,y+6,x,y+2);
  }
  ink(c,DARK,x-4,y-2,9,9);ink(c,IRON,x-3,y-1,7,7);ink(c,STEEL,x-2,y,5,4);ink(c,DARK,x-1,y+1,3,2);
  stroke(c,THREAD,x-3,y+7,x+3,y+10,2);stroke(c,HEMP,x+3,y+7,x-3,y+10,2);
}
