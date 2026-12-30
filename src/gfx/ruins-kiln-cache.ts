import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const CLAY='#79583e',LOAM='#64462f',SHADOW='#3a271c',BRICK='#8b6648',MORTAR='#4f3628';
const OLD_GLAZE='#70665a',GLAZE='#899b86',GLINT='#cab792',PAPER='#d1b58c';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
function masonry(c:C,x:number,y:number,h:number):void{
 ink(c,LOAM,x,y,16,h);
 // Uneven worn cuts in the actual fired surface, not metal gate trim.
 for(let row=0;row<h;row+=8){const q=Math.min(7,h-row),j=(Math.floor(row/8)*9+3)%11;
  ink(c,CLAY,x+1,y+row,15,q);ink(c,BRICK,x+1,y+row,Math.min(8,15),1);ink(c,LOAM,x+j,y+row+1,1,Math.max(1,q-2));
  if(row+7<h){ink(c,MORTAR,x,y+row+7,16);ink(c,SHADOW,x+(j+4)%9,y+row+7,4);}
 }
 for(const [dx,dy,w] of [[2,3,3],[9,13,5],[4,25,4],[11,40,3],[3,57,5],[8,68,4]] as const){if(dy<h)ink(c,'#705038',x+dx,y+dy,w);}
}
function curl(c:C,x:number,y:number,lit:boolean):void{
 // Repaired glaze traverses the actual mortar joint. Full curve has
 // the same entry/exit at x+8, so stacked plates join without a seam marker.
 const points=[[8,0],[6,3],[4,7],[3,12],[5,16],[9,18],[12,16],[12,12],[10,10],[8,11],[8,14],[10,15],[13,21],[12,25],[8,29],[8,31]] as const;
 for(let i=1;i<points.length;i++){const a=points[i-1]!,b=points[i]!;stroke(c,lit?GLAZE:OLD_GLAZE,x+a[0],y+a[1],x+b[0],y+b[1]);}
 if(lit){stroke(c,GLINT,x+4,y+8,x+3,y+12);stroke(c,GLINT,x+10,y+18,x+12,y+16);ink(c,GLINT,x+8,y+29,1,2);}
}
/** Exact active physical 16x32 removable plate. Cold clay has worn
 * glazing only; edge and pull grips appear in valid native side light.
 * No fake cover when actual panel released. No extra emission. */
export function kilnCacheGlazeFrame(c:C,x:number,y:number,facing:1|-1,lit:boolean,opened:boolean,progress=0):void{
 if(opened||![x,y,progress].every(Number.isFinite))return;x=Math.round(x);y=Math.round(y);
 masonry(c,x,y,32);curl(c,x,y,lit);
 if(!lit)return;
 const edge=facing===1?14:1,other=facing===1?1:14,grip=facing===1?10:3;
 ink(c,SHADOW,x+other,y+1,1,30);ink(c,GLINT,x+edge,y+1,1,30);
 // These are physical, recessed finger grooves, not directional UI arrows.
 for(const v of [5,25]){ink(c,SHADOW,x+grip,y+v,3,3);ink(c,GLINT,x+grip,y+v+2,3);}
 const n=Math.round(8*Math.max(0,Math.min(1,progress)));if(n>0)ink(c,GLINT,x+4,y+30,n);
}
/** Native closed entry face only. Weathered glaze crosses a repaired
 * horizontal joint, but no locked-door rosettes or destination preview. */
export function kilnCacheRockFrame(c:C,x:number,y:number):void{
 if(![x,y].every(Number.isFinite))return;x=Math.round(x);y=Math.round(y);
 masonry(c,x,y,80);
 const points=[[3,40],[5,37],[9,36],[12,39],[12,44],[9,47],[6,46],[6,43],[8,42],[10,44],[12,49],[10,53],[7,55]] as const;
 for(let i=1;i<points.length;i++){const a=points[i-1]!,b=points[i]!;stroke(c,OLD_GLAZE,x+a[0],y+a[1],x+b[0],y+b[1]);}
 ink(c,'#98836a',x+6,y+46,2);
}
/** A worn fired ledger fragment on its real stand. Its writing is
 * suggestive only; actual localized note remains the actor interaction. */
export function kilnCachePotterFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if((!available&&!claimed)||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),v=Math.round(floorY),y=v-32;
 for(let j=0;j<20;j++){const l=j<2?11:j<5?13:12+(j%6===0?1:0),r=j<3?9:j>16?10:12+(j%4===0?1:0);
  ink(c,SHADOW,x-l,y+j,l+r+1);ink(c,BRICK,x-l+1,y+j,l+r-1);
  if(j>=2&&j<18)ink(c,PAPER,x-l+3,y+j,l+r-5);}
 for(const [dx,dy,w] of [[-7,4,8],[-8,8,5],[-2,8,6],[-7,12,11],[-6,15,6]] as const)ink(c,'#78523a',x+dx,y+dy,w);
 stroke(c,'#667b77',x+4,y+3,x+7,y+5);stroke(c,'#667b77',x+7,y+5,x+4,y+7);ink(c,'#667b77',x+3,y+7,2);
}
