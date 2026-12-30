import type {SaveData} from '../game/save';
import type {Lang} from '../game/settings';
import {LENS_GATE} from '../world/lens-route';

export const OPTICS_LENS_FLAG=LENS_GATE;
type Progress=Pick<SaveData,'flags'|'bosses'>;

const positive=(value:unknown):boolean=>value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;

/** Canonical Leopard history, without treating truthy imported junk as a win. */
export function opticsPostPeak(s:Progress):boolean{
  return s.bosses.includes('leopard')||positive(s.flags['boss:leopard']);
}

export function opticsShaftAuthorized(s:Progress):boolean{
  return opticsPostPeak(s)&&positive(s.flags[OPTICS_LENS_FLAG]);
}

export const OPTICS_SHAFT_WORDS:Readonly<Record<Lang,{
  open:string;closed:string;opened:string;already:string;
}>>={
  ru:{open:'Поднять ставень шахты',closed:'Ставень шахты закрыт.',
    opened:'Ставень шахты поднялся.',already:'Ставень удерживается открытым.'},
  tg:{open:'Бардоштани сарпӯши чоҳ',closed:'Сарпӯши чоҳ баста аст.',
    opened:'Сарпӯши чоҳ боло рафт.',already:'Сарпӯши чоҳ кушода мемонад.'},
  en:{open:'Raise the shaft shutter',closed:'The shaft shutter is closed.',
    opened:'The shaft shutter is up.',already:'The shutter is held open.'},
};
