/** Interim Classic 169: an explicit comparison fixture, never the public Classic 95 registry. */
import type { RoomDef } from '../room';
import { ASHT } from './asht';
import { CAVES } from './caves';
import { CITY } from './city';
import { HISOR } from './hisor';
import { LAKE } from './lake';
import { PAMIR } from './pamir';
import { RUINS } from './ruins';
import { SHARIF } from './sharif';
import { TUGAI } from './tugai';
import { UNDER } from './under';
import { VARZOB } from './varzob';

export const INTERIM_CLASSIC169: readonly RoomDef[] = [...CITY, ...VARZOB, ...LAKE, ...RUINS, ...CAVES, ...PAMIR, ...HISOR, ...TUGAI, ...ASHT, ...UNDER, ...SHARIF];
