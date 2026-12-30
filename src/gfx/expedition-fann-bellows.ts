import { TILE } from '../config';
import { BELLOWS_LAYOUT } from '../world/expedition-fann-bellows';
import { isAuthoredFannBellows } from '../world/fann-bellows';
import type { RoomDef } from '../world/room';

export function fannBellowsArchitecture(room:RoomDef):((c:CanvasRenderingContext2D)=>void)|undefined {
  if(!isAuthoredFannBellows(room))return undefined;
  return c=>{
    const t=TILE,[l,r,y]=BELLOWS_LAYOUT.net;
    const left=l*t, right=(r+1)*t, top=y*t-4;
    c.fillStyle='#31283a';c.fillRect(left,top,right-left,2);
    for(let x=left+3;x<right;x+=6){
      c.fillStyle='#978671';c.fillRect(x,top,3,1);
      c.fillStyle='#695c70';c.fillRect(x+1,top+2,1,3);
    }
    for(const [x,y] of [[203,29],[219,30],[228,25]]){
      c.fillStyle='#514352';c.fillRect(x*t,y*t,6,33);
      c.fillStyle='#af8b66';c.fillRect(x*t+2,y*t+4,2,2);c.fillRect(x*t+2,y*t+26,2,2);
    }
    // The working pair hangs from the original timber frame bolted into the ceiling.
    c.fillStyle='#493d50';c.fillRect(204*t,21*t,14*t,7);
    c.fillStyle='#645468';c.fillRect(205*t,21*t+1,12*t,2);
    for(const x of [207.5,213.5]){
      const px=Math.round(x*t), beam=21*t, seat=28*t;
      c.fillStyle='#30263a';c.fillRect(px-2,beam,7,seat-beam);
      c.fillStyle='#816b65';c.fillRect(px-1,beam+3,2,seat-beam-3);
      c.fillStyle='#574555';c.fillRect(px+1,beam+3,2,seat-beam-3);
      for(let py=beam+5;py<seat-8;py+=13){
        c.fillStyle='#695764';c.fillRect(px-3,py,8,3);
        c.fillStyle='#a58b74';c.fillRect(px-2,py,2,1);
      }
      c.fillStyle='#54414c';c.fillRect(px-7,seat-5,16,5);
      c.fillStyle='#9b795e';c.fillRect(px-5,seat-5,12,1);
    }
  };
}
