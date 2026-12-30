import {TILE} from '../config';
import {T,isSolid} from '../engine/tilemap';
import {ownsTile} from '../world/room';
import {amuletOn,COPPER_GLINT_ID} from './amulets';
import type {Play} from './play';

/** Conservative closed-segment intersection: even a clipped corner of rock or a shutter blocks a cue. */
function intersects(x:number,y:number,dx:number,dy:number,l:number,t:number,r:number,b:number):boolean {
  let lo=0,hi=1;
  for(const [start,delta,min,max] of [[x,dx,l,r],[y,dy,t,b]] as const){
    if(delta===0){if(start<min||start>max)return false;continue;}
    const a=(min-start)/delta,z=(max-start)/delta;
    lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));
    if(lo>hi)return false;
  }
  return true;
}

/** The caller must be a live, already rendered, locally eligible CoinCache.
 * No secret zones, adjacent previews, light emitters or gameplay state participate. */
export function copperCacheVisible(p:Play,x:number,y:number):boolean {
  const v=p.copperDrawView;
  if(!v||!amuletOn(p,COPPER_GLINT_ID)||x-4<v.x||x+4>=v.x+v.w||y-5<v.y||y+1>=v.y+v.h)return false;
  const px=p.player.cx,py=p.player.cy,dx=x-px,dy=y-py;
  if(dx*dx+dy*dy>56*56)return false;
  // Check every tile touched by the actual segment, not just sparse samples;
  // a FAKE tile remains an occluder even after some other alcove has faded.
  const x0=Math.floor((Math.min(px,x)-1e-6)/TILE),x1=Math.floor(Math.max(px,x)/TILE);
  const y0=Math.floor((Math.min(py,y)-1e-6)/TILE),y1=Math.floor(Math.max(py,y)/TILE);
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
    const k=p.map.raw(tx,ty);
    if(ownsTile(p.def,tx,ty)&&!isSolid(k)&&k!==T.FAKE&&k!==T.ONEWAY)continue;
    if(intersects(px,py,dx,dy,tx*TILE,ty*TILE,(tx+1)*TILE,(ty+1)*TILE))return false;
  }
  for(const s of p.map.solids)
    if(s.active&&intersects(px,py,dx,dy,s.x,s.y,s.x+s.w,s.y+s.h))return false;
  return true;
}
