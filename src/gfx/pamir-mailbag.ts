import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type MailbagPhase='idle'|'ready'|'hook'|'flight'|'released'|'landed'|'earned'|'miss';
const DARK='#303643', IRON='#536472', STEEL='#9bafb6', COPPER='#bb825b',
  PALE='#d4af85', HEMP='#b7a58d', CANVAS='#7e756d', EDGE='#a29988', RUST='#8b6257', PAPER='#c7bcab';
const unit=(v:number)=>Math.max(0,Math.min(1,v));
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function rivet(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,PALE,x,y-1,1);
}
/** Real hanging postal pulley and collapsed unweighted cloth sack.
 * Source pivot and release progress come from native actor; no
 * second hook sprite or fake physical platform/independent timer. */
export function mailbagSuspendedFrame(c:C,cx:number,cy:number,_phase:MailbagPhase,progress:number):void{
  if(![cx,cy,progress].every(Number.isFinite))return;
  c.save();
  const x=Math.round(cx),y=Math.round(cy),p=unit(progress);
  // Cast pulley attached to fixed rope from actual rock mount.
  ink(c,DARK,x-10,y-9,21,18);ink(c,IRON,x-8,y-7,17,14);
  ink(c,STEEL,x-6,y-7,13,2);ink(c,DARK,x-4,y-4,9,9);
  ink(c,COPPER,x-3,y-3,7,7);rivet(c,x,y);
  // Genuine cord shortens as the released counterweighted latch
  // unloads. Only its actual supplied progress moves the sack.
  const dx=Math.round(7*p),top=y+Math.round(28-13*p),u=x+dx;
  stroke(c,DARK,x+5,y+5,u,top+2,4);stroke(c,HEMP,x+5,y+5,u,top+2,2);
  ink(c,DARK,u-5,top-2,11,5);ink(c,HEMP,u-4,top-1,9,3);
  // Irregular folded canvas silhouette, tied neck and drooping hems.
  const rows=[8,10,12,14,15,16,15,14,13,13,12,11,12,11,9,8,9,7,6];
  for(let j=0;j<rows.length;j++){
    const w=rows[j]!,offset=j>7?-Math.floor((j-7)/5):0,a=u-Math.floor(w/2)+offset;
    ink(c,DARK,a-1,top+3+j,w+2);
    ink(c,CANVAS,a,top+3+j,w);
    if(w>4)ink(c,EDGE,a+1,top+3+j,2);
    if(j%4===0)ink(c,HEMP,a+3,top+3+j,Math.max(2,w-6));
  }
  stroke(c,DARK,u+3,top+6,u-3,top+17,2);
  stroke(c,RUST,u+2,top+6,u-4,top+17);
  ink(c,DARK,u-6,top+21,8,2);ink(c,HEMP,u-5,top+21,6);
  c.restore();
}
/** Short copper sliding dog in its actual mounting notch.
 * The physical silhouette opens sideways only as genuine release
 * animation progresses, visible even muted/Low. It is not an
 * extra ring/aim point, HUD arrow or false ledge. */
export function mailbagLatchFrame(c:C,cx:number,cy:number,_phase:MailbagPhase,progress:number):void{
  if(![cx,cy,progress].every(Number.isFinite))return;
  c.save();
  const x=Math.round(cx),y=Math.round(cy),p=unit(progress),shift=Math.round(13*p);
  // Compact open-sided mounting plate. Its fixed notch is visible
  // on both sides of the true sliding copper clasp.
  ink(c,DARK,x-15,y-12,31,24);
  ink(c,IRON,x-13,y-10,27,20);ink(c,STEEL,x-12,y-10,25,1);
  ink(c,DARK,x-10,y-6,21,12);
  ink(c,STEEL,x-9,y-7,19,2);ink(c,STEEL,x-9,y+5,19,2);
  for(const d of [-1,1])rivet(c,x+d*11,y-9);
  // The brass pin occupies the recess before actual action and
  // retreats clear of it when released, preserving empty notch.
  const u=x+shift;
  ink(c,DARK,u-6,y-7,13,15);
  ink(c,COPPER,u-5,y-6,11,13);ink(c,PALE,u-4,y-5,9,1);
  ink(c,RUST,u-4,y+4,9,2);
  ink(c,DARK,u-2,y-2,5,5);ink(c,PALE,u-1,y-1,3,2);
  if(shift>0){stroke(c,DARK,x+11,y+1,u+6,y+1,3);stroke(c,HEMP,x+11,y+1,u+6,y+1);}
  c.restore();
}
/** Supported damp address-tag display, no actual item icon or old
 * parcel/letter. Blank folded backing becomes a worn handwritten
 * address fragment only after the genuine local hook/release route. */
export function mailbagTagFrame(c:C,cx:number,floorY:number,earned:boolean):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),y=v-39;
  for(const d of [-1,1]){
    ink(c,DARK,x+d*14-3,y+26,7,v-y-26);
    ink(c,IRON,x+d*14-2,y+26,4,v-y-29);
    ink(c,HEMP,x+d*14-1,y+27,1,v-y-31);
    ink(c,DARK,x+d*14-6,v-4,13,4);ink(c,IRON,x+d*14-5,v-3,11,2);
  }
  ink(c,DARK,x-23,y,47,31);ink(c,CANVAS,x-21,y+2,43,27);
  ink(c,HEMP,x-20,y+2,41,1);ink(c,DARK,x-18,y+5,37,21);
  ink(c,IRON,x-17,y+6,35,19);
  if(earned){
    // An irregular torn, water-weakened bottom—not a collectible
    // envelope. Deliberate pin/crease holds onto the actual board.
    for(let j=0;j<15;j++){
      const l=j<2?4-j:0,w=26-l-(j>11?j%3:0);
      ink(c,j>10?'#aaa8a0':PAPER,x-13+l,y+8+j,w);
    }
    ink(c,DARK,x-11,y+10,3,3);ink(c,HEMP,x-10,y+11,1);
    for(const [j,w] of [[13,17],[16,20],[19,11]] as const)ink(c,'#655c62',x-7,y+j,w);
    stroke(c,'#9e897d',x+4,y+9,x+2,y+22);
    ink(c,'#8b7770',x+6,y+20,4,1);
  }else{
    ink(c,'#6f7778',x-14,y+8,29,14);
    stroke(c,STEEL,x-11,y+10,x+10,y+20);
    ink(c,HEMP,x-13,y+9,3,2);
  }
  for(const d of [-1,1])rivet(c,x+d*19,y+5);
  c.restore();
}
/** Receiving deck appears at its exact one-way collision top only
 * while actor's real collider is active. Inactive bridge leaves
 * the whole gap visually empty; fixed roller belongs to stone. */
export function mailbagDeckFrame(c:C,leftX:number,floorY:number,width:number,progress:number,active:boolean):void{
  if(!active||![leftX,floorY,width,progress].every(Number.isFinite)||width<=0)return;
  c.save();
  const x=Math.round(leftX),y=Math.round(floorY),w=Math.round(width),p=unit(progress);
  ink(c,DARK,x,y,w,8);ink(c,IRON,x+1,y+2,w-2,5);
  ink(c,STEEL,x,y,w,1);ink(c,HEMP,x+1,y+1,w-2,1);
  for(let j=3;j<w-3;j+=7){
    ink(c,DARK,x+j,y+3,4,4);
    ink(c,j<w*p?COPPER:HEMP,x+j+1,y+3,2,3);
  }
  c.restore();
}
