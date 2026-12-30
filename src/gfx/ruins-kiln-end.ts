import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const D='#493237',CLAY='#ac755f',COPPER='#be9569',P='#e5c9a1';
function ink(c:C,col:string,x:number,y:number,w:number,h=1){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
/** Real reflector centered on actual target. Facing alters optical
 * highlight shape; lit only if this exact current LOS is valid. */
export function kilnEndReflectorFrame(c:C,cx:number,cy:number,facing:1|-1,lit:boolean,progress:number):void{
 if(![cx,cy,progress].every(Number.isFinite))return;const x=Math.round(cx),y=Math.round(cy),q=Math.max(0,Math.min(1,progress));
 for(let j=-11;j<=11;j++){const w=Math.max(1,Math.floor(5*Math.sqrt(Math.max(0,1-(j/11)**2))));ink(c,D,x-w,y+j,w*2+1);ink(c,COPPER,x-w+1,y+j,w*2-1);if(w>=3)ink(c,lit?'#d4ba83':'#9c7e69',x-w+2,y+j,w*2-3);}
 stroke(c,lit?P:'#c2a586',x+facing*2,y-8,x+facing*4,y+5,1);
 if(lit&&q>0)ink(c,P,x-4,y+12,Math.max(1,Math.round(q*8)));
}
/** Calls are authorized by actual native actor per-ray LOS. A narrow
 * raster along the precise endpoints cannot overpaint neighboring fins. */
export function kilnEndRayFrame(c:C,sx:number,sy:number,hx:number,hy:number,lit:boolean):void{
 if(!lit||![sx,sy,hx,hy].every(Number.isFinite))return;
 const n=Math.ceil(Math.max(Math.abs(hx-sx),Math.abs(hy-sy)));if(n<=0||n>250)return;
 for(let i=0;i<=n;i++){if(i%7>=5)continue;const a=i/n;ink(c,i%7===2?P:'#b59b73',sx+(hx-sx)*a,sy+(hy-sy)*a,1);}
}
/** Actual closed solid full extent until the real collider releases. */
export function kilnEndNicheFrame(c:C,x:number,y:number,w:number,h:number,progress:number,active:boolean):void{
 if(!active||![x,y,w,h,progress].every(Number.isFinite)||w<=0||h<=0)return;
 x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);ink(c,D,x,y,w,h);
 for(let j=1;j<h-1;j+=8){const k=Math.min(7,h-j-1);if(k>0){ink(c,CLAY,x+1,y+j,w-2,k);ink(c,'#c99576',x+2,y+j,w-4,1);ink(c,'#81594e',x+(j%16===1?5:10),y+j,1,k);}}
 const v=y+Math.floor(h/2);ink(c,D,x+2,v-3,w-4,7);ink(c,COPPER,x+3,v-2,w-6,5);ink(c,P,x+3,v-2,Math.round((w-6)*Math.max(0,Math.min(1,progress))),1);
}
/** Terracotta miniature oil lamp: pierced handle, bowl, wick spout and
 * incised band. Unlike the lake stone, warm clay carries no glowing rim. */
export function kilnEndAmuletFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if(!available||claimed||![cx,floorY].every(Number.isFinite))return;const x=Math.round(cx),y=Math.round(floorY)-22;
 stroke(c,D,x-12,y+8,x-3,y-7,2);stroke(c,P,x-11,y+7,x-3,y-6);stroke(c,D,x+11,y+8,x+2,y-7,2);stroke(c,P,x+10,y+7,x+2,y-6);
 ink(c,D,x-3,y-8,7,6);ink(c,CLAY,x-2,y-7,5,4);ink(c,D,x-1,y-7,3,2);
 ink(c,D,x-10,y-2,18,10);ink(c,CLAY,x-9,y-1,16,8);ink(c,'#d79c73',x-8,y,13,1);ink(c,D,x+6,y-4,7,5);ink(c,CLAY,x+7,y-3,5,3);ink(c,D,x-13,y-3,5,7);ink(c,CLAY,x-12,y-2,3,5);ink(c,D,x-11,y-1,2,2);
 ink(c,D,x-6,y+3,12);ink(c,'#d79c73',x-5,y+5,10);ink(c,D,x-6,y+8,12,2);ink(c,CLAY,x-5,y+8,10,1);
}
