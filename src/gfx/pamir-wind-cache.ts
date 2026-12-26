import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#292f40',IRON='#53627c',STEEL='#a1adc3',RUST='#8e454f',RED='#b46464',HEMP='#bea28a',PALE='#eadcbb',BLUE='#567688',PATCH='#324a59';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** A frayed, genuinely fastened red strap. Motion follows the actual local
 * sampled wind only; the small silhouette is not an activation marker. */
export function windCacheStrapFrame(c:C,cx:number,cy:number,wind:number,maxWind:number):void{
 if(![cx,cy,wind,maxWind].every(Number.isFinite)||maxWind<=0)return;
 const x=Math.round(cx),y=Math.round(cy),s=Math.min(1,Math.abs(wind)/maxWind),d=Math.sign(wind);
 const dx=d*(2+15*s),drop=19-13*s;
 for(let i=0;i<=24;i++){const t=i/24,u=x+Math.round(dx*t),v=y+Math.round(drop*t+Math.sin(t*Math.PI)*3*s),w=Math.max(1,Math.round(3-1.5*t));
  ink(c,DARK,u-w,v-1,2*w+1,3);ink(c,RUST,u-w+1,v-1,Math.max(1,2*w-1),2);
  ink(c,RED,u-w+1,v-1,Math.max(1,2*w-1));if(t>.72&&t<.84)ink(c,HEMP,u-w+1,v,Math.max(1,2*w-1));
 }
 ink(c,DARK,x-3,y-3,7,5);ink(c,IRON,x-2,y-2,5,3);ink(c,HEMP,x-1,y-2,3,1);
}
/** Exact horizontal stone gate, no light, locks, stripe or outline. */
export function windCacheRockFrame(c:C,x:number,y:number):void{
 if(![x,y].every(Number.isFinite))return;x=Math.round(x);y=Math.round(y);
 ink(c,'#232c3e',x,y,64,16);
 for(let u=0;u<64;u+=8){
  const j=(u*5+4)%6;ink(c,'#364258',x+u,y+j,8,5);ink(c,'#2c374b',x+u,y+j+5,8,3);
  if(u%16===0){ink(c,'#141a26',x+u+1,y+Math.min(13,j+9),6,1);ink(c,'#4e5c76',x+u+2,y+Math.min(14,j+10),4,1);}
 }
 for(const [a,b,u,v] of [[0,6,9,8],[9,8,16,7],[16,7,27,9],[27,9,36,7],[36,7,48,8],[48,8,63,6]] as const)stroke(c,'#1b2435',x+a,y+b,x+u,y+v);
}
/** The actual one-time embroidered souvenir: two snowy ridgelines,
 * indigo field, red thread at its stitched lower edge. Reusable UI icon. */
export function windCachePatchIcon(c:C,cx:number,cy:number,scale=1):void{
 if(![cx,cy,scale].every(Number.isFinite)||scale<=0)return;
 const s=Math.max(1,Math.round(scale));
 const px=(col:string,x:number,y:number,w=1,h=1)=>ink(c,col,cx+x*s,cy+y*s,w*s,h*s);
 for(let j=-8;j<=8;j++){
  const w=j===-8||j===8?4:j<=-6||j>=6?6:7;
  px(DARK,-w,j,2*w+1);px(PALE,-w+1,j,2*w-1);
  if(Math.abs(j)<7)px(PATCH,-w+2,j,Math.max(1,2*w-3));
 }
 // Embroidered double peaks, not a currency/quest generic badge.
 for(const [x,y,w] of [[-5,3,11],[-4,2,9],[-3,1,4],[2,1,3],[-2,0,2],[2,0,2],[-2,-1,1],[3,-1,1],[-1,-2,1],[3,-2,1],[-1,-3,1]] as const)px(BLUE,x,y,w);
 for(const [x,y,w] of [[-1,-4,1],[-2,-3,3],[-3,-2,5],[2,-3,2],[1,-2,4],[-5,5,11]] as const)px(PALE,x,y,w);
 px(RUST,-3,6,7);px(RED,-2,6,5);px(STEEL,-6,-5,1,3);
}
/** No souvenir before actual permission; consumed bag may retain an
 * empty sewn imprint, never another apparent collectible. */
export function windCacheClaimFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if(![cx,floorY].every(Number.isFinite)||(!available&&!claimed))return;
 const x=Math.round(cx),v=Math.round(floorY),y=v-18;
 if(claimed){
  ink(c,DARK,x-8,y-7,17,18);ink(c,BLUE,x-7,y-6,15,16);
  for(let j=-6;j<=6;j+=3){ink(c,HEMP,x+j,y-6,1);ink(c,HEMP,x+j,y+9,1);}
  return;
 }
 windCachePatchIcon(c,x,y);
}
