import type { Lang } from '../game/settings';

export const expeditionLightLesson = {
  ru: {
    title: 'Свет чароға', subtitle: 'Новая способность', keyLabel: 'Кнопка',
    hint: 'Держи свет рядом с настенным светильником, пока он не загорится. Он откроет короткий обратный подъём.',
  },
  tg: {
    title: 'Нури чароғ', subtitle: 'Қобилияти нав', keyLabel: 'Тугма',
    hint: 'Назди чароғи деворӣ тугмаи нурро нигоҳ дор, то он фурӯзон шавад. Роҳи кӯтоҳи бозгашт боз мешавад.',
  },
  en: {
    title: 'Charogh light', subtitle: 'New ability', keyLabel: 'Button',
    hint: 'Hold the light near the wall lantern until it catches. The lantern opens a short climb back.',
  },
} satisfies Record<Lang, {title:string;subtitle:string;keyLabel:string;hint:string}>;
