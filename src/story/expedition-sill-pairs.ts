import { isAuthoredFannGallery,FANN_GALLERY_ROOM } from '../world/fann-gallery';
import { CELL_H,CELL_W,type RoomDef } from '../world/room';
import { isAuthoredSharifArch,SHARIF_ARCH_ROOM } from '../world/sharif-arch-route';
import { isAuthoredSill,SILL_ARCH_GATE,SILL_GALLERY_GATE,SILL_LAYOUT,SILL_ROOM } from '../world/sill-route';

export type SillBranch='arch'|'gallery';
const same=(room:RoomDef,x:number,y:number,w:number,h:number,flag:string)=>{
  const at=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y);
  return at?.length===1&&at[0]?.flag===flag&&(at[0].w??1)===w&&at[0].h===h;
};

/** Look for the other physical mouth, not just a room ID or a save address. */
export function sillPairLinked(sill:RoomDef|undefined,other:RoomDef|undefined,branch:SillBranch):boolean {
  if(!sill||!other||!isAuthoredSill(sill))return false;
  if(branch==='arch'){
    if(!isAuthoredSharifArch(other))return false;
    const [ax,at,ab]=SILL_LAYOUT.arch.arch,[sx,st,sb]=SILL_LAYOUT.arch.sill;
    if(other.x*CELL_W+ax+1!==sill.x*CELL_W+sx||other.y*CELL_H+at!==sill.y*CELL_H+st||
        ab-at!==sb-st||other.rows[ab+1]?.[ax]!=='#'||sill.rows[sb+1]?.[sx]!=='#')return false;
    for(let i=0;i<=ab-at;i++)if(other.rows[at+i]?.[ax]!=='.'||sill.rows[st+i]?.[sx]!=='.')return false;
    return same(other,ax,at,1,ab-at+1,SILL_ARCH_GATE)&&same(sill,sx,st,1,sb-st+1,SILL_ARCH_GATE);
  }
  if(!isAuthoredFannGallery(other))return false;
  const [al,ar,ay]=SILL_LAYOUT.gallery.gallery,[sl,sr,sy]=SILL_LAYOUT.gallery.sill;
  if(other.x*CELL_W+al!==sill.x*CELL_W+sl||other.y*CELL_H+ay+1!==sill.y*CELL_H+sy||ar-al!==sr-sl)return false;
  for(let i=0;i<=ar-al;i++)if(other.rows[ay]?.[al+i]!=='.'||sill.rows[sy]?.[sl+i]!=='.')return false;
  return same(other,al,ay,ar-al+1,1,SILL_GALLERY_GATE)&&same(sill,sl,sy,sr-sl+1,1,SILL_GALLERY_GATE);
}

export function sillPairBranch(from:RoomDef,to:RoomDef):SillBranch|null {
  if(from.id!==SILL_ROOM&&to.id!==SILL_ROOM)return null;
  const id=from.id===SILL_ROOM?to.id:from.id;
  return id===SHARIF_ARCH_ROOM?'arch':id===FANN_GALLERY_ROOM?'gallery':null;
}

/** The body has already crossed according to native Play logic. Check the
 * local half of that specific pair; no blanket flag or skill grants a door. */
export function sillCrossingMatches(from:RoomDef,to:RoomDef,branch:SillBranch,dir:'l'|'r'|'u'|'d',x:number,y:number):boolean {
  const fromSill=from.id===SILL_ROOM;
  if(!sillPairLinked(fromSill?from:to,fromSill?to:from,branch))return false;
  if(branch==='arch'){
    const [,top,bottom]=SILL_LAYOUT.arch[fromSill?'sill':'arch'];
    return dir===(fromSill?'l':'r')&&y>=top&&y<=bottom;
  }
  const [left,right]=SILL_LAYOUT.gallery[fromSill?'sill':'gallery'];
  return dir===(fromSill?'u':'d')&&x>=left&&x<=right;
}
