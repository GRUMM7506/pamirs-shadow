import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type NegativePhase='idle'|'forward'|'reverse'|'active'|'miss'|'earned';
const DARK='#251f32', IRON='#66546a', EDGE='#ab8998', COPPER='#b39a7d', SILVER='#d5c5be', FILM='#4b3d57', VIOLET='#8f7295';
const unit=(v:number)=>Math.max(0,Math.min(1,v));
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function rivet(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,SILVER,x,y-1,1);
}
/** Mounted square plate; the mechanical shutter itself works even
 * if the hero's cosmetic aura is always on. No global light change,
 * flash, phase-only color, independent timer or false hitbox. */
export function negativeShutterFrame(c:C,cx:number,floorY:number,phase:NegativePhase,progress:number):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),top=v-80,y=v-58;
  const closed=phase==='idle'?0:phase==='forward'?Math.min(1,unit(progress)*3):phase==='miss'?1-unit(progress):1;
  for(const d of [-1,1]){
    ink(c,DARK,x+d*19-3,top,7,26);
    ink(c,IRON,x+d*19-2,top+1,5,24);
    ink(c,EDGE,x+d*19-1,top+2,1,21);
  }
  ink(c,DARK,x-24,y,49,44);ink(c,IRON,x-22,y+2,45,40);
  ink(c,COPPER,x-21,y+2,43,1);ink(c,DARK,x-17,y+7,35,31);
  // Recessed emulsion square; two leaf shutters physically meet,
  // distinct silhouettes in the forward/fully closed states.
  ink(c,'#b5a0a0',x-15,y+9,31,27);
  ink(c,'#897d92',x-13,y+11,27,23);
  ink(c,'#d2bfaf',x-7,y+12,15,20);
  const w=Math.round(16*closed);
  for(const d of [-1,1]){
    const a=d===-1?x-15:x+16-w;
    ink(c,FILM,a,y+9,w,27);
    ink(c,IRON,a,y+10,w,2);
    if(w>2){ink(c,VIOLET,a+(d<0?w-2:1),y+11,1,23);}
  }
  for(const d of [-1,1])for(const z of [y+5,y+39])rivet(c,x+d*19,z);
  // Mechanical drive handle attached to square, visible not a key.
  ink(c,DARK,x-28,y+19,8,5);
  const gripY=y+20+Math.round(10*closed);
  stroke(c,DARK,x-25,y+21,x-30,gripY,4);
  stroke(c,COPPER,x-25,y+21,x-30,gripY,2);
  ink(c,EDGE,x-32,gripY-2,5,4);
  c.restore();
}
/** Actual visual record of one falling and returning drop. The
 * reflection only exists during true actor phases and on supplied
 * receiver plane. Reverse shape and trail physically change
 * direction; no bubble-air marker, fabricated sound or second clock. */
export function negativeDripFrame(c:C,dropX:number,dropY:number,waterY:number,phase:NegativePhase,progress:number):void{
  if(phase!=='forward'&&phase!=='reverse')return;
  c.save();
  const x=Math.round(dropX),a=Math.round(dropY),b=Math.round(waterY)-2;
  if(b<=a){c.restore();return;}
  const p=unit(progress),rev=phase==='reverse';
  const u=rev?1-p:p,y=Math.round(a+(b-a)*u);
  // Previous physical position trails up on a falling drop, down
  // on the reversed exposure; clipped to genuine source/receiver.
  const tail=Math.max(a,Math.min(b,y+(rev?8:-8)));
  if(tail!==y){
    stroke(c,'#615875',x,y,x,tail,2);
    stroke(c,'#a292ac',x,y,x,Math.round((y+tail)/2));
  }
  ink(c,DARK,x-2,y-1,5,4);
  ink(c,'#c3cace',x-1,y,3,2);ink(c,'#e4dcd3',x,y,1);
  const r=Math.round(3+13*(rev?1-p:p));
  if((rev?p<.45:p>.55)){
    ink(c,'#746a86',x-r,waterY-1,r*2+1,1);
    ink(c,'#b6a3ad',x-r,waterY-2,Math.max(2,r-2),1);
    ink(c,'#b6a3ad',x+3,waterY-2,Math.max(2,r-2),1);
  }
  c.restore();
}
/** No deck pixels unless actual physical collider is present. Edge
 * at exact native floorY; muted photographic contact-strip pattern,
 * continuous perforated strip, not a luminous or floating fake bridge. */
export function negativeDeckFrame(c:C,leftX:number,floorY:number,width:number,phase:NegativePhase,progress:number,active=phase==='active'):void{
  if(!active||width<=0)return;
  c.save();
  const x=Math.round(leftX),y=Math.round(floorY),w=Math.round(width);
  ink(c,DARK,x,y,w,8);
  ink(c,FILM,x+1,y+2,w-2,5);
  ink(c,EDGE,x,y,w,1);ink(c,VIOLET,x+1,y+1,w-2,1);
  // Physical exposure strip gradually darkens by mechanical masking;
  // true platform edge remains equally readable to the last tick.
  const fade=Math.floor(w*unit(progress));
  for(let a=3;a<w-3;a+=9){
    ink(c,DARK,x+a,y+2,4,4);
    ink(c,a<fade?IRON:COPPER,x+a+1,y+3,2,2);
  }
  ink(c,DARK,x,y+7,w,1);
  c.restore();
}
/** Operator's real mounted frame. Only the genuine local receipt
 * turns its dark front to the written reverse; no new audio/voice,
 * item glow or prior numbered film/fresco replicated. */
export function negativeNoteFrame(c:C,cx:number,floorY:number,earned:boolean):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),y=v-39;
  for(const d of [-1,1]){
    ink(c,DARK,x+d*13-3,y+25,7,v-y-25);
    ink(c,IRON,x+d*13-2,y+25,4,v-y-28);
    ink(c,COPPER,x+d*13-1,y+26,1,v-y-30);
    ink(c,IRON,x+d*13-5,v-4,11,4);
  }
  ink(c,DARK,x-24,y,49,31);ink(c,IRON,x-22,y+2,45,27);
  ink(c,COPPER,x-21,y+2,43,1);
  ink(c,DARK,x-19,y+5,39,22);
  if(earned){
    ink(c,'#c2ae99',x-17,y+6,35,19);
    ink(c,'#e2cfb4',x-16,y+7,33);
    for(const [j,w] of [[11,27],[14,22],[17,29],[20,17]] as const){
      ink(c,'#6e5b66',x-13,y+j,w);
      if(j%2===0)ink(c,'#9b8477',x+5,y+j,2);
    }
    ink(c,'#9b736d',x+8,y+20,7,2);ink(c,'#76575e',x+10,y+19,2,4);
  }else{
    ink(c,FILM,x-17,y+6,35,19);
    ink(c,IRON,x-15,y+8,31,1);
    ink(c,VIOLET,x-8,y+10,16,12);
    ink(c,FILM,x-7,y+11,14,10);
    ink(c,IRON,x-3,y+14,6,5);
  }
  for(const d of [-1,1]){rivet(c,x+d*20,y+5);rivet(c,x+d*20,y+26);}
  c.restore();
}
