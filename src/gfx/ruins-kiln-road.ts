import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const D='#493236',COLD='#796566',HOT='#bc8769',P='#e1bd91',SOOT='#443739';
function ink(c:C,col:string,x:number,y:number,w:number,h=1){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
/** Actual duct mouth and local effective draft sample. Positive draft
 * bends ash upward. Smooth slab is physically blank, no pretend vent. */
export function kilnRoadVentFrame(c:C,cx:number,cy:number,facing:1|-1,kind:'soot'|'smooth',draft:number,progress:number,mouthOffset:readonly[number,number]=[12,0]):void{
 if(![cx,cy,draft,progress,...mouthOffset].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(cy),q=Math.max(0,Math.min(1,progress)),s=Math.max(0,Math.min(1,draft/.66));
 ink(c,D,x-13,y-10,27,21);ink(c,COLD,x-12,y-9,25,19);ink(c,HOT,x-10,y-8,21,2);
 if(kind==='smooth'){stroke(c,'#ad8e79',x-8,y-4,x+8,y-4);stroke(c,'#bfa187',x-5,y,x+5,y);return;}
 ink(c,SOOT,x-9,y-5,19,11);for(let j=-6;j<=6;j+=4){ink(c,HOT,x+j,y-4,2,9);ink(c,'#cba482',x+j,y-3,1,6);}
 if(q>0)ink(c,P,x-8,y+8,Math.round(q*16),1);
 const u=x+mouthOffset[0]*facing,v=y+mouthOffset[1];if(s<=0)return;
 for(let j=0;j<3;j++){const shift=j*7-5,top=v-8-Math.round(s*(18+j*7)),side=u+Math.round(s*(4+j*6))*facing;
  stroke(c,'#8d7c75',u+shift,v-1,side+shift,top+10,2);stroke(c,'#ad9a88',side+shift,top+10,side+shift+4*facing,top,2);ink(c,'#d0b7a0',side+shift+3*facing,top,3);}
}
export function kilnRoadTraceFrame(c:C,cx:number,floorY:number,earned:boolean):void{
 if(!earned||![cx,floorY].every(Number.isFinite))return;const x=Math.round(cx),y=Math.round(floorY)-21;
 for(const d of [-1,1]){stroke(c,D,x+d*8,y+4,x+d*5,y-5,2);stroke(c,P,x+d*5,y-5,x+d*2,y-8);ink(c,HOT,x+d*6,y+4,3);}
}
