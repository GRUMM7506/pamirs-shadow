import type {Lang} from '../game/settings';

export const OILER_REPAIR='k_oiler_repaired';

/** A local oiling receipt is neither a movement ability nor the Salt Lift brake. */
export function oilerRepaired(flags:Readonly<Record<string,unknown>>):boolean {
  const value=flags[OILER_REPAIR];
  return value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;
}

export const OILER_NOTE={
  text:'Пометка смазчика: у натянутого лоскута полосы сбились.',
  textTg:'Қайди равғанкор: рахҳои латтаи таранг ба ҳам ҷамъ шудаанд.',
  textEn:'The oiler noted: the stripes bunch up where the cloth is taut.',
} as const;

type OilerWords={
  unwind:string;wrong:string;oil:string;freed:string;repaired:string;returnClack:string;
};

export const OILER_WORDS:Record<Lang,OilerWords>={
  ru:{
    unwind:'Снять лоскут',wrong:'Ткань натянулась. Винт не сдвинулся.',
    oil:'Смазать ось',freed:'Лоскут сошёл с винта.',
    repaired:'Винт крутится мягче.',returnClack:'Звякнуло ведро.',
  },
  tg:{
    unwind:'Латтаро гирифтан',wrong:'Матоъ таранг шуд. Винт наҷунбид.',
    oil:'Меҳварро равған задан',freed:'Латта аз винт ҷудо шуд.',
    repaired:'Винт нармтар мегардад.',returnClack:'Сатил ҷаранг кард.',
  },
  en:{
    unwind:'Remove the cloth',wrong:'The cloth went taut. The screw did not move.',
    oil:'Oil the axle',freed:'The cloth came free of the screw.',
    repaired:'The screw turns more smoothly.',returnClack:'A bucket rang.',
  },
};
