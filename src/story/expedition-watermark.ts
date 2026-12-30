import type {Lang} from '../game/settings';
import {SILL_PURSE as WATERMARK_PURSE,SILL_WATERMARK as WATERMARK_FLAG} from '../world/sill-route';
import {sharifBootProof} from './expedition-sharif-boot';

export {WATERMARK_FLAG,WATERMARK_PURSE};
export const WATERMARK_COINS=32;

/** A marked lock and a collected purse are separate historical records. */
export function watermarkOpened(flags:Readonly<Record<string,unknown>>):boolean {
  return sharifBootProof(flags[WATERMARK_FLAG]);
}

export const SILL_LEDGER_NOTE={
  text:'На полях ведомости: насечки считают дорогу звука туда и обратно.',
  textTg:'Дар канори дафтар: нишонаҳо роҳи рафту баргашти садоро мешуморанд.',
  textEn:'In the margin: the notches count how far the sound goes there and back.',
} as const;

export const SILL_BOBO_NOTE={
  text:'Бобо, я дошла сама. Обратно неси меня ты.',
  textTg:'Бобо, худам то ин ҷо расидам. Дар бозгашт маро ту бардор.',
  textEn:'Bobo, I made it here by myself. You carry me back.',
} as const;

interface EchoWords {
  materials:readonly [string,string,string];
  strike:string;
  retry:string;
  open:string;
}

export const SILL_ECHO_WORDS:Record<Lang,EchoWords>={
  ru:{materials:['Дуб','Сланец','Медь'],strike:'Постучать',retry:'Удары слились. Снова тихо.',open:'За решёткой отозвался засов.'},
  tg:{materials:['Булут','Варақсанг','Мис'],strike:'Тақ-тақ кардан',retry:'Зарбаҳо омехтанд. Боз хомӯшӣ.',open:'Паси панҷара забона садо дод.'},
  en:{materials:['Oak','Slate','Copper'],strike:'Knock',retry:'The knocks overlapped. It is quiet again.',open:'The bolt answered behind the bars.'},
};
