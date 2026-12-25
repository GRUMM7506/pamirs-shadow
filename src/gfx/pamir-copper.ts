import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type CopperPhase='idle'|'ready'|'hook'|'flight'|'landed'|'earned'|'miss';
const DARK='#343240', IRON='#56616e', SNOW='#dbe6e9',
  COPPER='#aa7659', PALE='#d4ae87', OXIDE='#638a88', WOOD='#69555a';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
function rivet(c:C,x:number,y:number):void{
  ink(c,DARK,x-2,y-2,5,5);ink(c,COPPER,x-1,y-1,3,3);ink(c,PALE,x,y-1,1);
}
function strength(w:number,max:number):number{return Math.max(0,Math.min(1,Math.abs(w)/max));}
/** Art receives actual native signed wind. Copper pivot and its
 * tail turn physically downwind; a cloth tip hangs when weak.
 * No hidden timer, ambient particles, UI arrow, or sound cue. */
export function copperVaneFrame(c:C,cx:number,cy:number,wind:number,_phase:CopperPhase,max:number):void{
  if(![cx,cy,wind,max].every(Number.isFinite)||max<=0)return;
  c.save();
  const x=Math.round(cx),y=Math.round(cy),s=strength(wind,max),d=wind<0?-1:1;
  const len=Math.round(7+23*s),drop=Math.round(10*(1-s));
  const tip=x+d*len,ty=y+drop;
  // Weighted short opposite arm plus broad real downwind blade.
  stroke(c,DARK,x-d*11,y+2,x,y,5);stroke(c,IRON,x-d*11,y+2,x,y,3);
  ink(c,DARK,x-d*11-3,y,7,7);ink(c,COPPER,x-d*11-2,y+1,5,5);
  stroke(c,DARK,x,y,tip,ty,4);stroke(c,COPPER,x,y,tip,ty,2);
  for(let i=0;i<=len;i++){
    const t=i/Math.max(1,len);if(t<.36)continue;
    const u=x+d*i,v=y+Math.round(t*drop),h=Math.max(2,Math.round(8*Math.sin(Math.PI*(t-.33)/.67)+2));
    ink(c,DARK,u,v-h,1,2*h+1);
    ink(c,t>.78?OXIDE:COPPER,u,v-h+1,1,Math.max(1,2*h-1));
    if(i===Math.round(len*.58)||i===Math.round(len*.75))ink(c,SNOW,u,v-h+1,1,Math.max(1,2*h-1));
  }
  rivet(c,x,y);ink(c,SNOW,x-1,y-2,3,1);
  c.restore();
}
/** Frost on a fixed physical strip. Opposed actual airflow erodes
 * snow from the corresponding end, leaving a broad raw copper
 * streak. Sign/magnitude are genuine and visible by geometry as
 * well as color, unaffected by Low/weather/particle settings. */
export function copperFrostFrame(c:C,cx:number,floorY:number,wind:number,_phase:CopperPhase,max:number):void{
  if(![cx,floorY,wind,max].every(Number.isFinite)||max<=0)return;
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),y=v-23,w=43,a=x-21;
  const s=strength(wind,max),exposed=Math.round(17*s),d=wind<0?-1:1;
  ink(c,DARK,a,y,w,12);ink(c,IRON,a+1,y+1,w-2,10);
  ink(c,COPPER,a+3,y+3,w-6,6);ink(c,PALE,a+3,y+3,w-6);
  for(let i=0;i<w-6;i++){
    const pos=d<0?(w-7-i):i;
    if(i<exposed)continue;
    const h=3+((pos*7)%3);
    ink(c,'#8fa9b5',a+3+pos,y+4,1,h);
    ink(c,SNOW,a+3+pos,y+4,1,Math.max(1,h-2));
  }
  for(const z of [a+3,a+w-4])rivet(c,z,y+6);
  c.restore();
}
/** Grounded copper window leaf and back of Madina's actual frame.
 * Only genuine receipt opens the outer leaf and shows the old
 * hand-inscription (local text supplied separately by the actor).
 * No clue is repeated as a numbered fresco or title reward. */
export function copperFrameNote(c:C,cx:number,floorY:number,earned:boolean):void{
  c.save();
  const x=Math.round(cx),v=Math.round(floorY),y=v-49;
  for(const d of [-1,1]){
    ink(c,DARK,x+d*18-3,y+29,7,v-y-29);
    ink(c,WOOD,x+d*18-2,y+29,5,v-y-33);
    ink(c,PALE,x+d*18-1,y+30,1,v-y-35);
    ink(c,IRON,x+d*18-6,v-4,13,4);
  }
  ink(c,DARK,x-26,y,53,39);ink(c,COPPER,x-24,y+2,49,35);
  ink(c,PALE,x-23,y+2,47,1);
  ink(c,DARK,x-20,y+6,41,27);
  if(earned){
    // Fixed inner copper silhouette, written on its reverse.
    ink(c,'#ad8668',x-18,y+8,37,23);ink(c,PALE,x-17,y+9,35);
    for(const [j,w] of [[14,26],[18,20],[23,27],[27,16]] as const)
      ink(c,'#685656',x-13,y+j,w,1);
    ink(c,'#82634f',x+8,y+24,8,3);
    // Open narrow leaf projects to one side around true hinge.
    ink(c,DARK,x+22,y+5,10,30);ink(c,COPPER,x+23,y+6,8,28);
    ink(c,OXIDE,x+25,y+8,5,24);ink(c,PALE,x+23,y+7,1,26);
  }else{
    ink(c,'#738794',x-18,y+8,37,23);
    for(let i=0;i<29;i++)ink(c,'#b9c8cb',x-16+i,y+28-Math.floor(i*.52),1,2);
    ink(c,'#8f9fa7',x-16,y+9,33,1);ink(c,IRON,x,y+8,1,23);
  }
  for(const yy of [y+8,y+29]){rivet(c,x-22,yy);rivet(c,x+22,yy);}
  c.restore();
}
