import { TILE } from '../config';
import { isAuthoredPamirPeak, PAMIR_PEAK_LAYOUT as a, PAMIR_PEAK_TREADS } from '../world/expedition-pamir-peak';
import type { RoomDef } from '../world/room';
import type { RoomGlow } from './tiles';

// Only the late shaft that actually links back to Camp, not the boss route.
export const PEAK_CAMP_BRACES=[
  [46,31,50,32],[43,29,39,30],[47,26,50,27],[43,23,39,24],[47,20,50,21],
] as const;

export function expeditionPamirPeakArchitecture(d: RoomDef): ((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined {
  if(!isAuthoredPamirPeak(d))return undefined;
  return (ctx,glows)=>{
    const x=(tx:number)=>Math.round(tx*TILE);
    const beam=(px:number,py:number,qx:number,qy:number,width:number,wood=false)=>{
      ctx.lineWidth=width;ctx.strokeStyle=wood?'#302a35':'#232e40';
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(qx,qy);ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle=wood?'#8c685e':'#667d90';
      ctx.beginPath();ctx.moveTo(px-1,py-1);ctx.lineTo(qx-1,qy-1);ctx.stroke();
    };
    const rivet=(px:number,py:number)=>{
      ctx.fillStyle='#322936';ctx.fillRect(px-2,py-2,5,5);
      ctx.fillStyle='#b9a69a';ctx.fillRect(px,py-1,2,1);
    };
    ctx.save();
    const floor=x(a.floor), jamb=x(a.eastShutter);
    beam(jamb-4,x(5),jamb-4,floor,7);beam(jamb+20,x(5),jamb+20,floor,7);
    beam(jamb-4,x(6),jamb+20,x(6),8);
    rivet(jamb-4,x(7));rivet(jamb+20,x(7));
    // A strip in the real floor tells where combat begins, away from the shutter.
    ctx.fillStyle='#6d818c';ctx.fillRect(x(a.wakeRight)-11,floor-3,22,3);
    ctx.fillStyle='#d8d3c4';ctx.fillRect(x(a.wakeRight)-7,floor-4,14,2);
    const lamp=(tx:number,ty:number,color:string)=>{
      const px=x(tx),py=x(ty);
      ctx.fillStyle='#273043';ctx.fillRect(px-4,py-10,9,13);
      ctx.fillStyle='#a88a70';ctx.fillRect(px-5,py-9,11,2);
      ctx.fillStyle=color;ctx.fillRect(px-2,py-6,5,7);
      ctx.fillStyle='#fff1ca';ctx.fillRect(px-1,py-5,2,5);
      glows.push({x:px,y:py-3,r:40,color,a:.29,flicker:.03});
    };
    lamp(158,8,'#e8b581');lamp(173,11,'#e5b681');
    for(const [l,r,f] of [a.highLeft,a.highRight]){
      const y=x(f),left=x(l)+7,right=x(r+1)-8;
      beam(left,y+3,left,floor,5,true);beam(right,y+3,right,floor,5,true);
      beam(left,y+5,right,floor-5,4,true);rivet(left,y+3);rivet(right,y+3);
    }
    const [campX,,campY]=a.camp;
    if(d.rows[campY]?.[campX]==='.'){
      for(const [tread,f,socket,rock] of PEAK_CAMP_BRACES){
        if(d.rows[f]?.[tread]!=='='||d.rows[rock]?.[socket]!=='#')continue;
        const t=x(tread+.5),fY=x(f)+6,s=x(socket+(socket<tread?1:0)),sY=x(rock+.45);
        ctx.lineWidth=4;ctx.strokeStyle='#373441';
        ctx.beginPath();ctx.moveTo(t,fY);ctx.lineTo(s,sY);ctx.stroke();
        ctx.lineWidth=1;ctx.strokeStyle='#61565f';
        ctx.beginPath();ctx.moveTo(t,fY);ctx.lineTo(s,sY);ctx.stroke();
        ctx.fillStyle='#4c4752';ctx.fillRect(t-5,fY-4,11,5);
        ctx.fillStyle='#55545f';ctx.fillRect(s-2,sY-4,4,8);
      }
    }
    // The return stairs are omitted completely from the unpaired stone variant.
    if(d.rows[a.chasm[2]]?.[a.chasm[0]]==='.'){
      const bracket=x(171);
      for(const [l,r,f] of PAMIR_PEAK_TREADS){
        const yy=x(f),left=x(l)+6,right=x(r+1)-6;
        beam(left,yy+3,bracket,yy+20,4);
        beam(bracket,yy+12,bracket,yy+26,6);
        rivet(bracket,yy+20);rivet(right,yy+3);
      }
      beam(bracket,x(20)-11,x(169),x(20)-11,4,true);
      lamp(169,20,'#e0af7a');
    }
    ctx.restore();
  };
}
