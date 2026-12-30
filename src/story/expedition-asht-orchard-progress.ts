import type {SaveData} from '../game/save';
import {ASHT_ORCHARD_LAMB,ASHT_ORCHARD_PURSES,ASHT_ORCHARD_ROOM} from '../world/asht-orchard-route';
import {ashtPastureCheckpoint} from '../world/asht-pasture-route';

export function ashtOrchardCheckpoint(save:Pick<SaveData,'visited'|'collected'|'flags'>):string {
  const proved=save.visited.includes(ASHT_ORCHARD_ROOM)||(save.flags[ASHT_ORCHARD_LAMB]??0)>0||
    ASHT_ORCHARD_PURSES.some(purse=>save.collected.includes(purse.key));
  return proved?ASHT_ORCHARD_ROOM:ashtPastureCheckpoint(save);
}
