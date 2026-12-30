import {line} from './bossfx';
export type TrackMittenPhase='idle'|'armed'|'wall'|'swap'|'dash'|'earned'|'miss';

const DARK='#332f40', WOOL='#93625f', SHADE='#704a58', EDGE='#b0847b',
  HEMP='#cfb28d', SNOW='#e2d2b7', IRON='#4d6074', STEEL='#9eafb8';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** The actual wool mitten hangs by its cuff from the grounded
 * far work rack. The hand silhouette, thumb and woven cuff are
 * present before the trial; a stitched track appears ONLY after
 * the genuine native wall-swap/dash/landing result. No glow or loot
 * marker and no reward drawn before actual earned state. */
export function trackMittenFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,
  phase:TrackMittenPhase,_progress=0):void{
  if(![cx,floorY].every(Number.isFinite))return;
  const x=Math.round(cx),v=Math.round(floorY),y=v-42;
  // Actual folded hanging loop and peg eye. It meets the cached
  // timber crossbeam at y−7 rather than floating in open space.
  stroke(c,DARK,x-4,y-7,x-4,y+1,3);stroke(c,DARK,x+4,y-7,x+4,y+1,3);
  stroke(c,HEMP,x-4,y-6,x-4,y+1);stroke(c,HEMP,x+4,y-6,x+4,y+1);
  ink(c,DARK,x-7,y-9,15,4);ink(c,IRON,x-6,y-8,13,2);ink(c,STEEL,x-5,y-8,11);
  const row=(j:number):readonly[number,number]=>{
    if(j<6)return [-8,8];
    if(j<9)return [-9,9];
    if(j<13)return [-13-(j%2),9];
    if(j<17)return [-14+Math.floor((j-13)*.8),9];
    if(j<21)return [-10,9];
    if(j<25)return [-9,8];
    if(j<28)return [-7,7];
    return [-4,4];
  };
  for(let j=0;j<30;j++){
    const [a,b]=row(j),w=b-a+1;
    ink(c,DARK,x+a-1,y+j,w+2);
    if(w>2)ink(c,j<6?HEMP:WOOL,x+a,y+j,w);
    if(j>=6){
      ink(c,SHADE,x+b-2,y+j,3);
      if(j%3===0)ink(c,EDGE,x+a+1,y+j,2);
      if(j%4===1&&w>10)ink(c,SHADE,x+a+4,y+j,2);
    }
    if(j===0||j===5)ink(c,SNOW,x+a+1,y+j,w-2);
    if(j===2||j===3)for(let i=-6;i<=6;i+=3)ink(c,IRON,x+i,y+j,1);
  }
  ink(c,DARK,x-5,y+29,11,2);ink(c,SHADE,x-4,y+29,9);
  // Small embroidered sole and heel. Real thread in the glove,
  // not a collectible sprite, directional arrow or UI reward.
  if(phase==='earned'){
    for(const [dx,dy] of [[-3,10],[-1,9],[1,9],[3,11],[3,14],[2,16],[0,18],[-2,17],[-4,14]] as const){
      ink(c,DARK,x+dx-1,y+dy-1,3,3);ink(c,HEMP,x+dx,y+dy,2,2);
    }
    ink(c,HEMP,x-2,y+20,5,2);ink(c,SNOW,x-1,y+20,3);
    ink(c,HEMP,x-2,y+23,4,2);ink(c,SNOW,x-1,y+23,2);
  }
}
