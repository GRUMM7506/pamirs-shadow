import {line} from './bossfx';

export type LinenFabricPhase='loose'|'sagging'|'clap'|'lifting'|'settled'|'rising'|'crest'|'falling'|'trough';
const DARK='#382f35', WOOD='#795944', HEMP='#a88765', CLOTH='#b49b80', PALE='#d3b994',
  SHADE='#877267', IRON='#4c5659', STEEL='#869399', MAP='#c0a88a';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Actual moving support cloth; top edge follows the caller's
 * real dynamic collision exactly. The gathered visible textile
 * beneath this edge changes with actual sag/clap state, never
 * a fictitious second contact or independent timing cue. */
export function linenFabricFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,phase:LinenFabricPhase,loaded:boolean,progress:number,railY?:number):void{
  if(![leftX,floorY,width,progress].every(Number.isFinite)||width<24||width>128)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),v=Math.round(floorY),q=Math.max(0,Math.min(1,progress));
  const folded=phase==='clap'||phase==='falling'||phase==='trough';
  if(Number.isFinite(railY)&&railY!<v-7){
    const top=Math.round(railY!);
    for(const x of [a+4,b-5]){
      stroke(c,DARK,x,top,x,v+2,3);stroke(c,HEMP,x+1,top,x+1,v);
      ink(c,DARK,x-4,top,9,5);ink(c,IRON,x-3,top+1,7,3);ink(c,STEEL,x-2,top+1,5);
    }
  }
  // Strong rope-bound top is straight at the native contact.
  // Sag is visible only in the free textile below that edge.
  const depth=loaded?11+Math.round(4*q):folded?6+Math.round(7*q):6+Math.round(3*q);
  for(let x=a;x<b;x++){
    const k=(x-a)/Math.max(1,b-a-1),sag=Math.round(Math.sin(k*Math.PI)*depth),h=Math.max(4,5+sag);
    ink(c,DARK,x,v,1,h);ink(c,CLOTH,x,v+1,1,h-2);
    if((x-a)%11===0||(x-a)%11===1)ink(c,SHADE,x,v+2,1,Math.max(1,h-5));
    if((x-a)%7===2)ink(c,PALE,x,v+2,1,Math.max(1,h-5));
    if((x-a)%3===0)ink(c,HEMP,x,v+h-2,1,1);
  }
  ink(c,DARK,a,v,b-a,3);ink(c,HEMP,a+1,v,b-a-2,2);ink(c,PALE,a+2,v,b-a-4);
  for(const x of [a+3,b-4]){
    ink(c,DARK,x-3,v-3,7,8);ink(c,WOOD,x-2,v-2,5,6);ink(c,PALE,x-1,v-2,2,3);
  }
}
/** Small physically carried bundle of damp folded cloth; no
 * new inventory art or duplicate load. Pose affects just tilt
 * and compression while actual actor supplies its world anchor. */
export function linenBundleFrame(c:CanvasRenderingContext2D,cx:number,cy:number,pose:'bench'|'held'|'load',direction:1|-1=1):void{
  if(![cx,cy].every(Number.isFinite))return;
  const x=Math.round(cx),y=Math.round(cy)+(pose==='load'?1:0),held=pose==='held',h=18;
  for(let j=0;j<h;j++){
    const w=Math.min(11,j+5,h-j+4),u=x+(held?Math.round((j-h/2)*direction*.18):0),v=y-Math.floor(h/2)+j;
    ink(c,DARK,u-w,v,2*w+1);ink(c,SHADE,u-w+1,v,2*w-1);
    if(j>1&&j<h-2)ink(c,j%5===0?PALE:CLOTH,u-w+2,v,2*w-3);
    if(j%4===0)ink(c,HEMP,u-w+3,v+1,Math.max(1,2*w-5));
    if(j>2&&j<h-2)for(const dx of [-5,5])ink(c,WOOD,u+dx,v,2);
  }
  if(pose==='load'){ink(c,DARK,x-5,y+8,11,1);ink(c,HEMP,x-4,y+8,9,1);}
  const u=x+(held?direction:0);ink(c,DARK,u-3,y-2,7,6);ink(c,HEMP,u-2,y-1,5,4);ink(c,PALE,u-1,y-1,3);
}
/** The one subtly living old drying sheet. Top edge is sewn to
 * actual stationary rail; supplied real signed flap controls the
 * bulge. Neighbour sheets are static and do not share animation. */
export function linenSecretSheetFrame(c:CanvasRenderingContext2D,cx:number,topY:number,width:number,height:number,wind:number):void{
  if(![cx,topY,width,height,wind].every(Number.isFinite)||width<12||width>96||height<12||height>96)return;
  const x=Math.round(cx),v=Math.round(topY),w=Math.round(width),h=Math.round(height),q=Math.max(-1,Math.min(1,wind));
  for(let j=0;j<h;j++){
    const k=j/Math.max(1,h-1),shift=Math.round(Math.sin(k*Math.PI)*q*4),inset=Math.floor(k*2),u=x-Math.floor(w/2)+shift+inset;
    ink(c,DARK,u,v+j,w-2*inset);ink(c,j%7===0?SHADE:CLOTH,u+1,v+j,w-2*inset-2);
    for(let n=4;n<w-2*inset-3;n+=7)ink(c,n%3===0?PALE:HEMP,u+n,v+j,1);
    if(j>h-4)ink(c,HEMP,u+2,v+j,w-2*inset-4);
  }
  for(const u of [x-Math.floor(w/2)+3,x+Math.floor(w/2)-4]){
    ink(c,DARK,u-2,v-4,5,7);ink(c,WOOD,u-1,v-3,3,5);ink(c,PALE,u,v-2,1,3);
  }
}
/** Nasiba's actual drying map, attached to its local grounded
 * frame. A warm irregular parchment with river and ridge lines,
 * no real-world copied cartography, text or item pickup. */
export function linenMapFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,earned:boolean):void{
  if(![cx,floorY].every(Number.isFinite)||!earned)return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-37;
  for(let j=0;j<29;j++){
    const w=15-(j===0||j===28?2:j%13===0?1:0);
    ink(c,DARK,x-w,y+j,w*2+1);ink(c,MAP,x-w+1,y+j,w*2-1);
    if(j<3)ink(c,PALE,x-w+2,y+j,w*2-3);
    if(j>24)ink(c,HEMP,x-w+2,y+j,w*2-3);
  }
  const ridges=[[x-11,y+13],[x-6,y+5],[x-2,y+11],[x+3,y+4],[x+10,y+11]] as const;
  for(let i=1;i<ridges.length;i++){const [a,b]=ridges[i-1]!,[u,w]=ridges[i]!;stroke(c,'#756751',a,b,u,w);}
  const river=[[x-11,y+15],[x-5,y+19],[x+2,y+15],[x+7,y+20],[x+11,y+24]] as const;
  for(let i=1;i<river.length;i++){const [a,b]=river[i-1]!,[u,w]=river[i]!;stroke(c,'#657f84',a,b,u,w,2);}
  for(const [dx,dy] of [[-9,23],[-5,22],[0,23],[4,22],[8,19]] as const)ink(c,'#875748',x+dx,y+dy,2);
  for(const u of [x-10,x+10]){ink(c,DARK,u-2,y-3,5,6);ink(c,WOOD,u-1,y-2,3,4);ink(c,PALE,u,y-2,1,3);}
}
