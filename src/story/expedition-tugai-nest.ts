import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';

export const TUGAI_NEST_REPAIRED='t_nest_perch_repaired';

export function tugaiNestRepaired(s:Pick<SaveData,'flags'>):boolean{
  const value:unknown=s.flags[TUGAI_NEST_REPAIRED];
  return value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;
}

export const TUGAI_NEST_WORDS:Readonly<Record<Lang,{take:string;place:string;lost:string;repaired:string;already:string}>>={
  ru:{take:'Подобрать прутья',place:'Вплести прутья',lost:'Прутья упали. На ветке остались запасные.',
    repaired:'Прутья держатся. Край гнезда больше не осыпается.',already:'Свежие прутья держат край гнезда.'},
  tg:{take:'Гирифтани навдаҳо',place:'Бофтани навдаҳо',lost:'Навдаҳо афтоданд. Дар шоха боз навда ҳаст.',
    repaired:'Навдаҳо мустаҳкаманд. Лабаи лона дигар намерезад.',already:'Навдаҳои нав лабаи лонаро нигоҳ медоранд.'},
  en:{take:'Pick up the twigs',place:'Weave in the twigs',lost:'The twigs fell. There are more on the branch.',
    repaired:'The twigs are secure. The rim of the nest no longer crumbles.',already:'Fresh twigs hold the rim of the nest.'},
};
