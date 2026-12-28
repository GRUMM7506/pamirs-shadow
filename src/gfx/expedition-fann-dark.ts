import { TILE } from '../config';
import { DARK_ARENA as A, darkMemoryMounted, isAuthoredFannDark } from '../world/fann-dark';
import type { RoomDef } from '../world/room';

type C=CanvasRenderingContext2D;
const t=TILE;
function rib(c:C,x:number,floor:number,brow:number) {
  c.fillStyle='#2e253b';c.fillRect(x-8,brow,17,floor-brow);
  c.fillStyle='#67546a';c.fillRect(x-3,brow,6,floor-brow);
  c.fillStyle='#937783';c.fillRect(x-3,brow,1,floor-brow);
  for(let y=brow+4;y<floor-6;y+=19){
    c.fillStyle='#44364c';c.fillRect(x-6,y,13,4);
    c.fillStyle='#a08689';c.fillRect(x-4,y+1,2,1);c.fillRect(x+3,y+1,2,1);
  }
}

/** The archive is not part of the active battle arena. All silhouettes,
 * hand traces and timber are mounted behind the new real walking surfaces. */
function memoryGallery(c:C):void {
  for (const [x,f,brow] of [[112,11,3],[130,11,3],[143,9,2],[149,11,3],[163,11,3],[177,13,4],[182,13,3],[207,13,3]] as const)
    rib(c,x*t,f*t,brow*t);
  const slate=(x:number,f:number,w:number,h:number)=>{
    const X=x*t,Y=f*t;
    c.fillStyle='#322b3b';c.fillRect(X,Y-h,w,h);
    c.fillStyle='#675563';c.fillRect(X+2,Y-h+2,w-4,2);
    c.fillStyle='#504050';c.fillRect(X+3,Y-5,w-6,3);
  };
  // Shelves with a pair of discarded miners' helmets, not collectible icons.
  for(const [x,f] of [[118,11],[157,11],[172,13]] as const){
    const X=x*t,Y=f*t;
    slate(x,f,22,18);
    c.fillStyle='#8b7262';
    for(const k of [0,11]){c.fillRect(X+4+k,Y-22,8,4);c.fillRect(X+3+k,Y-18,10,2);}
  }
  // Two handprints at the second note: the large and small palm are traces,
  // not lit switches, and neither can be operated by pressing Up.
  for(const [x,y,size] of [[151,9,2],[152,9.25,1]] as const){
    const X=x*t,Y=y*t;
    c.fillStyle='#be9e82';
    c.fillRect(X,Y,4*size,3*size);
    for(let i=0;i<4;i++)c.fillRect(X+i*size,Y-(2+(i===1?1:0))*size,size,2*size);
    c.fillRect(X-size,Y+size,size,2*size);
  }
  // Twin shafts brace the real descending and returning one-way treads.
  // The lower rock island remains a visual and physical divider.
  for(const [x,l,r] of [[181,181,192],[208,200,208]] as const){
    c.fillStyle='#433749';c.fillRect(x*t+3,13*t,9,19*t);
    for(const f of [13,16,19,22,25,28,31]){
      c.fillStyle='#806756';c.fillRect(l*t+1,f*t+2,(r-l+1)*t-2,3);
      c.fillStyle='#b79a75';c.fillRect(x*t+5,f*t+3,3,3);
    }
  }
  // The destination is an old low stone bench beneath its island, beside
  // two resting cups. It has no collectible or challenge marker.
  slate(194,32,5*t,23);
  for(const x of [195,197]){
    const X=x*t,Y=32*t-24;
    c.fillStyle='#947957';c.fillRect(X,Y,9,7);c.fillRect(X+9,Y+1,2,4);
    c.fillStyle='#c1a17b';c.fillRect(X,Y,9,1);
  }
  c.fillStyle='#c29f83';
  for(let i=0;i<7;i++){
    const X=(194+i*.6)*t,Y=29*t+9+(i%2)*3;
    c.fillRect(X,Y,2,4);c.fillRect(X+3,Y+5,1,1);
  }
}

export function fannDarkArchitecture(room:RoomDef) {
  if(!isAuthoredFannDark(room))return undefined;
  const floor=A.floor*t;
  const memory=darkMemoryMounted(room);
  return (c:C):void=>{
    c.save();
    // Layered stone ribs keep the fighting ground readable without treating
    // the painted wall as another platform or another exit.
    for(let i=0;i<6;i++){
      const x=(25+i*6)*t, h=24+(i*19)%64;
      c.globalAlpha=.45;
      c.fillStyle=i%2===0?'#312842':'#423452';
      c.beginPath();c.moveTo(x-19,floor-1);c.lineTo(x-8,h+7);c.lineTo(x+4,h);
      c.lineTo(x+17,h+9);c.lineTo(x+25,floor-1);c.closePath();c.fill();
      c.fillStyle='#705974';c.fillRect(x+4,h+7,1,17);c.fillRect(x+6,h+29,1,8);
    }
    c.globalAlpha=1;
    for (const bx of [1,A.shutterLeft,A.shutterRight]) {
      const x=bx*t;
      rib(c,x-7,floor,6*t-5);
      rib(c,x+23,floor,6*t-5);
      c.fillStyle='#725b70';c.fillRect(x-9,6*t-6,35,4);
      c.fillStyle='#a88a91';c.fillRect(x-6,6*t-6,29,1);
    }
    // Hammered threshold, distinct from a hazard or floating platform.
    const mark=A.wakeLeft*t;
    c.fillStyle='#3a2d3e';c.fillRect(mark-18,floor-7,35,7);
    c.fillStyle='#a38d89';c.fillRect(mark-16,floor-4,31,3);
    for (const dx of [-12,-3,7]){
      c.fillStyle='#dab88f';c.fillRect(mark+dx,floor-4,3,2);
    }
    c.fillStyle='#805f60';c.fillRect(mark-18,floor-1,35,1);
    // Old rubble and combat deck stay exactly where they were.
    c.fillStyle='#46394e';
    for(const [x,y,w,h] of [[73,10,1,1],[72.5,10.4,.7,.6],[73.6,9.4,.4,.6]] as const)
      c.fillRect(x*t,y*t,w*t,h*t);
    if(memory)memoryGallery(c);
    c.restore();
  };
}
