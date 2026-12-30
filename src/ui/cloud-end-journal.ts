import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {cloudEndTravelReady} from '../story/expedition-cloud-end-route';
import {getRoom} from '../world/world';
const words={
 ru:{tab:'Виды',title:'Оқсукон',detail:'Белые солончаки внизу. Дорога к тёплому чаю.',thanks:'Чайхана над солончаками'},
 tg:{tab:'Манзара',title:'Оқсукон',detail:'Шӯразорҳои сафед дар поён. Роҳ ба сӯи чойи гарм.',thanks:'Чойхона болои шӯразор'},
 en:{tab:'Views',title:'Oqsukon',detail:'White salt flats below. The road to hot tea.',thanks:'Tea house above the salt flats'},
} as const;
export function cloudEndJournalEntry(s:SaveData,native:boolean,lang:Lang){return native&&cloudEndTravelReady(s,getRoom)?words[lang]:null;}
// The optional panorama makes the journal up to seven tabs wide. Short, fully
// localized names fit the existing one-row hit targets even with all finds.
const compactTabs={
 ru:['Фрески','Задания','Люди','Стражи','Итоги'],
 tg:['Нақшҳо','Супориш','Одамон','Посбонон','Натиҷа'],
 en:['Frescoes','Quests','People','Guardians','Summary'],
} as const;
export const cloudEndJournalTabs=(lang:Lang)=>compactTabs[lang];
