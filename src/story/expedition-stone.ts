import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import type {Line} from '../ui/dialog';
import {MEASURE} from '../world/market-measure';
import type {BowlMark} from '../world/potter-bowls';
import {ashStampKnown} from './expedition-ash';
import {clayImprintKnown} from './expedition-clay';
import {clayAllows} from './expedition-clay-route';
import {vaultAllows} from './expedition-vault-route';
import {local} from './lost-address';
import {publicWeighingLabel,zarrinaName} from './expedition-market';
import {errandProof,errandState} from './expedition-errand-state';

/** «Клеймо мастера». Оттиски — прежние находки Лотка и Зольной, их флаги здесь только читаются. */
export const STONE={quest:'q:stone',name:'r_stone_name',bowl:'r_stone_bowl'} as const;
export const STONE_REWARD=50;

type Progress=Pick<SaveData,'flags'|'bosses'>;
export type StoneStage='locked'|'offer'|'active'|'return'|'done';

export const stonePrints=(s:Pick<SaveData,'flags'>)=>clayImprintKnown(s)&&ashStampKnown(s);

export function stoneStage(s:Progress):StoneStage{
  const q=errandState(s,STONE.quest);
  if(q===2)return 'done';
  if(q===null)return 'locked';
  if(q===1)return stonePrints(s)&&errandProof(s,STONE.name)&&errandProof(s,STONE.bowl)?'return':'active';
  // Заррина просит только о том, что уже можно сделать: Лоток, Зольная и Беседка открыты.
  return s.flags[MEASURE.quest]===2&&clayAllows(s,'gate')&&vaultAllows(s)?'offer':'locked';
}

type Row=[who:'zarrina'|'hero',ru:string,tg:string,en:string];
const scenes:Record<'offer'|'return',Row[]>={
  offer:[
    ['zarrina','Видел чаши в верхнем ряду? На каждой звезда купца. Он говорит, его работа. А глину держали другие руки.',
      'Косаҳои қатори болоро дидӣ? Дар ҳар кадомаш ситораи савдогар аст. Мегӯяд, кори ӯст. Аммо гилро дасти дигар доштааст.',
      'Did you see the bowls in the upper row? Every one has the merchant\'s star. He says they\'re his. Other hands held that clay.'],
    ['hero','Вы знали мастера?','Шумо усторо мешинохтед?','Did you know the potter?'],
    ['zarrina','Мы за одним столом пустые чаши взвешивали. Я звала его «усто». Имени так и не спросила.',
      'Мо сари як миз косаҳои холиро бармекашидем. Ман ӯро «усто» мегуфтам. Номашро ҳеҷ напурсидам.',
      'We weighed empty bowls at the same table. I called him "usto". I never asked his name.'],
    ['zarrina','Он метил чаши без букв. Один след в матрице, в Лотке гончаров. Другой на черепке, в Зольной. Сложи их у его скамьи в Беседке. Может, там он и подписался.',
      'Ӯ косаҳоро бе ҳарф нишон мекард. Як из дар қолаби Новаи кулолон аст. Дигараш дар шикастапораи Хокистардон. Онҳоро назди харакаш дар Айвон ба ҳам мон. Шояд ҳамон ҷо имзо карда бошад.',
      'He marked his bowls without letters. One trace is in the mold at the Potters\' Tray, the other on a sherd in the Ash Room. Match them at his bench in the Shelter. Maybe he signed it there.'],
  ],
  return:[
    ['hero','Его звали Мехрдод. Под скамьёй написано: «Чаша общая. Не продавать».',
      'Номаш Меҳрдод буд. Зери харак навишта шудааст: «Коса умумист. Фурӯхта нашавад».',
      'His name was Mehrdod. Under the bench it says, "This bowl is for everyone. Not for sale."'],
    ['zarrina','Мехрдод… Столько лет воду ему наливала. И спросила не у него.',
      'Меҳрдод… Ин қадар сол ба ӯ об мерехтам. Ва аз худаш напурсидам.',
      'Mehrdod… All those years I poured his water. And it wasn\'t him I asked.'],
    ['hero','Вот чаша. Бороздка от шнура между двух ладоней.',
      'Ана коса. Изи ресмон дар байни ду каф.','Here\'s the bowl. A cord groove between two palms.'],
    ['zarrina','Звезду я сотру, имя напишу сама. И поставлю рядом с эталоном, с водой. Кто пришёл с дороги, пусть пьёт.',
      'Ситораро пок мекунам, номашро худам менависам. Дар паҳлуи меъёр мемонам, бо об. Ҳар кӣ аз роҳ омад, бинӯшад.',
      'I\'ll scrub off the star and write his name myself. It\'ll stand by the standard, full of water. Anyone off the road can drink.'],
    ['zarrina','Купец за чужую работу деньги вернул. Половина твоя: ходил-то ты.',
      'Савдогар пули кори бегонаро баргардонд. Нисфаш аз ту: охир ту роҳ рафтӣ.',
      'The merchant paid back what he took for another man\'s work. Half is yours. You did the walking.'],
  ],
};
export const stoneScene=(stage:'offer'|'return'):Line[]=>scenes[stage].map(([who,...text])=>({who,text:local(...text),
  speakerName:who==='zarrina'?local('Заррина','Заррина','Zarrina'):local('Курьер','Қосид','Courier')}));
export const stoneAfter=():Line=>({who:'zarrina',speakerName:local('Заррина','Заррина','Zarrina'),
  text:local('Из чаши Мехрдода сегодня пили семеро. Один спросил, кто такой. Я рассказала.',
    'Имрӯз ҳафт кас аз косаи Меҳрдод об нӯшиданд. Яке пурсид, ки ӯ кист. Ман нақл кардам.',
    'Seven people drank from Mehrdod\'s bowl today. One asked who he was. I told him.')});

const rest={
  ru:{found:'Под скамьёй те же следы: бороздка от шнура, по сторонам две ладони. Ниже процарапано: «Мехрдод. Чаша общая. Не продавать».',
    name:'Мехрдод. Вот как звали усто.',
    clay:'Под скамьёй что-то процарапано. Оттиска из Лотка гончаров не хватает, чтобы разобрать.',
    ash:'Под скамьёй что-то процарапано. Оттиска с черепка из Зольной не хватает, чтобы разобрать.',
    both:'Под скамьёй что-то процарапано. Сначала нужны следы мастера из Лотка и Зольной.'},
  tg:{found:'Зери харак ҳамон изҳо: ҷӯяки ресмон, дар ду тараф ду каф. Поёнтар харошида шудааст: «Меҳрдод. Коса умумист. Фурӯхта нашавад».',
    name:'Меҳрдод. Номи усто ҳамин будааст.',
    clay:'Зери харак чизе харошида шудааст. Барои хондан нақши Новаи кулолон намерасад.',
    ash:'Зери харак чизе харошида шудааст. Барои хондан нақши шикастапораи Хокистардон намерасад.',
    both:'Зери харак чизе харошида шудааст. Аввал изҳои усто аз Нова ва Хокистардон лозиманд.'},
  en:{found:'The same traces are under the bench: a cord groove with a palm on each side. Below them is scratched, "Mehrdod. This bowl is for everyone. Not for sale."',
    name:'Mehrdod. So that was the usto\'s name.',
    clay:'Something is scratched under the bench. I need the print from the Potters\' Tray to make it out.',
    ash:'Something is scratched under the bench. I need the print from the Ash Room sherd to make it out.',
    both:'Something is scratched under the bench. I need the potter\'s traces from the Tray and the Ash Room first.'},
} as const satisfies Record<Lang,Record<'found'|'name'|'clay'|'ash'|'both',string>>;

/** Есть ли на скамье что сопоставить прямо сейчас. */
export const stoneNameReady=(s:Pick<SaveData,'flags'>)=>
  errandState(s,STONE.quest)===1&&!errandProof(s,STONE.name)&&stonePrints(s);

/** Дополнительные строки у скамьи; без активного поручения чтение остаётся прежним. */
export function stoneRestLines(s:Pick<SaveData,'flags'>,lang:Lang,host:string,hero:string):Line[]{
  if(errandState(s,STONE.quest)!==1)return [];
  const w=rest[lang];
  const row=(who:string,speakerName:string,text:string):Line=>({who,speakerName,text,silent:true});
  if(stonePrints(s))return [row('potterNote',host,w.found),row('hero',hero,w.name)];
  const clay=clayImprintKnown(s),ash=ashStampKnown(s);
  return [row('hero',hero,clay?w.ash:ash?w.clay:w.both)];
}

export const STONE_WORDS={
  talk:()=>local('Поговорить с Зарриной','Бо Заррина суҳбат кардан','Talk to Zarrina'),
  look:()=>local('Осмотреть чашу','Косаро дидан','Examine the bowl'),
  name:()=>local('МЕХРДОД','МЕҲРДОД','MEHRDOD'),
  stamped:()=>local('На донце звезда купца. Под ней старый след, стёртый пальцами.',
    'Дар таги коса ситораи савдогар. Зераш изи кӯҳнаест, ки ангуштон соидаанд.',
    'The merchant\'s star is on the base. Beneath it is an older mark, worn by fingers.'),
  unread:()=>local('Под звездой след мастера. Чтобы узнать его, нужно имя и оба оттиска из Беседки.',
    'Зери ситора изи усто аст. Барои шинохтан ном ва ҳарду нақш аз Айвон лозим аст.',
    'There\'s a maker\'s mark under the star. To recognise it you need the name and both prints from the Shelter.'),
  wrong:(mark:Exclude<BowlMark,'both'>)=>mark==='cord'
    ? local('Бороздка от шнура есть, ладоней нет. Не его.','Изи ресмон ҳаст, кафҳо нестанд. Аз ӯ нест.','A cord groove, but no palms. Not his.')
    : local('Две ладони есть, бороздки между ними нет. Не его.','Ду каф ҳаст, байнашон изи ресмон нест. Аз ӯ нест.','Two palms, but no groove between them. Not his.'),
  right:()=>local('Бороздка между двух ладоней. Эту чашу лепил Мехрдод. Отнеси её Заррине.',
    'Изи ресмон дар байни ду каф. Ин косаро Меҳрдод сохтааст. Онро ба Заррина бар.',
    'A groove between two palms. Mehrdod made this bowl. Take it to Zarrina.'),
  taken:()=>local('Эту чашу ты уже снял с полки.','Ин косаро аллакай аз раф гирифтӣ.','You already took this bowl off the shelf.'),
  empty:()=>local('Место пустое. Звезду с доски уже соскоблили.','Ҷояш холист. Ситораро аз тахта тарошидаанд.',
    'The space is empty. Someone has scraped the star off the board.'),
  took:()=>local('Найди след в Лотке, след в Зольной и сложи их в Беседке гончара.',
    'Изи Нова ва изи Хокистардонро ёб ва онҳоро дар Айвони кулол ба ҳам мон.',
    'Find the trace in the Tray and the one in the Ash Room, then match them at the Potter\'s Shelter.'),
  named:()=>local('Имя мастера: Мехрдод. Теперь его чашу можно узнать на рынке.',
    'Номи усто: Меҳрдод. Акнун косаашро дар бозор шинохтан мумкин.',
    'The potter\'s name is Mehrdod. Now you can recognise his bowl at the market.'),
  returned:()=>local('«Клеймо мастера» завершено. На чаше имя Мехрдода. +'+STONE_REWARD+' монет.',
    '«Нишони усто» анҷом ёфт. Дар коса номи Меҳрдод аст. +'+STONE_REWARD+' танга.',
    '"The Maker\'s Mark" is complete. The bowl bears Mehrdod\'s name. +'+STONE_REWARD+' coins.'),
} as const;

export function stoneProgress(s:Pick<SaveData,'flags'>):[number,number]{
  return [+clayImprintKnown(s)+ +ashStampKnown(s)+ +errandProof(s,STONE.name)+ +errandProof(s,STONE.bowl),4];
}
export function stoneNote(s:Pick<SaveData,'flags'>):string{
  if(!stonePrints(s))return local(
    'Заррина просит найти следы мастера в Лотке гончаров и Зольной.',
    'Заррина хоҳиш дорад изҳои усторо дар Новаи кулолон ва Хокистардон ёбем.',
    'Zarrina wants the potter\'s traces from the Potters\' Tray and Ash Room.');
  if(!errandProof(s,STONE.name))return local(
    'Оттиски собраны. В Беседке осталась скамья мастера.',
    'Нақшҳо ҷамъ шуданд. Дар Айвон хараки усто мондааст.',
    'The traces are gathered. The potter\'s bench is in the Shelter.');
  if(!errandProof(s,STONE.bowl))return local(
    'Имя мастера известно. На верхнем ряду рынка есть чаши с разными клеймами.',
    'Номи усто маълум аст. Дар қатори болои бозор косаҳои бо нишонҳои гуногун ҳастанд.',
    'The potter\'s name is known. The upper market has bowls with different marks.');
  return local('Чаша найдена. Заррина ждёт на рынке.',
    'Коса ёфт шуд. Заррина дар бозор интизор аст.',
    'The bowl is found. Zarrina is waiting at the market.');
}

export function stoneHint(s:Pick<SaveData,'flags'>):string{
  const clay=clayImprintKnown(s),ash=ashStampKnown(s);
  if(!clay)return local('В Лотке гончаров, у Западных ворот, поверни матрицу по трещине и подержи над ней чароғ.',
    'Дар Новаи кулолон, назди Дарвозаи ғарбӣ, қолабро аз рӯи тарқиш гардон ва чароғро болояш нигоҳ дор.',
    'At the Potters\' Tray by the West Gate, turn the mold along the crack and hold your charog over it.');
  if(!ash)return local('В Зольной, над Лотком гончаров, поставь печать на серый черепок. Обгорелый её не удержит.',
    'Дар Хокистардон, болои Новаи кулолон, муҳрро ба шикастапораи хокистарӣ зан. Сӯхтааш онро нигоҳ намедорад.',
    'In the Ash Room above the Potters\' Tray, press the seal on the gray sherd. The burnt one won\'t hold it.');
  if(!errandProof(s,STONE.name))return local('Оба следа есть. Присядь на скамью в Беседке гончара, под Сводом мастерских.',
    'Ҳар ду из ҳаст. Дар Айвони кулол, зери Тоқи устохонаҳо, ба харак шин.',
    'You have both traces. Sit on the bench in the Potter\'s Shelter, below the Workshop Vault.');
  if(!errandProof(s,STONE.bowl))return local('На Согдийском рынке, в верхнем ряду у самовара, найди чашу Мехрдода: бороздка между двух ладоней.',
    'Дар бозори суғдӣ, қатори боло, назди самовор косаи Меҳрдодро ёб: изи ресмон дар байни ду каф.',
    'In the upper row of the Sogdian market, by the samovar, find Mehrdod\'s bowl: a groove between two palms.');
  return local('Отнеси чашу Заррине. Её скамья внизу, под правым настилом рынка.',
    'Косаро ба Заррина бар. Харакаш дар поён, зери тахтаҳои рости бозор аст.',
    'Take the bowl to Zarrina. Her bench is below the right-hand boards of the market.');
}

/** Match the existing interaction before advertising it on the counter. */
export function zarrinaActionLabel(s:SaveData,authored:boolean):string{
  if(!authored)return 'Заррина';
  if(s.flags[MEASURE.quest]!==2)return zarrinaName();
  const stage=stoneStage(s);
  return stage==='offer'||stage==='active'||stage==='return'?STONE_WORDS.talk():publicWeighingLabel();
}
