import {TILE} from '../config';
import type {RoomDef} from './room';

export const GLACIER_HEART={x:36,y:14,key:'heart:p_glacier:36,8'} as const;
const BACK_SHELF=[32,11.5,44,15] as const;

export function isAuthoredGlacier(room:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return room.id==='p_glacier'&&room.x===10&&room.y===-5&&room.w===2&&room.h===6&&
    room.footprint?.join('/')==='11/10/11/01/01/01';
}

/** The old shard has no beacon through the one-way roof or a solid side. */
export function glacierHeartRevealed(
  player:{cx:number;cy:number},
  map:{solidRect:(x:number,y:number,w:number,h:number)=>boolean},
):boolean {
  const [l,t,r,b]=BACK_SHELF,x=player.cx/TILE,y=player.cy/TILE;
  if(x<l||x>=r||y<t||y>=b)return false;
  const dx=(GLACIER_HEART.x+.5)*TILE-player.cx,dy=(GLACIER_HEART.y+.5)*TILE-player.cy;
  const length=Math.hypot(dx,dy);
  if(length>112)return false;
  const steps=Math.max(1,Math.ceil(length));
  for(let i=0;i<=steps;i++)if(map.solidRect(player.cx+dx*i/steps,player.cy+dy*i/steps,1,1))return false;
  return true;
}
