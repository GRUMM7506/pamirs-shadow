import type {SaveData} from '../game/save';
import type {Line} from '../ui/dialog';
import {addressRoute,local} from './lost-address';
import {errandProof,errandState,legacyStoryReceipt} from './expedition-errand-state';

/**
 * «Пятый рейтинг» в Expedition. Флаги `c_rating_*` здесь уже заняты обязательной
 * четвёртой линией, поэтому у поручения свои отметки. Прогресс линии не читается как замер.
 */
export const FIFTH={quest:'q:rafik_rating',tape:'c_fifth_tape',wheel:'c_fifth_wheel'} as const;
export const FIFTH_REWARD=60;
export const FIFTH_TALK='talk:expedition:rated';

type Text=[ru:string,tg:string,en:string];
type Row=[who:'rafik'|'hero',...text:Text];
export type FifthStage='locked'|'busy'|'offer'|'active'|'return'|'done';

export function fifthStage(s:SaveData):FifthStage{
  const state=errandState(s,FIFTH.quest);
  if(state===2)return 'done';
  if(state===null)return 'locked';
  // Пока шесть писем не разнесены, терминал и Рафик заняты четвёртой линией.
  if(addressRoute(s,legacyStoryReceipt).room!==null)return 'busy';
  if(state===0)return 'offer';
  return errandProof(s,FIFTH.tape)&&errandProof(s,FIFTH.wheel)?'return':'active';
}

export const fifthProgress=(s:Pick<SaveData,'flags'>):[number,number]=>[+errandProof(s,FIFTH.tape)+ +errandProof(s,FIFTH.wheel),2];

export function fifthNote(s:SaveData):string{
  if(fifthStage(s)==='return')return local(
    'Лента и замер не сходятся. Рафик ждёт у телефона в Ночном дворе.',
    'Навор ва ченак мувофиқ нестанд. Рафик назди телефони Ҳавлии шабона интизор аст.',
    'The tape and the measurement disagree. Rafik is waiting by the Night Yard phone.');
  return local('Рафику нужны лента и настоящий замер пути у Старого турникета.',
    'Ба Рафик навор ва ченаки ҳақиқии роҳи Турникети кӯҳна лозиманд.',
    'Rafik needs the tape and an actual measurement at the Old Turnstile.');
}

const scenes:Record<'offer'|'return'|'done',Row[]>={
  offer:[
    ['rafik','Алло. Я дома, ещё в куртке. А приложение пищит: рейтинг падает. На Ночной двор оно даёт четыре минуты. Будто от турникета сплошная дорожка.',
      'Ало. Ман дар хонаам, ҳанӯз бо куртка. Барнома бонг мезанад: рейтингам меафтад. То Ҳавлии шабона чор дақиқа медиҳад. Гӯё аз турникет роҳи ҳамвор бошад.',
      'Hello. I\'m home, still in my jacket. The app keeps beeping: my rating\'s dropping. It allows four minutes to the Night Yard. As if there\'s a clear path from the turnstile.'],
    ['hero','Там же яма.','Он ҷо чоҳ аст-ку.','There\'s a pit there.'],
    ['rafik','Я её один раз перепрыгнул. С тех пор так считают всем. Опоздал курьер, а виноват адрес.',
      'Ман як бор аз болояш ҷаҳидам. Аз ҳамон вақт барои ҳама ҳамин хел ҳисоб мекунанд. Қосид дер мекунад, гуноҳ ба гардани суроға.',
      'I jumped it once. Now everyone gets timed that way. The courier\'s late and the address takes the blame.'],
    ['rafik','Глянь, что записано на ленте за ямой. А потом прокати измерительное колесо до грузового лифта. Шагом, как люди ходят. Мне нужны цифры, а не звёздочка.',
      'Бин, ки дар навори паси чоҳ чӣ навиштаанд. Баъд чархи ченкуниро то лифти боркаш ғелон. Қадамзанон, чӣ хеле ки одамон мераванд. Ба ман рақам лозим, на ситорача.',
      'See what\'s on the tape across the pit. Then roll the measuring wheel to the freight lift. Walk it, the way people do. I need numbers, not a star.'],
  ],
  return:[
    ['hero','На ленте написано «преград нет». А колесо прошло двадцать восемь метров ровного пола, до самого лифта. Кнопка горит.',
      'Дар навор «монеа нест» навиштаанд. Чарх бошад, бисту ҳашт метр рӯи фарши ҳамвор то худи лифт рафт. Тугмааш фурӯзон аст.',
      'The tape says "no obstacles". The wheel covered twenty-eight metres of level floor, right up to the lift. The button\'s lit.'],
    ['rafik','Лифт… А я вчера просил Нилу выйти к лестнице. Нажму там «вручено», и пятёрка моя. Она говорит: «Рафик, я на коляске».',
      'Лифт… Ман бошам, дирӯз аз Нила хоҳиш кардам, ки ба назди зина барояд. Он ҷо «супорида шуд»-ро пахш мекунам ва панҷ ситора аз ман. Гуфт: «Рафик, ман дар аробачаам».',
      'A lift… Yesterday I asked Nila to come out to the stairs. I\'d tap "delivered" there and get my five stars. She said, "Rafik, I\'m in a wheelchair."'],
    ['rafik','Три раза стирал черновик. Теперь отправлю: «Ошибся я, а не адрес». И подпишусь.',
      'Се бор сиёҳнависро пок кардам. Акнун мефиристам: «Ман хато кардам, на суроға». Ва имзо мегузорам.',
      'I\'ve deleted the draft three times. Now I\'m sending it: "The mistake was mine, not the address." And I\'m signing it.'],
    ['rafik','Срок пусть пересчитают по твоим метрам. А звёздочку могут не возвращать.',
      'Вақтро аз рӯи метрҳои ту ҳисоб кунанд. Ситорачаро барнагардонанд ҳам, майлаш.',
      'Let them set the time by your metres. They can keep the star.'],
  ],
  done:[
    ['rafik','Срок пересчитали. Пятёрку так и не поставили. Зато утром Нила сама приехала за посылкой. И меня же поторопила.',
      'Вақтро аз нав ҳисоб карданд. Панҷ ситора надоданд. Аммо саҳар Нила худаш барои бастааш омад. Боз маро шитобонд.',
      'They changed the time. Never did give me the five stars. But this morning Nila came down for her parcel herself. And told me to hurry up.'],
  ],
};
const met:Row[]=[
  ['rafik','Видел щит в Ночном дворе? Там моя фамилия. Под ошибкой, крупно.',
    'Лавҳаи Ҳавлии шабонаро дидӣ? Он ҷо насаби ман аст. Зери хато, бо ҳарфи калон.',
    'Seen the board in the Night Yard? My name\'s on it. Right under the mistake, in big letters.'],
  ['hero','И как тебе?','Хуб, чӣ хел?','How does it feel?'],
  ['rafik','Нила сказала, почерк хороший. А до лифта теперь стрелка. Я сам по ней хожу.',
    'Нила гуфт, хатам хуб аст. То лифт акнун тирча ҳаст. Худам ҳам аз рӯи он мегардам.',
    'Nila says I\'ve got nice handwriting. And there\'s an arrow to the lift now. I follow it myself.'],
];
const line=([who,...text]:Row):Line=>({who,text:local(...text),
  speakerName:who==='rafik'?local('Рафик','Рафик','Rafik'):local('Курьер','Қосид','Courier')});

export const fifthScene=(stage:'offer'|'return'|'done'):Line[]=>scenes[stage].map(line);
/** Живая встреча на Базаре: одна реплика после поправки, без награды. */
export const fifthMeeting=(lang:string):[string,string][]=>
  met.map(row=>[row[0],row[lang==='tg'?2:lang==='en'?3:1]]);

export const FIFTH_WORDS={
  phone:()=>local('Позвонить Рафику','Ба Рафик занг задан','Call Rafik'),
  tape:()=>local('Прочитать ленту','Наворро хондан','Read the tape'),
  board:()=>local('Прочитать щит','Лавҳаро хондан','Read the board'),
  push:()=>local('Толкай шагом','Қадамзанон тела деҳ','Push at a walk'),
  metres:(n:number)=>n+' '+local('м','м','m'),
  sign:()=>local('ЛИФТ →','ЛИФТ →','LIFT →'),
  busy:()=>local('Короткие гудки. Рафик ждёт у ящика с письмами четвёртой линии.',
    'Бонги кӯтоҳ. Рафик назди қуттии номаҳои хати чорум интизор аст.',
    'Engaged tone. Rafik is still waiting by the line four mailbox.'),
  noOrder:()=>local('Лента старого турникета. Кому она нужна, скажет переговорник в Ночном дворе.',
    'Навори турникети кӯҳна. Дастгоҳи гуфтугӯи Ҳавлии шабона мегӯяд, ки ба кӣ лозим аст.',
    'An old turnstile tape. The phone in the Night Yard will tell you who needs it.'),
  took:()=>local('Под двором старый турникет. Лента за ямой, колесо по эту сторону.',
    'Зери ҳавлӣ турникети кӯҳна аст. Навор паси чоҳ, чарх дар ин тараф.',
    'The old turnstile is below the yard. The tape is across the pit, the wheel on this side.'),
  read:()=>local('«Турникет — двор: 4 мин. Преград нет». А за спиной яма.',
    '«Турникет — ҳавлӣ: 4 дақ. Монеа нест». Вале паси сарат чоҳ аст.',
    '"Turnstile to yard: 4 min. No obstacles." And the pit is right behind you.'),
  reread:()=>local('На ленте всё та же ровная линия через яму.',
    'Дар навор ҳамон хати рост аз болои чоҳ аст.','The tape still draws a straight line across the pit.'),
  rolled:()=>local('28 метров ровного пола. У грузового лифта загорелась кнопка.',
    '28 метр фарши ҳамвор. Тугмаи лифти боркаш фурӯзон шуд.',
    '28 metres of level floor. The freight lift button lit up.'),
  returned:()=>local('«Пятый рейтинг» завершено. Во дворе висит поправка. +'+FIFTH_REWARD+' монет.',
    '«Рейтинги панҷум» анҷом ёфт. Дар ҳавлӣ ислоҳ овезон аст. +'+FIFTH_REWARD+' танга.',
    '"The Fifth Rating" is complete. The correction hangs in the yard. +'+FIFTH_REWARD+' coins.'),
  correction:()=>local('«Обход без ступеней: через грузовой лифт, 28 м. Ошибся я, а не адрес. Рафик».',
    '«Роҳи бе зина: бо лифти боркаш, 28 м. Ман хато кардам, на суроға. Рафик».',
    '"Step-free route: by the freight lift, 28 m. The mistake was mine, not the address. Rafik."'),
} as const;

/** Одна строка и для журнала, и для звонка в середине поручения. */
export function fifthHint(s:SaveData):string{
  const stage=fifthStage(s);
  if(stage==='busy')return local('Сначала закончи с шестью письмами четвёртой линии. Потом Рафик сможет говорить.',
    'Аввал шаш номаи хати чорумро расон. Баъд Рафик метавонад гап занад.',
    'Finish the six letters of line four first. Then Rafik will be free to talk.');
  if(stage==='return')return local('Лента и замер есть. Позвони Рафику из Ночного двора, переговорник у левого края.',
    'Навор ва ченак тайёр. Аз Ҳавлии шабона ба Рафик занг зан, дастгоҳ дар канори чап аст.',
    'You have the tape and the measurement. Call Rafik from the phone at the left edge of the Night Yard.');
  const tape=errandProof(s,FIFTH.tape),wheel=errandProof(s,FIFTH.wheel);
  if(tape&&!wheel)return local('У Старого турникета веди измерительное колесо вправо, до лифта. Прыжок и рывок его не толкают.',
    'Дар Турникети кӯҳна чархи ченкуниро ба рост, то лифт бар. Ҷаҳиш ва ҷаҳиши тез онро тела намедиҳанд.',
    'At the Old Turnstile, walk the measuring wheel right to the lift. Jumps and dashes won\'t push it.');
  if(wheel&&!tape)return local('Замер есть. У Старого турникета перепрыгни яму влево и прочитай ленту.',
    'Ченак тайёр. Дар Турникети кӯҳна аз чоҳ ба чап ҷаҳ ва наворро хон.',
    'You have the measurement. At the Old Turnstile, jump left across the pit and read the tape.');
  return local('Спустись под Ночной двор к Старому турникету. Лента слева за ямой, колесо справа от неё.',
    'Аз Ҳавлии шабона ба Турникети кӯҳна фаро. Навор дар чап, паси чоҳ; чарх дар рости он.',
    'Go down from the Night Yard to the Old Turnstile. The tape is left of the pit, the wheel right of it.');
}
