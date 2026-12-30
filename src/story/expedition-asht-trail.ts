import type {Lang} from '../game/settings';

export const ASHT_TRAIL_FIELD_NOTE={
  text:'На кольях остались клочья шерсти. Утром здесь прогнали отару.',
  textTg:'Дар сутунчаҳои чӯбин пашм мондааст. Субҳ рамаро аз ин ҷо гузаронданд.',
  textEn:'Wool caught on the posts. The flock came through here this morning.',
} as const;

/** Feedback from the original trail lamb, not another errand or a route hint. */
export function ashtTrailLambNote(lang:Lang,count:number,total:number):string{
  if(count>=total)return lang==='tg'?'Тамоми рама боз якҷост.':lang==='en'?'The whole flock is together again.':'Вся отара снова вместе.';
  return lang==='tg'?`Барра ба рама баргашт: ${count} аз ${total}.`:
    lang==='en'?`The lamb is back with the flock: ${count} of ${total}.`:
      `Ягнёнок снова со стадом: ${count} из ${total}.`;
}
