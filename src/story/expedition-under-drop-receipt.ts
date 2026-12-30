import type {SaveData} from '../game/save';
import {FANN_ROOTS_ROOM,isAuthoredFannRoots,rootsCheckpoint} from '../world/fann-roots';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {ROOTS_DROP_FACE,UNDER_DROP_LAYOUT,UNDER_DROP_ROOM,isAuthoredUnderDrop} from '../world/under-drop-route';

/** The former rectangular Classic route recorded a pair, not a physical seam. */
export const UNDER_DROP_LEGACY_PASS='pass:k_root|x_drop';

export function isUnderDropPair(a:string,b:string):boolean {
  return a===FANN_ROOTS_ROOM&&b===UNDER_DROP_ROOM||a===UNDER_DROP_ROOM&&b===FANN_ROOTS_ROOM;
}

/** Derive exactly the public roomInfos boundary key, only for the actual two veils. */
export function underDropSeamKey(roots:RoomDef|undefined,drop:RoomDef|undefined):string|undefined {
  if(!roots||!drop||!drop.secret||!isAuthoredFannRoots(roots)||!isAuthoredUnderDrop(drop))return;
  const [left,right,y]=ROOTS_DROP_FACE,[l,r,ry]=UNDER_DROP_LAYOUT.roof;
  if(roots.x*CELL_W+left!==drop.x*CELL_W+l||right-left!==r-l||
    roots.y*CELL_H+y+1!==drop.y*CELL_H+ry||
    !Array.from({length:r-l+1},(_,i)=>i).every(i=>roots.rows[y]?.[left+i]==='?'&&drop.rows[ry]?.[l+i]==='?'))return;
  return UNDER_DROP_LEGACY_PASS+'@y'+drop.y+','+(drop.x*CELL_W+(l+r+1)/2);
}

export function underDropPassKnown(flags:Record<string,number>,seam:string|undefined):boolean {
  return !!seam&&((flags[seam]??0)>0||(flags[UNDER_DROP_LEGACY_PASS]??0)>0);
}

export function underDropCheckpoint(s:Pick<SaveData,'flags'|'visited'>,seam:string|undefined):string {
  if(seam&&(s.visited.includes(UNDER_DROP_ROOM)||underDropPassKnown(s.flags,seam)))return UNDER_DROP_ROOM;
  return rootsCheckpoint(s.flags);
}
