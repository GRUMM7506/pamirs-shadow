import {TILE} from '../config';
import {LENS_LAYOUT as L,isAuthoredLens} from '../world/lens-route';
import {STAR_LENS_TREADS,isAuthoredObservatory} from '../world/expedition-observatory';
import {WHISTLE_LENS_TREADS,isAuthoredWindWhistle} from '../world/expedition-wind-whistle';
import type {RoomDef} from '../world/room';
import type {SceneGlow} from './scenery';

type Paint=(c:CanvasRenderingContext2D,lights:SceneGlow[])=>void;
const tile=(r:RoomDef,x:number,y:number)=>r.rows[y]?.[x];

export function opticsShaftArchitecture(r:RoomDef,base?:Paint):Paint|undefined{
  const lens=isAuthoredLens(r);
  const [,lt]=L.whistle.whistle;
  const [sx,,sy]=L.star.star;
  const whistle=isAuthoredWindWhistle(r)&&tile(r,0,lt)==='.';
  const star=isAuthoredObservatory(r)&&tile(r,sx,sy)==='.';
  if(!lens&&!star&&!whistle)return base;
  return (c,lights)=>{
    base?.(c,lights);c.save();
    const support=(l:number,right:number,f:number)=>{
      for(const [x,d] of [[l,-1],[right,1]] as const){
        if(tile(r,x,f)!=='='||tile(r,x+d,f+1)!=='#')continue;
        const x0=(x+(d>0?1:0))*TILE,y=f*TILE;
        c.fillStyle='#303935';c.fillRect(x0-(d>0?10:2),y+3,12,6);
        c.fillStyle='#525b57';c.fillRect(x0-(d>0?6:1),y+5,7,6);
        c.fillStyle='#aa8d66';c.fillRect(x0-(d>0?4:0),y+7,2,2);
      }
    };
    if(lens){
      const {x,y,w,dy}=L.cabin;
      for(const [col,d] of [[x,-1],[x+w-1,1]] as const){
        for(let f=y+dy-1;f<y;f++){
          if(tile(r,col,f)!=='.'||tile(r,col+d,f)!=='#')continue;
          const px=(col+(d>0?1:0))*TILE+(d>0?-5:0),py=f*TILE;
          c.fillStyle='#273435';c.fillRect(px,py,5,TILE);
          c.fillStyle='#536567';c.fillRect(px+2,py,1,TILE);
          if(f%6===0){c.fillStyle='#726354';c.fillRect(px-2,py+9,9,4);}
        }
      }
      for(const [l,right,f] of [...L.frame.boards,...L.starTreads])support(l,right,f);
    }
    const rearPost=(x:number,top:number,feet:number)=>{
      const px=x*TILE+5,y=top*TILE;
      c.fillStyle='#303439';c.fillRect(px,y,5,(feet-top)*TILE);
      c.fillStyle='#564d45';c.fillRect(px+1,y,2,(feet-top)*TILE);
      c.fillStyle='#66625a';c.fillRect(px-3,feet*TILE-4,11,4);
    };
    if(star){
      // The middle run crosses the existing open chamber: rear uprights
      // reach the Observatory's actual deck rather than floating by each tread.
      for(const x of [43,46])if(tile(r,x,43)==='='&&tile(r,x===43?42:47,19)==='#')rearPost(x,20,43);
      for(const f of STAR_LENS_TREADS)support(43,46,f);
    }
    if(whistle){
      for(const x of [8,14])if(tile(r,x,10)==='='&&tile(r,x,28)==='#')rearPost(x,10,28);
      for(const [l,right,f] of WHISTLE_LENS_TREADS)support(l,right,f);
    }
    c.restore();
  };
}
