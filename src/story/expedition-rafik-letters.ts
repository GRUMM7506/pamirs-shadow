/** The original eight lost envelopes. Independent of Fourth Line, Rating and Satchel. */
import type {Talk} from '../game/lore';
import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {errandState} from './expedition-errand-state';

export const RESTORED_LETTER_RECIPIENTS=['kampir','baliqchi','sogdian','bolo','astronom'] as const;
export type RestoredLetterRecipient=typeof RESTORED_LETTER_RECIPIENTS[number];
export const RAFIK_ENVELOPE_IDS=['kampir','bobo','baliqchi','sogdian','bolo','spelunker','alpinist','astronom'] as const;
export const LETTERS_QUEST='q:letters';
export const LETTERS_OFFER='talk:q_letters';
export const LETTERS_REPORT='talk:q_letters_done';
export const letterReceipt=(id:string)=>'talk:q_let_'+id;
export const letterPossession=(id:string)=>'qi:let_'+id;

// A v1 or hand-imported legacy boolean true has the same meaning as the
// original numeric writer. Other values, including the string "1", are inert.
export const legacyLetterProof=(v:unknown):boolean=>v===1||v===true;
const emptyProof=(v:unknown):boolean=>v===undefined||v===0||v===false;
export const isRestoredLetterRecipient=(id:string):id is RestoredLetterRecipient=>
  (RESTORED_LETTER_RECIPIENTS as readonly string[]).includes(id);
export const deliveredEnvelopeCount=(s:SaveData):number=>
  RAFIK_ENVELOPE_IDS.filter(id=>legacyLetterProof(s.flags[letterReceipt(id)])).length;
export const foundEnvelopeCount=(s:SaveData):number=>
  RAFIK_ENVELOPE_IDS.filter(id=>legacyLetterProof(s.flags[letterPossession(id)])||
    legacyLetterProof(s.flags[letterReceipt(id)])).length;

export function freshLetterDelivery(s:SaveData,id:RestoredLetterRecipient|'bobo'):boolean{
  const stage=errandState(s,LETTERS_QUEST);
  return (stage===0||stage===1)&&legacyLetterProof(s.flags[letterPossession(id)])&&emptyProof(s.flags[letterReceipt(id)]);
}
export const rafikLetterIntroduction=(s:SaveData):boolean=>
  ['r1','r2','r3','r4','r5','r6','expedition:called','expedition:restored','expedition:met','expedition:r_after',
    'expedition:waiting','expedition:delivered','expedition:sixth'].some(k=>legacyLetterProof(s.flags['talk:'+k]));
export function freshLettersOffer(s:SaveData):boolean{
  return errandState(s,LETTERS_QUEST)===0&&rafikLetterIntroduction(s)&&
    (emptyProof(s.flags[LETTERS_OFFER])||legacyLetterProof(s.flags[LETTERS_OFFER]));
}
export function freshLettersReport(s:SaveData):boolean{
  const stage=errandState(s,LETTERS_QUEST);
  // Imported old opening markers are not rewards. Legacy final stage 2 is.
  return (stage===0||stage===1)&&deliveredEnvelopeCount(s)===RAFIK_ENVELOPE_IDS.length&&
    (emptyProof(s.flags[LETTERS_REPORT])||legacyLetterProof(s.flags[LETTERS_REPORT]));
}

type Copy={tg:string[];en:string[]};
const copy:Record<RestoredLetterRecipient|'report',Copy>={
  kampir:{
    tg:['Барои шумо открытка. Аз Варзоб.','«Хола, корам бисёр. Яъне, меоям. Ҳамид». Чил сол ҳамон гап! Танҳо хаташ дигар мешавад.',
      'Ин дафъа «меоям»-ро сахт навиштааст. Бин, коғазро фишурдааст? Пас нияти омадан дорад. Барои заҳматат бигир.'],
    en:['A postcard for you. From Varzob.','“Auntie, I’m busy. I mean, I’ll come. Hamid.” Forty years, the same words! Only his handwriting changes.',
      'This time he pressed hard on “I’ll come.” See the mark in the paper? He means to come. Here, for your trouble.'],
  },
  sogdian:{
    tg:['Барои шумо мактуб. Гӯё ҳазорсола аст.','«Қарзи абрешимро рӯзи панҷшанбе бармегардонам. Вахшувар». Ҳазор сол ин панҷшанберо интизорам!',
      'Аммо расид-ку. Почтаи шумо суст, вале таслим намешавад. Усто қадрашро медонист: худаш ҳам ҳамин хел буд.'],
    en:['A letter for you. It seems to be a thousand years old.','“I will repay the silk debt on Thursday. Vakhshuvar.” I’ve been waiting a thousand years for that Thursday!',
      'But it arrived. Your post is slow, but stubborn. The master would appreciate it: he was just like that.'],
  },
  baliqchi:{
    tg:['Мактуб. Аз кӯл.','«Бандар худ аз худ таъмир намешавад. Кулчаҳо хунук мешаванд». Имзо: «Хола». Гӯё аз калимаи «хунук» намешиносам.',
      'Ҷавоб намедиҳам. Моҳӣ интизор намешавад. Хуб, ҷавоб медиҳам. Панҷшанбе.'],
    en:['A letter. From the lake.','“The pier won’t repair itself. The flatbreads are going cold.” Signed, “Auntie.” As if “going cold” didn’t give her away.',
      'I won’t answer. The fish won’t wait… All right. I’ll answer. On Thursday.'],
  },
  bolo:{
    tg:['Аз Ҷамъияти ҷуғрофӣ мактуб доред.','«Харита қабул шуд. Лутфан канори ҷаҳонро нишон диҳед». Боз!',
      'Даҳ сол ҷавоб медиҳам: «муайян карда мешавад». Агар канорашро ёбӣ, аввал ба ман гӯй. На ба онҳо.'],
    en:['A letter from the Geographical Society.','“Map accepted. Please indicate the edge of the world.” Again!',
      'For ten years I’ve answered: “Under review.” If you find the edge, tell me first, all right? Not them.'],
  },
  astronom:{
    tg:['Аз академия барои шумо.','«Дар пурсишнома, дар сутуни наздикон, хатча гузоштаед. Лутфан то панҷшанбе аниқ кунед».',
      'Чил сол хатча. Акнун, шояд, аниқ кунам. Туро чӣ хел нависам, хаткашон?'],
    en:['For you, from the academy.','“Under next of kin in your questionnaire there is a dash. Please clarify by Thursday.”',
      'Forty years of that dash. Perhaps I’ll clarify it now. How shall I put your name down, courier?'],
  },
  report:{
    tg:['Ҳамаи ҳаштто? Расондӣ?! Ту дар як ҳафта меъёри яксолаи маро иҷро кардӣ. Аз ҳамкорамро ҳам.',
      'Диспетчер ба ман мукофот фиристод. Ба ман. Гуфт: «Пеш рафта истодаӣ». Ман дилашро нашикастам.',
      'Мукофотатро ба ман медиҳӣ?','Нисфашро. Нисфи дуюмашро аллакай гум кардам.'],
    en:['All eight? Delivered?! In a week you covered my yearly quota. And my partner’s.',
      'Dispatch sent a bonus. To me. Said, “You’re improving.” I didn’t have the heart to correct them.',
      'You’re giving me your bonus?','Half of it. I’ve already lost the other half.'],
  },
};
export function restoredLetterLines(id:RestoredLetterRecipient|'report',lang:Lang,original:Talk):Talk{
  if(lang==='ru')return original;
  return original.map(([who,text],i)=>[who,copy[id][lang][i]??text]);
}
export function lettersQuestName(lang:Lang):string{return {ru:'Сумка Рафика',tg:'Сумкаи Рафиқ',en:'Rafik’s Bag'}[lang];}
export function restoredLetterSpeaker(who:string,lang:Lang):string|undefined{
  const names:Record<string,Record<Lang,string>>={
    hero:{ru:'Курьер',tg:'Хаткашон',en:'Courier'},
    rafik:{ru:'Рафик',tg:'Рафиқ',en:'Rafik'},
    kampir:{ru:'Бибигул',tg:'Бибигул',en:'Bibigul'},
    baliqchi:{ru:'Рыбак Ҳамид',tg:'Моҳигир Ҳамид',en:'Hamid the fisherman'},
    sogdian:{ru:'Нанай-вандак',tg:'Нанай-вандак',en:'Nanai-Vandak'},
    bolo:{ru:'Картограф Зухра',tg:'Харитасоз Зӯҳра',en:'Zuhra the cartographer'},
    astronom:{ru:'Астроном Фарход',tg:'Ситорашинос Фарҳод',en:'Farhod the astronomer'},
  };
  return names[who]?.[lang];
}

/** The restored Village resident's original three exchanges, not new lore. */
const bibi:Record<string,Copy>={
  k1:{
    tg:['Эҳ, чӣ қадар лоғарӣ. Ба хаткашонҳо хӯрок медиҳанд? Ё худатон бояд фаҳмед?',
      'Дар умқи кӯл Наҳанг дорем. Тӯрҳоро медаронад, ба қаиқҳо мезанад. Ман ӯро хурдакак дар ёд дорам: духтарча будам, аз бандар кулча мерехтам.',
      'Пас шавҳар, кӯдакон, хамир… Чил сол ба об наздик нашудам. Ӯ бошад меомад. Ва калон мешуд. Ранҷиш дар об хуб месабзад.',
      'Шино карда метавонӣ? Бачаҳои мо дар ғори ғарбӣ меомӯхтанд: об худаш нигоҳ медорад. Ту бача нестӣ, вале лоғарӣ — туро ҳам нигоҳ медорад.'],
    en:['Oh, you’re so thin. Do they feed couriers? Or are you supposed to work that out yourselves?',
      'Nahang lives down in our lake. Tears nets, butts boats. I remember him this small: when I was a girl, I crumbled flatbread for him from the pier.',
      'Then marriage, children, dough… For forty years I never came near the water. He kept coming back. And grew. Resentment grows well in water.',
      'Can you swim? Our boys learned in the western cave: the water holds them up. You’re not a boy, but you’re thin — it will hold you too.'],
  },
  k2:{
    tg:['Хоб рафт? Наҳанг? Сер шуд?.. Хуб. Субҳ барояш кулча майда мекунам. Бигзор хоб бинад.',
      'Ту бишин. Ин кулча, ин тангаҳо. Баҳс накун: ин музд нест, барои роҳ аст.',
      'Кулчаро дар роҳ мехӯрам.','Ҳозир бихӯр. Дар роҳ ҷанг мекунӣ, ман шуморо медонам.'],
    en:['He fell asleep? Nahang? At least he’s full?.. All right. I’ll crumble him some bread in the morning. Let him dream.',
      'And you, sit down. Here’s bread and some coins. Don’t argue: it’s not pay, it’s for the road.',
      'I’ll eat the bread on the road.','Eat now. You’ll be fighting on the road, I know your kind.'],
  },
  k3:{
    tg:['Бишин. Бихӯр. Баҳс накун.','Ман баҳс намекунам.',
      'Ҳамаатон баҳс намекунед. Чил сол пеш касе бо ҳамин чароғ омад. Ӯ ҳам лоғар буд. Ваъда дод, ки дар бозгашт медарояд. Ҳоло ҳам дар роҳ аст.',
      'Модарам ҳангоми нонпазӣ месуруд. Суханонашро дар ёд надорам, як мисраъ дар дастонам мондааст — бо хамир омехта мешавад:',
      '«Чун нон тақсим кун: бо бегона гармтар аст».','Туро кӣ интизор аст, хаткашон?','Диспетчер.',
      'Ин «интизор» нест. Ин «меҷӯяд». Бароят кулоҳ бофтам, ба Рафиқат додам. Агар расонад, бипӯш.'],
    en:['Sit. Eat. Don’t argue.','I’m not arguing.',
      'None of you argue. One came here forty years ago, with a lamp like yours. Thin, too. Promised to stop on the way back. Still on his way.',
      'My mother sang when she baked. I forget the words, but one line stayed in my hands — it kneads itself into the dough:',
      '“Share as you share bread: warmer with a stranger.”','Who is waiting for you, courier?','Dispatch.',
      'That isn’t “waiting.” That is “looking for.” I knitted you a hat and gave it to your Rafik. If he delivers it, wear it.'],
  },
  idle:{
    tg:['Кулоҳ пӯш. Дар кӯҳ шамол аст, ту аллакай лоғарӣ.','Шабҳо паси бандар гӯсфандон маъ-мъа мекунанд. Мо дар деҳа ҳеҷ вақт гӯсфанд надоштем.',
      'Боз биёӣ, боз хӯрок медиҳам. Ин таҳдид нест.','Ҳамидам хуб аст. Фақат суст. Дар кӯдакӣ ҷараён ӯро набурд — фикр кард, ки тамоми умр ҳамин хел мешавад.',
      'Дар обҳои паст аз қаъри об ҳубоб мебарояд. Оброҳаи кӯҳна нафас мекашад, дигар чӣ.'],
    en:['Wear your hat. It’s windy in the mountains, and you’re thin enough already.',
      'Something bleats behind the pier at night. We never kept sheep in our village.',
      'Come again and I’ll feed you again. That is not a threat.',
      'My Hamid is a good man. Only slow. The river never swept him away as a child, so he thought he could do that all his life.',
      'Bubbles rise from the bottom of the shallows. The old conduit is breathing, surely.'],
  },
};
export function restoredBibiLines(track:string,lang:Lang,original:Talk,idle=0):Talk{
  const translated=bibi[track];
  if(!translated||lang==='ru')return original;
  return original.map(([who,text],i)=>[who,translated[lang][track==='idle'?idle:i]??text]);
}
