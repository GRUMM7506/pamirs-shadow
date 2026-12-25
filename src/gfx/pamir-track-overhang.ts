import {line} from './bossfx';
const DARK='#30313f', WOOD='#69555a', HEMP='#b09b83', SNOW='#c4d4dc',
  IRON='#46596a', STEEL='#92a6b5', OCHRE='#d0ae82';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** The second mesh is the same physical net wound on a true
 * right-hand spindle. Actual native progress unfolds it leftward,
 * free end hanging below the intended contact until genuine stretch.
 * Only active true net has a horizontal top at the collision floor. */
export function trackOverhangNetFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,
  progress:number,stretched:boolean):void{
  if(![leftX,floorY,width,progress].every(Number.isFinite)||width<16||width>192)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY);
  const q=stretched?1:Math.max(0,Math.min(1,progress));
  // Fixed winding axis sits against the genuine right stone face.
  ink(c,DARK,b-5,v-4,8,15);ink(c,IRON,b-4,v-3,6,13);ink(c,STEEL,b-3,v-2,4);
  ink(c,DARK,b-6,v+6,10,6);ink(c,IRON,b-5,v+7,8,4);ink(c,STEEL,b-4,v+7,6);
  if(q===0){
    // Compact bundled rope hangs under the axle. Visible coil turns
    // and loose tail, no flat plank painted above the real void.
    const x=b-10,y=v+8;
    for(let j=-5;j<=6;j++){
      const w=Math.round(Math.sqrt(Math.max(0,1-(j/7)**2))*8);
      ink(c,DARK,x-w,y+j,2*w+1);
      if(w>1)ink(c,WOOD,x-w+1,y+j,2*w-1);
      if(w>3)ink(c,HEMP,x-w+2,y+j,2*w-3);
      if(w>4&&Math.abs(j)<=3)ink(c,DARK,x-w+4,y+j,2*w-7);
      if(w>4&&j%3===0)ink(c,WOOD,x-w+2,y+j,2*w-3);
    }
    stroke(c,DARK,x+4,y-4,x-3,y+6,3);stroke(c,HEMP,x+4,y-4,x-3,y+6);
    stroke(c,DARK,x-3,y+6,x-6,y+13,3);stroke(c,HEMP,x-3,y+6,x-6,y+13);
    return;
  }
  const l=stretched?a:Math.max(a,b-Math.round((b-a)*q));
  const endY=(x:number):number=>{
    if(stretched)return v;
    const t=(b-x)/Math.max(1,b-l);
    return v+3+Math.round(t*(8+8*(1-q)));
  };
  // Mesh is composed of real rope strands, then an unbroken edge
  // cord; surrounding elements are intentionally non-solid art.
  for(let x=l;x<b;x+=8){
    const u=Math.min(b-1,x+7),y=endY(x),z=endY(u);
    stroke(c,DARK,x,y+3,u,z+12,2);stroke(c,DARK,u,z+3,x,y+12,2);
    stroke(c,HEMP,x,y+3,u,z+12);stroke(c,WOOD,u,z+3,x,y+12);
  }
  stroke(c,DARK,l,endY(l),b-1,endY(b-1),3);
  stroke(c,HEMP,l,endY(l),b-1,endY(b-1),1);
  stroke(c,IRON,l,endY(l)+12,b-1,endY(b-1)+12,2);
  if(stretched){
    // Genuine taut top contact, exact width, not a floor before it
    // is active. Knotted left end engages real anchored catch post.
    ink(c,DARK,a,v,b-a,3);ink(c,SNOW,a+1,v,b-a-2,1);
    for(const x of [a+3,b-4]){
      ink(c,DARK,x-3,v+1,7,6);ink(c,OCHRE,x-2,v+2,5,4);
      stroke(c,SNOW,x-2,v+2,x+2,v+5);stroke(c,WOOD,x+2,v+2,x-2,v+5);
    }
  }else{
    // Bundled tip remains visibly low until it actually engages.
    ink(c,DARK,l-2,endY(l)+1,5,6);ink(c,HEMP,l-1,endY(l)+2,3,4);
  }
}
