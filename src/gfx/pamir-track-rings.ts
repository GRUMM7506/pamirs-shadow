import {line} from './bossfx';

const DARK='#30313f', WOOD='#69555a', HEMP='#b09b83',
  IRON='#46596a', STEEL='#92a6b5', SNOW='#c4d4dc', OCHRE='#d0ae82';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** The earned local route witness is etched/tied to its actual
 * mounted finishing slate, never a third hook anchor. It shows
 * the two observed knots and the distant square shackle as a
 * small cord arrangement on the board, only after the genuine
 * release/re-hook/landing proof. No future passage or glow. */
export function trackRingsChainFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite)||!earned)return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-24;
  // A short actual tied line inside the local note plane. Two
  // visible knots form a descending sequence (not a HUD arrow).
  const pts=[[x-14,y-8],[x-10,y-7],[x-6,y-4],[x-1,y+2],[x+5,y+4],[x+11,y],[x+14,y-2]] as const;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;
    stroke(c,DARK,a,b,u,w,3);
  }
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;
    stroke(c,HEMP,a,b,u,w);
  }
  for(const [u,w] of [[x-10,y-7],[x+3,y+3]] as const){
    ink(c,DARK,u-3,w-3,7,7);ink(c,WOOD,u-2,w-2,5,5);
    stroke(c,OCHRE,u-2,w-2,u+2,w+2);stroke(c,SNOW,u+2,w-2,u-2,w+2);
  }
  // Engraved square terminal shackle, flat on the note rather than
  // a circular interactable anchor. Fastened by two small rivets.
  ink(c,DARK,x+11,y-6,8,10);ink(c,IRON,x+12,y-5,6,8);
  ink(c,STEEL,x+12,y-5,6);ink(c,DARK,x+13,y-3,4,4);
  ink(c,SNOW,x+12,y-4,1);ink(c,STEEL,x+16,y+2,2);
}
