import { TILE } from '../config';
import { isAuthoredOrdinaryLadder, ORDINARY_LADDER_LAYOUT } from '../world/expedition-ordinary-ladder';
import type { RoomDef } from '../world/room';

export function ordinaryLadderArchitecture(room:RoomDef):((c:CanvasRenderingContext2D)=>void)|undefined {
  if(!isAuthoredOrdinaryLadder(room))return undefined;
  return c=>{
    const [l,r]=ORDINARY_LADDER_LAYOUT.chute;
    // The drop shaft's inward flap is visible underneath the top frame.
    // The ordinary climb beside it has no second ceiling or false exit.
    for(let x=l;x<=r;x++){
      const px=x*TILE;
      c.fillStyle='#352d37';c.fillRect(px,0,TILE,4);
      c.fillStyle='#7c665d';c.fillRect(px+1,1,TILE-2,1);
      c.fillStyle='#aa9271';c.fillRect(px+2,5,2,2);c.fillRect(px+TILE-4,5,2,2);
    }
  };
}
