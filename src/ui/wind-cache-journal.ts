import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {windCacheHasPatch} from '../story/expedition-wind-cache-route';

/** Guide keepsake is independent of quest, amulet, and secret totals. */
export const WIND_CACHE_JOURNAL={x:24,y:212,w:198,h:24,textX:55,titleY:214,detailY:224,iconX:38,iconY:224} as const;
const WORDS={
 ru:{title:'Нашивка проводников',detail:'Находка под снегом'},
 tg:{title:'Нишони роҳбаладон',detail:'Ёдгорӣ аз зери барф'},
 en:{title:"Guides' patch",detail:'Keepsake beneath the snow'},
} as const;
export function windCacheJournalEntry(save:Pick<SaveData,'flags'|'collected'>,nativeExpedition:boolean,lang:Lang){
 return nativeExpedition&&windCacheHasPatch(save)?WORDS[lang]:null;
}
