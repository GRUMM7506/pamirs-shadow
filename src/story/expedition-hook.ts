import type { Lang } from '../game/settings';

export const expeditionHookLesson = {
  ru:{
    title:'Нить света',subtitle:'Новая способность',keyLabel:'Кнопка',touchKey:'Рывок',
    hint:'Повернись к светлому кольцу и нажми рывок рядом с ним. С кольца можно сойти на сухой пол. Для люка Нить не нужна.',
  },
  tg:{
    title:'Риштаи нур',subtitle:'Қобилияти нав',keyLabel:'Тугма',touchKey:'Ҷаст',
    hint:'Ба ҳалқаи равшан рӯ оварда, тугмаи ҷастро зер кун. Аз ҳалқа ба фарши хушк фуро. Барои дарича Ришта лозим нест.',
  },
  en:{
    title:'Thread of Light',subtitle:'New ability',keyLabel:'Button',touchKey:'Dash',
    hint:'Face a bright ring and press Dash within reach. You can let go onto dry ground. You do not need the Thread for the return hatch.',
  },
} satisfies Record<Lang,{title:string;subtitle:string;keyLabel:string;touchKey:string;hint:string}>;
