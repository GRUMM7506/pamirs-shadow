import type {SaveData} from '../game/save';
import {ASHT_FOLD_HEART,ASHT_FOLD_LAMB,ASHT_FOLD_ROOM,ashtFoldKhurshedWon} from '../world/asht-fold-route';
import {ashtOrchardCheckpoint} from './expedition-asht-orchard-progress';

export function ashtFoldCheckpoint(s:Pick<SaveData,'flags'|'bosses'|'visited'|'collected'>):string {
  return s.visited.includes(ASHT_FOLD_ROOM)||s.collected.includes(ASHT_FOLD_HEART)||
    (s.flags[ASHT_FOLD_LAMB]??0)>0||ashtFoldKhurshedWon(s)?ASHT_FOLD_ROOM:ashtOrchardCheckpoint(s);
}
