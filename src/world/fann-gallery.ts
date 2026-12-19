import type { RoomDef } from './room';
import { publicNames, SOGD_NAMES } from './sogd-names';

export const FANN_GALLERY_ROOM = 'k_fann_gallery';
export const FANN_GALLERY_MASK = ['0110', '0111', '1100', '0110'] as const;
export type GalleryEchoRole = 'caller' | 'keeper' | 'traveler';

export function galleryRole(x: unknown): x is GalleryEchoRole {
  return x === 'caller' || x === 'keeper' || x === 'traveler';
}

export function isAuthoredFannGallery(def: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return def.id === FANN_GALLERY_ROOM && def.w === 4 && def.h === 4 &&
    def.footprint?.join('/') === FANN_GALLERY_MASK.join('/');
}

export function galleryCheckpoint(flags: Record<string, number>): string {
  return publicNames(flags) ? FANN_GALLERY_ROOM : SOGD_NAMES.room;
}
