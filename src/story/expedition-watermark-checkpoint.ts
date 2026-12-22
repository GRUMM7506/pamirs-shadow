import type {SaveData} from '../game/save';
import {FANN_GALLERY_ROOM,galleryCheckpoint,isAuthoredFannGallery} from '../world/fann-gallery';
import {RESONANCE_LIFT_ROOM} from '../world/resonance-lift-route';
import type {RoomDef} from '../world/room';
import {SHARIF_ARCH_ROOM} from '../world/sharif-arch-route';
import {SILL_LAYOUT,SILL_ROOM,isAuthoredSill} from '../world/sill-route';
import {sharifArchCheckpointReady} from './expedition-sharif-checkpoint';
import {sillPairLinked} from './expedition-sill-pairs';
import {WATERMARK_PURSE,watermarkOpened} from './expedition-watermark';

type SillSave=Pick<SaveData,'room'|'saveId'|'flags'|'visited'|'collected'|'abilities'>;

export function sillCheckpointReady(s:SillSave,sill:RoomDef|undefined,arch:RoomDef|undefined,gallery:RoomDef|undefined):boolean {
  if(!sill||!isAuthoredSill(sill)||
      !(s.visited.includes(SILL_ROOM)||watermarkOpened(s.flags)||s.collected.includes(WATERMARK_PURSE))||
      !s.abilities.includes('double'))return false;
  // A durable local receipt does not supply the kit for either real exit.
  const exit=(s.abilities.includes('dash')&&sillPairLinked(sill,arch,'arch'))||
    (s.abilities.includes('light')&&sillPairLinked(sill,gallery,'gallery'));
  if(!exit)return false;
  const [x,y]=SILL_LAYOUT.start,starts=sill.ents?.filter(e=>e.type==='start');
  return starts?.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&sill.rows[y+1]?.[x]==='#'&&
    sill.rows[y]?.[x]==='.'&&sill.rows[y-1]?.[x]==='.';
}

export function sillCheckpoint(s:SillSave,
  sill:RoomDef|undefined,arch:RoomDef|undefined,gallery:RoomDef|undefined,lift:RoomDef|undefined):string {
  if(sillCheckpointReady(s,sill,arch,gallery))return SILL_ROOM;
  const previousTea=s.saveId===SHARIF_ARCH_ROOM;
  const archReady=sharifArchCheckpointReady(previousTea?{...s,room:SHARIF_ARCH_ROOM}:s,arch,lift);
  if(previousTea&&archReady)return SHARIF_ARCH_ROOM;
  if(gallery&&isAuthoredFannGallery(gallery)&&s.visited.includes(FANN_GALLERY_ROOM)&&galleryCheckpoint(s.flags)===FANN_GALLERY_ROOM)
    return FANN_GALLERY_ROOM;
  if(archReady)return SHARIF_ARCH_ROOM;
  return RESONANCE_LIFT_ROOM; // Delegate to the existing authored Lift/Mirror checkpoint chain.
}
