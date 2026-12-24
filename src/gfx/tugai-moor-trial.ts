import {line} from './bossfx';

export type MoorBoatPhase='idle'|'ready'|'drifting'|'caught'|'holding'|'returning'|'moored';
const DARK='#374538', HULL='#786043', WOOD='#9f8054', EDGE='#c1a371',
  INNER='#534c3b', ROPE='#a39365', GOLD='#d7bc82',
  WATER='#537b70', IRON='#636951';
function ink(c:CanvasRenderingContext2D,col:string,x:number,y:number,w:number,h=1):void{
  if(w<=0||h<=0)return;
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function stroke(c:CanvasRenderingContext2D,col:string,x:number,y:number,u:number,v:number,w=1):void{
  c.fillStyle=col;line(c,x,y,u,v,w);
}
/** Local scanlined polygons draw the asymmetric wooden hull in
 * native pixels instead of a flat rectangle. No artificial rocking
 * or displacement: the actor supplies the true boat and waterline. */
function poly(c:CanvasRenderingContext2D,col:string,cx:number,cy:number,points:readonly (readonly[number,number])[]):void{
  const lo=Math.min(...points.map(p=>p[1])),hi=Math.max(...points.map(p=>p[1]));
  for(let row=lo;row<hi;row++){
    const intersections:number[]=[];
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i]!,[u,v]=points[(i+1)%points.length]!;
      if((y<=row+.5&&v>row+.5)||(v<=row+.5&&y>row+.5))intersections.push(x+(u-x)*(row+.5-y)/(v-y));
    }
    intersections.sort((a,b)=>a-b);
    for(let i=0;i+1<intersections.length;i+=2){const l=Math.ceil(intersections[i]!),r=Math.floor(intersections[i+1]!);if(r>=l)ink(c,col,cx+l,cy+row,r-l+1);}
  }
}

/** One real moving shallow-water boat, not a decorative duplicate or
 * standing platform. A bowed gunwale, scuffed planks and internal
 * thwarts are legible without sound, light flashes or an arrow. */
export function moorBoatFrame(c:CanvasRenderingContext2D,cx:number,waterY:number,phase:MoorBoatPhase,progress:number):void{
  if(![cx,waterY,progress].every(Number.isFinite))return;
  const u=Math.round(cx),v=Math.round(waterY),p=Math.max(0,Math.min(1,progress));
  // Steeper raised bow on the right, short stern at left. The actual
  // shallow waterline brushes the lower planks, no extra hard deck.
  poly(c,DARK,u,v,[[-22,-10],[-17,-8],[12,-8],[22,-13],[21,-6],[16,0],[9,4],[-11,4],[-18,0]]);
  poly(c,HULL,u,v,[[-20,-8],[-16,-7],[12,-7],[20,-11],[19,-5],[15,-1],[8,2],[-10,2],[-17,-1]]);
  poly(c,WOOD,u,v,[[-19,-7],[-15,-6],[12,-6],[19,-10],[17,-4],[12,-1],[-12,-1],[-16,-2]]);
  poly(c,INNER,u,v,[[-19,-8],[-15,-6],[10,-6],[19,-10],[15,-5],[10,-3],[-12,-3],[-16,-5]]);
  // Gunwale and internal boards taper with the actual prow. Keep the
  // seat highlights distinct from a platform/collision marker.
  stroke(c,DARK,u-21,v-9,u-15,v-7,2);stroke(c,EDGE,u-20,v-9,u-15,v-7);
  stroke(c,EDGE,u-15,v-7,u+12,v-7);stroke(c,DARK,u+12,v-7,u+21,v-12,2);stroke(c,EDGE,u+12,v-7,u+21,v-12);
  for(const x of [-9,5]){
    ink(c,DARK,u+x-2,v-7,5,6);ink(c,HULL,u+x-1,v-7,3,5);ink(c,EDGE,u+x-2,v-7,5,1);
    ink(c,INNER,u+x-1,v-3,3,1);
  }
  for(const x of [-12,-2,9]){
    ink(c,INNER,u+x,v-1,4,1);ink(c,EDGE,u+x+1,v,2,1);
  }
  ink(c,DARK,u+15,v-7,5,5);ink(c,IRON,u+16,v-6,3,3);
  // Actual tether endpoint is the central low cleat (the prow ring
  // above is only an old fitting). The blue ribbon remains on the
  // marked piling, never a duplicated marker on the boat.
  ink(c,DARK,u-4,v-7,9,6);ink(c,IRON,u-3,v-6,7,4);
  ink(c,DARK,u-1,v-5,3,2);
  if(phase==='caught'||phase==='holding'||phase==='moored')ink(c,GOLD,u-2,v-5,5,2);
  if(phase==='moored'&&p===1){stroke(c,DARK,u-3,v-7,u+3,v-3,2);stroke(c,DARK,u+3,v-7,u-3,v-3,2);stroke(c,GOLD,u-3,v-7,u+3,v-3);stroke(c,GOLD,u+3,v-7,u-3,v-3);}
  // Short broken ripples only at the real waterline, not an artificial
  // boat-length board or a global wave. No particles or animation time.
  if(phase==='drifting'||phase==='returning'){
    ink(c,WATER,u-24,v+1,6);ink(c,WATER,u-24,v+3,4);ink(c,WATER,u+18,v+2,5);
  }
}

/** Physically connected line. Free current/idle has no fabricated
 * tether. Holding is taut, caught/moored can have a slight slack
 * bend. A missed/released boat uses the separately mounted actual
 * west safety line (its own anchor supplied by the actor). The tiny
 * eye/collar travels with actual progress. */
export function moorLineFrame(c:CanvasRenderingContext2D,anchorX:number,anchorY:number,boatX:number,boatY:number,
  phase:MoorBoatPhase,progress:number):void{
  if(![anchorX,anchorY,boatX,boatY,progress].every(Number.isFinite)||phase==='idle'||phase==='ready'||phase==='drifting')return;
  const a=Math.round(anchorX),t=Math.round(anchorY),b=Math.round(boatX),v=Math.round(boatY),p=Math.max(0,Math.min(1,progress));
  if(Math.hypot(b-a,v-t)>640)return;
  const slack=phase==='returning'?1:phase==='caught'?3:phase==='moored'?2:0;
  const x=Math.round((a+b)/2),y=Math.round((t+v)/2)+slack;
  stroke(c,DARK,a,t,x,y,3);stroke(c,DARK,x,y,b,v,3);
  stroke(c,ROPE,a,t,x,y);stroke(c,ROPE,x,y,b,v);
  ink(c,DARK,a-4,t-3,9,7);ink(c,IRON,a-3,t-2,7,5);
  const pin=a-2+Math.round(4*p);ink(c,phase==='moored'?GOLD:EDGE,pin,t-1,2,3);
}

/** Actual rope carriage carried by the real native moving support.
 * It hangs from the fixed cable by two ropes; the only flat contact
 * is precisely the authored active collision deck, with no extra
 * platform at either bank. */
export function moorCarriageFrame(c:CanvasRenderingContext2D,leftX:number,railY:number,floorY:number,width:number):void{
  if(![leftX,railY,floorY,width].every(Number.isFinite)||width<12||width>96||floorY-railY<6||floorY-railY>160)return;
  const a=Math.round(leftX),b=Math.round(leftX+width),r=Math.round(railY),v=Math.round(floorY);
  for(const x of [a+4,b-5]){
    // A tiny real traveller around the cable, with two rolled sheaves.
    ink(c,DARK,x-4,r-3,9,7);ink(c,HULL,x-3,r-2,7,5);ink(c,EDGE,x-2,r-2,5,2);
    ink(c,DARK,x-1,r+1,3,3);
    stroke(c,DARK,x,r+4,x,v+3,3);stroke(c,ROPE,x,r+4,x,v+3);
    ink(c,DARK,x-3,v+1,7,7);ink(c,ROPE,x-2,v+2,5,5);
    stroke(c,EDGE,x-2,v+2,x+2,v+6);stroke(c,BARK_COLOR,x+2,v+2,x-2,v+6);
  }
  ink(c,DARK,a,v,b-a,6);ink(c,HULL,a+1,v,b-a-2,4);ink(c,EDGE,a+1,v,b-a-2,1);
  for(let x=a+6;x<b-4;x+=8){ink(c,INNER,x,v+2,1,3);ink(c,WOOD,x+1,v+2,3,1);}
}
const BARK_COLOR='#675941';
