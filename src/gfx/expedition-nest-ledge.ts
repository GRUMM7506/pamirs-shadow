import {TILE} from '../config';
import {LOW_LAYOUT as L,isAuthoredLow} from '../world/low-route';
import {isAuthoredBrake} from '../world/brake-route';
import {EAGLE_LOW_TREADS,isAuthoredEagleNest} from '../world/expedition-eagle-nest';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];
type Rail={readonly x:number;readonly y:number;readonly w:number;readonly dy:number};

function rail(c:CanvasRenderingContext2D,r:RoomDef,a:Rail){
  for(const [col,side] of [[a.x,-1],[a.x+a.w-1,1]] as const){
    for(let f=a.y+a.dy-1;f<a.y;f++){
      if(tile(r,col,f)!=='.'||tile(r,col+side,f)!=='#')continue;
      const px=(col+(side>0?1:0))*TILE+(side>0?-5:0),py=f*TILE;
      c.fillStyle='#303537';c.fillRect(px,py,5,TILE);
      c.fillStyle='#556468';c.fillRect(px+2,py,1,TILE);
      if(f%5===0){
        c.fillStyle='#655246';c.fillRect(px-2,py+8,9,4);
        c.fillStyle='#a38768';c.fillRect(px+2,py+9,2,2);
      }
    }
  }
}

export function nestLedgeArchitecture(r:RoomDef,base:Paint):Paint{
  const low=isAuthoredLow(r);
  const brake=isAuthoredBrake(r)&&tile(r,L.brake.brake[0],L.brake.brake[2])==='.';
  const eagle=isAuthoredEagleNest(r)&&tile(r,L.eagle.eagle[0],L.eagle.eagle[2])==='.';
  if(!low&&!brake&&!eagle)return base;
  return (c,lights)=>{
    base(c,lights);c.save();
    if(low){rail(c,r,L.upper);rail(c,r,L.lower);}
    if(brake)rail(c,r,L.brakeCabin);
    if(eagle)for(const [l,rr,f] of EAGLE_LOW_TREADS){
      for(const [x,d] of [[l,-1],[rr,1]] as const){
        if(tile(r,x,f)!=='='||tile(r,x+d,f+1)!=='#')continue;
        const px=(x+(d>0?1:0))*TILE,y=f*TILE;
        c.fillStyle='#343c3c';c.fillRect(px-(d>0?9:2),y+3,11,6);
        c.fillStyle='#726451';c.fillRect(px-(d>0?5:1),y+5,6,7);
        c.fillStyle='#ac8e6a';c.fillRect(px-(d>0?3:0),y+7,2,2);
      }
    }
    c.restore();
  };
}
