import {line} from './bossfx';

const DARK='#26343b', WOOD='#6b594b', IRON='#536561', EDGE='#87988a',
  COPPER='#b59670', PALE='#e2c493', REFLECT_DARK='#477e80', REFLECT_EDGE='#b6d7c3', REFLECT_BRASS='#e0d4a5',
  FOLD='#8e6a5e', CLOTH='#b68d77';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

export type LakeDoorPhase='idle'|'inspected'|'opening'|'opened';
/** Actual bolted grip and its distorted watery counterpart. The dry
 * grip has an unbroken U silhouette and visible mounting screws. The
 * reflection has broken edges, shifted ripples, no bolts and no new
 * support/portal. Coordinates supplied by the real actor in pixels. */
export function lakeDoorHandleFrame(c:CanvasRenderingContext2D,realX:number,realY:number,reflectionX:number,reflectionY:number,phase:LakeDoorPhase):void{
  if(![realX,realY,reflectionX,reflectionY].every(Number.isFinite))return;
  const u=Math.round(realX),v=Math.round(realY),x=Math.round(reflectionX),y=Math.round(reflectionY);
  ink(c,DARK,u-9,v-5,19,10);ink(c,IRON,u-8,v-4,17,8);
  for(const d of [-1,1]){
    ink(c,COPPER,u+d*6-1,v-3,3,6);ink(c,DARK,u+d*6,v-1,1,2);
  }
  // Crisp curved handle on the old, low dry leaf. State affects only
  // its latch position and small physical wear highlight.
  stroke(c,DARK,u-5,v-3,u-4,v-7,3);stroke(c,DARK,u-4,v-7,u+4,v-7,3);
  stroke(c,DARK,u+4,v-7,u+5,v-3,3);
  stroke(c,phase==='idle'?COPPER:PALE,u-5,v-3,u-4,v-6,1);
  stroke(c,phase==='idle'?COPPER:PALE,u-4,v-6,u+4,v-6,1);
  stroke(c,phase==='idle'?COPPER:PALE,u+4,v-6,u+5,v-3,1);
  if(phase!=='idle')ink(c,EDGE,u-3,v+1,7,2);
  // A bent, discontinuous U is the real grip's upside-down reflection.
  // The broad bright edges survive the later water/light compositing;
  // gaps, displaced segments and lack of backing/bolts still distinguish
  // it from the physical dry handle. No glow, surface or solid prop.
  ink(c,REFLECT_DARK,x-9,y-5,3,3);ink(c,REFLECT_DARK,x+6,y-5,3,3);
  ink(c,REFLECT_EDGE,x-7,y-5,2,3);ink(c,REFLECT_BRASS,x+6,y-5,2,2);
  ink(c,REFLECT_EDGE,x-6,y-1,3,2);ink(c,REFLECT_EDGE,x+4,y-1,2,3);
  ink(c,REFLECT_BRASS,x-3,y+3,4,2);ink(c,REFLECT_EDGE,x+2,y+3,4,2);
  // Ripples break the two side strokes and offset their reflected arc.
  ink(c,REFLECT_DARK,x-10,y+1,4);ink(c,REFLECT_EDGE,x-9,y+1,3);
  ink(c,REFLECT_DARK,x+7,y+1,3);ink(c,REFLECT_BRASS,x+7,y+1,2);
  ink(c,REFLECT_EDGE,x-3,y+6,3);ink(c,REFLECT_DARK,x+2,y+6,4);
}

/** Pulling the dry cord moves the same loop down by a few pixels.
 * The rear stand and upper eye are static real physical architecture;
 * opening the actual shutter belongs to the actor, not this painter. */
export function lakeDoorCordFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,phase:LakeDoorPhase):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY),top=v-38;
  const down=phase==='opening'?7:phase==='opened'?2:0,tip=v-15+down;
  ink(c,DARK,u-2,top,5,tip-top);ink(c,WOOD,u-1,top+1,3,tip-top-1);
  for(let y=top+2;y<tip;y+=5)ink(c,COPPER,u-1,y,2,1);
  ink(c,DARK,u-5,tip-2,11,9);ink(c,COPPER,u-4,tip-1,9,7);
  ink(c,DARK,u-2,tip+1,5,3);ink(c,PALE,u-3,tip,7,1);
  if(phase==='inspected'||phase==='opening')ink(c,PALE,u-3,tip+5,7,1);
}

/** Existing home's interior metal hook, on the new dry grounded
 * mounting plate. Nothing here implies West or grants a reward. */
export function lakeHomeHookFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,opened:boolean):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY),h=v-26;
  ink(c,DARK,u-8,h-6,17,14);ink(c,IRON,u-7,h-5,15,12);
  for(const d of [-1,1]){ink(c,COPPER,u+d*5-1,h-4,3,2);ink(c,DARK,u+d*5,h-4,1);}
  ink(c,DARK,u-3,h-3,7,7);ink(c,COPPER,u-2,h-2,5,5);
  const x=u+(opened?8:2),y=h+(opened?-10:9);
  stroke(c,DARK,u,h,x,y,4);stroke(c,opened?PALE:COPPER,u,h,x,y,2);
  stroke(c,DARK,x,y,x-3,y+(opened?4:-3),3);stroke(c,opened?PALE:COPPER,x,y,x-3,y+(opened?4:-3),1);
}

/** Actual moving Solid's retained height in pixels. Its frame is a
 * narrow timber panel never extending below collision. At zero height
 * there are no residual slats/false barriers. */
export function lakeDoorShutterFrame(c:CanvasRenderingContext2D,x:number,y:number,height:number,progress:number):void{
  if(![x,y,height,progress].every(Number.isFinite)||height<=0||height>96)return;
  const a=Math.round(x),top=Math.round(y),h=Math.floor(height),p=Math.max(0,Math.min(1,progress));
  if(h===0)return;
  ink(c,DARK,a,top,16,h);ink(c,WOOD,a+2,top,12,h);
  ink(c,IRON,a+1,top,2,h);ink(c,IRON,a+13,top,2,h);
  ink(c,EDGE,a+3,top,1,h);
  for(let q=6;q<h-3;q+=9){
    ink(c,DARK,a+4,top+q,9,2);ink(c,COPPER,a+5,top+q,7,1);
  }
  const bottom=Math.min(4,h);
  ink(c,DARK,a,top+h-bottom,16,bottom);ink(c,p>0?COPPER:EDGE,a+2,top+h-bottom,12,1);
}

/** Local earned chamber furniture. Grounded low bed, embroidered
 * patchwork and copper bowl. This painter is called only after the
 * actual opened shutter and local chamber visibility, never cached
 * or painted into adjacent previews. No textual spoiler or pickup. */
export function lakeDoorBedroomFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,revealed:boolean):void{
  if(!revealed||![leftX,floorY].every(Number.isFinite))return;
  const a=Math.round(leftX),v=Math.round(floorY),x=a+32,w=78;
  // Worn woven rug lies flush on the real floor; an asymmetric
  // pattern rather than rows of rectangular decoration.
  ink(c,DARK,a+16,v-5,127,5);ink(c,FOLD,a+17,v-4,125,4);
  for(let q=a+20;q<a+139;q+=9){ink(c,CLOTH,q,v-4,3,1);ink(c,WOOD,q+2,v-3,3,2);}
  // Old simple bed with separate worn legs, headboard, pillow and
  // folded quilt. Soft edges are stair-stepped at native pixel scale.
  for(const d of [4,w-7]){
    ink(c,DARK,x+d,v-17,6,14);ink(c,WOOD,x+d+1,v-16,4,13);
    ink(c,COPPER,x+d,v-4,7,1);
  }
  ink(c,DARK,x-5,v-42,8,39);ink(c,WOOD,x-4,v-40,6,36);ink(c,COPPER,x-3,v-40,1,34);
  ink(c,DARK,x-7,v-43,12,4);ink(c,IRON,x-6,v-42,10,2);ink(c,COPPER,x-4,v-42,6,1);
  ink(c,DARK,x,v-22,w,8);ink(c,WOOD,x+1,v-21,w-2,6);ink(c,COPPER,x+3,v-16,w-6,1);
  ink(c,DARK,x+3,v-33,w-6,12);ink(c,CLOTH,x+4,v-32,w-8,10);
  ink(c,PALE,x+5,v-31,w-10,1);
  ink(c,DARK,x+5,v-36,18,7);ink(c,'#bdaf96',x+6,v-35,16,5);ink(c,PALE,x+8,v-35,12,1);
  ink(c,FOLD,x+25,v-31,w-28,13);ink(c,CLOTH,x+26,v-30,w-30,1);
  for(let q=x+27;q<x+w-3;q+=9){
    stroke(c,'#c8a58a',q,v-27,q+3,v-24);stroke(c,'#c8a58a',q+3,v-24,q+6,v-27);
    ink(c,WOOD,q+2,v-22,4,2);
  }
  ink(c,DARK,x+26,v-19,w-29,1);
  // Small low stool and basin, standing on their own feet, leave the
  // actual inscription/interaction point at x46 unobstructed.
  const s=a+157;
  for(const d of [-10,9]){ink(c,DARK,s+d-2,v-21,5,21);ink(c,WOOD,s+d-1,v-20,3,19);}
  ink(c,DARK,s-15,v-23,31,5);ink(c,WOOD,s-14,v-22,29,3);ink(c,COPPER,s-12,v-22,25,1);
  ink(c,DARK,s-10,v-31,21,8);ink(c,COPPER,s-9,v-30,19,5);ink(c,EDGE,s-7,v-29,15,1);
  ink(c,IRON,s-6,v-27,13,3);ink(c,PALE,s-7,v-30,15,1);
}
