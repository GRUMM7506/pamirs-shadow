import {TILE} from '../config';
import {windGust} from '../game/player';
import {PAMIR_TRACK02_LAYOUT as L,PAMIR_TRACK02_WIND,TRACK02_PHASE_OFFSET,pamirTrack02Wind} from '../world/pamir-track02-route';

export const TRACK_GUST_MAX=PAMIR_TRACK02_WIND;
export const TRACK_GUST_LIMIT=.72;
export const TRACK_FOLD_TICKS=36;
export type GustIndex=0|1;
const offset=(i:GustIndex)=>i===0?0:TRACK02_PHASE_OFFSET;
/** Native windGust is the only oscillator for these two local opposed mouths. */
export function trackGustValue(i:GustIndex,time:number):number{
  const [l,r,t,b]=L.zones[i];
  return pamirTrack02Wind((l+r)*TILE/2,(t+b)*TILE/2,time);
}
export function trackGustDeclining(i:GustIndex,time:number):boolean{
  const t=time+offset(i);
  return windGust(t)<=TRACK_GUST_LIMIT&&windGust(t)<windGust(t-1);
}
export const TRACK_GUST_WORDS={
  ru:{
    begin:'Проверить первый стяг',start:'Стяг выгибает против тебя. Входи в поток, когда ткань начинает опадать.',
    early:'Порыв ещё слишком силён или набирает силу. Вернись по страховке и дождись спада.',
    miss:'Уступ не удержал прыжок. Нижний настил безопасен; попробуй снова.',
    first:'Первый стяг пройден. Поднимись ко второму на другой стороне.',
    turn:'Подтянуть второй стяг',turnDone:'Теперь ветер против тебя в обратном направлении. Развернись и прыгай на спаде.',
    success:'Оба стяга пройдены. У первого паруса можно собрать ткань.',
    fold:'Сложить парус',holding:'Удерживай ткань, пока валик не соберёт её.',
    interrupted:'Ткань снова распустилась. Можно повторить.',
    read:'Осмотреть сложенный парус',
    done:'На снегу этот парус был заметен издалека. Мы убирали его, когда ветер менялся: по нему знали, что надо ждать, а не отправлять человека навстречу метели.',
  },
  tg:{
    begin:'Парчами аввалро санҷ',start:'Шамол парчамро бар зидди ту мекашад. Вақте матоъ суст мешавад, ба ҷараён даро.',
    early:'Шамол ҳанӯз сахт аст ё қувват мегирад. Аз такягоҳи эҳтиётӣ баргард ва сустшавиро интизор шав.',
    miss:'Ба канор нарасидӣ. Тахтаи поён бехатар аст; боз кӯшиш кун.',
    first:'Аз парчами аввал гузаштӣ. Ба парчами дуюм дар тарафи дигар боло рав.',
    turn:'Парчами дуюмро бикаш',turnDone:'Акнун шамол ба самти баръакс муқобили туст. Баргард ва ҳангоми сустшавӣ биҷаҳ.',
    success:'Аз ҳар ду парчам гузаштӣ. Назди бодбони аввал матоъро ғун кардан мумкин аст.',
    fold:'Бодбонро ғун кун',holding:'Матоъро нигоҳ дор, то меҳвар онро ғун кунад.',
    interrupted:'Матоъ боз паҳн шуд. Боз кӯшиш кардан мумкин аст.',
    read:'Бодбони ғуншударо бин',
    done:'Дар барф ин бодбон аз дур намоён буд. Вақте шамол самташро дигар мекард, онро ғун мекардем: одамон медонистанд, ки бояд интизор шаванд, на ин ки касеро ба тӯфон фиристанд.',
  },
  en:{
    begin:'Check the first flag',start:'The flag bends against you. Enter the stream as the cloth begins to fall.',
    early:'The gust is still too strong or rising. Return by the catch and wait for it to ease.',
    miss:'You missed the ledge. The lower deck is safe; try again.',
    first:'First flag cleared. Climb to the second flag above.',
    turn:'Tighten the second flag',turnDone:'Now the wind opposes you in the other direction. Turn back and jump as it eases.',
    success:'Both flags cleared. Gather the cloth at the first sail.',
    fold:'Fold the sail',holding:'Hold the cloth while the roller gathers it.',
    interrupted:'The cloth unfurled. You can try again.',
    read:'Inspect the folded sail',
    done:'This sail could be seen from far across the snow. We took it in when the wind changed: people knew to wait rather than send someone into a blizzard.',
  },
} as const;
