import type {QuestDef} from '../game/quests';
import type {RouteGuidanceMode} from '../game/route-guidance';
import type {SaveData} from '../game/save';
import {getLang} from '../ui/i18n';
import {ASHT_CAMP_LAYOUT,isAuthoredAshtCamp} from '../world/asht-camp-route';
import {atlas,expedition} from '../world/expedition-mode';
import type {RoomDef} from '../world/room';
import {SHEARS_LAYOUT as S} from '../world/shears-route';
import {errandState} from './expedition-errand-state';
import {WOOL_LAYOUT as W} from '../world/wool-route';
import {getRoom} from '../world/world';
import {ashtSaltLinked} from './expedition-asht-camp';
import {saltStepLinked} from './expedition-salt-step-route';
import {satchelLinked} from './expedition-satchel-route';
import {shearsAllows,shearsLinked} from './expedition-shears-route';
import {shearsSettled} from './expedition-shears';
import {woolLinked} from './expedition-wool-route';
import {woolCanopyDone} from './expedition-wool';

export const YARN_QUEST='q:yarn';
export const YARN_TWIST='yarn:twist_matched';
export const YARN_FLOCK='yarn:flock_watched';
export const YARN_COMPARE={samples:[[43,10],[49,10]],match:1,reference:W.loom} as const;
/** Stand quietly by the rail until the flock visibly settles. No second button is needed. */
export const YARN_OBSERVE={stand:[72,10],approach:[64,74]} as const;

type Lookup=(id:string)=>RoomDef|undefined;
const ids=['a_camp','a_salt','a_wool','l_rock','a_step','a_satchel','a_shears'] as const;
let cached:readonly (RoomDef|undefined)[]|undefined;
let linked=false;
export function yarnJournalLinked(lookup:Lookup=getRoom):boolean{
  const rooms=ids.map(lookup);
  if(lookup===getRoom&&cached?.every((r,i)=>r===rooms[i]))return linked;
  const [camp,salt,wool,rock,step,satchel,shears]=rooms;
  const [x,y]=ASHT_CAMP_LAYOUT.umed;
  const scans=wool&&[YARN_COMPARE.reference,...YARN_COMPARE.samples].every(([tx,ty])=>
    [-1,0,1].every(i=>wool.rows[ty-1]?.[tx+i]==='.'&&wool.rows[ty]?.[tx+i]==='.'&&wool.rows[ty+1]?.[tx+i]==='#'))&&
    wool.ents?.filter(e=>e.type==='woolYarn').length===1&&wool.ents.some(e=>e.type==='woolYarn'&&e.x===W.loom[0]&&e.y===W.loom[1]);
  const [px,py]=YARN_OBSERVE.stand;
  const rail=shears?.rows[py]?.[px]==='.'&&shears.rows[py+1]?.[px]==='#'&&
    Array.from({length:7},(_,i)=>76+i).every(tx=>shears.rows[8]?.[tx]==='.'&&shears.rows[9]?.[tx]==='.'&&shears.rows[10]?.[tx]==='.'&&shears.rows[11]?.[tx]==='#')&&
    shears.ents?.filter(e=>e.type==='shearsYard').length===1&&shears.ents.some(e=>e.type==='shearsYard'&&e.x===S.station[0]&&e.y===S.station[1]);
  const result=!!camp&&isAuthoredAshtCamp(camp)&&camp.ents?.filter(e=>e.type==='npc'&&e.id==='umed').length===1&&!!camp.ents.some(e=>e.type==='npc'&&e.id==='umed'&&e.x===x&&e.y===y)&&
    camp.rows[y]?.[x]==='.'&&camp.rows[y+1]?.[x]==='#'&&
    !!scans&&rail&&ashtSaltLinked(camp,salt)&&woolLinked(wool,salt,'salt')&&woolLinked(wool,rock,'rock')&&
    saltStepLinked(step,rock,'rock')&&satchelLinked(step,satchel)&&shearsLinked(satchel,shears);
  if(lookup===getRoom){cached=rooms;linked=result;}
  return result;
}
const live=()=>expedition&&!atlas&&yarnJournalLinked();
type Proof=Pick<SaveData,'flags'>;
type Archive=Pick<SaveData,'flags'|'abilities'>;
export const yarnActive=(s:Proof)=>errandState(s,YARN_QUEST)===1;
export const yarnTwistMatched=(s:Proof)=>s.flags[YARN_TWIST]===1&&woolCanopyDone(s);
export const yarnFlockWatched=(s:Proof)=>s.flags[YARN_FLOCK]===1&&shearsSettled(s);
export const yarnNeedsTwist=(s:Proof)=>yarnActive(s)&&live()&&!yarnTwistMatched(s);
export const yarnCanCompare=(s:Proof)=>yarnNeedsTwist(s)&&woolCanopyDone(s);
export const yarnCanWatch=(s:Proof)=>yarnActive(s)&&live()&&shearsSettled(s)&&!yarnFlockWatched(s);
export const yarnReady=(s:Proof)=>yarnActive(s)&&live()&&yarnTwistMatched(s)&&yarnFlockWatched(s);
export const yarnCompleted=(s:Proof)=>s.flags[YARN_QUEST]===2&&yarnTwistMatched(s)&&yarnFlockWatched(s);
export const yarnCanOffer=(s:Archive)=>errandState(s,YARN_QUEST)===0&&shearsAllows(s)&&live();

export function yarnAccept(s:Archive):boolean{
  if(!yarnCanOffer(s))return false;
  // Only new receipts reset, and only after deliberately accepting the errand.
  Reflect.deleteProperty(s.flags,YARN_TWIST);Reflect.deleteProperty(s.flags,YARN_FLOCK);
  s.flags[YARN_QUEST]=1;
  return true;
}
/** Called only from a grounded press at a mounted sample, after inspecting the reference. */
export function yarnMatch(s:Proof,sample:number):boolean{
  if(sample!==YARN_COMPARE.match||!yarnCanCompare(s))return false;
  s.flags[YARN_TWIST]=1;
  return true;
}
/** Called only when the mounted flock reaches its visible calm pose under quiet grounded observation. */
export function yarnObserve(s:Proof):boolean{
  if(!yarnCanWatch(s))return false;
  s.flags[YARN_FLOCK]=1;
  return true;
}
/** Never called by either room actor or a read-only journal draw. */
export function yarnFinish(s:Proof):boolean{
  if(!yarnReady(s))return false;
  s.flags[YARN_QUEST]=2;
  return true;
}

export const YARN_COPY={
  ru:{
    title:'Тёплая кромка',umed:'Умед',hero:'Курьер',ask:'Спросить о пологе',
    reportAction:'Рассказать о пологе и стаде',accept:'Помогу',report:'Рассказать',later:'Не сейчас',confirm:'Выбрать',back:'Назад',
    accepted:'Новое поручение',complete:'Поручение выполнено',done:'выполнено',of:'из',active:'в пути',rewardLabel:'Итог:',reward:'Сухое укрытие у широкого загона',
    offer:[
      'Мы с мамой нашли оборванную пряжу. Бабушка крутила нить на свой лад. Её мерка осталась на раме полога.',
      'Сверь пряжу с меркой. А у ножниц посмотри, где овцы стоят, когда их никто не гонит. Там сошьём ещё один полог.',
    ],
    acceptLine:'Сверю нить и посмотрю, куда стадо пойдёт само.',
    reportLines:[
      'Скрутка совпала. Нить бабушкина. Овцы сами пошли в широкий загон и перестали тесниться.',
      'Тогда навес поставим у широкой ограды, а узкую калитку не запрем. Бабушка никогда не загоняла овец под крышу силой.',
    ],
    closing:'Спасибо. Теперь, если пойдёт дождь, им будет куда уйти.',
    after:'Умед оставил проход к сухому укрытию открытым. Кромка сшита бабушкиной нитью.',
    inspect:'Осмотреть мерку на раме',reference:'Два светлых стежка на мерке показывают, как бабушка крутила нить.',
    sample:'Сверить скрутку',firstLook:'Сначала осмотри старую мерку на раме.',wrong:'Стежки идут в другую сторону. Посмотри на мерку ещё раз.',
    matched:'Скрутка совпала. Эта пряжа с бабушкиной рамы.',
    follow:'Овцы у дальней правой ограды. Подойди не спеша.',watch:'Овцы прислушиваются',settling:'Овцы успокаиваются',early:'Не спеши: дай овцам привыкнуть.',
    folded:'Мерка зажата перекошенной рамой. Собери пряжу и расправь полог.',
    watched:'Овцы стоят свободно. У ограды достаточно места для полога.',
    unwoven:['Мерка зажата перекошенной рамой. Сначала расправь полог.','В Шерстяном дворе мерка зажата перекошенной рамой. Сначала расправь полог.','Собери пряжу и почини полог: зажатая мерка расправится.'],
    loom:['Умед ищет бабушкину пряжу.','В Шерстяном дворе мерка на раме теперь видна.','Осмотри мерку и сравни её с катушками рядом.'],
    flock:['Стадо само покажет, где ему спокойно.','У ножниц проверь, где овцы останавливаются без понуканий.','Дай стаду перейти в широкий загон. Тихо постой у ограды, пока овцы не опустят головы и не разойдутся.'],
    end:['Поделись с Умедом тем, что заметил.','Умед ждёт в лагере у чайника.','Вернись в Кош и отдельно расскажи Умеду о пряже и стаде.'],
  },
  tg:{
    title:'Ҳошияи гарм',umed:'Умед',hero:'Хаткашон',ask:'Дар бораи соябон пурсидан',
    reportAction:'Дар бораи соябон ва рама гуфтан',accept:'Ёрӣ медиҳам',report:'Нақл кардан',later:'Ҳоло не',confirm:'Интихоб',back:'Бозгашт',
    accepted:'Супориши нав',complete:'Супориш иҷро шуд',done:'иҷро шуд',of:'аз',active:'дар роҳ',rewardLabel:'Натиҷа:',reward:'Паноҳ назди оғили васеъ',
    offer:[
      'Ману модарам риштаи кандашударо ёфтем. Модаркалонам риштаро ба тарзи худ метофт. Намунааш дар чорчӯбаи соябон мондааст.',
      'Риштаро бо намуна муқоиса кун. Назди қайчӣ бубин, ки гӯсфандон бе рондан дар куҷо меистанд. Дар ҳамон ҷо боз як соябон медӯзем.',
    ],
    acceptLine:'Риштаро месанҷам ва мебинам, ки рама худаш ба куҷо меравад.',
    reportLines:[
      'Тоби ришта мувофиқ аст. Ришта аз они модаркалонат. Гӯсфандон худашон ба оғили васеъ рафтанд ва дигар ҳамдигарро тела намедиҳанд.',
      'Пас соябонро назди панҷараи васеъ мемонем, даричаи тангро намебандем. Модаркалонам гӯсфандонро маҷбур намекард, ки зери бом дароянд.',
    ],
    closing:'Раҳмат. Акнун, агар борон борад, ҷои паноҳ доранд.',
    after:'Умед роҳи паноҳгоҳи хушкро боз монд. Ҳошия бо риштаи модаркалонаш дӯхта шудааст.',
    inspect:'Намунаи рӯи чорчӯбаро дидан',reference:'Ду кӯки равшани намуна нишон медиҳанд, ки модаркалон риштаро чӣ гуна метофт.',
    sample:'Тоби риштаро санҷидан',firstLook:'Аввал намунаи кӯҳнаро дар чорчӯба бин.',wrong:'Кӯкҳо ба тарафи дигар моиланд. Ба намуна боз нигоҳ кун.',
    matched:'Тоби ришта мувофиқ аст. Ришта аз чорчӯбаи модаркалон аст.',
    follow:'Гӯсфандон назди панҷараи дури ростанд. Оҳиста наздик шав.',watch:'Гӯсфандон гӯш меандозанд',settling:'Гӯсфандон ором мешаванд',early:'Шитоб накун: бигзор гӯсфандон одат кунанд.',
    folded:'Намуна дар чорчӯбаи каҷ дармондааст. Риштаро ҷамъ кун ва соябонро рост кун.',
    watched:'Гӯсфандон озод меистанд. Назди панҷара барои соябон ҷой ҳаст.',
    unwoven:['Намуна дар чорчӯбаи каҷ дармондааст. Аввал соябонро рост кун.','Дар ҳавлии пашм намуна дар чорчӯбаи каҷ дармондааст. Аввал соябонро рост кун.','Риштаро ҷамъ кун ва соябонро таъмир кун, то намуна кушода шавад.'],
    loom:['Умед риштаи модаркалонашро меҷӯяд.','Дар ҳавлии пашм намунаи рӯи чорчӯба акнун намоён аст.','Намунаро бин ва бо риштаи ғалтакҳои паҳлӯ муқоиса кун.'],
    flock:['Рама худаш нишон медиҳад, ки дар куҷо ором аст.','Назди қайчӣ бубин, ки гӯсфандон бе рондан куҷо меистанд.','Бигзор рама ба оғили васеъ гузарад. Назди панҷара ором ист, то гӯсфандон сар хам кунанд ва пароканда шаванд.'],
    end:['Ба Умед он чиро ки дидӣ, гӯй.','Умед назди чойник дар бошишгоҳ интизор аст.','Ба Кӯш баргард ва ба Умед ҷудогона дар бораи ришта ва рама нақл кун.'],
  },
  en:{
    title:'A Warm Hem',umed:'Umed',hero:'Courier',ask:'Ask about the canopy',
    reportAction:'Tell Umed about the canopy',accept:'I\'ll help',report:'Tell Umed',later:'Not now',confirm:'Choose',back:'Back',
    accepted:'New errand',complete:'Errand complete',done:'complete',of:'of',active:'in progress',rewardLabel:'Outcome:',reward:'Dry shelter by the wide pen',
    offer:[
      'Mum and I found some torn yarn. Gran spun hers a certain way. She left a sample on the canopy frame.',
      'Check the yarn against her sample. At the shears, see where the sheep stand when nobody drives them. We can sew another shelter there.',
    ],
    acceptLine:'I\'ll match the yarn and see where the flock goes on its own.',
    reportLines:[
      'The twist matches. It is Gran\'s yarn. The sheep went to the wide pen and stopped crowding each other.',
      'Then the shelter goes beside the wide fence. I\'ll leave the gate open. Gran never made the sheep go under cover.',
    ],
    closing:'Thanks. They\'ll have somewhere to go when it rains.',
    after:'Umed left the passage to the dry shelter open. He stitched the hem with his grandmother\'s yarn.',
    inspect:'Inspect the sample on the frame',reference:'The two pale stitches show how Gran twisted the wool.',
    sample:'Compare the twist',firstLook:'Look at the old sample on the frame first.',wrong:'These stitches lean the other way. Look at the sample again.',
    matched:'The twist matches. This yarn is from Gran\'s frame.',
    follow:'The sheep are by the far fence to the right. Approach slowly.',watch:'The sheep are listening',settling:'The sheep are settling',early:'Easy now: give the sheep a moment.',
    folded:'The sample is caught in the crooked frame. Gather the yarn and straighten the canopy.',
    watched:'The sheep have room to stand. There is space for the shelter by the fence.',
    unwoven:['The sample is caught in the crooked frame. Straighten the canopy first.','In the Wool Yard, the crooked frame traps the sample. Straighten the canopy first.','Gather the yarn and mend the canopy to free the trapped sample.'],
    loom:['Umed is looking for his grandmother\'s yarn.','The sample on the frame in the Wool Yard is visible now.','Inspect the sample, then compare the spools beside it.'],
    flock:['Let the flock show you where it feels safe.','At the shears, see where the sheep settle when nobody drives them.','Let the flock move to the wide pen. Wait quietly by the fence until the sheep lower their heads and spread out.'],
    end:['Tell Umed what you saw.','Umed is by the kettle in the camp.','Return to the camp. Speak to Umed separately about the yarn and the flock.'],
  },
} as const;
type YarnStage='unwoven'|'loom'|'flock'|'end';
function yarnStage(s:Proof):YarnStage{
 return !yarnTwistMatched(s)?(woolCanopyDone(s)?'loom':'unwoven'):!yarnFlockWatched(s)?'flock':'end';
}
const localAction={
 ru:{rhythm:'У ножниц сделай два коротких щелчка, второй — когда они снова раскроются.',settled:'Тихо постой у дальней правой ограды, пока овцы не опустят головы и не разойдутся.',report:'Отдельно расскажи Умеду о пряже и стаде.'},
 tg:{rhythm:'Қайчиро ду бор кӯтоҳ ҷарс зан: бори дуюм, вақте ки боз кушода мешавад.',settled:'Назди панҷараи дури рост ором ист, то гӯсфандон сар хам кунанд ва пароканда шаванд.',report:'Ба Умед ҷудогона дар бораи ришта ва рама нақл кун.'},
 en:{rhythm:'Make two short clicks at the shears, the second when they open again.',settled:'Wait quietly at the far right fence until the sheep lower their heads and spread out.',report:'Tell Umed separately about the yarn and the flock.'},
} as const;
/** Both observations may be earned independently; local guidance follows the current site. */
export function yarnJournalGuidance(s:Archive,room:string,mode:RouteGuidanceMode):string|null{
 if(mode==='explore'||!yarnActive(s)||!live())return null;
 const lang=getLang(),w=YARN_COPY[lang],action=localAction[lang];
 if(room==='a_wool'&&!yarnTwistMatched(s)){
  const words=w[woolCanopyDone(s)?'loom':'unwoven'];
  return words[mode==='help'?2:1];
 }
 if(room==='a_shears'&&!yarnFlockWatched(s)&&shearsAllows(s))return mode==='help'?(shearsSettled(s)?action.settled:action.rhythm):w.flock[1];
 if(room==='a_camp'&&yarnReady(s))return mode==='help'?action.report:w.end[1];
 return null;
}
export const EXPEDITION_YARN_JOURNAL:QuestDef={
  id:'yarn',giver:'umed',
  get name(){return YARN_COPY[getLang()].title;},
  known:s=>live()&&(yarnActive(s)||yarnCompleted(s)),
  done:s=>live()&&yarnCompleted(s),
  progress:s=>[yarnCompleted(s)?2:yarnActive(s)?Number(yarnTwistMatched(s))+Number(yarnFlockWatched(s)):0,2],
  hint:s=>{
    const w=YARN_COPY[getLang()];
    if(yarnCompleted(s))return w.after;
    if(!yarnActive(s))return w.title;
    const stage=yarnStage(s),words=w[stage];
    // The folded sample line already states both the cause and its place.
    return stage==='unwoven'?words[1]:words[0]+' '+words[1];
  },
  get after(){return YARN_COPY[getLang()].after;},
  get reward(){return YARN_COPY[getLang()].reward;},
};
