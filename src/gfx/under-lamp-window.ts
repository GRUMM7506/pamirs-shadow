import {line} from './bossfx';
function ink(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function stroke(c:CanvasRenderingContext2D,color:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=color;line(c,x,y,u,v,w);
}

export type LampWindowPhase='idle'|'warning'|'moving'|'brake';
const FIELD='#574b4c', LIT='#84705e', INNER='#746050', OUTER='#675651',
  DARK='#302a33', BORDER='#bfa285', TRACK='#51444c', PROGRESS='#a38a73';

/** A bounded rear projection only, never a light painted over the
 * physical floor or a moving ledge. The dark interval has exact authored
 * width, readable edge brackets and warm side fields. For reduced
 * flashes it is the same stable geometry/colors: no camera shake,
 * global brightness, alpha flicker or animated fill outside the panel. */
export function lampWindowFrame(c:CanvasRenderingContext2D,startX:number,finishX:number,floorY:number,
  apertureX:number,halfWidth:number,phase:LampWindowPhase,progress:number):void{
  if(![startX,finishX,floorY,apertureX,halfWidth,progress].every(Number.isFinite)||
    startX>=finishX||halfWidth<=0||halfWidth>34||apertureX<startX||apertureX>finishX)return;
  const v=Math.round(floorY),a=Math.round(startX-36),b=Math.round(finishX+36),
    l=Math.round(apertureX-halfWidth),r=Math.round(apertureX+halfWidth),
    y=v-51,h=42;
  // Field stripe occupies only the actual matte mounted rear panel.
  // The dry deck, open gap and lower safety net remain untouched.
  if(phase==='idle'){
    ink(c,FIELD,a,y,b-a,h);
    // Two dim brackets mark the projection's endpoints, not the
    // eventual solution. No active aperture or progress while idle.
    for(const x of [startX,finishX]){
      ink(c,TRACK,x-4,y+5,8,2);ink(c,OUTER,x-3,y+h-7,6,1);
    }
  }else{
    ink(c,LIT,a,y,l-a,h);ink(c,LIT,r,y,b-r,h);
    // The transition bands are outside the dark interval so their
    // fade never lies about the genuine horizontal safe window.
    const band=(color:string,x:number,w:number)=>ink(c,color,Math.max(x,a),y,Math.min(x+w,b)-Math.max(x,a),h);
    band(OUTER,l-4,4);band(INNER,l-8,4);
    band(OUTER,r,4);band(INNER,r+4,4);
    ink(c,DARK,l,y,r-l,h);
    for(const [x,d] of [[l,1],[r,-1]] as const){
      ink(c,BORDER,x-(d===1?1:0),y+3,1,h-6);
      ink(c,BORDER,x-(d===1?1:7),y+3,8,2);
      ink(c,BORDER,x-(d===1?1:7),y+h-5,8,2);
      // A faint narrow edge drops toward the hero's feet, stopping
      // five pixels above the real collision surface. No lit floor.
      ink(c,PROGRESS,x-(d===1?1:0),y+h,1,4);
    }
  }
  // The narrow mechanical ruler lives above the moving field. The
  // pointer and fill track only elapsed phase, same hue in all phases.
  ink(c,TRACK,a,v-59,b-a,2);
  const p=Math.max(0,Math.min(1,progress));
  if(phase!=='idle'){
    const done=Math.round((b-a)*p);
    ink(c,PROGRESS,a,v-59,done);
    const x=Math.max(a+1,Math.min(b-1,a+done));
    ink(c,BORDER,x-1,v-60,2,4);
  }
  for(let i=0;i<=6;i++){
    const x=Math.round(a+(b-a-1)*i/6);
    ink(c,TRACK,x,v-57,1,3);
  }
}

/** Render the existing Hall contour's small newly legible T/Т. The caller
 * owns all exact receipt, visit, physical mount and local visibility
 * checks. Never bake the earned character in the cached architecture. */
export function lampHallLetter(c:CanvasRenderingContext2D,cx:number,floorY:number,shown=true):void{
  if(!shown||![cx,floorY].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY);
  // A little old incised letter, not a floating UI trophy. Identical
  // shape in Latin and Cyrillic, contrast without a pulsing global glow.
  ink(c,'#40353d',u-6,v-23,13,4);ink(c,'#40353d',u-2,v-20,5,13);
  ink(c,'#b38e77',u-5,v-22,11,3);ink(c,'#b38e77',u-1,v-19,3,11);
  ink(c,'#e4c49e',u-4,v-22,9);ink(c,'#e4c49e',u,v-19,1,9);
  stroke(c,'#976d61',u+2,v-8,u+5,v-7);
}
