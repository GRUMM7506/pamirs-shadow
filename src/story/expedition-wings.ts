import type { Lang } from '../game/settings';

export const expeditionWingLesson = {
  ru: {
    title: 'Крылья симурга', subtitle: 'Новая способность', keyLabel: 'Кнопка', touchKey: 'Прыжок',
    hint: 'Прыгни, отпусти кнопку и нажми её ещё раз в воздухе. Для обратного люка крылья не нужны.',
  },
  tg: {
    title: 'Болҳои Симурғ', subtitle: 'Қобилияти нав', keyLabel: 'Тугма', touchKey: 'Ҷаҳиш',
    hint: 'Ҷаҳида, тугмаро раҳо кун. Дар ҳаво онро бори дуюм пахш кун. Барои даричаи бозгашт бол лозим нест.',
  },
  en: {
    title: "Simurgh's Wings", subtitle: 'New ability', keyLabel: 'Button', touchKey: 'Jump',
    hint: 'Jump, release the button and press it again in the air. You do not need wings for the return hatch.',
  },
} satisfies Record<Lang,{ title:string; subtitle:string; keyLabel:string; touchKey:string; hint:string }>;
