import {line} from './bossfx';

const DARK='#303744', IRON='#435668', STEEL='#8297aa', WOOD='#6f5b5b',
  SNOW='#cfdde2', ICE='#91b4c7', SHADOW='#68899c', HEMP='#b6a18b', THREAD='#e2c8a4';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Pale genuine ice facet, sits flush with its actual native
 * solid contact. Small fracture only after native Pogo, no cue
 * from a scripted countdown or fake additional platform. */
export function trackSnowFacetFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,bounced:boolean):void{
  if(![leftX,floorY,width].every(Number.isFinite)||width<16||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),u=Math.round((a+b)/2);
  ink(c,DARK,a,v,b-a,8);ink(c,SHADOW,a+1,v+1,b-a-2,6);ink(c,ICE,a+2,v+1,b-a-4,4);ink(c,SNOW,a+1,v,b-a-2,2);
  for(let x=a+4;x<b-4;x+=12){stroke(c,IRON,x,v+3,Math.min(x+5,b-2),v+6,2);stroke(c,SNOW,x+1,v+2,Math.min(x+5,b-2),v+5);}
  if(bounced){stroke(c,DARK,u-8,v+2,u-2,v+4,2);stroke(c,DARK,u-2,v+4,u+3,v+3,2);stroke(c,DARK,u+3,v+3,u+8,v+6,2);stroke(c,SNOW,u-6,v+2,u-2,v+3);}
}
/** Three distinct patches of settled snow on the actual supported
 * landing bands, not remote path arrows or checkpoints. Only
 * genuinely earned band shows compressed boot impressions. */
export function trackSnowBandFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,index:0|1|2,earned:boolean):void{
  if(![leftX,floorY,width].every(Number.isFinite)||width<16||width>192)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),u=Math.round((a+b)/2);
  for(let x=a;x<b;x++){
    const q=x-a,h=3+(q%9<4?2:1)+(q%17<3?1:0),c0=q%7===0?'#b1c7d2':'#c3d4db';
    ink(c,DARK,x,v-h,1,h);ink(c,c0,x,v-h+1,1,h-1);
    if(q%11===0)ink(c,SNOW,x,v-h+1,1);
  }
  // Stamped, weathered band stake pins use one/two/three tiny
  // marks at the actual snow edge; no success-coded color.
  for(let i=0;i<=index;i++)ink(c,STEEL,a+3+i*3,v-3,2,2);
  if(earned){
    for(const [dx,dy] of [[-8,0],[3,1],[12,0]] as const){
      if(u+dx-3<a||u+dx+4>b)continue;
      ink(c,SHADOW,u+dx-3,v-4+dy,7,3);ink(c,IRON,u+dx-2,v-3+dy,5,2);ink(c,'#a8becb',u+dx-2,v-4+dy,4);
    }
  }
}
/** A single real rope remains tied to the authored release mount
 * on the high ledge. The side pulley is 4 tiles to the right,
 * above an actual head-clear lower path outside the stone slab.
 * Only the durable release uncoils the long end. A spare loop at
 * the lower dry catch is a human gesture, not a hook or ladder. */
export function trackSnowRopeFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,released:boolean):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),pulley=x+64,y=v-18;
  // Real upper cleat-to-pulley line; always physically attached.
  stroke(c,DARK,x,y,pulley,y,3);stroke(c,HEMP,x,y+1,pulley,y+1);
  for(let u=x+5;u<pulley-4;u+=9)ink(c,THREAD,u,y+1,2);
  const coilH=released?6:15;
  for(let j=0;j<3;j++){
    const q=x-6+j*4;
    stroke(c,DARK,q,y+3,q,y+coilH,3);stroke(c,HEMP,q+1,y+3,q+1,y+coilH);
    stroke(c,DARK,q,y+coilH,x,y+coilH+2,3);stroke(c,HEMP,q,y+coilH,x,y+coilH+1);
  }
  if(!released)return;
  const end=v+12*16-22;
  stroke(c,DARK,pulley,y,pulley,end,4);stroke(c,HEMP,pulley+1,y,pulley+1,end);
  for(let t=y+6;t<end-4;t+=9)ink(c,THREAD,pulley+1,t,1,3);
  // Real lower loop woven from continuous rope. Warm material,
  // irregular elongated silhouette, no turquoise aim/glow.
  const pts=[[pulley,end],[pulley-4,end+3],[pulley-6,end+9],[pulley-3,end+15],[pulley+2,end+16],[pulley+6,end+10],[pulley+5,end+4],[pulley,end]] as const;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,DARK,a,b,u,w,3);
  }
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,HEMP,a+1,b,u+1,w);
  }
  ink(c,WOOD,pulley-3,end-3,7,5);ink(c,THREAD,pulley-2,end-2,5,3);ink(c,IRON,pulley-1,end-1,3,1);
}
