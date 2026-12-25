import {line} from './bossfx';

export type TrackShadowPhase='idle'|'armed'|'boarded'|'ride'|'flight'|'earned'|'miss';
const DARK='#303947', HEMP='#bba78d', SEAM='#745f5b', THREAD='#ecd5b4';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Flattened, unlit silhouette of the actual platform on the
 * physical receiving plane. The caller supplies current native
 * collider position and width, not a second clock or scripted
 * launch cue; all phases are identical at identical coordinates.
 * Its ragged taper and interior shading never resemble a ledge. */
export function trackShadowProjectionFrame(c:CanvasRenderingContext2D,leftX:number,planeY:number,width:number,_phase:TrackShadowPhase):void{
  if(![leftX,planeY,width].every(Number.isFinite)||width<16||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(planeY);
  for(let j=0;j<12;j++){
    const inset=Math.abs(j-5)>=5?4:Math.abs(j-5)>=3?2:0;
    ink(c,'#4c5664',a+inset,v-12+j,b-a-2*inset);
    if(j>1&&j<10)ink(c,'#293440',a+inset+1,v-12+j,b-a-2*inset-2);
  }
  // Deck slats interrupt the pale bed in a matching dark
  // silhouette, not bright collision lines or a timing display.
  for(let x=a+5;x+5<b;x+=12)ink(c,'#222d39',x,v-8,5,7);
}
/** Authored tent panel is always physically present. Only an
 * earned ride lays the local stitched platform outline on it.
 * No HUD marker, glow, or additional object is produced. */
export function trackShadowTentFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite)||!earned)return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-26;
  const pts=[[x-16,y-4],[x+10,y-4],[x+16,y],[x+13,y+5],[x-13,y+5],[x-16,y-4]] as const;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,DARK,a,b,u,w,3);
  }
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,THREAD,a,b,u,w);
  }
  for(let u=x-10;u<x+12;u+=7){stroke(c,SEAM,u,y-2,u+2,y+3,2);ink(c,HEMP,u+1,y-2,1,6);}
}
/** Real foreground windbreak hung from the authored roof. The
 * top seam and suspension stay opaque. As the hero draws close,
 * only the foreground hanging cloth is cut away spatially, like
 * an ordinary foreground wall; it never hides the player, never
 * changes collision, and is independent of the timing/proof. */
export function trackShadowVeilFrame(c:CanvasRenderingContext2D,leftX:number,topY:number,width:number,bottomY:number,reveal:number):void{
  if(![leftX,topY,width,bottomY,reveal].every(Number.isFinite)||width<24||width>320||bottomY-topY<24)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),top=Math.round(topY),floor=Math.round(bottomY),show=Math.max(0,Math.min(1,reveal));
  // Large sewn panels attached to a single fixed header. Vertical
  // details are intentionally not arrow-shaped or flat ledges.
  c.save();
  c.globalAlpha=1-.9*show;
  for(let x=a;x<b;x++){
    const q=x-a,fold=q%24,hem=floor-((q%16<8)?Math.floor((q%8)/2):Math.floor((7-q%8)/2));
    const col=fold<3?'#4f4e5a':fold<7?'#6c6369':fold>20?'#443e4e':'#5f5963';
    ink(c,col,x,top+5,1,hem-top-5);
    if(fold===0||fold===23)ink(c,'#a08d82',x,top+6,1,Math.max(1,hem-top-10));
    if(q%3===0)ink(c,'#96877e',x,hem-4,1,Math.max(1,4));
  }
  stroke(c,'#494350',a,top+6,b-2,top+6,2);
  c.restore();
  // Fixed carrier lashing rooted beneath the true stone ceiling.
  ink(c,'#302f3c',a,top,b-a,7);ink(c,'#675963',a+1,top+1,b-a-2,4);ink(c,'#a39789',a+2,top+1,b-a-4,1);
  for(let x=a+5;x<b-3;x+=16){ink(c,'#403b4a',x,top+2,4,5);ink(c,'#b09b83',x+1,top+2,2,5);}
}
