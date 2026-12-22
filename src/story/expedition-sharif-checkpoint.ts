import type {SaveData} from '../game/save';
import {FANN_TRAIL} from '../world/fann-trail';
import {RESONANCE_LIFT_LAYOUT,isAuthoredResonanceLift} from '../world/resonance-lift-route';
import {CELL_H,type RoomDef} from '../world/room';
import {SHARIF_ARCH_LAYOUT,SHARIF_ARCH_ROOM,isAuthoredSharifArch} from '../world/sharif-arch-route';

export function sharifArchLinked(arch:RoomDef|undefined,lift:RoomDef|undefined):boolean {
  if(!arch||!lift||!isAuthoredSharifArch(arch)||!isAuthoredResonanceLift(lift)||lift.x+lift.w!==arch.x)return false;
  const [x,top,bottom]=RESONANCE_LIFT_LAYOUT.arch,offset=(arch.y-lift.y)*CELL_H;
  if(lift.rows[bottom+1]?.[x]!=='#'||arch.rows[bottom+1-offset]?.[0]!=='#')return false;
  for(let y=top;y<=bottom;y++)if(lift.rows[y]?.[x]!=='.'||arch.rows[y-offset]?.[0]!=='.')return false;
  return true;
}

function archRestReady(arch:RoomDef|undefined):boolean {
  if(!arch)return false;
  const [x,y]=SHARIF_ARCH_LAYOUT.save,stops=arch.ents?.filter(e=>e.type==='save');
  const stop=stops?.[0];
  // The 10px native sitting shift puts the center over the previous tile.
  return stops?.length===1&&stop?.x===x&&stop.y===y&&(stop.id===undefined||stop.id===SHARIF_ARCH_ROOM)&&
    [x-1,x].every(tx=>arch.rows[y+1]?.[tx]==='#'&&arch.rows[y]?.[tx]==='.'&&arch.rows[y-1]?.[tx]==='.');
}

export function sharifArchTravelReady(visited:readonly string[],arch:RoomDef|undefined,lift:RoomDef|undefined):boolean {
  return visited.includes(SHARIF_ARCH_ROOM)&&sharifArchLinked(arch,lift)&&archRestReady(arch);
}

export function sharifArchCheckpointReady(s:Pick<SaveData,'room'|'saveId'|'flags'|'visited'>,
  arch:RoomDef|undefined,lift:RoomDef|undefined):boolean {
  return sharifArchTravelReady(s.visited,arch,lift)&&
    (s.room===SHARIF_ARCH_ROOM&&s.saveId===SHARIF_ARCH_ROOM||
      [FANN_TRAIL.quest,FANN_TRAIL.chalk,FANN_TRAIL.rim].every(key=>(s.flags[key]??0)>0));
}
