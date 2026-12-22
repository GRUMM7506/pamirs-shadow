import {isAuthoredSurveyLookout} from './expedition-survey-lookout';
import {previewPassages} from './preview-passages';
import type {RoomDef} from './room';
import {isAuthoredSurveyFork,SURVEY_FORK_NORTH_GATE} from './tugai-survey-fork-route';

/** Check both physical faces and their canonical observations gate, not just installed room IDs. */
export function surveyForkLookoutLinked(fork:RoomDef|undefined,sight:RoomDef|undefined):boolean{
  if(!fork||!sight||!isAuthoredSurveyFork(fork)||!isAuthoredSurveyLookout(sight)||
    fork.x-sight.x!==1||fork.y-sight.y!==4)return false;
  const exact=(gates:string[])=>gates.length===1&&gates[0]===SURVEY_FORK_NORTH_GATE;
  return previewPassages(fork,sight,0,-1).some(exact)&&previewPassages(sight,fork,1,4).some(exact);
}
