import { TILE } from '../config';
import type { RoomDef } from './room';

export const MINE_HATCH_FLAG='k_hatch';
export const MINE_YARD_RULE='all:boss:dark,k_hatch,c_rating_wheel';

export const MINE_HATCH={x:44,y:5} as const;
export const MINE_CACHE={
  letter:{x:54,y:80,id:'let_spelunker'},
  purse:{x:56,y:80,key:'coins:k_exit:23,14',amount:15},
  zone:{x:52,y:79,w:6,h:2,key:'secret:k_exit:18,13'},
} as const;

export const isAuthoredMine = (room:RoomDef):boolean =>
  room.id==='k_exit' && room.x===0 && room.y===7 && room.footprint?.join('/')==='01/01/11/10/11';

export const mineCacheEntered = (hero:Readonly<{cx:number;cy:number}>):boolean => {
  const {x,y,w,h}=MINE_CACHE.zone;
  return hero.cx>=x*TILE && hero.cx<(x+w)*TILE && hero.cy>=y*TILE && hero.cy<(y+h)*TILE;
};
