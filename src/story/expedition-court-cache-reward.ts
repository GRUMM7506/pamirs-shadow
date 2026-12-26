import type {SaveData} from '../game/save';
import {RIM_COURT_CACHE_RECEIPT} from '../world/court-rim-cache-route';

/** An independent keepsake, neither an amulet nor a quest/secret counter. */
export const COURT_CACHE_SLIP_KEY='find:rim_court_cache:repair_slip';
export const COURT_CACHE_COINS=55;
export const courtCachePaid=(s:Pick<SaveData,'flags'>)=>s.flags[RIM_COURT_CACHE_RECEIPT]===1;
export const courtCacheHasSlip=(s:Pick<SaveData,'flags'|'collected'>)=>courtCachePaid(s)&&Array.isArray(s.collected)&&s.collected.includes(COURT_CACHE_SLIP_KEY);
