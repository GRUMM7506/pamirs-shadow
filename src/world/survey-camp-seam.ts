import { POST_BASKET_FLAG } from './expedition-post-basket';
import { isAuthoredSurveyLookout,SURVEY_LOOKOUT_CAMP_GATE,SURVEY_LOOKOUT_LAYOUT,SURVEY_LOOKOUT_ROOM,surveyLookoutCheckpoint } from './expedition-survey-lookout';
import { isAuthoredTugaiCamp,TUGAI_CAMP_LAYOUT,TUGAI_CAMP_ROOM } from './expedition-tugai-camp';
import { CELL_H,type RoomDef } from './room';
import { SURVEY as Q } from './tugai-survey';

export const SURVEY_CAMP_RETURN='tugai:camp-lookout-return';
type Rule=typeof SURVEY_LOOKOUT_CAMP_GATE|typeof SURVEY_CAMP_RETURN;

export function isSurveyCampRule(value:string):value is Rule {
  return value===SURVEY_LOOKOUT_CAMP_GATE||value===SURVEY_CAMP_RETURN;
}

export function surveyCampPasses(rule:Rule,hasFlag:(key:string)=>boolean):boolean {
  return hasFlag(Q.quest)||(rule===SURVEY_LOOKOUT_CAMP_GATE&&hasFlag(POST_BASKET_FLAG));
}

export function surveyCampRule(from:RoomDef,to:RoomDef,dir:'l'|'r'|'u'|'d',y:number):Rule|null {
  const left=dir==='l';
  if(!left&&dir!=='r')return null;
  const lookout=left?from:to,camp=left?to:from;
  if(!isAuthoredSurveyLookout(lookout)||!isAuthoredTugaiCamp(camp)||
    camp.x+camp.w!==lookout.x||camp.y!==lookout.y+1||
    !camp.ents?.some(e=>e.type==='tugaiSurvey'&&e.part==='arzu'))return null;
  const [lx,lt,lb]=SURVEY_LOOKOUT_LAYOUT.west,[cx,ct,cb]=TUGAI_CAMP_LAYOUT.lookout;
  const ly=left?y:y+(camp.y-lookout.y)*CELL_H,cy=left?y+(lookout.y-camp.y)*CELL_H:y;
  if(ly<lt||ly>lb||cy<ct||cy>cb||lookout.rows[ly]?.[lx]!=='.'||camp.rows[cy]?.[cx]!=='.')return null;
  return left?SURVEY_LOOKOUT_CAMP_GATE:SURVEY_CAMP_RETURN;
}

export function tugaiCampCheckpoint(s:Parameters<typeof surveyLookoutCheckpoint>[0]):string{
  const prior=surveyLookoutCheckpoint(s,true);
  return prior===SURVEY_LOOKOUT_ROOM?TUGAI_CAMP_ROOM:prior;
}
