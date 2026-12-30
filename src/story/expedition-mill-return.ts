import type {Talk} from '../game/lore';
import type {Lang} from '../game/settings';

/** Перевод уже существующей развязки «Последнего помола». Русский текст остаётся в quests.ts. */
const story:Record<string,Partial<Record<Lang,Talk>>>={
  q_mill_return:{
    tg:[
      ['hero','Ғалла хушк аст. Дар халта ду ном навиштаанд. Ранги дастаки одами дуюм тамоман рафтааст.'],
      ['halim','Юсуф. Писарам. Дар Душанбе мехонад. Ман гуфтам, баргард: осиёб ба ҳар ҳол аз ту аст. Ҳатто напурсидам, ки ба ӯ лозим аст ё не.'],
      ['hero','Номашро чаро мондед?'],
      ['halim','Гуфтам, меояду мебинад, мемонад. То он вақт ба ҷои ду кас кор кардам. Чарх ҳам гӯё гуфт: дигар бас.'],
      ['hero','Ордро ба куҷо барам?'],
      ['halim','Ба мардуми назди пул. Бе пул. Ба писарам худам занг мезанам. Мепурсам, ки ҳолаш чӣ хел. На ин ки кай бармегардад.'],
      ['halim','Нони аввалро ҳамин ҷо мемонам. Шояд сари роҳ дарояд. Ҳамин тавр, бе сабаб.'],
    ],
    en:[
      ['hero','The grain\'s dry. There are two names on the sack. On the second handle the paint has worn right off.'],
      ['halim','Yusuf. My son. He\'s studying in Dushanbe. I told him to come back, the mill\'s yours anyway. Never asked if he wanted it.'],
      ['hero','But you kept his name on it?'],
      ['halim','I thought he\'d come, see it and stay. I did both our jobs meanwhile. So the wheel decided it had had enough.'],
      ['hero','Where should the flour go?'],
      ['halim','To the people by the bridge. No charge. And I\'ll call my son myself. I\'ll ask how he is. Not when he\'s coming back.'],
      ['halim','I\'ll leave the first loaf here. In case he drops by. No reason.'],
    ],
  },
  q_mill_after:{
    tg:[
      ['halim','Занг задам. Аввал дар бораи мотор баҳс кардем. Баъд пурсид, ки хӯрок хӯрдаам ё не.'],
      ['halim','Пагоҳ меояд. Моторро меорад. Майлаш, биёрад.'],
    ],
    en:[
      ['halim','I got through. First we argued about the motor. Then he asked if I\'d eaten.'],
      ['halim','He\'s coming tomorrow. He\'s bringing the motor. Fine, let him bring it.'],
    ],
  },
};
export const millTalk=(id:string,lang:Lang):Talk|null=>story[id]?.[lang]??null;
export const millSpeaker=(who:string,lang:Lang):string|undefined=>
  who==='halim'?({ru:'Мельник Халим',tg:'Ҳалими осиёбон',en:'Halim the Miller'})[lang]
    :who==='hero'?({ru:'Курьер',tg:'Қосид',en:'Courier'})[lang]:undefined;

/** Подписи награды на языке игрока: сумма и заголовки поручений. */
export const GIFT_WORDS:Record<Lang,{
  coins:(n:number)=>string;fed:string;taken:string;done:string;
  songLine:(n:number,total:number)=>string;songComplete:string;
}>={
  ru:{coins:n=>`+${n} монет`,fed:'Накормили: здоровье полное',taken:'Новое поручение',done:'Поручение выполнено',
    songLine:(n,total)=>`Строка песни: ${n} из ${total}`,songComplete:'Песня собрана! +1 сердце'},
  tg:{coins:n=>`+${n} танга`,fed:'Сер карданд: саломатӣ пурра шуд',taken:'Супориши нав',done:'Супориш иҷро шуд',
    songLine:(n,total)=>`Мисраи суруд: ${n} аз ${total}`,songComplete:'Суруд пурра шуд! +1 дил'},
  en:{coins:n=>`+${n} coins`,fed:'You were fed: full health',taken:'New errand',done:'Errand complete',
    songLine:(n,total)=>`Song line: ${n} of ${total}`,songComplete:'Song complete! +1 heart'},
};
