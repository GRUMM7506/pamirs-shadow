import type {Lang} from '../game/settings';
import {cloudEndJournalTabs} from './cloud-end-journal';

// The ordinary journal uses the same fully localized short labels as the
// optional panorama/album. Keep the existing Russian ordinary designation.
export function journalTabs(lang:Lang,findsTab?:string,visualTab?:string):readonly string[]{
  const base=lang==='ru'&&!visualTab?['Фрески','Поручения','Люди','Стражи','Итоги']:cloudEndJournalTabs(lang);
  return [...base,...(findsTab?[findsTab]:[]),...(visualTab?[visualTab]:[])];
}

const copy={
  ru:{
    emptyQuest:'Пока никто ни о чём не просил.',
    emptyQuestHelp:'Говори с людьми: у курьера всегда найдётся работа.',
    emptyPeople:'Ты ещё ни с кем не говорил. Нажми вверх рядом с человеком.',
    previous:'↑ Предыдущие',next:'↓ Следующие',
    completed:'Выполнено',of:'из',done:'выполнено',active:'в пути',reward:'Награда:',
    tabs:'вкладки',back:'назад',
  },
  tg:{
    emptyQuest:'Ҳоло касе чизе нахостааст.',
    emptyQuestHelp:'Бо мардум суҳбат кун: барои хаткашон ҳамеша кор ҳаст.',
    emptyPeople:'Ҳанӯз бо касе суҳбат накардаӣ. Назди одам тугмаи болоро пахш кун.',
    previous:'↑ Пешина',next:'↓ Баъдӣ',
    completed:'Иҷро шуд',of:'аз',done:'иҷро шуд',active:'дар роҳ',reward:'Мукофот:',
    tabs:'бахшҳо',back:'бозгашт',
  },
  en:{
    emptyQuest:'Nobody has asked for anything yet.',
    emptyQuestHelp:'Talk to people. Couriers can always find work.',
    emptyPeople:'You have not spoken to anyone yet. Press Up near someone.',
    previous:'↑ Previous',next:'↓ Next',
    completed:'Completed',of:'of',done:'complete',active:'in progress',reward:'Reward:',
    tabs:'tabs',back:'back',
  },
} as const;
export const journalShell=(lang:Lang)=>copy[lang];
export function journalCompleted(lang:Lang,done:number,total:number):string {
  const w=journalShell(lang);return `${w.completed} ${done} ${w.of} ${total}`;
}
