import {line} from './bossfx';

const DARK='#3b483b', WET='#637965', REED='#828469', ROPE='#a48d62',
  GOLD='#ccad79', PALE='#e0cb97', RUST='#a27a57', OLIVE='#536a4b';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}

export type NetKnotPhase='wet'|'drying'|'firm'|'loosening';
/** The real one-way contact becomes a tight braided upper chord only
 * while its native collider is active. An inactive bundle hangs below
 * that height; loose tails and sag read without relying on hue/sound. */
export function netKnotFrame(c:CanvasRenderingContext2D,leftX:number,floorY:number,width:number,phase:NetKnotPhase,contacted:boolean):void{
  if(![leftX,floorY,width].every(Number.isFinite)||width<8||width>96)return;
  const a=Math.round(leftX),b=Math.round(leftX+width)-1,y=Math.round(floorY),u=Math.round((a+b)/2);
  const active=phase==='firm'||phase==='loosening';
  if(!active){
    // Loose fibres sag in a V, leaving the expected solid top empty.
    // Side ties remain visible as rope, not a ledge or floating plank.
    const depth=phase==='wet'?13:8,color=phase==='wet'?WET:ROPE;
    stroke(c,DARK,a+1,y+3,u,y+depth,3);stroke(c,DARK,u,y+depth,b-1,y+3,3);
    stroke(c,color,a+1,y+3,u,y+depth,1);stroke(c,color,u,y+depth,b-1,y+3,1);
    for(const x of [a+3,u,b-3]){
      const top=x===u?y+depth:y+4;
      ink(c,DARK,x-2,top,5,4);ink(c,color,x-1,top,3,3);
      stroke(c,REED,x,top+3,x-2,top+8);stroke(c,color,x+1,top+3,x+3,top+7);
      if(phase==='wet')ink(c,WET,x-1,top+9,2,2);
    }
    return;
  }
  // Top chord sits on native collision y exactly. No larger false
  // hitbox or support. One narrow strip reads as woven taut rope.
  ink(c,DARK,a,y,b-a+1,5);ink(c,phase==='firm'?GOLD:ROPE,a,y,b-a+1,2);
  for(let x=a+2;x<=b-2;x+=5){
    stroke(c,ROPE,x,y+1,x+1,y+4);ink(c,DARK,x+1,y+2,1,2);
  }
  for(const x of [a+3,u,b-3]){
    ink(c,DARK,x-2,y+2,5,5);ink(c,phase==='firm'?PALE:RUST,x-1,y+2,3,3);
    stroke(c,phase==='firm'?ROPE:RUST,x,y+5,x-2,y+9);stroke(c,REED,x+1,y+5,x+3,y+8);
    if(phase==='loosening'){
      // Short hanging frayed tails warn before the honest collider
      // ceases, without flickering entire floor or drawing false holes.
      stroke(c,RUST,x-1,y+6,x-3,y+13);stroke(c,DARK,x+1,y+7,x+2,y+11);
    }
  }
  if(contacted){
    // A tiny crossed tie records the actual landed contact. No
    // reward item, vertical platform or glowing sign appears.
    stroke(c,DARK,u-3,y+1,u+3,y+5,2);stroke(c,DARK,u+3,y+1,u-3,y+5,2);
    stroke(c,PALE,u-3,y+1,u+3,y+5);stroke(c,PALE,u+3,y+1,u-3,y+5);
  }
}

/** Real fish net rises between the actual posts. Mesh and sag remain
 * a hanging object, never a filled rectangular panel or a platform.
 * The actor exclusively supplies its true local raise progress. */
export function netCatchFrame(c:CanvasRenderingContext2D,cx:number,topY:number,floorY:number,progress:number,raised:boolean):void{
  if(![cx,topY,floorY,progress].every(Number.isFinite)||floorY-topY<24||floorY-topY>192)return;
  const u=Math.round(cx),a=u-25,b=u+25,v=Math.round(floorY),top=Math.round(topY),p=Math.max(0,Math.min(1,progress));
  const lift=Math.round((v-top-18)*p),mouth=v-18-lift;
  // Main pair of suspension ropes tied to the static grounded frame.
  for(const x of [a,b]){
    stroke(c,DARK,x,top,x,mouth,3);stroke(c,ROPE,x,top,x,mouth,1);
    ink(c,DARK,x-3,mouth-3,7,6);ink(c,GOLD,x-2,mouth-2,5,4);
  }
  const depth=Math.min(15+Math.round(15*p),v-mouth-4),center=mouth+depth;
  // The mesh is a curved bag with a wide oval mouth, and lines fade
  // into the narrowing tail. Never paint a straight solid surface.
  stroke(c,DARK,a,mouth,u,mouth+6,2);stroke(c,DARK,u,mouth+6,b,mouth,2);
  stroke(c,GOLD,a,mouth,u,mouth+6);stroke(c,GOLD,u,mouth+6,b,mouth);
  stroke(c,ROPE,a,mouth,u-5,center-1);stroke(c,ROPE,b,mouth,u+5,center-1);
  for(let x=a+5;x<b;x+=6){
    const tail=Math.round(u+(x-u)*.24),start=mouth+Math.round(6*(1-Math.abs(x-u)/25));
    stroke(c,phaseColor(p),x,start,tail,center-1);
  }
  for(let y=mouth+9;y<center-2;y+=5){
    const frac=(y-mouth)/depth,inset=Math.round(frac*20),l=a+inset,r=b-inset;
    stroke(c,OLIVE,l,y,u,y+2);stroke(c,REED,u,y+2,r,y);
  }
  ink(c,DARK,u-6,center-1,13,4);ink(c,raised?PALE:ROPE,u-5,center,11,2);
  if(raised){
    for(const x of [-3,2]){ink(c,ROPE,u+x,center+3,2,3);ink(c,PALE,u+x,center+3,1);}
  }
}
function phaseColor(p:number):string{return p>.5?ROPE:WET;}

/** The real right-hand winch shows the same load's progress even
 * when the left fish net is outside the camera. Its drum is mounted
 * between the existing grounded posts, and the short sliding collar
 * sits on the original lower housing. No duplicate mesh, new support,
 * timer in the painter, flashing light or sound. */
export function netWinchFrame(c:CanvasRenderingContext2D,cx:number,floorY:number,progress:number,raised:boolean):void{
  if(![cx,floorY,progress].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(floorY),p=Math.max(0,Math.min(1,progress)),y=v-22;
  const rad=9;
  for(let t=-rad;t<=rad;t++){
    const w=Math.floor(Math.sqrt(rad*rad-t*t));
    ink(c,DARK,u-w,y+t,2*w+1);
    if(w>1)ink(c,ROPE,u-w+1,y+t,2*w-1);
    const inner=rad-3;
    if(Math.abs(t)<=inner){const z=Math.floor(Math.sqrt(inner*inner-t*t));ink(c,OLIVE,u-z,y+t,2*z+1);}
  }
  // Distinct open spokes follow actual progress, not time. Their
  // position is readable by silhouette and a steady warm edge.
  const angle=-Math.PI/3+p*Math.PI*3;
  for(let k=0;k<3;k++){
    const a=angle+k*2*Math.PI/3,x2=Math.round(u+6*Math.cos(a)),y2=Math.round(y+6*Math.sin(a));
    stroke(c,DARK,u,y,x2,y2,2);stroke(c,GOLD,u,y,x2,y2);
  }
  const x2=Math.round(u+11*Math.cos(angle)),y2=Math.round(y+11*Math.sin(angle));
  stroke(c,DARK,u,y,x2,y2,3);stroke(c,PALE,u,y,x2,y2,2);
  ink(c,DARK,x2-2,y2-2,5,5);ink(c,GOLD,x2-1,y2-1,3,3);ink(c,PALE,x2-1,y2-1,2,1);
  ink(c,DARK,u-2,y-2,5,5);ink(c,ROPE,u-1,y-1,3,3);
  // This short indicator is a mechanical collar on the existing
  // lower housing, not a progress bar floating outside the fixture.
  const seal=u-7+Math.round(14*p);
  ink(c,DARK,u-9,v-9,19,3);ink(c,ROPE,u-8,v-8,17,1);
  ink(c,DARK,seal-2,v-11,5,5);ink(c,GOLD,seal-1,v-10,3,3);
  if(p===1&&raised){
    // An actual terminal lashing closes around the right channel.
    // Its different shape remains legible when the wheel stops.
    stroke(c,DARK,u+4,v-11,u+7,v-6,2);stroke(c,DARK,u+7,v-11,u+4,v-6,2);
    stroke(c,PALE,u+4,v-11,u+7,v-6);stroke(c,PALE,u+7,v-11,u+4,v-6);
  }
}
