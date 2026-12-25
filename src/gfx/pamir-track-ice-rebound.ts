import {line} from './bossfx';

export type TrackIceReboundPhase='idle'|'armed'|'flight'|'bounce'|'returned'|'earned'|'miss';
const DARK='#354a5d', DEEP='#57738a', ICE='#95b7c5', FROST='#ccdce0',
  PALE='#dce6e2', SHADOW='#678b9e', SCAR='#4c6175', THREAD='#b4a18b';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Actual strike facet sits flush on the real native collision
 * contact, never a floating pad or an animated glowing marker.
 * The pale bevel is constant before a genuine hit, distinct from
 * darker surrounding ice. A small hairline is local hit feedback. */
export function trackIceFacetFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,
  phase:TrackIceReboundPhase):void{
  if(![leftX,floorY,width].every(Number.isFinite)||width<16||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),u=Math.round((a+b)/2);
  ink(c,DARK,a,v,b-a,9);ink(c,DEEP,a+1,v,b-a-2,8);
  ink(c,ICE,a+1,v+1,b-a-2,5);ink(c,FROST,a+1,v,b-a-2,2);
  ink(c,PALE,a+2,v,b-a-4,1);
  for(let x=a+5;x<b-4;x+=12){
    stroke(c,SHADOW,x,v+3,Math.min(x+5,b-2),v+7,2);
    stroke(c,FROST,x+1,v+3,Math.min(x+5,b-2),v+6);
  }
  ink(c,DARK,a+2,v+7,b-a-4,2);
  // A real damaged frost surface, no additional gap or contact.
  if(phase==='bounce'||phase==='returned'||phase==='earned'){
    const points=[[u-7,v+1],[u-3,v+3],[u-1,v+2],[u+2,v+5],[u+5,v+4],[u+8,v+7]] as const;
    for(let k=1;k<points.length;k++){
      const [x,y]=points[k-1]!,[z,w]=points[k]!;stroke(c,SCAR,x,y,z,w,2);
    }
    stroke(c,FROST,u-6,v+2,u-3,v+4);
  }
}
/** A localized angular fracture is only exposed in the actual
 * mounted note slab after genuine Pogo, reversal and landing.
 * The kink records the return, not an arrow or answer before play.
 * It is an etched surface mark and never a collision line. */
export function trackIceCrackFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite)||!earned)return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-16;
  const main=[[x+13,y-8],[x+9,y-6],[x+7,y-2],[x+3,y],[x+1,y+4],[x-3,y+1],
    [x-5,y-3],[x-9,y-5],[x-13,y-9]] as const;
  const branches=[
    [[x+7,y-2],[x+9,y+1],[x+13,y+1]],
    [[x-3,y+1],[x-6,y+5],[x-9,y+4]],
    [[x+1,y+4],[x+3,y+8]],
  ] as const;
  const lines=[main,...branches];
  // Complete recessed dark cut first, then its pale ice edge;
  // coherent angular contour survives the actual scene lighting.
  for(const pts of lines)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,DARK,a,b,u,w,3);
  }
  for(const pts of lines)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,FROST,a,b,u,w,1);
  }
  // Minute thread-coloured worn infill is the physical witness
  // of repeated use, with no textual/arrow HUD and no glow.
  ink(c,THREAD,x-1,y+3,3,2);ink(c,PALE,x,y+4,1);
}
