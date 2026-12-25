import {line} from './bossfx';

const DARK='#293638', WOOD='#695345', WARM='#90765a', METAL='#526764',
  EDGE='#8e9f91', BRASS='#b99b71', PALE='#dfc497', SILT='#4d6762',
  RED='#a05c54', THREAD='#d1b08b', BLUE='#527d7d';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** The two physical dry hinges sit on the actual mounted leaf.
 * A short warm metal edge reacts to supplied real Charog
 * illumination, with pin progress only from the native actor.
 * No glow, fake portal, hidden timer or water-surface reflection. */
export function closetHingeFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,lit:boolean,progress:number):void{
  if(![cx,floorY,progress].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),q=Math.max(0,Math.min(1,progress));
  for(const [i,y] of [[0,v-32],[1,v-17]] as const){
    ink(c,DARK,x-12,y-4,25,9);ink(c,METAL,x-11,y-3,23,7);
    ink(c,WOOD,x-9,y-2,8,5);ink(c,WARM,x+2,y-2,8,5);
    ink(c,BRASS,x-2,y-5,5,11);ink(c,DARK,x-1,y-4,2,9);ink(c,EDGE,x+1,y-4,1,9);
    for(const d of [-1,1]){
      ink(c,DARK,x+d*8-1,y-1,3,3);ink(c,BRASS,x+d*8,y,1,1);
    }
    // Physical pin brightening and lift proceed only along that
    // hinge's actual metal. Small silhouette change remains
    // legible in Low without adding independent lighting.
    const part=Math.max(0,Math.min(1,2*q-i));
    if(lit||part>0){
      const h=lit?9:Math.max(1,Math.round(part*9));
      ink(c,PALE,x+1,y+4-h,1,h);
      const shift=lit?3:Math.round(part*3);
      ink(c,DARK,x-3,y-5-shift,7,3);ink(c,BRASS,x-2,y-4-shift,5,2);ink(c,PALE,x-1,y-4-shift,3);
    }
  }
}
/** Actual grounded wooden chest. Its curved hinged lid and
 * wooden feet remain recognizable before discovery; open pose
 * exposes the real interior only after the native proof. */
export function closetChestFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,opened:boolean):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),a=x-18,b=x+19,y=v-20;
  for(const d of [-1,1]){ink(c,DARK,x+d*13-3,v-5,7,5);ink(c,WOOD,x+d*13-2,v-4,5,4);}
  ink(c,DARK,a,v-20,b-a,16);ink(c,WOOD,a+1,v-19,b-a-2,14);ink(c,WARM,a+2,v-18,b-a-4,2);
  for(let j=0;j<3;j++)ink(c,j===0?BRASS:DARK,a+3,v-15+j*4,b-a-6,1);
  for(const u of [a+5,b-6]){
    ink(c,DARK,u-2,v-20,5,15);ink(c,METAL,u-1,v-19,3,13);ink(c,BRASS,u-1,v-18,2);
    for(let j=0;j<2;j++)ink(c,EDGE,u-1,v-14+j*6,2);
  }
  ink(c,DARK,x-4,v-17,9,9);ink(c,BRASS,x-3,v-16,7,7);ink(c,DARK,x-1,v-14,3,3);
  if(!opened){
    for(let j=0;j<12;j++){
      const w=Math.min(18,9+j);ink(c,DARK,x-w,y-11+j,2*w+1);ink(c,WOOD,x-w+1,y-11+j,2*w-1);
      if(j===2||j===5||j===9)ink(c,WARM,x-w+2,y-11+j,2*w-3);
    }
    ink(c,DARK,a,y-2,b-a,4);ink(c,METAL,a+1,y-1,b-a-2,2);ink(c,BRASS,a+3,y-1,b-a-6);
  }else{
    // Hinged lid tipped back, still attached by two true rear pins.
    for(let j=0;j<15;j++){
      const w=17-Math.floor((14-j)/5);ink(c,DARK,x-w,y-19+j,2*w+1);ink(c,WOOD,x-w+1,y-19+j,2*w-1);
      if(j===2||j===12)ink(c,WARM,x-w+2,y-19+j,2*w-3);
    }
    for(const d of [-1,1]){stroke(c,DARK,x+d*13,y-16,x+d*15,y,3);stroke(c,BRASS,x+d*13,y-16,x+d*15,y);}
    ink(c,DARK,a,y-4,b-a,6);ink(c,METAL,a+1,y-3,b-a-2,3);ink(c,SILT,a+3,y-3,b-a-6,2);
  }
}
/** One folded patterned scarf, a local human keepsake, never
 * a duplicate collectible or an item icon. Actual actor calls
 * only on genuinely earned chest/display pose. */
export function closetScarfFrame(c:CanvasRenderingContext2D,cx:number,cy:number):void{
  if(![cx,cy].every(Number.isFinite))return;
  const x=Math.round(cx),y=Math.round(cy);
  for(let j=0;j<11;j++){
    const w=Math.min(13,j+8,20-j);ink(c,DARK,x-w,y-5+j,2*w+1);ink(c,RED,x-w+1,y-5+j,2*w-1);
    if(j===2||j===8)ink(c,THREAD,x-w+2,y-5+j,2*w-3);
    if(j===4||j===6)ink(c,BLUE,x-w+2,y-5+j,2*w-3);
  }
  for(let u=x-9;u<=x+9;u+=3)ink(c,THREAD,u,y+5,1,2);
  const pts=[[x-7,y],[x-4,y-3],[x,y],[x+4,y-3],[x+7,y]] as const;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1]!,[u,w]=pts[i]!;stroke(c,PALE,a,b,u,w);
  }
}
