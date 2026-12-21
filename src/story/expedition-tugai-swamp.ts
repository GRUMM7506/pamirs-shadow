import {SURVEY as Q} from '../world/tugai-survey';

export const SWAMP_SURVEY_RECAP=[
  'Сухой берег отмечен на карте. Гнёзда оставили в камышах.',
  'Соҳили хушк дар харита қайд шуд. Лонаҳо дар қамиш монданд.',
  'The dry bank is on the map. The nests were left in the reeds.',
] as const;

/** Read the same observations and historical completion; never credit new survey progress here. */
export function swampSurveyRecorded(flags:Readonly<Record<string,number>>):boolean{
  return flags[Q.quest]===2||[Q.quest,Q.bridge,Q.reeds,Q.route].every(key=>(flags[key]??0)>0);
}
