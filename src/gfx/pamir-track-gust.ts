import {line} from './bossfx';

const DARK='#30313f', WOOD='#69555a', HEMP='#b09b83', SNOW='#d6e0e1',
  IRON='#46596a', STEEL='#92a6b5', RED='#a4615e', OCHRE='#d0ae82', INDIGO='#527284';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Actual signed native wind, normalized only for visible cloth
 * deformation at the supplied actual authored peak. Neither speed nor timing
 * is synthesized here. Cloth stays attached and droops as wind falls. */
function ribbon(c:CanvasRenderingContext2D,x:number,y:number,wind:number,stage:'first'|'second',max:number,small=false):void{
  const strength=Math.max(0,Math.min(1,Math.abs(wind)/max)),d=wind<0?-1:1;
  const len=small?3+Math.round(11*strength):5+Math.round(30*Math.pow(strength,1.15));
  const hang=(1-strength)*(small?5:17),height=small?4:10;
  const color=stage==='first'?RED:INDIGO;
  // Lay entire muted outline first, then textile, so adjacent
  // segments cannot erase the full contour while direction changes.
  for(let layer=0;layer<2;layer++)for(let i=0;i<=len;i++){
    const t=i/len,xx=x+d*i,yy=y+Math.round(t*hang+Math.sin(t*4)*strength*2),
      h=Math.max(2,height-Math.floor(t*(small?2:3)));
    if(layer===0)ink(c,DARK,xx,yy,1,h+2);
    else{
      ink(c,color,xx,yy+1,1,h);
      if(!small&&(i===Math.floor(len*.32)||stage==='second'&&i===Math.floor(len*.61)))ink(c,SNOW,xx,yy+1,1,h);
      else ink(c,HEMP,xx,yy+1,1);
      if(!small&&t>.8&&i%3===0)ink(c,IRON,xx,yy+h,1);
    }
  }
  ink(c,DARK,x-3,y-2,7,8);ink(c,HEMP,x-2,y-1,5,6);ink(c,SNOW,x-2,y,5,1);
}
/** Two independent physical banners: one woven stripe versus two,
 * visible direction, length and sag all tied to real wind. The
 * lower tied tassel is the same wind close to the floor, redundant
 * when the high cloth or hero is hidden by HUD. Completion never
 * changes actual wind portrayal. */
export function trackGustFlagFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,wind:number,
  stage:'first'|'second',_settled:boolean,max=.30):void{
  if(![cx,floorY,wind,max].every(Number.isFinite)||max<=0)return;
  const x=Math.round(cx),v=Math.round(floorY);
  ribbon(c,x,v-31,wind,stage,max);
  ribbon(c,x,v-12,wind,stage,max,true);
}
/** The first sail rolls/folds on its existing grounded work stand.
 * Only real supplied progress moves it. Its irregular woven surface
 * shortens visibly into a folded bundle against the actual mast;
 * no extra traversal contact, glow, reward or floating marker. */
export function trackGustSailFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,progress:number,folded:boolean):void{
  if(![cx,floorY,progress].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),p=Math.max(0,Math.min(1,progress));
  const q=folded?1:p,w=Math.round(45-29*q),height=Math.round(34-19*q),right=x+22,top=v-41;
  // Fixed small winding drum on actual beam. Folded cloth draws
  // against right-hand pulley rather than vanishing or relocating.
  ink(c,DARK,right-5,top-4,11,9);ink(c,IRON,right-4,top-3,9,7);ink(c,STEEL,right-3,top-2,7,2);
  const left=right-w;
  for(let i=0;i<w;i++){
    const t=i/Math.max(1,w-1),h=Math.max(5,Math.round(height-4*Math.sin(t*Math.PI)+Math.sin(t*5)*2));
    const y=top+3+Math.round(2*Math.sin(t*Math.PI));
    ink(c,DARK,left+i,y,1,h+2);
    ink(c,i%7===0?WOOD:RED,left+i,y+1,1,h);
    if(i%7===2||i%7===3)ink(c,OCHRE,left+i,y+3,1,Math.max(2,h-6));
    if(h>8)ink(c,HEMP,left+i,y+h-3,1,2);
    if(i%4===0)ink(c,HEMP,left+i,y+h+1,1,2);
  }
  // Genuine rope follows changing cloth width and gathers it onto
  // the same right-hand roller. No collision line.
  stroke(c,DARK,left+2,top+7,right+4,top+9,2);
  stroke(c,HEMP,left+2,top+7,right+4,top+9);
  if(q>0){
    const y=top+10+Math.round(8*q);
    ink(c,DARK,right-8,y-2,13,6);ink(c,HEMP,right-7,y-1,11,4);ink(c,SNOW,right-6,y-1,9);
  }
  if(folded){stroke(c,DARK,right-6,top+7,right+3,top+17,3);stroke(c,HEMP,right-6,top+7,right+3,top+17);}
}
