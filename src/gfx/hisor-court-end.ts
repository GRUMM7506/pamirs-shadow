import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const DARK='#38272e',COPPER='#b48560',PALE='#e6c49a',OXIDE='#797e68',CLAY='#85554a',STEEL='#a2a39a',BRONZE='#7f604d',WARM='#ce9b70';
function ink(c:C,col:string,x:number,y:number,w:number,h=1):void{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1):void{c.fillStyle=col;line(c,x,y,u,v,w);}
/** Polished disk's planar tangent is the real actor angle in radians.
 * Rasterize its narrow face in that orientation, rather than a made-up
 * clock or an independent edge-on animation. */
export function courtEndMirrorFrame(c:C,cx:number,cy:number,angle:number):void{
 if(![cx,cy,angle].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(cy),co=Math.cos(angle),si=Math.sin(angle);
 for(let dy=-13;dy<=13;dy++)for(let dx=-13;dx<=13;dx++){
  const u=dx*co+dy*si,v=-dx*si+dy*co,q=(u/13)**2+(v/5)**2;
  if(q>1)continue;
  let color=DARK;
  if(q<=.83)color=BRONZE;
  if(q<=.65)color=COPPER;
  if(q<=.49)color=u<1?'#c0b0a2':STEEL;
  if(q<=.62&&v<-1.5)color=PALE;
  if(q<=.64&&v>2)color=OXIDE;
  ink(c,color,x+dx,y+dy,1);
 }
 // Axle bolt stays fixed at the physical pivot while the actual disk
 // changes orientation. Its brace is attached to the masonry above.
 ink(c,DARK,x-3,y-3,7,7);ink(c,COPPER,x-2,y-2,5,5);ink(c,PALE,x-1,y-2,3);
}
/** Faint incident/reflected light exactly between the actor-verified
 * world-space optical points. No beam when actual LOS is absent. */
export function courtEndRayFrame(c:C,sx:number,sy:number,mx:number,my:number,gx:number,gy:number,revealed:boolean):void{
 if(!revealed||![sx,sy,mx,my,gx,gy].every(Number.isFinite))return;
 for(const [x,y,u,v] of [[sx,sy,mx,my],[mx,my,gx,gy]]){
  const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)));if(n<=0||n>300)continue;
  for(let i=0;i<=n;i++){
   if(i%8>=5)continue;const a=i/n;ink(c,i%8===2?PALE:COPPER,x+(u-x)*a,y+(v-y)*a,1);
  }
 }
}
/** Actual revealed mark: impressed three-stroke maker's mark on the
 * real plaque. No wayfinding arrow, hidden map highlight or opening. */
export function courtEndSignFrame(c:C,cx:number,cy:number,revealed:boolean):void{
 if(!revealed||![cx,cy].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(cy);
 stroke(c,DARK,x-6,y-5,x-6,y+5,2);stroke(c,COPPER,x-5,y-4,x-5,y+4);
 stroke(c,PALE,x-5,y-4,x+4,y-4);stroke(c,COPPER,x+4,y-4,x+4,y+3);
 stroke(c,PALE,x-4,y+1,x+4,y+1);ink(c,WARM,x-1,y+4,5);
}
/** Copper Glint, a little faceted oxidized disk with a loop. Distinct
 * from the cold teardrop and clay lamp already present in Expedition. */
export function courtEndCharmIcon(c:C,cx:number,cy:number,scale=1):void{
 if(![cx,cy,scale].every(Number.isFinite)||scale<=0)return;
 const s=Math.max(1,Math.round(scale));
 const px=(col:string,x:number,y:number,w=1,h=1)=>ink(c,col,cx+x*s,cy+y*s,w*s,h*s);
 px(DARK,-3,-9,7,5);px(COPPER,-2,-8,5,3);px(DARK,-1,-8,3,2);
 for(let j=-5;j<=8;j++){
  const w=Math.max(2,Math.round(6.5*Math.sqrt(Math.max(0,1-((j-1)/8)**2))));
  px(DARK,-w-1,j,2*w+3);px(BRONZE,-w,j,2*w+1);if(w>=2)px(COPPER,-w+1,j,2*w-1);
  if(w>=4){px(WARM,-w+2,j,w-2);px(OXIDE,w-2,j,1);}
  if(j===-3||j===-2)px(PALE,-Math.max(1,w-2),j,3);
 }
 for(const [u,v,w] of [[-1,-2,3],[-2,-1,5],[-3,0,7],[-2,1,5],[-1,2,3]] as const)px(PALE,u,v,w);
 px(CLAY,-2,5,5);px(OXIDE,-1,6,3);
}
/** Only actual available charm, never a second item on a paid chest. */
export function courtEndCharmFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if(!available||claimed||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(floorY)-23;
 stroke(c,DARK,x-10,y+3,x-3,y-8,2);stroke(c,COPPER,x-10,y+3,x-3,y-8);
 stroke(c,DARK,x+10,y+3,x+3,y-8,2);stroke(c,PALE,x+10,y+3,x+3,y-8);
 courtEndCharmIcon(c,x,y);
}
