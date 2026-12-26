import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {courtCacheHasSlip} from '../story/expedition-court-cache-reward';
import {windCacheJournalEntry} from './wind-cache-journal';
import {shiftLanternJournalEntry} from './shift-lantern-journal';

const WORDS={
 ru:{title:'Расписка о ремонте',detail:'Стена Хисора'},
 tg:{title:'Санади таъмир',detail:'Девори Ҳисор'},
 en:{title:'Repair slip',detail:'Hisor wall'},
} as const;
type JournalSave=Pick<SaveData,'flags'|'collected'>;
export function courtCacheJournalEntry(save:JournalSave,nativeExpedition:boolean,lang:Lang){
 return nativeExpedition&&courtCacheHasSlip(save)?WORDS[lang]:null;
}

/** Keep the legacy two cards and layout until repair slip is actually owned.
 * Then fit up to three existing keepsakes in a dedicated lower band. */
export const COURT_KEEPSAKE_BAND={x:24,y:212,w:140,h:24,step:146,titleY:214,detailY:225} as const;
export function courtKeepsakeCards(save:JournalSave,nativeExpedition:boolean,lang:Lang){
 const slip=courtCacheJournalEntry(save,nativeExpedition,lang);
 if(!slip)return null;
 const cards=[
   {id:'guides' as const,words:windCacheJournalEntry(save,nativeExpedition,lang)},
   {id:'lantern' as const,words:shiftLanternJournalEntry(save,nativeExpedition,lang)},
   {id:'repair' as const,words:slip},
 ];
 return cards.flatMap(card=>card.words?[{id:card.id,...card.words}]:[])
  .map((card,i)=>({...card,x:COURT_KEEPSAKE_BAND.x+i*COURT_KEEPSAKE_BAND.step}));
}
