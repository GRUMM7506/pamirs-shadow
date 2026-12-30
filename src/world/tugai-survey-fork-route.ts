import {TILE} from '../config';
import type {RoomDef} from './room';
import {SURVEY as Q} from './tugai-survey';

export const SURVEY_FORK_ROOM='t_survey_fork';
export const SURVEY_FORK_MASK=['11','01','11'] as const;
export const SURVEY_FORK_OBSERVATIONS=[Q.bridge,Q.reeds] as const;
export const SURVEY_FORK_NORTH_GATE='all:'+SURVEY_FORK_OBSERVATIONS.join(',');
export const SURVEY_FORK_LAYOUT={
  lookout:[13,16,0],swamp:[0,6,10],start:[14,4],
  ford:[8,10],brush:[43,22],bank:[23,43],fordWater:[11,12,18,12],
} as const;
export type SurveyForkChoice='ford'|'brush'|'bank';
export const SURVEY_FORK_TREADS=[
  [13,16,2],[12,17,5],[11,18,8],[11,18,11],
  [41,49,11],[40,48,14],[40,49,17],[40,49,20],[40,46,23],
  [40,49,26],[39,47,29],[38,47,32],[37,46,35],[36,45,38],
  [29,41,41],
] as const;

export function isAuthoredSurveyFork(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===SURVEY_FORK_ROOM&&r.x===18&&r.y===9&&r.w===2&&r.h===3&&
    r.footprint?.join('/')===SURVEY_FORK_MASK.join('/');
}
export function surveyForkHasObservations(s:{flags:Record<string,number>}):boolean{
  return SURVEY_FORK_OBSERVATIONS.every(k=>(s.flags[k]??0)>0);
}
export function surveyForkCanMark(s:{flags:Record<string,number>}):boolean{
  return (s.flags[Q.quest]??0)>0&&surveyForkHasObservations(s);
}
export function surveyForkStanding(part:SurveyForkChoice,p:{cx:number;bottom:number;onGround:boolean;inWater:boolean}):boolean{
  const [x,y]=SURVEY_FORK_LAYOUT[part];
  return p.onGround&&!p.inWater&&p.bottom===(y+1)*TILE&&Math.abs(p.cx-(x+.5)*TILE)<20;
}
