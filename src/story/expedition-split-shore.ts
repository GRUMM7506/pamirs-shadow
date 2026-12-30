import type {Lang} from '../game/settings';
import type {SaveData} from '../game/save';

export const SPLIT_SHORE_MARK='t_split_shore_mark';

export function splitShoreMarked(s:Pick<SaveData,'flags'>):boolean{
  const value:unknown=s.flags[SPLIT_SHORE_MARK];
  return value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;
}

export const SPLIT_SHORE_WORDS:Readonly<Record<Lang,{inspect:string;traced:string;already:string}>>={
  ru:{inspect:'Срисовать след',traced:'Зарубки у пера отмечают мелководье. Срисовано.',
    already:'На рисунке отмечено мелководье у пера.'},
  tg:{inspect:'Нусхаи нишонро кашидан',traced:'Хатҳои назди пар оби пастро нишон медиҳанд. Нусха кашида шуд.',
    already:'Дар нақш оби пасти назди пар нишон дода шудааст.'},
  en:{inspect:'Trace the mark',traced:'The notches by the feather mark the shallows. Traced.',
    already:'The drawing shows the shallows by the feather.'},
};
