import type {RouteGuidanceMode} from '../game/route-guidance';
import type {SaveData} from '../game/save';
import {fifthHint,fifthNote,fifthStage} from './expedition-rating';
import {stoneHint,stoneNote,stoneStage} from './expedition-stone';
import {waterlineHint,waterlineNote,waterlineStage} from './expedition-waterline';
import {fannJournalGuidance} from './expedition-fann-journal';
import {sharifJournalGuidance} from './expedition-sharif-journal';
import {yarnJournalGuidance} from './expedition-yarn-quest';

const live=(stage:string)=>stage==='active'||stage==='return';

/** Opt-in guidance in the affected places only; not a global side-quest tracker. */
function localErrand(s:SaveData,room:string){
  if((room==='c_night_yard'||room==='c_rating_scan')&&live(fifthStage(s)))return 'rating';
  if((room==='r_market'||room==='r_clay'||room==='r_ash'||room==='r_rest')&&live(stoneStage(s)))return 'stone';
  if((room==='l_pier'||room==='l_rock'||room==='l_spy')&&live(waterlineStage(s)))return 'waterline';
  return null;
}

export function hasLocalErrandGuidance(s:SaveData,room:string):boolean{
  return localErrand(s,room)!==null||newJournalGuidance(s,room,'hints')!==null;
}

function newJournalGuidance(s:SaveData,room:string,mode:RouteGuidanceMode):string|null{
  if(room.startsWith('k_trail_')||room==='k_bats'||room==='c_teahouse')return fannJournalGuidance(s,room,mode);
  if(room==='k_sharif_arch'||room==='k_sharif_shop')return sharifJournalGuidance(s,room,mode);
  if(room==='a_wool'||room==='a_shears'||room==='a_camp')return yarnJournalGuidance(s,room,mode);
  return null;
}
export function requestedErrandGuidance(s:SaveData,room:string,mode:RouteGuidanceMode):string|null{
  if(mode==='explore')return null;
  const which=localErrand(s,room);
  if(which==='rating')return mode==='help'?fifthHint(s):fifthNote(s);
  if(which==='stone')return mode==='help'?stoneHint(s):stoneNote(s);
  if(which==='waterline')return mode==='help'?waterlineHint(s):waterlineNote(s);
  return newJournalGuidance(s,room,mode);
}
