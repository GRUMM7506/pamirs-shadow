import {TILE} from '../config';
import {VANE_LAYOUT as V,isAuthoredVane} from '../world/vane-route';
import {RIBS_LAYOUT,RIBS_VANE_LANDINGS,isAuthoredAvalancheRibs} from '../world/expedition-avalanche-ribs';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];

export function vaneRouteArchitecture(r:RoomDef,base:Painter):Painter{
  const vane=isAuthoredVane(r);
  const [vl,,vy]=RIBS_LAYOUT.vane;
  const ribs=isAuthoredAvalancheRibs(r)&&tile(r,vl,vy)==='.';
  if(!vane&&!ribs)return base;
  return (c,lights)=>{
    base(c,lights);c.save();
    const fitting=(x:number,y:number,edge:number)=>{
      const px=x*TILE,py=y*TILE;
      c.fillStyle='#363437';c.fillRect(px-4,py+4,8,8);
      c.fillStyle='#575753';c.fillRect(px+edge*2-2,py+4,4,7);
      c.fillStyle='#a48766';c.fillRect(px+edge*2-1,py+6,2,2);
    };
    if(ribs){
      for(const [l,rr,f] of RIBS_VANE_LANDINGS){
        if(tile(r,l,f)==='='&&tile(r,l-1,f+1)==='#')fitting(l,f,1);
        if(tile(r,rr,f)==='='&&tile(r,rr+1,f+1)==='#')fitting(rr+1,f,-1);
      }
    }else{
      const [l,rr]=V.north.span, floor=V.west[2];
      // The two posts end on the real shelf, not in the open fall catch.
      for(const [x,px] of [[l,l*TILE+2],[rr,(rr+1)*TILE-6]] as const){
        if(tile(r,x,floor)!=='#')continue;
        const y=3*TILE; c.fillStyle='#363335';c.fillRect(px,y,4,floor*TILE-y);
        c.fillStyle='#61574f';c.fillRect(px+1,y,1,floor*TILE-y);
        for(const f of V.north.treads)if(tile(r,x,f)==='=')fitting(px/TILE,f,0);
        c.fillStyle='#585654';c.fillRect(px-3,floor*TILE-4,9,4);
      }
      const [out,,edge]=V.low.vane;
      if(tile(r,out,edge)==='.'){
        // Recessed single cleats bolt alternate service treads into actual
        // opposing rock faces rather than implying another free ledge.
        for(const [span,treads] of [[V.service.east,V.service.eastTreads],[V.service.west,V.service.westTreads]] as const){
          const [left,right]=span;
          treads.forEach((f,i)=>{
            const a=i%2===0;
            const side=a?left:right;
            if(tile(r,side,f)==='='&&tile(r,side+(a?-1:1),f+1)==='#')fitting(a?left:right+1,f,a?1:-1);
          });
        }
      }
      for(const [l,rr,f] of V.recovery){
        if(tile(r,l-1,f+1)==='#'&&tile(r,l,f)==='=')fitting(l,f,1);
        if(tile(r,rr+1,f+1)==='#'&&tile(r,rr,f)==='=')fitting(rr+1,f,-1);
      }
    }
    c.restore();
  };
}
