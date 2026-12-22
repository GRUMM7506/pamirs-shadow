import type {Lang} from '../game/settings';
import {FLUME_DRIVE_FLAG} from '../world/flume-route';

export {FLUME_DRIVE_FLAG};

export function flumeDriveKnown(flags:Readonly<Record<string,unknown>>):boolean{
  const value=flags[FLUME_DRIVE_FLAG];
  return value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;
}

export const FLUME_WORDS:Readonly<Record<Lang,{use:string;needSwim:string;started:string}>>={
  ru:{use:'Снять стопор',needSwim:'Чтобы снять стопор, нужно умение «Плавание».',
    started:'Стопор снят. Люк сухого желоба открыт.'},
  tg:{use:'Гирифтани танба',needSwim:'Барои гирифтани танба маҳорати «Шиноварӣ» лозим аст.',
    started:'Танба бардошта шуд. Даричаи новаи хушк кушода аст.'},
  en:{use:'Release the stop',needSwim:'Releasing the stop requires Swimming.',
    started:'The stop is free. The dry chute hatch is open.'},
};
