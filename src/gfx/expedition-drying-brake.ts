import {TILE} from '../config';
import {BRAKE_LAYOUT as B,isAuthoredBrake} from '../world/brake-route';
import {isAuthoredAvalancheRibs,RIBS_BRAKE_LANDINGS,RIBS_LAYOUT} from '../world/expedition-avalanche-ribs';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Painter=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];

export function brakeRouteArchitecture(r:RoomDef,base:Painter):Painter{
  const brake=isAuthoredBrake(r);
  const [left,,sill]=RIBS_LAYOUT.brake;
  const ribs=isAuthoredAvalancheRibs(r)&&tile(r,left,sill)==='.';
  if(!brake&&!ribs)return base;
  const spans:readonly (readonly [number,number,number])[]=ribs?RIBS_BRAKE_LANDINGS:
    [...B.north.treads.map(f=>[...B.north.span,f] as const),...B.steps.treads.map(f=>[...B.steps.span,f] as const)];
  return (c,lights)=>{
    base(c,lights);
    c.save();
    // Show the steel seat only where the actual wooden tread meets rock.
    // No painted rungs inside the locked mechanism or the sealed Low seam.
    for(const [l,right,f] of spans){
      for(const [x,side] of [[l,-1],[right,1]] as const){
        if(tile(r,x,f)!=='='||tile(r,x+side,f+1)!=='#')continue;
        const seam=(x+(side>0?1:0))*TILE, y=f*TILE;
        c.fillStyle='#293235';c.fillRect(seam-(side>0?11:2),y+3,13,5);
        c.fillStyle='#586064';c.fillRect(seam-(side>0?5:1),y+4,6,8);
        c.fillStyle='#9d8466';c.fillRect(seam-(side>0?4:0),y+6,2,2);
      }
    }
    c.restore();
  };
}
