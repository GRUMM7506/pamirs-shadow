import { buildAtlas } from '../atlas';
import { atlas, expedition } from '../expedition-mode';
import { isArchive169 } from '../classic-profile';
import { EXPEDITION } from '../expedition';
import { ALL_ROOMS as CLASSIC95 } from '../classic95';
import type { RoomDef } from '../room';
import { INTERIM_CLASSIC169 } from './archive169';

export const ALL_ROOMS: RoomDef[] = atlas ? buildAtlas(EXPEDITION) : expedition ? EXPEDITION : isArchive169() ? [...INTERIM_CLASSIC169] : [...CLASSIC95];
