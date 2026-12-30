import type {Lang} from '../game/settings';

/** Optional repair and its eventual landing placement, not the Crown winch. */
export const RIGGER_FLOAT='l_rigger_float';

export function riggerFloatReady(flags:Readonly<Record<string,unknown>>):boolean {
  const value=flags[RIGGER_FLOAT];
  return value===true||typeof value==='number'&&Number.isInteger(value)&&value>=1;
}

export function riggerFloatPlaced(flags:Readonly<Record<string,unknown>>):boolean {
  const value=flags[RIGGER_FLOAT];
  return typeof value==='number'&&Number.isInteger(value)&&value>=2;
}

export const RIGGER_NOTE={
  text:'На уцелевшем дереве остался след от мокрого шнура.',
  textTg:'Дар чӯби солим изи ресмони тар мондааст.',
  textEn:'The wet cord left a mark on the sound wood.',
} as const;

type RiggerWords={
  seat:string;pull:string;seated:string;tight:string;ready:string;placed:string;
};

export const RIGGER_WORDS:Record<Lang,RiggerWords>={
  ru:{
    seat:'Примерить узел',pull:'Проверить натяжение',
    seated:'Петля села на рукоять.',tight:'Узел выдержал натяжение.',
    ready:'Поплавок держится на узле.',placed:'Запасной поплавок теперь на стойке.',
  },
  tg:{
    seat:'Гиреҳро санҷидан',pull:'Тарангиро санҷидан',
    seated:'Ҳалқа ба даста нишаст.',tight:'Гиреҳ ба кашиш тоб овард.',
    ready:'Шинок дар гиреҳ маҳкам аст.',placed:'Шиноки эҳтиётӣ акнун дар сутун аст.',
  },
  en:{
    seat:'Fit the knot',pull:'Test the tension',
    seated:'The loop fits the handle.',tight:'The knot held under tension.',
    ready:'The knot holds the float.',placed:'The spare float is on the post.',
  },
};
