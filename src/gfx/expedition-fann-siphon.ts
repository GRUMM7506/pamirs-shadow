import { TILE } from '../config';
import { SIPHON_LAYOUT } from '../world/expedition-fann-siphon';
import { FANN_DRAIN_LAYOUT } from '../world/expedition-fann-drain';
import { isAuthoredFannSiphon } from '../world/fann-siphon';
import type { RoomDef } from '../world/room';

type C = CanvasRenderingContext2D;
const t = TILE;

function rim(c:C,x:number,y:number,width:number) {
  const px=x*t,py=y*t,w=width*t;
  for(const left of [px-6,px+w]){
    c.fillStyle='#332a41';c.fillRect(left,py,6,7);
    c.fillStyle='#847386';c.fillRect(left+1,py,4,2);
    c.fillStyle='#a69783';c.fillRect(left+2,py+3,1,2);
  }
}

export function siphonApproachArchitecture(room:RoomDef,c:C) {
  for(const [l,r,y] of [FANN_DRAIN_LAYOUT.siphon,FANN_DRAIN_LAYOUT.siphonShaft]){
    if(room.rows[y]?.[l]!=='.')continue;
    rim(c,l,y,r-l+1);
  }
}

export function fannSiphonArchitecture(room:RoomDef): ((c:C)=>void)|undefined {
  if(!isAuthoredFannSiphon(room))return undefined;
  return c=>{
    const s=SIPHON_LAYOUT;
    rim(c,s.roof[0],0,s.roof[1]-s.roof[0]+1);
    for(const b of [s.east,s.west]){
      const [l,y,r]=b.water;
      for(const x of [l-1,r+1]){
        c.fillStyle='#645970';c.fillRect(x*t+5,(y-1)*t+5,7,8);
        c.fillStyle='#a7989b';c.fillRect(x*t+6,(y-1)*t+5,5,1);
      }
      for(const x of [b.roof[0],b.roof[2]]){
        const px=x*t+6,py=11*t+5;
        c.fillStyle='#645875';c.fillRect(px,py,5,11);
        c.fillStyle='#aaa0b4';c.fillRect(px+1,py+2,2,7);
      }
    }
    // Siphon's wet throat ends at the gauge; the patched service pipe guides the dry inspection walk.
    c.fillStyle='#3a2c42';c.fillRect(0,7*t+3,50*t+3,6);
    c.fillStyle='#685971';c.fillRect(0,7*t+4,50*t+3,1);
    for(const k of [5,12,18,25,32,39,46]){
      const p=k*t;
      c.fillStyle='#292236';c.fillRect(p-2,7*t,6,11);
      c.fillStyle='#9b7c72';c.fillRect(p,7*t+1,1,8);
    }
    const x=50*t+3,y=9*t;
    c.fillStyle='#2e2638';c.fillRect(x,y-39,13,51);
    c.fillStyle='#66606d';c.fillRect(x+2,y-37,2,45);
    c.fillStyle='#a08573';c.fillRect(x+4,y-30,7,1);c.fillRect(x+4,y-3,7,2);
    c.fillStyle='#b6a0a0';c.fillRect(x+2,y,3,2);
  };
}
