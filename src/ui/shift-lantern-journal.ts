import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {shiftEndHasLantern} from '../story/expedition-shift-end-route';

/** A collected object, not another route marker or a completion category. */
export const SHIFT_LANTERN_JOURNAL={x:244,y:205,w:210,h:23,textX:275,titleY:208,detailY:218,iconX:258,iconY:217} as const;
const WORDS={
 ru:{title:'Фонарь смены',detail:'Находка из штольни'},
 tg:{title:'Чароғи навбат',detail:'Ёдгорӣ аз нақб'},
 en:{title:'Shift lantern',detail:'Mine keepsake'},
} as const;
export function shiftLanternJournalEntry(save:Pick<SaveData,'flags'|'collected'>,nativeExpedition:boolean,lang:Lang){
 return nativeExpedition&&shiftEndHasLantern(save)?WORDS[lang]:null;
}
