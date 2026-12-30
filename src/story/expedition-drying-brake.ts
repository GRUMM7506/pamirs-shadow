import type {Lang} from '../game/settings';

/** The lint is both a fragment of a workday and the visible local clue.
 * These words describe the mechanism, not its timing or the route beyond. */
export const DRYING_BRAKE_NOTE = {
  text:'Сушильщики привязали к тяге полоску ткани. Так им было видно, когда заедают зубья.',
  textTg:'Хушккунандагон ба фишанг порае матоъ бастанд. Аз он мефаҳмиданд, ки кай дандонаҳо дармемонанд.',
  textEn:'The drying crew tied a strip of cloth to the linkage. It told them when the teeth began to catch.',
} as const;

export const DRYING_BRAKE_WORDS:Readonly<Record<Lang,{belt:string;synced:string;engage:string;miss:string;settled:string}>>={
  ru:{belt:'Перевести ремень',synced:'Полоска натянулась. Ход тяги выровнялся.',engage:'Удар снизу',miss:'Зуб ушёл. Тяга всё ещё движется.',settled:'Зуб встал на упор. Тяга замерла.'},
  tg:{belt:'Гузарондани тасма',synced:'Матоъ таранг шуд. Ҳаракати фишанг яксон шуд.',engage:'Зарба аз поён',miss:'Дандона гузашт. Фишанг ҳанӯз меҷунбад.',settled:'Дандона ба такягоҳ расид. Фишанг истод.'},
  en:{belt:'Shift the belt',synced:'The cloth pulled taut. The linkage steadied.',engage:'Strike from below',miss:'The tooth slipped past. The linkage is still moving.',settled:'The tooth caught on the stop. The linkage is still.'},
};
