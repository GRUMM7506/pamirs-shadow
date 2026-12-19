import { TILE } from '../config';
import { DARK_ARENA as A, isAuthoredFannDark } from '../world/fann-dark';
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

export function fannDarkArchitecture(room:RoomDef) {
  if(!isAuthoredFannDark(room))return undefined;
  const floor=A.floor*t;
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
    // No decorative ladder into the blocked future half: this rubble
    // meets the real wall and shows that the safe return is behind the hero.
    c.fillStyle='#46394e';
    for(const [x,y,w,h] of [[73,10,1,1],[72.5,10.4,.7,.6],[73.6,9.4,.4,.6]] as const)
      c.fillRect(x*t,y*t,w*t,h*t);
    c.restore();
  };
}
