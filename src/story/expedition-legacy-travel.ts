import {CLIFF} from '../world/varzob-cliff';
import {THRESHOLD} from '../world/panjakent-threshold';
import {SOGD_MARKET} from './expedition-market';
import {STONE_SHELTER_ROOM,stoneShelterCheckpoint} from '../world/expedition-stone-shelter';
import {TUGAI_CAMP_ROOM} from '../world/expedition-tugai-camp';
import {tugaiCampCheckpoint} from '../world/survey-camp-seam';
import {glacierShrineReady,glacierLedgeReady} from '../world/pamir-glacier-route';
import {campLedgeSealOpen} from '../world/pamir-camp-route';
import {pamirChasmPeakUnlocked} from '../world/expedition-pamir-chasm';
import {pamirLeopardWon} from '../world/expedition-pamir-peak';

type Progress={flags:Record<string,number>;abilities:readonly string[];bosses:readonly string[];collected:readonly string[]};

/** These six existing tea stops share the exact save-entry prerequisites.
 * A stale imported visit must not sell a trip which loadRoom redirects.
 * Continue still uses the historic safe fallback; no progress is minted.
 * Call only for ordinary Expedition (not Classic, Atlas or Rush).
 */
export function expeditionLegacyTravelReady(id:string,s:Progress):boolean {
  if(id===TUGAI_CAMP_ROOM)return tugaiCampCheckpoint(s)===id;
  if(id===STONE_SHELTER_ROOM)return stoneShelterCheckpoint(s)===id;
  if(id==='p_kishlak')return (s.flags[CLIFF.crossing]??0)>0;
  if(id==='l_guide_inlet')return s.abilities.includes('swim');
  if(id===SOGD_MARKET)return s.abilities.includes('swim')&&
    ((s.flags['boss:nahang']??0)>0||s.bosses.includes('nahang'))&&(s.flags[THRESHOLD.witnessed]??0)>0;
  if(id==='p_camp')return s.abilities.includes('double')||glacierShrineReady(s)||
    glacierLedgeReady(s,s.abilities.includes('hook'))||campLedgeSealOpen(s)||
    pamirChasmPeakUnlocked(s)||pamirLeopardWon(s);
  return true;
}
