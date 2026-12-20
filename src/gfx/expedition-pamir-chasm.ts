import { TILE } from '../config';
import { isAuthoredPamirChasm, PAMIR_CHASM_LAYOUT, PAMIR_CHASM_TREADS } from '../world/expedition-pamir-chasm';
import type { RoomDef } from '../world/room';
import type { RoomGlow } from './tiles';

export function expeditionPamirChasmArchitecture(room: RoomDef): ((ctx: CanvasRenderingContext2D, glows: RoomGlow[]) => void) | undefined {
  if (!isAuthoredPamirChasm(room)) return undefined;
  return (ctx, glows) => {
    const x = (t:number) => Math.round(t * TILE);
    const beam = (x0:number,y0:number,x1:number,y1:number,w:number, warm=false) => {
      ctx.strokeStyle=warm?'#302533':'#233044';ctx.lineWidth=w;
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
      ctx.strokeStyle=warm?'#755f56':'#566879';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x0-1,y0-1);ctx.lineTo(x1-1,y1-1);ctx.stroke();
    };
    const bolt = (px:number,py:number) => {
      ctx.fillStyle='#232d40';ctx.fillRect(px-2,py-2,5,5);
      ctx.fillStyle='#b6a389';ctx.fillRect(px-1,py-2,2,1);
      ctx.fillStyle='#7e8190';ctx.fillRect(px,py,2,2);
    };
    ctx.save();
    for (const [l,r,f] of PAMIR_CHASM_TREADS) {
      const y=x(f), left=x(l)+5,right=x(r+1)-6;
      if (l >= 79) {
        // Right-hand service stairs are bolted to the tall rock column.
        const footing=x(f > 16 ? 89 : 78), footY=f>16?y+31:y-17;
        beam(f>16?left:right,y+5,footing,footY,4);
        beam(footing,footY-10,footing,footY+10,6);
        bolt(footing,footY);
      } else if(f===9) {
        const footing=x(77);
        beam(left,y+5,footing,y+39,4);
        beam(footing,y+18,footing,y+43,6);
        bolt(footing,y+39);
      } else {
        const floor=x(31),footing=left+4;
        beam(footing,y+4,footing,floor,6,true);
        beam(right,y+4,footing,floor-7,4,true);
        bolt(footing,floor-4);
      }
      bolt(left,y+3);bolt(right,y+3);
    }
    for (const [[tx,ty],[sx,sy]] of [
      [PAMIR_CHASM_LAYOUT.rings[0],[61,20]],
      [PAMIR_CHASM_LAYOUT.rings[1],[77,10]],
      [PAMIR_CHASM_LAYOUT.rings[2],[77,3]],
      [PAMIR_CHASM_LAYOUT.returnRings[0],[78,12]],
      [PAMIR_CHASM_LAYOUT.returnRings[1],[83,5]],
    ] as const) {
      const cx=x(tx+.5),cy=x(ty+.5),anchorX=x(sx),anchorY=x(sy);
      beam(anchorX,anchorY,cx,cy,4,true);
      beam(anchorX,anchorY+13,cx-2,cy,3,true);
      bolt(anchorX,anchorY);bolt(anchorX,anchorY+13);
      ctx.fillStyle='#b8a993'; ctx.fillRect(cx-2,cy-14,4,4);
      glows.push({x:cx,y:cy,r:25,color:'#e5b984',a:.22,flicker:.03});
    }
    // Chalk coloured lip, not a new pickup or an arrow into bedrock.
    const [lx,ly]=PAMIR_CHASM_LAYOUT.launch;
    ctx.fillStyle='#b4c3c8';ctx.fillRect(x(lx)-9,x(ly)-3,18,2);
    ctx.fillStyle='#ece4cf';ctx.fillRect(x(lx)-5,x(ly)-4,9,1);
    ctx.restore();
  };
}
