import { TILE } from '../config';
import { isAuthoredTugaiEdge,TUGAI_EDGE_LAYOUT as a } from '../world/expedition-tugai-edge';
import type { RoomDef } from '../world/room';
import type { RoomGlow } from './tiles';

export function expeditionTugaiEdgeArchitecture(room:RoomDef):((c:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined{
  if(!isAuthoredTugaiEdge(room))return undefined;
  return (c)=>{
    const floor=a.dryBank[2]*TILE,deck=a.high[2]*TILE;
    for(const x of [65.4,73.8]){
      const post=Math.round(x*TILE);
      c.fillStyle='#3f392d';c.fillRect(post-3,deck+3,8,floor-deck-3);
      c.fillStyle='#8d7551';c.fillRect(post-1,deck+4,2,floor-deck-7);
      c.fillStyle='#625547';c.fillRect(post-6,floor-4,14,4);
      c.strokeStyle='#624e36';c.lineWidth=4;c.beginPath();
      c.moveTo(post,deck+31);c.lineTo(post+(x<70?20:-22),deck+3);c.stroke();
      c.fillStyle='#ab8c59';c.fillRect(post-3,deck+8,8,2);
    }
    const mark=a.launch[0]*TILE;
    c.fillStyle='#b5a783';c.fillRect(mark-8,floor-4,17,4);
    c.fillStyle='#d3c196';c.fillRect(mark-3,floor-5,7,2);
  };
}
