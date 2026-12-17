import { buildAtlas } from '../atlas';
import { atlas, expedition } from '../expedition-mode';
import { EXPEDITION } from '../expedition';
import type { RoomDef } from '../room';
import { SHARIF } from './sharif';
import { ASHT } from './asht';
import { CAVES } from './caves';
import { CITY } from './city';
import { HISOR } from './hisor';
import { LAKE } from './lake';
import { PAMIR } from './pamir';
import { RUINS } from './ruins';
import { TUGAI } from './tugai';
import { UNDER } from './under';
import { VARZOB } from './varzob';

export const ALL_ROOMS: RoomDef[] = atlas ? buildAtlas(EXPEDITION) : expedition ? EXPEDITION : [...CITY, ...VARZOB, ...LAKE, ...RUINS, ...CAVES, ...PAMIR, ...HISOR, ...TUGAI, ...ASHT, ...UNDER, ...SHARIF];
