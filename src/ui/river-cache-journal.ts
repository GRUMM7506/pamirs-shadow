import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {riverCacheHasBird} from '../story/expedition-river-cache-route';
import {courtCacheJournalEntry} from './court-cache-journal';
import {windCacheJournalEntry} from './wind-cache-journal';
import {shiftLanternJournalEntry} from './shift-lantern-journal';
const WORDS={ru:{tab:'Находки',title:'Птица из коры',detail:'Гнездо в Тугае'},tg:{tab:'Ёдгориҳо',title:'Парандаи пӯсти дарахт',detail:'Лонаи Туғай'},en:{tab:'Finds',title:'Bark bird',detail:'Nest in the Tugai'}} as const;
type JournalSave=Pick<SaveData,'flags'|'collected'>;
export const riverCacheJournalEntry=(s:JournalSave,native:boolean,lang:Lang)=>native&&riverCacheHasBird(s)?WORDS[lang]:null;
export function riverKeepsakeEntries(s:JournalSave,native:boolean,lang:Lang){const bird=riverCacheJournalEntry(s,native,lang);if(!bird)return null;
 return [
  {id:'guides' as const,words:windCacheJournalEntry(s,native,lang)},
  {id:'lantern' as const,words:shiftLanternJournalEntry(s,native,lang)},
  {id:'repair' as const,words:courtCacheJournalEntry(s,native,lang)},
  {id:'bird' as const,words:bird},
 ].flatMap(a=>a.words?[{id:a.id,title:a.words.title,detail:a.words.detail}]:[]);
}
