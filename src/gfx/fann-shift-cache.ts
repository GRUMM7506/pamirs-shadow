import {line} from './bossfx';
type C=CanvasRenderingContext2D;
export type ShiftCachePhase='idle'|'echo'|'quiet'|'lit'|'armed';
const DARK='#30283e',EDGE='#8d7c90',COPPER='#a9896d',CHALK='#c5bea9',PAPER='#d0b990',INK='#5d4f56';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** Marks are learned only from the actor's actual local echo count.
 * A left blank part is deliberately quiet. The two observed strikes
 * appear at the real bracket; no independent timer or glowing clue. */
export function shiftCacheQuietFrame(c:C,cx:number,floorY:number,phase:ShiftCachePhase,heardCount:number,lit:boolean,progress=0):void{
 if(![cx,floorY,heardCount,progress].every(Number.isFinite)||phase==='idle')return;
 const x=Math.round(cx),y=Math.round(floorY)-44,n=Math.max(0,Math.min(2,Math.floor(heardCount))),v=Math.max(0,Math.min(1,progress));
 // Two local physical resonance witness notches, consistently on the
 // sounding half of the real ear plate. Quiet half remains physically blank.
 for(let i=0;i<n;i++){const u=x+3+i*9;ink(c,DARK,u-2,y-2,5,6);ink(c,COPPER,u-1,y-1,3,4);ink(c,CHALK,u,y-1,1,2);}
 if(phase==='echo'&&n>0){const u=x+3+(n-1)*9,span=Math.round(3+(1-v)*5),col=v>.42?CHALK:EDGE;
  stroke(c,col,u-span,y-8,u-span-2,y-5);stroke(c,col,u-span-2,y-5,u-span,y-2);
  stroke(c,col,u+span,y-8,u+span+2,y-5);stroke(c,col,u+span+2,y-5,u+span,y-2);}
 // Real Charog side light picks up a shallow edge, not a reward arrow.
 if(lit&&(phase==='lit'||phase==='armed')){ink(c,EDGE,x-15,y+4,13);ink(c,CHALK,x-13,y+4,7);}
}
/** Only a genuine visible/previously witnessed mark may paint the
 * weathered survey ticks on the exact suspended brass plate. */
export function shiftCacheSurveyFrame(c:C,x:number,y:number,lit:boolean,earned=false):void{
 if((!lit&&!earned)||![x,y].every(Number.isFinite))return;x=Math.round(x);y=Math.round(y);
 const col=lit?CHALK:EDGE;
 stroke(c,DARK,x-4,y-8,x-4,y+7,2);stroke(c,col,x-4,y-8,x-4,y+7);
 for(const [dy,w] of [[-6,10],[-1,7],[5,11]] as const){ink(c,DARK,x-4,y+dy,w,2);ink(c,col,x-3,y+dy,w-2);}
 // A worn fragment of the actual reference line, not a downward arrow.
 ink(c,COPPER,x-3,y+8,3);
}
/** Concealed native horizontal gate only, exactly 64×16. Crystal slate
 * texture is continuous stone, no metal border, key icon or sparkles. */
export function shiftCacheRockFrame(c:C,x:number,y:number):void{
 if(![x,y].every(Number.isFinite))return;x=Math.round(x);y=Math.round(y);
 ink(c,'#28204c',x,y,64,16);
 for(let a=0;a<64;a+=8){const j=(a*5+3)%7;ink(c,'#3b3264',x+a,y+j,8,4);ink(c,'#30284f',x+a,y+j+4,8,3);
  if(a%16===0){ink(c,'#17132e',x+a+1,y+Math.min(13,j+7),5);ink(c,'#544978',x+a+2,y+Math.min(14,j+8),4);}}
 const joints=[[0,4,9,6],[9,6,18,5],[18,5,30,8],[30,8,41,6],[41,6,52,9],[52,9,63,8]] as const;
 for(const [a,b,d,e] of joints)stroke(c,'#201a38',x+a,y+b,x+d,y+e);
}
/** The folded nickname leaf appears only after actual local claim
 * permission and stays as the paid remembrance. No extra item/currency. */
export function shiftCacheSheetFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if((!available&&!claimed)||![cx,floorY].every(Number.isFinite))return;const x=Math.round(cx),v=Math.round(floorY),y=v-32;
 for(let j=0;j<20;j++){const l=j===0?8:j<3?12:j>16?10:13,r=j<2?9:j>17?9:12+(j%6===0?1:0);
  ink(c,DARK,x-l,y+j,l+r+1);ink(c,PAPER,x-l+1,y+j,l+r-1);if(j>1&&j<18)ink(c,'#dac6a1',x-l+3,y+j,l+r-5);}
 // Old crew inscriptions: uneven strokes and an inked folded corner.
 for(const [dx,dy,w] of [[-8,3,7],[1,3,6],[-8,7,12],[-7,11,8],[3,11,4],[-6,15,10]] as const)ink(c,INK,x+dx,y+dy,w);
 stroke(c,'#9d795d',x+8,y+2,x+8,y+7);stroke(c,'#9d795d',x+8,y+7,x+12,y+7);
}
