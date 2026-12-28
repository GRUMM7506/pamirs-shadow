import type {SaveData} from '../game/save';
import type {Gift,Talk} from '../game/lore';
import type {Lang} from '../game/settings';
import {UPPER_PIER_NET} from '../world/expedition-upper-pier';
import {spyAlbumKnown} from './expedition-spy';
import {local} from './lost-address';
import {errandProof,errandState,legacyStoryReceipt} from './expedition-errand-state';

/** «Старая ватерлиния». Снимок в глазке — прежняя находка альбома, её флаг здесь только читается. */
export const WATERLINE={quest:'q:line',west:'l_line_west',east:'l_line_east'} as const;
export const WATERLINE_REWARD=45;
export const WATERLINE_START='talk:q_line_start',WATERLINE_DONE='talk:q_line_done';

type Save=Pick<SaveData,'flags'|'abilities'>;
export type WaterlineStage='locked'|'offer'|'active'|'return'|'done';

export function waterlineStage(s:Save):WaterlineStage{
  const q=errandState(s,WATERLINE.quest);
  if(q===2)return 'done';
  if(q===null)return 'locked';
  if(q===1)return errandProof(s,WATERLINE.west)&&errandProof(s,WATERLINE.east)&&spyAlbumKnown(s.flags)?'return':'active';
  // Разговор возможен после её Девятой строки и когда верхняя сеть пропускает и к Камню, и к глазку.
  return s.flags['q:flood_record']===2&&legacyStoryReceipt(s.flags['talk:q_flood_after'])&&legacyStoryReceipt(s.flags[UPPER_PIER_NET])&&s.abilities.includes('swim')
    ?'offer':'locked';
}

type Row=[who:'sitora'|'hero',ru:string,tg:string,en:string];
const scenes:Record<'offer'|'return'|'waiting'|'after',Row[]>={
  offer:[
    ['sitora','Новые сваи ставят на два локтя ниже старых. Говорят, вода сюда не доходила. Мол, тебе семь лет было, померещилось.',
      'Сутунҳои навро ду оринҷ пасттар аз кӯҳнаҳо мезананд. Мегӯянд, об то ин ҷо нарасида буд. Гӯё ту ҳафтсола будӣ, ба чашмат намудааст.',
      'They\'re setting the new piles two cubits lower than the old ones. They say the water never came this high. You were seven, they say, you imagined it.'],
    ['hero','А докуда она дошла?','Пас то куҷо расида буд?','How high did it come?'],
    ['sitora','Вот дощечка с моей зарубкой. На Камне с ватерлинией есть тёмная полоса. Приложи с обоих берегов. Если вровень, это вода. Трещина вровень не ляжет.',
      'Ана тахтача бо нишони ман. Дар Санги хати об рахи тира ҳаст. Аз ҳар ду соҳил бимон. Агар баробар бошад, ин об аст. Тарқиш баробар намешавад.',
      'Here\'s a board with my notch in it. There\'s a dark line on Waterline Rock. Hold it up on both banks. If it\'s level, that was water. A crack wouldn\'t be.'],
    ['sitora','И в мой глазок загляни, что над пляжем. Там наша стена уходит под воду. Сама я смотреть боюсь.',
      'Ба дурбини ман ҳам нигар, болои соҳил. Он ҷо девори мо зери об меравад. Худам нигоҳ кардан метарсам.',
      'And look through my lens above the beach. You can see our wall going under. I\'m afraid to look myself.'],
  ],
  return:[
    ['hero','На обоих берегах вровень. И в глазке стена уходит под воду от той же черты.',
      'Дар ҳар ду соҳил баробар аст. Дар дурбин ҳам девор аз ҳамон хат зери об меравад.',
      'It\'s level on both banks. And in the lens the wall goes under at that same line.'],
    ['sitora','Значит, не померещилось.','Пас, ба чашмам нанамудааст.','So I didn\'t imagine it.'],
    ['hero','Прибить дощечку к свае? Что написать?','Тахтачаро ба сутун занам? Чӣ нависам?','Shall I nail the board to the pile? What should it say?'],
    ['sitora','Две черты. Внизу «сегодня». А наверху… Не «беда». Напиши: «Досюда нас поднимали на руках».',
      'Ду хат. Дар поён «имрӯз». Дар боло бошад… На «фалокат». Навис: «То ин ҷо моро дастбардор карда буданд».',
      'Two lines. "Today" at the bottom. And at the top… Not "disaster". Write, "They held us up this high."'],
    ['sitora','Пусть сваи по верхней меряют. И дети пусть меряются. Держи, это с причального сбора. Я расписалась.',
      'Сутунҳоро аз рӯи хати боло чен кунанд. Кӯдакон ҳам қад чен кунанд. Гир, ин аз пули бандар аст. Ман имзо кардам.',
      'Let them measure the piles by the top line. The children can measure themselves too. Take this, it\'s from the mooring fees. I signed for it.'],
  ],
  waiting:[
    ['sitora','Дощечка при тебе? Не спеши. Полоса столько лет ждала.',
      'Тахтача бо туст? Шитоб накун. Он хат ин қадар сол интизор шуд.',
      'Got the board with you? Don\'t rush. That line has waited all these years.'],
  ],
  after:[
    ['sitora','Вчера мальчишка встал у сваи на цыпочки. До верхней черты не достал. И хорошо.',
      'Дирӯз писарбачае назди сутун рӯи нӯги по истод. То хати боло нарасид. Ва хуб шуд.',
      'A boy stood on tiptoe by the pile yesterday. He couldn\'t reach the top line. Good.'],
  ],
};
const column=(lang:Lang)=>lang==='tg'?2:lang==='en'?3:1;
export const waterlineLines=(beat:keyof typeof scenes,lang:Lang):Talk=>scenes[beat].map(row=>[row[0],row[column(lang)]]);
export const waterlineSpeaker=(who:string,lang:Lang):string|undefined=>
  who==='sitora'?({ru:'Ситора',tg:'Ситора',en:'Sitora'})[lang]:who==='hero'?({ru:'Курьер',tg:'Қосид',en:'Courier'})[lang]:undefined;

export type WaterlineTalk={lines:Talk;key:string|null;gift?:Gift;commitOnFinish?:boolean};
/** Чистый выбор: просмотр реплики ничего не записывает. */
export function waterlineTalk(s:Save,lang:Lang):WaterlineTalk|null{
  const stage=waterlineStage(s);
  if(stage==='offer')return {lines:waterlineLines('offer',lang),key:WATERLINE_START,gift:{quest:'line'},commitOnFinish:true};
  if(stage==='return')return {lines:waterlineLines('return',lang),key:WATERLINE_DONE,
    gift:{done:'line',coins:WATERLINE_REWARD},commitOnFinish:true};
  if(stage==='active')return {lines:waterlineLines('waiting',lang),key:null};
  return stage==='done'?{lines:waterlineLines('after',lang),key:null}:null;
}

export const WATERLINE_WORDS={
  hold:()=>local('Держи вверх — поднимать дощечку','Болоро нигоҳ дор — тахтачаро бардор','Hold Up to raise the board'),
  release:()=>local('Отпусти на тёмной полосе','Дар рахи тира раҳо кун','Let go at the dark line'),
  low:()=>local('Зарубка ниже полосы.','Нишон аз рах пасттар аст.','The notch is below the line.'),
  high:()=>local('Зарубка выше полосы.','Нишон аз рах болотар аст.','The notch is above the line.'),
  first:(side:'west'|'east')=>side==='west'
    ? local('На этом берегу зарубка легла на полосу. Теперь другой берег, под сводом.','Дар ин соҳил нишон ба рах рост омад. Акнун соҳили дигар, аз зери тоқ.','On this bank the notch meets the line. Now the other bank, under the arch.')
    : local('На дальнем берегу зарубка легла на полосу. Теперь ближний, под сводом.','Дар соҳили дур нишон ба рах рост омад. Акнун соҳили наздик, аз зери тоқ.','On the far bank the notch meets the line. Now the near one, back under the arch.'),
  both:()=>local('На обоих берегах вровень. Это стояла вода.','Дар ҳар ду соҳил баробар. Ин ҷо об истода буд.','Level on both banks. The water stood here.'),
  read:()=>local('Прочитать черты','Хатҳоро хондан','Read the lines'),
  post:()=>local('Нижняя: «Сегодня». Верхняя: «Досюда нас поднимали на руках. Ситора, семь лет».',
    'Поён: «Имрӯз». Боло: «То ин ҷо моро дастбардор карда буданд. Ситора, ҳафтсола».',
    'The lower line says "Today". The upper one: "They held us up this high. Sitora, seven."'),
} as const;

export function waterlineProgress(s:Pick<SaveData,'flags'>):[number,number]{
  return [+errandProof(s,WATERLINE.west)+ +errandProof(s,WATERLINE.east)+ +spyAlbumKnown(s.flags),3];
}
export function waterlineNote(s:Pick<SaveData,'flags'>):string{
  const [found]=waterlineProgress(s);
  if(found===3)return local('Отметки и снимок совпали. Ситора ждёт на Пирсе.',
    'Нишонаҳо ва акс мувофиқанд. Ситора дар Бандар интизор аст.',
    'The marks and the picture agree. Sitora is waiting at the Pier.');
  return local('Ситора хочет проверить, до какой черты дошла вода. У неё есть зарубка и глазок.',
    'Ситора мехоҳад санҷад, ки об то кадом хат расида буд. Ӯ нишон ва дурбин дорад.',
    'Sitora wants to check how high the water reached. She has a notch and a lens.');
}

export function waterlineHint(s:Pick<SaveData,'flags'>):string{
  const west=errandProof(s,WATERLINE.west),east=errandProof(s,WATERLINE.east);
  if(!west&&!east)return local('Подними дощечку к тёмной полосе на Камне с ватерлинией. Он за Сломанным гребнем, к западу от Верхней пристани.',
    'Тахтачаро то рахи тираи Санги хати об бардор. Он паси Теғаи шикаста, ғарбтар аз бандари боло аст.',
    'Raise the board to the dark line at Waterline Rock. It\'s beyond the Broken Spur, west of the Upper Pier.');
  if(!west)return local('Дальний берег отмечен. Нырни под сводом и проверь полосу с западной стороны Камня.',
    'Соҳили дур қайд шуд. Зери тоқ ғӯта зан ва рахро аз тарафи ғарбии Санг бисанҷ.',
    'The far bank is marked. Dive under the arch and check the line on the west side of the Rock.');
  if(!east)return local('Этот берег отмечен. Нырни под сводом и проверь полосу с восточной стороны Камня.',
    'Ин соҳил қайд шуд. Зери тоқ ғӯта зан ва рахро аз тарафи шарқии Санг бисанҷ.',
    'This bank is marked. Dive under the arch and check the line on the east side of the Rock.');
  if(!spyAlbumKnown(s.flags))return local('Полоса вровень. Сними стену дома через Глазок Ситоры, под Козырьком берега, к востоку от Верхней пристани.',
    'Рах баробар аст. Девори хонаро аз Дурбини Ситора, зери Рафи соҳил, дар шарқи Бандари боло, акс гир.',
    'The line is level. Photograph the house wall through Sitora\'s Lens, below the Beach Overlook, east of the Upper Pier.');
  return local('Оба берега и глазок показывают одно. Вернись к Ситоре на Пирс.',
    'Ҳар ду соҳил ва дурбин якро нишон медиҳанд. Ба назди Ситора ба Бандар баргард.',
    'Both banks and the lens agree. Return to Sitora at the Pier.');
}
