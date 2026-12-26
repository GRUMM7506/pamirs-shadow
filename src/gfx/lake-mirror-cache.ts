import {line} from './bossfx';
import {hash2} from '../engine/rng';
type C=CanvasRenderingContext2D;
const D='#253c42',H='#a69c7d',S='#d1baa0',R='#a75a4b';
function ink(c:C,col:string,x:number,y:number,w:number,h=1){if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
export type MirrorCacheFloatPhase='rest'|'dipping'|'returning'|'rising';
/** All poses center on actual actor body. The red float has a pale band
 * and dark eye so the moving object remains readable without hue. */
export function mirrorCacheFloatFrame(c:C,cx:number,cy:number,phase:MirrorCacheFloatPhase):void{
 if(![cx,cy].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(cy),tilt=phase==='dipping'?-2:phase==='returning'?2:0;
 for(let j=-5;j<=5;j++){const half=Math.abs(j)>=4?1:Math.abs(j)>=2?2:3,u=x+Math.round(j/5*tilt);ink(c,D,u-half,y+j,half*2+1);if(half>=2)ink(c,Math.abs(j)<=1?S:R,u-half+1,y+j,half*2-1);}
 ink(c,S,x+Math.round(-3/5*tilt)-1,y-3,1);ink(c,D,x+tilt-1,y+6,3,2);ink(c,H,x+tilt,y+6,1);
}
export function mirrorCacheTetherFrame(c:C,points:readonly (readonly [number,number])[]):void{
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(!a||!b||![...a,...b].every(Number.isFinite))continue;stroke(c,D,a[0],a[1],b[0],b[1],2);stroke(c,H,a[0],a[1],b[0],b[1]);}
}
/** Local genuine maker board, left in place once claimed; never a
 * collectible preview or graphic currency payout. */
export function mirrorCacheBoardFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if((!available&&!claimed)||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(floorY)-24;
 ink(c,D,x-12,y-7,25,22);ink(c,'#8d7c62',x-11,y-6,23,20);ink(c,'#c1aa83',x-9,y-5,19,1);
 for(const j of [-7,7]){ink(c,D,x+j,y-4,2,3);ink(c,'#a2bdb4',x+j,y-4,1);}
 stroke(c,D,x-6,y+1,x-2,y+4,2);stroke(c,D,x-2,y+4,x+3,y-1,2);stroke(c,D,x+3,y-1,x+7,y+3,2);ink(c,D,x-7,y+8,15);ink(c,S,x-5,y+10,10);
}
/** Exact latent rock gate, no lock marks, no hard metal border or lights.
 * Runtime calls this only for the physically active authored seam. */
export function mirrorCacheRockFrame(c:C,x:number,y:number):void{
 if(![x,y].every(Number.isFinite))return;
 x=Math.round(x);y=Math.round(y);ink(c,'#304d57',x,y,16,80);
 for(let j=0;j<80;j+=4){const z=Math.floor(hash2(x,y+j,218)*8);ink(c,'#35535c',x+z,y+j,Math.min(16-z,8),3);if(j%12===0){const q=Math.floor(hash2(j,x,219)*9);ink(c,'#263e48',x+q,y+j,6);ink(c,'#526d72',x+q+1,y+j+1,5);}}
 ink(c,'#9a6658',x+10,y+47,2);ink(c,'#827764',x+12,y+48,1);
}
