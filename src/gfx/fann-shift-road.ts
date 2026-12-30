import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#332c3c',WOOD='#765d53',GRAIN='#98785f',IRON='#625865',STEEL='#a59aab',COPPER='#ac8b6a',ECHO='#c9bfae';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** Real one-way beam. Its horizontal upper edge remains in the actual
 * collider plane; stressed wood cracks only from actual supported weight.
 * The inactive body has no fake ledge. Echo ticks are supplied by actor. */
export function shiftBeamFrame(c:C,leftX:number,floorY:number,width:number,active:boolean,stress:number,echoPulse:number,heardCount:number):void{
 if(!active||![leftX,floorY,width,stress,echoPulse,heardCount].every(Number.isFinite)||width<16)return;
 const x=Math.round(leftX),v=Math.round(floorY),w=Math.round(width),center=x+Math.floor(w/2);
 ink(c,DARK,x,v,w,9);ink(c,WOOD,x+1,v+1,w-2,7);ink(c,GRAIN,x+2,v+1,w-4);
 for(let j=5;j<w-8;j+=11){ink(c,DARK,x+j,v+5,Math.min(w-j-2,7));if(j%3===2)ink(c,GRAIN,x+j+1,v+3,4);}
 // Actual rope terminals with cuffs and rivets, never decorative hook rings.
 for(const u of [x+8,x+w-9]){ink(c,DARK,u-4,v,9,9);ink(c,IRON,u-3,v+1,7,7);ink(c,STEEL,u-2,v+1,5);ink(c,COPPER,u,v+4,2,2);}
 const q=Math.max(0,Math.min(1,stress));if(q>0){const d=Math.max(1,Math.round(q*7));stroke(c,DARK,center-4,v+2,center-1,v+2+d,2);stroke(c,DARK,center-1,v+2+d,center+2,v+Math.max(2,2+d-3));if(q>.5)stroke(c,DARK,center+2,v+4,center+5,v+8);ink(c,GRAIN,center-4,v+1,1);}
 // Persistent small tangible resonance marks are learned only by actual
 // valid pulses. No numeric overlay, response prediction or extra timers.
 const n=Math.max(0,Math.min(2,Math.floor(heardCount)));
 for(let i=0;i<n;i++){const u=center+(i-(n-1)/2)*8;ink(c,DARK,u-2,v+2,5,5);ink(c,COPPER,u-1,v+3,3,3);ink(c,ECHO,u,v+3,1,2);}
 const pulse=Math.max(0,Math.min(1,echoPulse));
 if(pulse<=0||n===0)return;
 const span=Math.round(10+(1-pulse)*9),rise=Math.round(6+(1-pulse)*8),col=pulse>.47?ECHO:STEEL;
 // Two short separated reflected wave edges, aligned to actual beam.
 // No additive glow, arrow, fill or damage/solid-looking area.
 for(const d of [-1,1]){const u=center+d*span;stroke(c,col,u,v-rise,u+d*3,v-rise+3);stroke(c,col,u+d*3,v-rise+3,u+d*3,v-rise+6);stroke(c,col,u+d*3,v-rise+6,u,v-rise+9);}
}
/** Visible inscription only after the actual supported final read. */
export function shiftApproachFrame(c:C,cx:number,floorY:number,earned:boolean):void{
 if(!earned||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(floorY)-26;
 stroke(c,STEEL,x-8,y,x-3,y+5,2);stroke(c,COPPER,x-3,y+5,x+2,y-3,2);stroke(c,STEEL,x+2,y-3,x+8,y+1,2);ink(c,ECHO,x-3,y-7,2,4);ink(c,ECHO,x+3,y-7,2,4);ink(c,COPPER,x-8,y+8,16);
}
